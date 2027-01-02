// Reforma integral: se cierra el aeropuerto, se vende todo lo construido y se empieza de cero en el mismo terreno.
// Los contratos no se rompen: esperan, con un plazo. Mientras está cerrado no hay ingresos ni gastos de funcionamiento. No sabe nada de la pantalla.
(function (raiz) {
  const DIA = 1440, SEM = 7 * DIA, PRORROGA = 4, ENFADO = 10, PLAZOS = [[25, 6], [60, 8], [Infinity, 10]];
  function crear(D, P, H) {
    const mal = msg => ({ ok: false, msg }), bien = x => Object.assign({ ok: true }, x), sem = s => Math.round(s.t / SEM), R = s => s.apt && s.apt.ref;
    const cerrado = s => !!R(s) && !R(s).ab, espera = s => s.apt.contratos.filter(c => c.par != null), nombres = L => L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' y ' + L[L.length - 1];
    const semanas = n => n === 1 ? 'una semana' : `${n} semanas`, quedan = s => R(s) && R(s).lim ? Math.max(0, Math.ceil((R(s).lim - s.t) / SEM)) : null;

    // ---------- Lo que se saca y lo que hace falta ----------
    // El edificio también se vende: la mitad de lo que cuesta, y entero si aún está en obras
    function edificio(A) {
      let n = 0, v = 0; for (const k of P.PISOS) { const S = (k ? A.alto[P.capa(k) - 1] : A.suelo) || ''; let c = 0; for (const x of S) if (x !== '0') c++; n += c; v += c * P.SUELO[k][0] / 2; }
      for (const q of A.obras) for (const i of q.celdas) { n++; v += P.SUELO[P.xy(i)[2] || 0][0]; } v += P.calc(A).duty.size * P.DUTY.coste / 2 + P.calc(A).intl.size * P.INTL.coste / 2; return { n, vale: Math.round(v) };
    }
    const filas = A => Math.round((A.filas || []).reduce((n, f) => n + f.w * f.h * P.FILA.coste / 2, 0));
    // Lo que cuesta levantar una terminal pequeña que funcione: sirve de referencia y de mínimo para empezar
    let barata = 0, donde = ''; function minimo() { if (!barata || donde !== D.BASE.id) { donde = D.BASE.id; const A = P.nuevo(), d = P.calc(A); let n = 0; for (const v of d.suelo) if (v) n += P.SUELO[0][0]; for (const m of A.objs) n += P.costeDe(m); barata = Math.round(n / 1e4) * 1e4; } return barata; }
    // Lo justo para abrir: algo más de la mitad de esa terminal, y un puesto por cada avión propio
    const hace = s => minimo() * .6 + s.aviones.reduce((n, a) => n + P.TIPOS[['', 'puesto', 'puestoG', 'puestoX'][D.MODELOS[a.modelo].tam]].coste, 0);
    function previa(s) {
      const A = s.apt, obj = A.objs.reduce((n, m) => n + H.valor(s, m.id), 0), e = edificio(A), f = filas(A), venta = obj + e.vale + f, n = P.semanales(A), B = s.bol;
      const no = s.fin ? 'La partida ha terminado.' : s.desafio ? 'En los desafíos no se puede: el tiempo está contado.' : s.eco && s.eco.fase === 'elige' ? 'Elige antes con qué aerolínea abres.' : cerrado(s) ? 'El aeropuerto ya está en obras.' : R(s) ? 'Aún hay aerolíneas esperando sitio de la reforma anterior.' : s.mundo.crisis ? 'Decide antes qué hacer con la crisis.' : B && B.opa ? 'Antes tienes que defender tu compañía: hay un rival intentando quedársela.' : s.caja + venta < hace(s) ? `Con lo que sacarías no te llega para volver a abrir: necesitas tener al menos ${hace(s).toLocaleString('es-ES', { useGrouping: 'always' })} €.` : '';
      return { puede: !no, no, objetos: A.objs.length, obj, celdas: e.n, edif: e.vale, filas: f, venta, caja: s.caja + venta, minimo: minimo(), parcelas: Object.keys(A.tierra).length, rutas: A.contratos.length, cias: [...new Set(A.contratos.map(c => c.aer))], aviones: s.aviones.length, mias: Object.keys(s.rutas).length, plazo: PLAZOS.find(([k]) => n < k)[1], interes: Math.round(s.prestamo * .09 / 52), int: P.calc(A).intl.size > 0, alquileres: s.eco ? H.par().lista(s).length : 0 };
    }

    // ---------- Cerrar ----------
    function cerrar(s) {
      const v = previa(s); if (!v.puede) return mal(v.no); const A = s.apt, e = s.eco;
      A.gente = []; A.visitas = []; for (const x of A.vuelos.slice()) P.anularVuelo(s, x); A.vuelos = [];
      // Los aviones propios que están en el aire acaban su viaje en otro aeropuerto. Los demás se ceden mientras dura la obra
      for (const a of s.aviones) { if (a.vuelo && !['rodOut', 'ida', 'escala', 'vuelta'].includes(a.vuelo.fase)) a.vuelo = null; if (a.vuelo) delete a.vuelo.cx; a.puesto = 0; a.serv = null; }
      A.ref = { t0: s.t, lim: v.rutas ? s.t + v.plazo * SEM : 0, n: v.rutas, venta: v.venta }; if (v.int) A.ref.int = 1; if (e && v.alquileres) { A.ref.alq = H.par().lista(s).map(q => ({ k: q.k, aer: q.aer, niv: q.niv })); e.alq = []; }
      for (const c of A.contratos) { c.par = sem(s); c.desde = P.NUNCA; }
      H.paga(s, -v.venta, 'Venta de todo el aeropuerto'); A.objs = []; A.obras = []; A.filas = []; A.suelo = '0'.repeat(P.GN); A.alto = ['', '', '']; for (const k of ['acab', 'duty', 'intl', 'res', 'rep', 'usoSat', 'huelga']) delete A[k]; A.coches = 0; A.limpio = 100;
      if (A.mal) { A.mal.b = []; A.mal.tar = []; A.mal.tro = []; } if (A.vt) { A.vt.ev = []; A.vt.ef = []; } A.rev++; P.proxima(A);
      H.aviso(s, `El aeropuerto cierra para la reforma integral. Recibes ${v.venta.toLocaleString('es-ES', { useGrouping: 'always' })} € por todo lo que había.${v.rutas ? ` Tus aerolíneas esperarán ${v.plazo} semanas.` : ''}`, 'info'); return bien(v);
    }

    // ---------- Qué falta para abrir ----------
    const acabado = s => { const A = s.apt; return A.objs.some(m => m.listo > 0 && !m.hecho) ? Object.assign({}, s, { apt: Object.assign({}, A, { objs: A.objs.map(m => Object.assign({}, m, { listo: 0 })) }) }) : s; };
    const NOLLEGA = /^Desde una entrada no se llega|no lleva a ninguna puerta/;
    function mira(s) {
      const A = s.apt, d = P.calc(A), hay = (...T) => T.some(t => d.L(t).length > 0), L = [], pon = (k, t, ok, obra, ayuda) => L.push({ k, t, ok: !!ok, obra, ayuda });
      pon('edificio', 'Un edificio', /[12]/.test(A.suelo), '', 'Dibújalo en Construir, Edificio.'); pon('entrada', 'Una entrada desde la calle', hay('entrada'), 'entrada'); pon('facturacion', 'Un mostrador de facturación', hay('facturacion', 'quiosco'), 'facturacion'); pon('control', 'Un control de seguridad', hay('control'), 'control'); pon('puerta', 'Una puerta de embarque', hay('puerta'), 'puerta');
      pon('puesto', 'Un puesto de avión unido a la pista', d.puestos.some(p => p.puerta != null), 'puestoG', d.sueltos.length ? 'Tienes un puesto, pero ninguna calle de rodaje lo une a la pista.' : 'Con calles de rodaje hasta la pista y una puerta cerca.'); pon('rampa', 'Una base de rampa', hay('rampa'), 'rampa', 'Sin ella nadie prepara los aviones.');
      if (hay('entrada') && hay('control') && hay('puerta')) { const p = P.problemas(s).find(q => NOLLEGA.test(q.texto)); pon('paso', 'Poder ir andando de la calle a la puerta', !p, '', p && p.texto); }
      if (s.aviones.length) pon('flota', s.aviones.length === 1 ? 'Sitio para tu avión' : `Sitio para tus ${s.aviones.length} aviones`, H.alojar(d, s.aviones), 'puestoG', 'Cada avión tuyo necesita un puesto de su tamaño.'); return L;
    }
    // Lo que ya está pagado y solo espera a que acabe la obra no es lo mismo que lo que falta
    function falta(s) { const L = mira(s), z = acabado(s); if (z !== s) { const F = mira(z); for (const x of L) { const q = F.find(y => y.k === x.k); if (!x.ok && q && q.ok) x.obras = 1; } } const A = s.apt, d = P.calc(z.apt); for (const [k, t] of [['cinta', 'Una cinta de recogida'], ['aseos', 'Aseos']]) L.push({ k, t, ok: d.L(k).length > 0, obra: k, op: 1 });
      // El embarque internacional se vende con lo demás: se recuerda a quien lo tenía o tiene rutas que cruzan una frontera
      const n = s.eco && s.eco.v === 2 ? A.contratos.filter(c => D.frontera(c.ciudad)).length + Object.keys(s.rutas).filter(D.frontera).length : 0, tenia = A.ref && A.ref.int;
      if (n || tenia) L.push({ k: 'intl', t: 'Zona internacional', ok: d.intl.size > 0 && P.cruces(z.apt).length > 0, op: 1, ayuda: `No hace falta para abrir. ${tenia ? 'La tenías y se vendió con el resto. ' : ''}${n ? `${n === 1 ? 'Una de tus rutas cruza' : `${n} de tus rutas cruzan`} una frontera. ` : ''}${d.intl.size ? 'Ya está pintada: le falta un control de pasaportes que toque el cristal.' : 'Píntala en el embarque, con alguna puerta dentro y un control de pasaportes en el borde.'}` });
      return L; }
    const listo = s => falta(s).every(x => x.ok || x.op);

    // Qué contratos tienen ya puesto libre a su hora, empezando por los que más pagan
    function encajan(s, terminado) {
      const z = terminado ? acabado(s) : s, A = Object.assign({}, z.apt, { contratos: s.apt.contratos.filter(c => c.par == null) }), q = Object.assign({}, s, { apt: A }), si = [], no = [];
      for (const c of espera(s).sort((a, b) => H.ingreso(b) - H.ingreso(a))) if (H.libres(q, c) >= P.nd(c)) { A.contratos.push(c); si.push(c); } else no.push(c); return { si, no };
    }

    // ---------- Abrir ----------
    // El tiempo de la obra no cuenta para nada de lo que tenía plazo
    function despierta(s, c) {
      const k = sem(s) - c.par, t = s.t % DIA ? (Math.floor(s.t / DIA) + 1) * DIA : s.t; for (const x of ['nac', 'cam', 'excl', 'duelo', 'reto', 'ojo']) if (Number.isFinite(c[x]) && c[x] > 1) c[x] += k; if (c.ay) c.ay.fin += k; if (c.pide) c.pide.cad += k; if (Number.isFinite(c.lucha)) c.lucha += k * SEM; c.desde = t; delete c.par;
    }
    function corre(s, dt) {
      const m = s.mundo, k = Math.round(dt / SEM), e = s.eco, B = s.bol; m.prox += dt; for (const x of m.efectos) { x.desde += dt; x.hasta += dt; } if (B) for (const x of [B.junta, B.opa]) if (x) x.t += dt; if (s.misionBN && !s.misionBN.fin) s.misionBN.inicio += dt; if (s.apt.vt) for (const r of s.apt.vt.retos) r.hasta += Math.ceil(dt / SEM) * SEM;
      for (const d in s.rutas) if (s.rutas[d].cedida) s.rutas[d].cedida += dt; if (e) { if (e.excl) e.excl.hasta += k; for (const q of e.falta) q.sem += k; }
    }
    function abrir(s, sola) {
      if (!cerrado(s)) return mal('El aeropuerto ya está abierto.'); const F = falta(s).filter(x => !x.ok && !x.op); if (F.length) return mal(`Aún no puedes abrir. ${F[0].obras ? 'En obras' : 'Falta'}: ${F[0].t[0].toLowerCase() + F[0].t.slice(1)}.`);
      const A = s.apt, r = A.ref, e = encajan(s); corre(s, s.t - r.t0); for (const c of e.si) despierta(s, c); for (const a of s.aviones) if (!a.vuelo) a.libre = Math.min(a.libre || 0, s.t);
      let vuelven = 0; if (s.eco) for (const q of r.alq || []) if (H.par().alquilar(s, q.k, q.aer, q.niv).ok) vuelven++;
      const no = e.no.length; if (no) { r.ab = 1; r.lim = Math.max(r.lim || 0, s.t + PRORROGA * SEM); } else delete A.ref;
      H.aviso(s, `${sola ? 'Se acaba el plazo y el aeropuerto vuelve a abrir' : 'El aeropuerto vuelve a abrir'}.${e.si.length ? ` ${e.si.length === 1 ? 'Una ruta retoma' : e.si.length + ' rutas retoman'} sus vuelos.` : ''}${no ? ` ${no === 1 ? 'Otra espera' : `Otras ${no} esperan`} a tener puesto libre a su hora.` : ''}`, 'bien', true); return bien({ si: e.si.length, no, vuelven });
    }
    function marchan(s, L, por) { for (const c of L) P.romper(s, c.id); H.aviso(s, `${nombres([...new Set(L.map(c => c.aer))])}: ${L.length === 1 ? 'una ruta se va' : `${L.length} rutas se van`}. ${por}`, 'mal', true); }

    // ---------- Cada lunes ----------
    function semana(s) {
      const r = R(s); if (!r) return;
      if (r.ab) { for (const c of encajan(s).si) { despierta(s, c); H.aviso(s, `${c.aer}, ruta a ${c.ciudad}: ya tiene puesto y vuelve a volar.`, 'bien'); } const L = espera(s); if (L.length && s.t >= r.lim) marchan(s, L, 'Han esperado todo el plazo y no tienen puesto libre a su hora.'); if (!espera(s).length) delete s.apt.ref; return; }
      if (!r.lim || s.t < r.lim) return; if (listo(s)) { abrir(s, 1); return; } const L = espera(s); if (!L.length) { r.lim = 0; return; }
      if (!r.pro) { r.pro = 1; r.lim = s.t + PRORROGA * SEM; if (s.eco) for (const a of new Set(L.map(c => c.aer))) { const z = s.eco.cias[a]; if (z) z.fe = Math.max(0, z.fe - ENFADO); } H.aviso(s, `Se acaba el plazo de la reforma y el aeropuerto no está listo. Las aerolíneas te dan ${PRORROGA} semanas más, pero pierden ${ENFADO} puntos de confianza.`, 'mal', true); return; }
      r.lim = 0; marchan(s, L, 'Se han cansado de esperar a que termine la reforma. Puedes seguir con la obra sin prisa y abrir cuando quieras.');
    }
    // Una semana entera cerrada no es una semana de negocio: solo se pagan los intereses, y no cuenta para informes ni objetivos
    const entera = s => cerrado(s) && R(s).t0 <= s.t - SEM;
    function cierra(s) { const i = s.prestamo * .09 / 52; s.caja -= i; semana(s); if (cerrado(s)) { const q = quedan(s); H.aviso(s, `Semana de obras.${i ? ` Pagas ${Math.round(i).toLocaleString('es-ES')} € de intereses.` : ''}${q ? ` Las aerolíneas esperan ${semanas(q)} más.` : ''}`, 'info', q === 1); } }
    const valido = A => A.contratos.every(c => c.par == null || Number.isFinite(c.par)) && (A.ref == null || [A.ref.t0, A.ref.lim].every(Number.isFinite) && (A.ref.alq == null || Array.isArray(A.ref.alq)));
    return { cerrado, espera, quedan, semanas, previa, cerrar, falta, listo, encajan, abrir, semana, entera, cierra, valido, minimo, PRORROGA, ENFADO };
  }
  const E = { crear }; raiz.Reforma = E; if (typeof module !== 'undefined') module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);
