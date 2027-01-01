// Slots de pista y estadísticas del aeropuerto. No conoce la pantalla.
(function (raiz) {
  const DIA = 1440, SEM = 7 * DIA, F0 = 360, NF = 35, MEDIA = 30; // 35 franjas de media hora, de 06:00 a 23:30
  const cl = (x, a, b) => Math.max(a, Math.min(b, x)), mal = msg => ({ ok: false, msg }), bien = x => Object.assign({ ok: true }, x), H24 = () => new Array(24).fill(0);
  // Parte de los días que opera de verdad cada compañía. Las menos cumplidoras pujan más alto
  const CASAS = raiz.Cias || require('./cias.js'), CUMPLE = { 'Brisa Atlántica': .96, Volantia: .8, 'Celtia Air': .93, Norjet: .98, 'Azul Express': .73, Lusair: .88 };
  const DOS = .7, TRES = .85, HORAS3 = 6, RESERVA = .4, USO = .8, MAX_SUB = 2, DURA = 5, ELEGIR = 14, VENTAS = [.6, .8, 1];
  const vacio = () => ({ desde: null, mov: 0, movA: 0, movH: H24(), espH: H24(), segN: H24(), segT: H24(), den: H24(), sal: 0, lle: 0, cx: 0, ajP: 0, pu: {}, puN: {}, cia: {}, no: 0 });

  function crear(D, P, H) {
    // Las partidas que crecen poco a poco guardan distancia entre aviones. Se empieza con diez minutos y cada mejora de la pista quita uno; con dos pistas pasan dos aviones en el mismo rato
    const lento = s => !!s.eco && s.eco.v === 2, BASE = 10, pistas = s => s.apt.p2 ? 2 : 1;
    const PASOS = [
      ['oeste', 'Unir la cabecera oeste al rodaje', d => d.cabeceras.oeste], ['este', 'Unir la cabecera este al rodaje', d => d.cabeceras.este], ['salidas', 'Salidas rápidas', (d, A) => A.pm && A.pm.salidas], ['apartadero', 'Apartaderos en cabecera', (d, A) => A.pm && A.pm.apartadero],
      ['ils', 'Luces y aterrizaje guiado', (d, A) => A.pm && A.pm.ils], ['lab', 'Investigar «Salidas rápidas de pista»', (d, A) => P.mej(A).ocup < 0]];
    const pasos = s => { const d = P.calc(s.apt); return PASOS.map(([k, nombre, f]) => ({ k, nombre, hecha: !!f(d, s.apt) })); };
    const separa = s => lento(s) ? BASE - pasos(s).filter(q => q.hecha).length + (s.apt.obraPista ? 1 : 0) : P.calc(s.apt).ocup, porHora = s => Math.floor(60 / separa(s)) * pistas(s);
    // Operaciones de la semana, en minutos desde el lunes. Con dos pistas, unas aterrizan y otras despegan
    function operan(s, no = {}) {
      const L = []; for (const a of s.aviones) for (const p of a.plan) if (p.id !== no.pid) { L.push({ t: p.dia * DIA + p.dep, sale: 1, dest: p.dest }); L.push({ t: (p.dia * DIA + H.llega(a.modelo, p.dest, p.dep)) % SEM, sale: 0, dest: p.dest }); }
      for (const c of s.apt.contratos) if (c !== no.con) for (let dia = 0; dia < 7; dia++) if (P.vuela(c, dia)) L.push({ t: dia * DIA + c.hora, sale: 0, aer: c.aer, ciudad: c.ciudad }, { t: dia * DIA + c.hora + P.ESCALA, sale: 1, aer: c.aer, ciudad: c.ciudad }); return L;
    }
    // Lo que impide usar la pista en ese minuto de la semana. Nada si cabe
    function choca(s, t, L, sep = separa(s)) {
      const K = pistas(s), V = []; for (const o of L) { let d = ((o.t - t) % SEM + SEM) % SEM; if (d > SEM / 2) d -= SEM; if (Math.abs(d) < sep) V.push([d, o]); } if (V.length < K) return null;
      for (const x of V.map(v => v[0]).concat(0)) if (x <= 0 && V.filter(v => v[0] >= x && v[0] < x + sep).length >= K) return V.sort((a, b) => Math.abs(a[0]) - Math.abs(b[0]))[0][1]; return null;
    }
    // Por cada minuto del día, si la pista está cogida
    function minutos(s, dia, L = operan(s)) { const sep = separa(s), c = L.filter(o => { const d = ((o.t - dia * DIA) % SEM + SEM) % SEM; return d < DIA + sep || d > SEM - sep; }); return Array.from({ length: DIA - F0 }, (_, i) => c.length ? choca(s, dia * DIA + F0 + i, c, sep) : null); }
    const suyas = (L, dia, a, b) => L.filter(o => o.t >= dia * DIA + a && o.t < dia * DIA + b).sort((x, y) => x.t - y.t);
    // Ratos del día en que la pista no admite otra operación
    function ocupadas(s, dia, L = operan(s)) {
      const R = [], sep = separa(s); minutos(s, dia, L).forEach((o, i) => { if (!o) return; const t = F0 + i, u = R[R.length - 1]; if (u && u.b === t) u.b = t + 1; else R.push({ a: t, b: t + 1 }); });
      for (const r of R) r.ops = suyas(L, dia, r.a, r.b); return R;
    }
    // El día en cuadros de diez minutos: qué aviones pasan y si aún cabe alguno
    function tramos(s, dia) { const L = operan(s), M = minutos(s, dia, L), T = []; for (let t = F0; t < DIA; t += 10) { const i = M.slice(t - F0, t - F0 + 10).findIndex(o => !o); T.push({ t, libre: i < 0 ? 0 : t + i, ops: suyas(L, dia, t, t + 10) }); } return T; }
    const nuevo = () => ({ venta: .8, prio: 'visitas', sub: [] });
    const cap = s => { if (lento(s)) return Math.ceil(MEDIA / separa(s)) * pistas(s); const d = P.calc(s.apt), m = s.apt.obraPista ? 1 : 0; return s.apt.p2 ? Math.max(2, Math.floor(MEDIA / (d.ocA + m)) + Math.floor(MEDIA / (d.ocD + m))) : Math.max(1, Math.floor(MEDIA / (d.ocup + m))); }, franja = t => cl(Math.floor((t - F0) / MEDIA), 0, NF - 1), tope = s => Math.max(1, Math[lento(s) ? 'ceil' : 'floor'](cap(s) * s.ops.venta + (lento(s) ? -.001 : .001)));

    // ---------- Uso de la pista ----------
    // Movimientos programados de cada día, con la espera que causa salir o llegar a la vez
    function franjas(s, o) {
      const d0 = P.calc(s.apt), mas = s.apt.obraPista ? 1 : 0, ocA = (o ? o.a : d0.ocA) + mas, ocD = (o ? o.d : d0.ocD) + mas, k = cap(s), dos = s.apt.p2 || o && o.dos ? 1 : 0, dias = [];
      for (let dia = 0; dia < 7; dia++) {
        const L = []; for (const a of s.aviones) for (const p of a.plan) { if (p.dia === dia) L.push({ t: p.dep, sale: 1, dest: p.dest, av: a.id, pid: p.id }); const r = H.llega(a.modelo, p.dest, p.dep); if ((p.dia + Math.floor(r / 1440)) % 7 === dia) L.push({ t: r % 1440, sale: 0, dest: p.dest, av: a.id, pid: p.id }); }
        for (const c of s.apt.contratos) if (P.vuela(c, dia)) L.push({ t: c.hora, sale: 0, con: c.id, aer: c.aer, ciudad: c.ciudad }, { t: c.hora + P.ESCALA, sale: 1, con: c.id, aer: c.aer, ciudad: c.ciudad });
        L.sort((a, b) => a.t - b.t); const Q = Array.from({ length: NF }, () => ({ n: 0, espera: 0, mov: [] })); const F2 = [0, 0];
        for (const e of L) { const z = dos && !e.sale ? 1 : 0; e.espera = Math.max(0, F2[z] - e.t); F2[z] = Math.max(F2[z], e.t) + (e.sale ? ocD : ocA); const q = Q[franja(e.t)]; q.n++; q.espera += e.espera; q.mov.push(e); } dias.push(Q);
      }
      return { cap: k, tope: tope(s), dias, mov: dias.reduce((n, Q) => n + Q.reduce((m, q) => m + q.n, 0), 0), espera: dias.reduce((n, Q) => n + Q.reduce((m, q) => m + q.espera, 0), 0) };
    }
    // Como en los aeropuertos de verdad: 1, cada aerolínea vuela cuando quiere; 2, hay horas cargadas y se pactan los horarios; 3, no cabe todo lo que se pide y se reparten slots
    function coordina(s, Fr) {
      const F = Fr || franjas(s), tope = 2 * F.cap; let pico = 0, dos = 0, tres = 0, cuando = null; F.dias.forEach((Q, dia) => { for (let i = 0; i < NF - 1; i++) { const n = Q[i].n + Q[i + 1].n; if (n > pico) { pico = n; cuando = { dia, t: F0 + i * MEDIA }; } if (n >= tope * DOS) dos++; if (n >= tope * TRES) tres++; } });
      return { nivel: !lento(s) || tres >= HORAS3 ? 3 : dos ? 2 : 1, pico, tope, cuando, llenas: tres };
    }
    const slots = s => !lento(s) || coordina(s).nivel === 3;
    // ¿Se puede vender una llegada a esta hora y su salida? Mira todos los días de la semana
    function hueco(s, hora, modelo, Fr, dias) { const F = Fr || franjas(s), a = franja(hora), b = franja(hora + P.ESCALA), pico = Math.max(...F.dias.filter((_, i) => !dias || dias.includes(i)).map(Q => Math.max(Q[a].n, Q[b].n))); const libre = !lento(s) || (L => [0, 1, 2, 3, 4, 5, 6].every(d => dias && !dias.includes(d) || !choca(s, d * DIA + hora, L) && !choca(s, d * DIA + hora + P.ESCALA, L)))(F.ops || (F.ops = operan(s))); return { n: pico, tope: F.tope, pista: libre && pico + 1 <= F.tope, dias: H.diasLibres(s, { hora, modelo, dias }) }; }

    // ---------- Subastas ----------
    const campana = (h, c, a) => Math.exp(-((h - c) ** 2) / (2 * a * a)), valorHora = m => .8 + .5 * Math.max(campana(m / 60, 8.25, 1.3), campana(m / 60, 18.5, 1.7));
    const propios = s => s.apt.contratos.filter(c => !c.rival).length;
    function calidad(s) { const u = s.historial[s.historial.length - 1]; return cl(.95 + (s.sat - 55) / 200 + ((u && u.punt != null ? u.punt : .75) - .75) * .4, .7, 1.2); }
    const TAR = P.TARIFA, referencia = (s, hora, m) => Math.round(TAR[m][0] * valorHora(hora) * calidad(s) * P.mej(s.apt).marco / 10) * 10;
    // Cada compañía interesada sabe lo que le vale el slot; puja algo menos, pero nunca bajo el mínimo
    // En las partidas que crecen poco a poco hay muchas menos compañías esperando sitio
    const maxSub = s => lento(s) ? 1 : MAX_SUB;
    function pujas(s, q, az) {
      const ref = referencia(s, q.hora, q.modelo), p = lento(s) ? .11 * Math.exp(-P.semanales(s.apt) / 60) : .5 * Math.exp(-propios(s) / 9), L = [];
      for (const aer in CUMPLE) { const quiere = az() < p, v = ref * (.7 + az() * .6) * (1 + (.9 - CUMPLE[aer]) * .9); if (quiere && v >= q.min) L.push({ aer, fia: CUMPLE[aer], tarifa: Math.round(Math.max(q.min, v * .58) / 10) * 10, porPax: TAR[q.modelo][1] }); }
      return L;
    }
    // Ingreso semanal de un contrato: los días que no vuela paga solo una parte por la reserva
    const ingreso = c => { const f = c.fia || 1, b = P.factor(c), t = c.tarifa * (c.pacto ? .7 : 1) * b; return P.nd(c) * (f * (t + c.porPax * b * 2 * D.MODELOS[c.modelo].plazas * (c.oc || .82)) + (1 - f) * RESERVA * t); };
    function semilla(n) { let r = n | 0; return () => { r = (r + 0x6D2B79F5) | 0; let t = Math.imul(r ^ r >>> 15, 1 | r); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
    // Ensaya la misma subasta muchas veces para saber qué esperar de cada precio mínimo
    function expectativa(s, hora, modelo, min, N = 200, dias) { const az = semilla(77); let v = 0, n = 0, e = 0; for (let i = 0; i < N; i++) { const L = pujas(s, { hora, modelo, min }, az); n += L.length; if (!L.length) continue; v++; e += Math.max(...L.map(x => ingreso(Object.assign({ modelo, dias }, x)))); } return { min, vende: v / N, ofertas: n / N, ingreso: e / N }; }
    function precios(s, hora, modelo, dias) { const ref = referencia(s, hora, modelo), L = [.6, .8, 1, 1.15].map(k => expectativa(s, hora, modelo, Math.round(ref * k / 10) * 10, 200, dias)), m = Math.max(...L.map(x => x.ingreso)); L.find(x => x.ingreso === m).mejor = 1; return L; }
    function horas(s, modelo, dias) { const F = franjas(s), L = []; for (let h = 390; h <= 1290; h += lento(s) ? 10 : 30) { const q = hueco(s, h, modelo, F, dias); L.push(Object.assign(q, { hora: h, ref: referencia(s, h, modelo), ok: q.pista && q.dias === P.nd({ dias }) })); } return L; }
    const modelos = s => { const T = P.calc(s.apt).puestos; return Object.keys(TAR).filter(m => D.MODELOS[m].pista <= D.BASE.pista && T.some(p => p.tam >= D.MODELOS[m].tam)); };
    function subastar(s, hora, modelo, min, dias) { if (lento(s) && !dias) dias = [1, 5];
      if (s.fin) return mal('La partida ha terminado.'); if (!slots(s)) return mal('Tu aeropuerto no reparte slots: todavía caben todos los vuelos que se piden.'); if (!Number.isFinite(hora) || hora < 390 || hora > 1290 || !TAR[modelo] || !(min > 0)) return mal('Slot no válido.'); if (s.ops.sub.length >= maxSub(s)) return mal(lento(s) ? 'Solo puedes tener una subasta a la vez.' : 'Solo puedes tener dos subastas a la vez.'); if (P.topeRuido(s.apt, null)) return mal(`El barrio no admite más de ${D.BASE.maxVuelos} vuelos diarios de otras aerolíneas.`);
      if (!modelos(s).includes(modelo)) return mal('No tienes un puesto donde quepa ese avión.'); if (s.ops.sub.some(q => Math.abs(q.hora - hora) < 60)) return mal('Ya hay una subasta para una hora muy cercana.');
      const q = hueco(s, hora, modelo, null, dias); if (!q.pista) return mal('Esa franja ya ha llegado al tope que has fijado para vender.'); if (!q.dias) return mal('A esa hora nunca queda un puesto libre.');
      s.ops.sub.push(Object.assign({ id: s.nid++, hora, modelo, min: Math.round(min), fin: s.t + DURA * DIA, of: null }, dias ? { dias } : {})); return bien();
    }
    function cancelar(s, id) { s.ops.sub = s.ops.sub.filter(q => q.id !== id); return bien(); }
    function aceptar(s, id, i) {
      const q = s.ops.sub.find(x => x.id === id), o = q && q.of && q.of[i]; if (!o) return mal('Esa oferta ya no está disponible.');
      const oferta = Object.assign({ id: s.apt.nid++, modelo: q.modelo, hora: q.hora, semanas: 12, reg: [] }, q.dias ? { dias: q.dias } : {}, o); s.apt.ofertas.push(oferta); const r = H.firmar(s, oferta.id); if (!r.ok) { s.apt.ofertas = s.apt.ofertas.filter(x => x !== oferta); return r; } return cancelar(s, id);
    }
    function diario(s, az) {
      const T = s.ops; if (!T.sub.length) return; for (const q of T.sub.slice()) {
        if (!q.of && s.t >= q.fin) {
          q.of = pujas(s, q, az).map(o => Object.assign(o, { ciudad: P.destinoAzar(q.modelo, az) })); const r = H.rival(s, az); if (r && r.modelo === q.modelo) { const t = Math.round(r.tarifa * valorHora(q.hora) / 10) * 10; if (t >= q.min) q.of.push({ aer: r.aer, rival: r.rival, dest: r.dest, ciudad: r.ciudad, tarifa: t, porPax: r.porPax, fia: .97 }); }
          q.of.sort((a, b) => ingreso(Object.assign({ modelo: q.modelo }, b)) - ingreso(Object.assign({ modelo: q.modelo }, a))); q.hasta = s.t + ELEGIR * DIA; const h = String(Math.floor(q.hora / 60)).padStart(2, '0') + ':' + String(q.hora % 60).padStart(2, '0');
          if (!q.of.length) { cancelar(s, q.id); H.aviso(s, `Nadie ha pujado por el slot de las ${h}. Prueba con un precio mínimo más bajo.`, 'mal'); } else H.aviso(s, `Subasta del slot de las ${h}: ${q.of.length} ${q.of.length === 1 ? 'oferta' : 'ofertas'}. Elige en Slots.`, 'bien');
        } else if (q.of && s.t >= q.hasta) { cancelar(s, q.id); H.aviso(s, 'Las ofertas de una subasta han caducado sin respuesta.', 'info'); }
      }
    }
    // Quien usa menos del 80 % de sus días puede perder el slot
    const uso = c => c.reg && c.reg.length ? c.reg.reduce((a, b) => a + b, 0) / c.reg.length : 1, retirable = c => !!c.reg && c.reg.length >= 14 && uso(c) < USO, multa = c => Math.round(c.tarifa * 2 * P.nd(c) / 10) * 10;
    function retirar(s, id) { const c = s.apt.contratos.find(x => x.id === id); if (!c || !retirable(c) || !slots(s)) return mal('Esta compañía usa lo suficiente su slot.'); const n = multa(c); s.caja += n; s.semana.contr += n; P.romper(s, id); return bien({ n }); }
    function ajustar(s, k, v) { if (k === 'venta' && VENTAS.includes(+v)) s.ops.venta = +v; else if (k === 'prio' && ['visitas', 'propios'].includes(v)) s.ops.prio = v; else return mal('Opción no válida.'); return bien(); }

    // Cambios de hora de tus vuelos que quitan espera en la pista sin perder más de lo que ahorran
    function repartir(s) {
      const F = franjas(s), out = []; if (F.espera < 5) return out; let hoy = null;
      for (const a of s.aviones) { const G = {}; for (const p of a.plan) (G[p.dest + p.dep] = G[p.dest + p.dep] || []).push(p); for (const L of Object.values(G)) {
        const dep = L[0].dep, C = []; for (const x of [-45, -30, -20, -10, 10, 20, 30, 45]) { if (!L.every(p => H.comprobar(s, a, p.dia, dep + x, p.dest, p.id).ok)) continue; L.forEach(p => p.dep = dep + x); const e = F.espera - franjas(s).espera; L.forEach(p => p.dep = dep); if (e >= 5) C.push({ x, e }); }
        let b = null; for (const c of C.sort((p, q) => q.e - p.e).slice(0, 3)) { if (hoy == null) hoy = H.total(s); L.forEach(p => p.dep = dep + c.x); const g = H.total(s) - hoy; L.forEach(p => p.dep = dep); const nota = g + c.e * 60; if (nota > 0 && (!b || nota > b.nota)) b = { nota, g, x: c.x, e: c.e }; }
        if (b) out.push({ avion: a.id, dest: L[0].dest, dep, ids: L.map(p => p.id), dias: L.length, min: b.x, g: b.g, espera: b.e, nota: b.nota });
      } } return out.sort((x, y) => y.nota - x.nota).slice(0, 4);
    }

    // ---------- Estadísticas ----------
    const hora = s => Math.floor(s.t % DIA / 60);
    function movimiento(s, ajeno) { const e = s.semana.est; e.mov++; e.movH[hora(s)]++; if (ajeno) e.movA++; }
    function mira(s) { const e = s.semana.est; if (e.desde == null) e.desde = s.t; if (s.t % 5 || s.t % DIA < F0) return; for (const a of s.aviones) if (a.puesto) e.pu[a.puesto] = (e.pu[a.puesto] || 0) + 5; for (const x of s.apt.visitas) if (x.puesto) e.pu[x.puesto] = (e.pu[x.puesto] || 0) + 5; }
    const entera = w => !!w.est && w.est.desde != null && w.fin - w.est.desde > SEM - 60, gente = w => w.est.sal + w.est.lle + w.est.cx;
    // El detalle por horas y puestos se guarda doce semanas; los totales, dos años
    function poda(s) { const w = s.historial[s.historial.length - 13]; if (w && w.est) for (const k of ['movH', 'espH', 'segN', 'segT', 'den', 'pu', 'puN', 'cia']) delete w.est[k]; }
    function resumen(s, n) {
      const T = s.historial.filter(entera); if (!T.length && s.historial.at(-1)?.est?.desde != null) T.push(s.historial.at(-1)); const A = T.slice(-n), B = T.slice(-2 * n, -n); if (!A.length) return null;
      const f = W => { if (!W.length) return null; const S = g => W.reduce((k, w) => k + g(w), 0), v = S(w => w.vuelos + w.visitas), pax = S(gente), sg = S(w => w.colas.control[0]); return { semanas: W.length, pax: pax / W.length, mov: S(w => w.est.mov) / W.length, punt: v ? 1 - S(w => w.tarde + w.visTarde) / v : null, seg: sg ? S(w => w.colas.control[1]) / sg : 0, sat: S(w => w.sat) / W.length, neto: S(w => w.netoApt) / W.length, gasto: S(w => w.est.sal) ? S(w => w.com) / S(w => w.est.sal) : 0 }; };
      const con = A.filter(w => w.est.movH).slice(-4), suma = k => H24().map((_, h) => con.reduce((n, w) => n + w.est[k][h], 0)), N = con.length || 1, dias = N * 7, sn = suma('segN'), st = suma('segT'), cia = {}, pu = {}, puN = {}, rutas = {};
      for (const w of con) { for (const k in w.est.pu) pu[k] = (pu[k] || 0) + w.est.pu[k] / (dias * 1080); for (const k in w.est.puN) puN[k] = (puN[k] || 0) + w.est.puN[k] / dias; for (const k in w.est.cia) { const x = cia[k] = cia[k] || { v: 0, p: 0, e: 0, t: 0 }, y = w.est.cia[k]; for (const z in x) x[z] += y[z] / (z === 't' ? 1 : N); x.n = (x.n || 0) + y.v; } for (const d in w.rutas) rutas[d] = (rutas[d] || 0) + w.rutas[d].pax / N; }
      return { ahora: f(A), antes: B.length === A.length ? f(B) : null, serie: T.slice(-Math.max(n, 12)).map(w => ({ fin: w.fin, pax: gente(w), mov: w.est.mov, neto: w.netoApt, sat: w.sat, punt: w.vuelos + w.visitas ? 1 - (w.tarde + w.visTarde) / (w.vuelos + w.visitas) : null, gasto: w.est.sal ? w.com / w.est.sal : 0 })), semanas: con.length, movH: suma('movH').map(x => x / dias), espH: suma('espH').map(x => x / dias), segH: sn.map((x, h) => x > 10 ? st[h] / x : 0), denH: H24().map((_, h) => Math.max(0, ...con.map(w => w.est.den[h]))), pu, puN, cia, rutas, com: con.reduce((n, w) => n + w.com, 0) / N, coches: con.reduce((n, w) => n + w.coches, 0) / N, contr: con.reduce((n, w) => n + w.contr, 0) / N, sal: con.reduce((n, w) => n + w.est.sal, 0) / N, cx: con.reduce((n, w) => n + w.est.cx, 0) / N, ajP: con.reduce((n, w) => n + w.est.ajP, 0) / N };
    }
    const ocio = s => { const q = horasBuenas(s); return q && q[0]; };
    function horasBuenas(s) { if (!slots(s)) return []; const M = modelos(s); let b = []; for (const m of M) for (const h of horas(s, m)) if (h.ok) b.push({ modelo: m, hora: h.hora, v: h.ref + TAR[m][1] * 1.64 * D.MODELOS[m].plazas }); return b.sort((x, y) => y.v - x.v).slice(0, 3); }
    // Lo que dicen los datos y qué se puede hacer, con su coste o su ingreso
    function lectura(s, R) {
      const L = [], d = P.calc(s.apt), A = s.apt, eur = n => Math.round(n).toLocaleString('es-ES', { useGrouping: 'always' }) + ' €', sue = P.SUELDO * (A.salario || 1), h2 = h => h + ':00'; if (!R) return L;
      const ho = R.segH.indexOf(Math.max(...R.segH)), es = R.segH[ho], tu = ho < 14 ? 0 : 1; if (es > 7) { const n = d.L('control').length, falta = A.personal.seguridad[tu] < n; L.push({ tono: 'mal', texto: `A las ${h2(ho)} se esperan ${Math.round(es)} minutos en seguridad. ${falta ? `Tienes ${n} controles y ${A.personal.seguridad[tu]} ${A.personal.seguridad[tu] === 1 ? 'persona' : 'personas'} en ese turno: otra cuesta ${eur(sue)} por semana.` : `Todos tus controles ya están abiertos: otro cuesta ${eur(P.TIPOS.control.coste)}, más ${eur(P.TIPOS.control.mant + sue)} por semana.`}`, a: falta ? 'verpersonal' : 'necesito', v: falta ? '' : 'control', t: falta ? 'Ver personal' : 'Construir control' }); }
      else for (const i of [0, 1]) { const W = R.segH.slice(i ? 14 : 4, i ? 24 : 14); if (A.personal.seguridad[i] > 1 && Math.max(...W) < .8) { L.push({ tono: '', texto: `En el turno de ${i ? 'tarde' : 'mañana'} nadie espera en seguridad y tienes ${A.personal.seguridad[i]} personas. Con una menos ahorras ${eur(sue)} por semana, aunque habrá algo de cola.`, a: 'verpersonal', v: '', t: 'Ver personal' }); break; } }
      const hp = R.espH.indexOf(Math.max(...R.espH)); if (R.espH[hp] > 6) L.push({ tono: 'mal', texto: `La pista se atasca hacia las ${h2(hp)}: los aviones suman ${Math.round(R.espH[hp])} minutos de espera al día. ${d.ocup > 3 ? 'Une las cabeceras a la calle de rodaje o reparte los vuelos.' : d.ocA > 1 && d.ocD > 1 ? 'Puedes mejorar la pista o repartir los vuelos.' : 'Reparte los vuelos en horas cercanas.'}`, a: d.ocup > 1.5 ? 'necesito' : 'ir', v: d.ocup > 1.5 ? 'pista' : 'slots', t: d.ocup > 1.5 ? 'Ver la pista' : 'Ver slots' });
      const flojo = d.puestos.filter(p => R.pu[p.id] != null || !R.semanas || A.objs.some(m => m.id === p.id && s.t - (m.de || 0) > 5 * SEM)).map(p => ({ p, u: R.pu[p.id] || 0 })).sort((a, b) => a.u - b.u)[0], O = ocio(s); if (flojo && flojo.u < .3 && O && es < 15 && s.sat > 48) { const x = precios(s, O.hora, O.modelo).find(q => q.mejor); L.push({ tono: 'bien', texto: `El puesto ${d.puestos.indexOf(flojo.p) + 1} solo se usa el ${Math.round(flojo.u * 100)} % del día. Vender un slot a las ${String(Math.floor(O.hora / 60)).padStart(2, '0')}:${String(O.hora % 60).padStart(2, '0')} dejaría unos ${eur(x.ingreso / Math.max(.01, x.vende))} por semana.`, a: 'preparasub', v: O.hora + '-' + O.modelo, t: 'Preparar subasta' }); }
      if (R.lle > 300 && !d.L('paso').length) L.push({ tono: '', texto: 'Quien llega no tiene un paso propio para salir de la zona de embarque. Con uno sale ordenado y más contento.', a: 'necesito', v: 'paso', t: 'Añadir paso de salida' });
      if (R.sal > 1500 && es < 15 && !d.duty.size && s.caja > 6e5) L.push({ tono: '', texto: 'Una zona duty free entre el control y las puertas vende a quien tiene que cruzarla. Está en Construir, Tiendas y locales.', a: 'necesito', v: 'tienda', t: 'Ver Negocio' });
      if (R.sal > 200 && es < 15 && R.com / R.sal < 3) L.push({ tono: '', texto: `Cada viajero que embarca gasta ${(R.com / R.sal).toFixed(2).replace('.', ',')} € en tus tiendas. Con más oferta en la zona de embarque puede superar los 4 €.`, a: 'necesito', v: d.L('tienda').length ? 'cafeteria' : 'tienda', t: d.L('tienda').length ? 'Añadir cafetería' : 'Añadir tienda' });
      const v = slots(s) && A.contratos.find(retirable); if (v) L.push({ tono: 'mal', texto: `${v.aer} solo ha usado el ${Math.round(uso(v) * 100)} % de sus días. Puedes retirarle el slot y cobrar ${eur(multa(v))}.`, a: 'ir', v: 'slots', t: 'Ver slots' }); return L.slice(0, 4);
    }
    function valido(o) { return !!o && VENTAS.includes(o.venta) && ['visitas', 'propios'].includes(o.prio) && Array.isArray(o.sub) && o.sub.length <= MAX_SUB && o.sub.every(q => [q.id, q.hora, q.min, q.fin].every(Number.isFinite) && TAR[q.modelo] && (q.of === null || (Array.isArray(q.of) && Number.isFinite(q.hasta) && q.of.every(x => [x.tarifa, x.porPax, x.fia].every(Number.isFinite) && (!x.rival || D.DESTINOS[x.dest]))))); }
    return { ocupadas, tramos, nuevo, operan, choca, separa, porHora, pasos, cap, franja, franjas, hueco, referencia, pujas, ingreso, expectativa, precios, horas, horasBuenas, modelos, subastar, coordina, slots, lento, maxSub, cancelar, aceptar, diario, uso, retirable, multa, retirar, ajustar, repartir, movimiento, mira, poda, resumen, lectura, valido };
  }
  // Las de cias.js no van a las subastas: solo cuentan para saber cuántos días cumplen
  const TODAS = Object.assign({}, CUMPLE); for (const a in CASAS.CIAS) TODAS[a] = CASAS.CIAS[a].tipo === 'barato' ? .86 : .97;
  const E = { F0, NF, MEDIA, CUMPLE, TODAS, DOS, TRES, HORAS3, RESERVA, USO, DURA, VENTAS, vacio, crear };
  raiz.Operaciones = E; if (typeof module !== 'undefined') module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);
