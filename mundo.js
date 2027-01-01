// El mundo exterior: compañías rivales y crisis. No conoce la pantalla.
// Usa su propio azar (s.mundo.rng) para no alterar el de los vuelos.
(function (raiz) {
  const DIA = 1440, SEM = 7 * DIA, CAMPANA = 30000, PESO = .5;
  const cl = (x, a, b) => Math.max(a, Math.min(b, x));
  const RIVALES = {
    chispa: { nombre: 'Chispa', tipo: 'Bajo coste', modelo: 'A320', color: '#d9650f', k: .8, tope: 3, max: 10, suelo: .6, techo: 1.15, empieza: 6, cada: 3, aguanta: 5, lema: 'Busca tus rutas más rentables y entra con precios muy bajos. Si pierde dinero, se marcha pronto.' },
    granvia: { nombre: 'Granvía', tipo: 'Tradicional', modelo: 'E190', color: '#2b5fa8', k: .95, tope: 4, max: 8, suelo: .8, techo: 1.6, empieza: 3, cada: 6, aguanta: 12, lema: 'Crece despacio y cobra más. Si entras en sus rutas, baja precios y añade vuelos antes de rendirse.' }
  };
  const TITULOS = { temporal: 'Temporal en el Cantábrico', averia: 'Avión averiado', huelga: 'Amenaza de huelga', combustible: 'Se dispara el combustible', saturacion: 'La terminal no da abasto', guerra: 'Guerra de precios' };

  function crear(D, P, H) { // H: funciones del motor
    const mal = msg => ({ ok: false, msg }), eur = n => Math.round(n).toLocaleString('es-ES', { useGrouping: 'always' }) + ' €';
    const nom = d => D.DESTINOS[d].nombre, W = s => s.mundo;
    function azar(s) { const m = s.mundo; m.rng = (m.rng + 0x6D2B79F5) | 0; let t = Math.imul(m.rng ^ m.rng >>> 15, 1 | m.rng); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
    const ruta = (precio, frec, t) => ({ precio, frec, desde: t, mal: 0, pax: 0, margen: 0, guerra: 0 });
    function nuevo(s) {
      const r = d => H.precioRef(d), m = s.mundo = { rng: (s.rng ^ 0x51ab37) | 0, desde: s.t, prox: 0, crisis: null, ultima: '', efectos: [], hechos: [], rivales: {} };
      for (const k in RIVALES) m.rivales[k] = { caja: 4000000, rep: k === 'granvia' ? 62 : 48, res: 0, prox: Math.floor(s.t / SEM) + Math.max(2, RIVALES[k].empieza - 2 * D.BASE.tope), rutas: {} };
      const [g1, g2] = D.BASE.granvia || ['BRU', 'LIS']; if (g1) m.rivales.granvia.rutas[g1] = ruta(Math.round(r(g1) * 1.15), 5, s.t); if (g2) m.rivales.granvia.rutas[g2] = ruta(Math.round(r(g2) * 1.1), 4, s.t);
      siguiente(s, 5);
    }
    // Las crisis llegan a las 17:00, con días o semanas de separación
    function siguiente(s, sem) { W(s).prox = (Math.floor(s.t / DIA) + Math.round(sem * 7 + azar(s) * 14)) * DIA + 1020; }

    const titulo = t => t === 'temporal' ? D.BASE.temporal : TITULOS[t];
    // ---------- Competencia ----------
    const enCasa = (s, k, d) => s.apt.contratos.some(c => c.rival === k && c.dest === d);
    const tiron = (p, ref, rep) => Math.min(2.5, Math.pow(p / ref, -1.7)) * (.75 + rep / 200);
    // Fuerza con la que un rival atrae a viajeros de la base en una ruta
    const fuerza = (s, k, d, r) => r.frec / 7 * .85 * tiron(r.precio, H.precioRef(d), W(s).rivales[k].rep) * (enCasa(s, k, d) ? 1 : D.BASE.vecino.atrae);
    function presion(s, d) { let n = 0; if (s.mundo) for (const k in RIVALES) { const r = W(s).rivales[k].rutas[d]; if (r) n += fuerza(s, k, d, r); } return n * PESO; }
    const promo = (s, d) => !!(s.rutas[d] && s.rutas[d].promo > s.t);
    const mia = (s, d, precio) => tiron(precio, H.precioRef(d), s.rep) * (promo(s, d) ? 1.35 : 1);
    function sumaMia(s, d) { return H.vuelosRuta(s, d).reduce((n, v) => n + H.atractivo(v.dep, D.DESTINOS[d].neg), 0) / 7; }
    // Parte del mercado de cada compañía entre quienes salen de la base
    function reparto(s, d) {
      const L = []; if (s.rutas[d]) L.push({ id: 'tu', precio: s.rutas[d].precio, frec: H.vuelosRuta(s, d).length, n: sumaMia(s, d) * mia(s, d, s.rutas[d].precio) });
      for (const k in RIVALES) { const r = W(s).rivales[k].rutas[d]; if (r) L.push({ id: k, precio: r.precio, frec: r.frec, casa: enCasa(s, k, d), n: PESO * fuerza(s, k, d, r) }); }
      const t = L.reduce((n, x) => n + x.n, 0); L.forEach(x => x.cuota = t ? x.n / t : 0); return L;
    }
    function cuota(s) { let a = 0, b = 0; for (const d in s.rutas) { const x = reparto(s, d).find(q => q.id === 'tu'); if (!x.frec) continue; b += D.DESTINOS[d].demanda; a += D.DESTINOS[d].demanda * x.cuota; } return b ? a / b : 0; }
    // Cuenta semanal de un rival en una ruta, con los mismos costes que el jugador
    function cuenta(s, k, d, r) {
      const R = RIVALES[k], X = D.DESTINOS[d], M = D.MODELOS[R.modelo], ref = H.precioRef(d), casa = enCasa(s, k, d), fr = r.frec / 7 * .85, yo = fr * tiron(r.precio, ref, W(s).rivales[k].rep);
      let otros = sumaMia(s, d) * (s.rutas[d] ? mia(s, d, s.rutas[d].precio) : 0) * (casa ? 1 : D.BASE.vecino.atrae); for (const q in RIVALES) if (q !== k) { const z = W(s).rivales[q].rutas[d]; if (z) otros += fuerza(s, q, d, z); }
      const gente = X.demanda * (casa ? 1.1 : .85) * D.TEMPORADA[X.est][H.mes(s.t)] * tiron(r.precio, ref, W(s).rivales[k].rep) * (1 - Math.exp(-1.15 * fr)) * yo / (yo + PESO * otros);
      const pax = Math.min(r.frec * 2 * M.plazas * .95, gente * 14), c = H.costeVuelo(s, R.modelo, d, pax / (2 * r.frec), 1).total * 2 * r.frec * R.k, alq = M.alquiler * r.frec * H.rotacion(R.modelo, d) / 5400;
      return { pax: Math.round(pax), margen: pax * (r.precio + H.EXTRA) - c - alq };
    }
    // Mejor precio para el rival; el barato procura quedar por debajo del jugador
    function ajusta(s, k, d, r) {
      const R = RIVALES[k], ref = H.precioRef(d), tuyo = s.rutas[d] && H.parte(s, k) < 51 && H.vuelosRuta(s, d).length ? s.rutas[d].precio : 0; let b = null;
      for (let f = R.suelo; f <= R.techo + .001; f += .05) { let p = Math.round(ref * f); if (k === 'chispa' && tuyo && p > tuyo * .92 && f > R.suelo + .001) break; const x = cuenta(s, k, d, Object.assign({}, r, { precio: p })); if (!b || x.margen > b.margen) b = { precio: p, margen: x.margen }; }
      return b;
    }
    function semana(s) {
      const m = W(s), sem = Math.floor(s.t / SEM), aviso = H.aviso; m.efectos = m.efectos.filter(e => e.hasta > s.t);
      for (const k in RIVALES) {
        if (m.rivales[k].fus) continue; const R = RIVALES[k], v = m.rivales[k], mio = H.parte(s, k) >= 51; v.res = Object.keys(v.rutas).length ? -9000 : 0;
        for (const d in v.rutas) { const r = v.rutas[d], x = cuenta(s, k, d, r); r.pax = x.pax; r.margen = x.margen; v.res += x.margen; r.mal = x.margen < 0 ? r.mal + 1 : 0; }
        v.caja += v.res; v.rep = cl(v.rep + (azar(s) - .5) * 2, k === 'granvia' ? 52 : 38, k === 'granvia' ? 75 : 60);
        for (const d in v.rutas) {
          const r = v.rutas[d], tuya = s.rutas[d] && H.vuelosRuta(s, d).length;
          if (r.guerra) { if (s.t < r.guerra) continue; r.guerra = 0; if (tuya) aviso(s, `${R.nombre} pone fin a la guerra de precios en ${nom(d)}.`, 'bien'); }
          if (r.mal >= R.aguanta && s.t - r.desde > 5 * SEM) { deja(s, k, d); aviso(s, `${R.nombre} pierde dinero en ${nom(d)} y abandona la ruta.`, tuya ? 'bien' : 'info'); continue; }
          const b = ajusta(s, k, d, r); r.precio = Math.round(r.precio + cl(b.precio - r.precio, -.12 * r.precio, .08 * r.precio));
          const hoy = cuenta(s, k, d, r).margen, mas = cuenta(s, k, d, Object.assign({}, r, { frec: r.frec + 1 })).margen, menos = r.frec > 2 ? cuenta(s, k, d, Object.assign({}, r, { frec: r.frec - 1 })).margen : -1e9, min = enCasa(s, k, d) ? 7 : 2;
          if (r.frec < R.max && (mas > hoy + 1500 || (k === 'granvia' && tuya && mas > 0 && azar(s) < .15))) r.frec++; else if (menos > hoy + 1500 && r.frec > min) r.frec--;
        }
        if (sem < v.prox || Object.keys(v.rutas).length >= R.tope + D.BASE.tope || v.caja < 500000) continue; v.prox = sem + R.cada + Math.floor(azar(s) * R.cada);
        let b = null; const u = s.historial[s.historial.length - 1];
        for (const d in D.DESTINOS) { if (!H.puede(R.modelo, d) || (d === D.BASE.vecino.cod && !mio) || Object.values(m.rivales).some(q => q.rutas[d]) || (k === 'granvia' && s.rutas[d] && s.cia.ali && s.cia.ali.id === 'meridiano') || (mio && s.rutas[d])) continue; // no se pisan entre ellos
          const r = ruta(H.precioRef(d), k === 'chispa' ? 4 : 3, s.t), a = ajusta(s, k, d, r), z = u && u.rutas[d], nota = a.margen * (.7 + .6 * azar(s)) + (k === 'chispa' && z && z.neto > 0 ? 9000 + z.neto * .5 : 0); if (a.margen > 1000 && (!b || nota > b.nota)) { r.precio = a.precio; b = { d, r, nota }; } }
        if (b) { v.rutas[b.d] = b.r; const tuya = s.rutas[b.d] && H.vuelosRuta(s, b.d).length; aviso(s, `${R.nombre} empieza a volar de ${D.BASE.vecino.nombre} a ${nom(b.d)} por ${b.r.precio} €.${tuya ? ' Competirá contigo: revisa tu precio en esa ruta.' : ''}`, tuya ? 'mal' : 'info', !!tuya); }
      }
      return cuota(s);
    }
    function deja(s, k, d) { delete W(s).rivales[k].rutas[d]; for (const c of s.apt.contratos.slice()) if (c.rival === k && c.dest === d) P.romper(s, c.id); s.apt.ofertas = s.apt.ofertas.filter(c => !(c.rival === k && c.dest === d)); }
    // Deja de existir por su cuenta: ahora es parte de tu compañía
    function retira(s, k) { const v = W(s).rivales[k]; for (const d of Object.keys(v.rutas)) deja(s, k, d); for (const c of s.apt.contratos.slice()) if (c.rival === k) P.romper(s, c.id); s.apt.ofertas = s.apt.ofertas.filter(c => c.rival !== k); if (s.ops) for (const q of s.ops.sub) if (q.of) q.of = q.of.filter(c => c.rival !== k); v.rutas = {}; v.res = 0; v.fus = s.t; }
    // Un rival pide puesto en tu aeropuerto: paga bien, pero gana fuerza en esa ruta
    function ofertas(s) {
      if (s.t < 3 * SEM) return; for (const k in RIVALES) {
        const L = Object.keys(W(s).rivales[k].rutas).filter(d => !enCasa(s, k, d)); if (!L.length || azar(s) > .6) continue; const R = RIVALES[k], comp = L.filter(d => s.rutas[d]), d = (comp.length && azar(s) < .7 ? comp : L)[Math.floor(azar(s) * (comp.length ? comp.length : L.length))] || L[0], A = s.apt;
        A.ofertas.unshift({ id: A.nid++, aer: R.nombre, rival: k, dest: d, ciudad: nom(d), modelo: R.modelo, hora: 480 + Math.floor(azar(s) * 25) * 30, tarifa: R.modelo === 'A320' ? 2300 : 1500, porPax: 3.4, semanas: 12, ...(s.eco && s.eco.v === 2 ? { dias: [0, 2, 4] } : {}) });
      }
    }
    // Un rival puede pujar por un slot subastado
    function puja(s, az) { if (az() > .4) return null; const L = []; for (const k in RIVALES) for (const d in W(s).rivales[k].rutas) if (!enCasa(s, k, d)) L.push([k, d]); if (!L.length) return null; const [k, d] = L[Math.floor(az() * L.length)], R = RIVALES[k]; return { aer: R.nombre, rival: k, dest: d, ciudad: nom(d), modelo: R.modelo, tarifa: R.modelo === 'A320' ? 1900 : 1200, porPax: 3.4 }; }
    function firmar(s, id) {
      // Entre la propuesta y la firma, otro vuelo puede haberse quedado con esa hora de pista
      if (s.eco && s.eco.v === 2) { const q = s.apt.ofertas.find(z => z.id === id); if (q && !H.ops().hueco(s, q.hora, q.modelo, null, q.dias).pista) { const h = H.con().horaLibre(s, q.modelo, q.hora, 120, q.dias); if (!h) return { ok: false, msg: 'A esa hora la pista ya está ocupada, y no queda otra libre en dos horas. Mueve otro vuelo o mejora la pista.' }; H.aviso(s, `${q.aer} volará a las ${Math.floor(h / 60)}:${String(h % 60).padStart(2, '0')}: a la hora que pedía, la pista ya está ocupada.`, 'info'); q.hora = h; } }
      const q = s.apt.ofertas.find(z => z.id === id), r = P.firmar(s, id); if (r.ok) H.con().nace(s, q); if (r.ok && q.rival) { const v = W(s).rivales[q.rival].rutas; if (!v[q.dest]) v[q.dest] = ruta(H.precioRef(q.dest), P.nd(q), s.t); v[q.dest].frec = Math.max(P.nd(q), v[q.dest].frec); }
      return r;
    }
    function promocionar(s, d) {
      const r = s.rutas[d]; if (!r) return mal('Abre antes la ruta.'); if (promo(s, d)) return mal('Ya hay una campaña en marcha.'); if (s.caja < CAMPANA) return mal('No tienes dinero suficiente.');
      s.caja -= CAMPANA; s.semana.mkt += CAMPANA; r.promo = s.t + 4 * SEM; return { ok: true };
    }

    // ---------- Efectos en marcha ----------
    const efecto = (s, tipo) => s.mundo && s.mundo.efectos.find(e => e.tipo === tipo && s.t >= e.desde && s.t < e.hasta) || null;
    const fuel = s => { const e = efecto(s, 'combustible'); return e ? e.k : 1; };
    const temporal = s => { const e = efecto(s, 'temporal'); return e ? e.k : 0; };
    // ¿Este vuelo no puede salir? Devuelve lo que cuesta en reputación, o null
    function cancela(s, a, dep) { if (a.parado > dep) return .25; if (s.mundo) for (const e of s.mundo.efectos) if (e.tipo === 'temporal' && e.cierra && dep >= e.desde && dep < e.hasta) return 0; return null; }

    // ---------- Crisis ----------
    function lanzar(s) {
      const m = W(s), u = s.historial[s.historial.length - 1], L = [], mete = (tipo, peso, d) => { if (tipo !== m.ultima && peso > 0) L.push({ tipo, peso, d }); }, sem = Math.floor((s.t - m.desde) / SEM), mes = (H.mes(s.t) + (D.BASE.libre && D.BASE.lat < 0 ? 6 : 0)) % 12, C = P.calc(s.apt);
      const vuela = s.aviones.filter(a => a.entrega <= s.t && a.plan.length && !(a.parado > s.t));
      if (vuela.length) {
        const hoy = Math.floor(s.t / DIA), dia = (hoy + 1) % 7, n = s.aviones.reduce((k, a) => k + a.plan.filter(p => p.dia === dia).length, 0); if (n) mete('temporal', mes < 4 || mes > 8 ? 3 : 1, { n, sur: D.BASE.id === 'SDR' && (mes > 8 || mes < 2), desde: (hoy + 1) * DIA + 240, hasta: (hoy + 2) * DIA, coste: 14000 + 3000 * n });
        const a = vuela[Math.floor(azar(s) * vuela.length)], M = D.MODELOS[a.modelo]; mete('averia', 2 - .6 * C.hangar, { av: a.id, urg: Math.round((22000 + M.alquiler * .6) * (1 - .25 * C.hangar) / 1000) * 1000, sus: Math.round(M.alquiler * 1.5 / 1000) * 1000, dias: 6 - C.hangar * 2 });
        if (u && u.comb > 0 && !efecto(s, 'combustible')) mete('combustible', 1.3, { k: 1.35, sem: 4 + Math.floor(azar(s) * 8), coste: Math.round(u.comb * .35 * 6.5 / 1000) * 1000 });
        if (sem >= 8) { const p = P.sueldos(s.apt); mete('huelga', 1.5, { prima: Math.round(p * 1.6 / 1000) * 1000, sube: Math.round(p * .1) }); }
        if (u && (u.noEmb > 15 || u.colas.control[0] && u.colas.control[1] / u.colas.control[0] > 7)) mete('saturacion', 4, { n: u.noEmb, ref: 24000, comp: 35000 });
        let g = null; for (const k in RIVALES) for (const d in m.rivales[k].rutas) if (H.parte(s, k) < 25 && s.rutas[d] && H.vuelosRuta(s, d).length && !m.rivales[k].rutas[d].guerra && (!g || D.DESTINOS[d].demanda > D.DESTINOS[g.d].demanda)) g = { k, d }; if (g) mete('guerra', 2, Object.assign(g, { precio: Math.round(Math.min(m.rivales[g.k].rutas[g.d].precio, s.rutas[g.d].precio) * .75) }));
      }
      if (!L.length) { siguiente(s, 1); return; }
      let x = azar(s) * L.reduce((n, q) => n + q.peso, 0), c = L[L.length - 1]; for (const q of L) { x -= q.peso; if (x <= 0) { c = q; break; } }
      empezar(s, c.tipo, c.d);
    }
    function empezar(s, tipo, d) {
      const m = W(s); m.ultima = tipo; m.crisis = { tipo, t: s.t, lim: s.t + 120, d }; if (tipo === 'guerra') { const r = m.rivales[d.k].rutas[d.d]; r.precio = d.precio; r.guerra = s.t + 4 * SEM; } if (tipo === 'combustible') m.efectos.push({ tipo, desde: s.t, hasta: s.t + d.sem * SEM, k: d.k });
      siguiente(s, 5); H.aviso(s, titulo(tipo) + '.', 'mal', true);
    }
    // Texto y salidas de la crisis abierta. La última opción nunca cuesta dinero: se aplica si no hay respuesta
    function crisis(s) {
      const c = s.mundo && s.mundo.crisis; if (!c) return null; const d = c.d, O = [], op = (id, titulo, detalle, coste = 0) => O.push({ id, titulo, detalle, coste, puede: !coste || s.caja >= coste }); let texto = '';
      if (c.tipo === 'temporal') {
        texto = `${d.sur ? 'Se esperan rachas de viento sur de más de 100 km/h' : 'Se espera un temporal con lluvia y rachas muy fuertes'} mañana durante todo el día. Tienes ${d.n} ${d.n === 1 ? 'vuelo programado' : 'vuelos programados'}.`;
        op('refuerzo', 'Reforzar la operación', 'Equipos extra y rutas alternativas. Habrá la mitad de retrasos.', d.coste); op('cierra', 'Cancelar los vuelos de mañana', `Pierdes los ingresos del día y pagas unos ${eur(900 * d.n)} en cambios, pero nadie te culpará.`); op('nada', 'Volar con normalidad', 'No cuesta nada ahora. Espera muchos retrasos, que dañan tu reputación.');
      } else if (c.tipo === 'averia') {
        const a = H.avion(s, d.av), r = a && reserva(s, a); texto = a ? `${a.nombre}, tu ${D.MODELOS[a.modelo].nombre}, tiene un fallo en un motor. Tiene ${a.plan.length} vuelos por semana.` : 'El avión averiado ya no está en tu flota.';
        if (a) { if (r) op('reserva', `Usar ${r.nombre}`, 'Tienes un avión libre: hará los mismos vuelos mientras tanto.'); op('urgente', 'Reparación urgente', 'El avión vuelve a volar pasado mañana.', d.urg); op('sustituto', 'Contratar un avión de sustitución', 'No se cancela ningún vuelo.', d.sus); }
        op('espera', a ? 'Esperar la reparación en garantía' : 'Entendido', a ? `Gratis, pero el avión no volará en ${d.dias} días y se cancelarán sus vuelos.` : '');
      } else if (c.tipo === 'huelga') {
        texto = 'La plantilla del aeropuerto pide mejores sueldos y convoca paros a partir de mañana.';
        op('prima', 'Ofrecer un pago único', 'Seis de cada diez veces basta. Si lo rechazan, habrá dos días de paros.', d.prima); op('sube', 'Subir los sueldos un 10 %', `Se acaba el conflicto. Cuesta ${eur(d.sube)} más cada semana, para siempre.`); op('nada', 'No ceder', 'Cuatro días de paros: colas y preparación de aviones mucho más lentas.');
      } else if (c.tipo === 'combustible') {
        texto = 'El precio del combustible sube un 35 %. Nadie sabe cuánto durará: entre 4 y 11 semanas. También afecta a tus rivales.';
        op('seguro', 'Fijar el precio antiguo', 'Pagas ahora y el combustible te cuesta lo de siempre hasta que baje. Compensa si la subida es larga.', d.coste); op('recargo', 'Subir 5 € todos los billetes', 'Compensa parte del gasto, pero perderás algunos viajeros. Podrás cambiarlo ruta a ruta.'); op('nada', 'Aguantar', 'Pagas el combustible más caro y mantienes tus precios.');
      } else if (c.tipo === 'saturacion') {
        texto = d.n ? `La semana pasada ${d.n} viajeros perdieron el vuelo por las colas, y sus quejas salen en la prensa.` : 'Las colas en el control de seguridad salen en la prensa.';
        op('personal', 'Contratar refuerzos dos semanas', 'Facturación y seguridad irán un 60 % más rápido mientras amplías la terminal.', d.ref); op('compensa', 'Compensar a los afectados', 'Mejora tu reputación, pero las colas seguirán ahí.', d.comp); op('nada', 'No hacer nada', 'Pierdes reputación.');
      } else {
        const R = RIVALES[d.k], p = Math.round(d.precio * 1.04); texto = `${R.nombre} baja su billete a ${nom(d.d)} hasta ${d.precio} € durante unas cuatro semanas. Tú cobras ${s.rutas[d.d] ? s.rutas[d.d].precio : 0} €.`;
        if (s.rutas[d.d]) { op('campana', 'Lanzar una campaña', 'Cuatro semanas de publicidad en esa ruta para retener viajeros sin bajar el precio.', CAMPANA); op('iguala', `Bajar tu precio a ${p} €`, 'Conservas viajeros, pero ganas menos con cada uno.'); } op('nada', 'Mantener tu precio', 'Perderás viajeros hasta que el rival se canse.');
      }
      return { tipo: c.tipo, titulo: titulo(c.tipo), texto, opciones: O };
    }
    function reserva(s, a) { return s.aviones.find(b => b !== a && b.entrega <= s.t && !b.plan.length && !b.vuelo && !(b.parado > s.t) && b.modelo === a.modelo) || null; }
    function decidir(s, id) {
      const m = W(s), c = m.crisis, q = crisis(s); if (!q) return mal('No hay ninguna crisis abierta.'); const o = q.opciones.find(x => x.id === id); if (!o) return mal('Opción no válida.'); if (!o.puede) return mal('No tienes dinero suficiente.');
      const d = c.d, w = s.semana, manana = (Math.floor(s.t / DIA) + 1) * DIA; let res = ''; if(o.coste)s.gastosBN=[...(s.gastosBN||[]),{t:s.t,texto:'Crisis · '+o.titulo,valor:o.coste}].sort((a,b)=>b.valor-a.valor).slice(0,8);
      s.caja -= o.coste; w.cris += o.coste; m.crisis = null;
      if (c.tipo === 'temporal') { m.efectos.push({ tipo: 'temporal', desde: d.desde, hasta: d.hasta, k: id === 'refuerzo' ? .3 : 1, cierra: id === 'cierra' ? 1 : 0 }); res = id === 'cierra' ? 'Mañana no volará ninguno de tus aviones.' : id === 'refuerzo' ? 'Los equipos extra llegan esta noche.' : 'Volarás con el temporal encima.'; }
      else if (c.tipo === 'averia') {
        const a = H.avion(s, d.av); if (a) { if (id === 'reserva') { const b = reserva(s, a); b.plan = a.plan; a.plan = []; a.parado = s.t + d.dias * DIA; res = `${b.nombre} hará los vuelos de ${a.nombre}.`; } else if (id === 'urgente') { a.parado = manana + DIA; res = `${a.nombre} volverá a volar pasado mañana.`; } else if (id === 'espera') { a.parado = s.t + d.dias * DIA; res = `${a.nombre} estará parado ${d.dias} días.`; } else res = 'El avión de sustitución hará todos los vuelos.'; }
      }
      else if (c.tipo === 'huelga') { const paro = dias => { s.apt.huelga = [manana, manana + dias * DIA]; m.efectos.push({ tipo: 'huelga', desde: manana, hasta: manana + dias * DIA }); }; if (id === 'sube') { s.apt.salario = (s.apt.salario || 1) * 1.1; res = 'Acuerdo firmado: se suspenden los paros.'; } else if (id === 'prima') { if (azar(s) < .6) res = 'La plantilla acepta el pago y suspende los paros.'; else { paro(2); res = 'La plantilla rechaza el pago: habrá dos días de paros.'; } } else { paro(4); res = 'Empiezan cuatro días de paros.'; } }
      else if (c.tipo === 'combustible') { if (id === 'seguro') { const e = m.efectos.find(x => x.tipo === 'combustible'); if (e) e.k = 1; res = 'Mantienes el precio antiguo del combustible.'; } else if (id === 'recargo') { for (const k in s.rutas) s.rutas[k].precio += 5; res = 'Todos tus billetes suben 5 €.'; } else res = 'Pagarás el combustible más caro hasta que baje.'; }
      else if (c.tipo === 'saturacion') { if (id === 'personal') { s.apt.apoyo = s.t + 2 * SEM; res = 'Los refuerzos trabajan ya en la terminal.'; } else if (id === 'compensa') { s.rep = Math.min(98, s.rep + 3); res = 'Los viajeros agradecen la compensación.'; } else { s.rep = Math.max(5, s.rep - 5); res = 'Tu reputación se resiente.'; } }
      else if (id === 'campana') { s.rutas[d.d].promo = s.t + 4 * SEM; res = `La campaña de ${nom(d.d)} ya está en marcha.`; } else if (id === 'iguala') { s.rutas[d.d].precio = Math.round(d.precio * 1.04); res = `Tu billete a ${nom(d.d)} cuesta ahora ${s.rutas[d.d].precio} €.`; } else res = 'Mantienes tu precio.';
      m.hechos.unshift({ t: s.t, tipo: c.tipo, opcion: o.titulo, coste: o.coste, res }); if (m.hechos.length > 12) m.hechos.length = 12; H.aviso(s, res || q.titulo, 'info'); return { ok: true, res };
    }
    function tick(s) { const m = s.mundo; if (m.crisis) { if (s.t >= m.crisis.lim) { const O = crisis(s).opciones; decidir(s, O[O.length - 1].id); } } else if (s.ron ? s.t % SEM === 0 && s.t + SEM / 2 >= m.prox : s.t >= m.prox) lanzar(s); } // por rondas, solo al empezar una semana
    function valido(m) {
      const f = Number.isFinite; return !!m && [m.rng, m.prox, m.desde].every(f) && Array.isArray(m.efectos) && m.efectos.every(e => f(e.desde) && f(e.hasta)) && Array.isArray(m.hechos) && !!m.rivales && Object.keys(RIVALES).every(k => { const r = m.rivales[k]; return r && [r.caja, r.rep, r.prox, r.res].every(f) && r.rutas && Object.keys(r.rutas).every(d => D.DESTINOS[d] && [r.rutas[d].precio, r.rutas[d].frec, r.rutas[d].desde].every(f)); }) && (!m.crisis || (!!TITULOS[m.crisis.tipo] && !!m.crisis.d && (m.crisis.tipo !== 'guerra' || (RIVALES[m.crisis.d.k] && D.DESTINOS[m.crisis.d.d]))));
    }
    return { titulo, nuevo, retira, presion, mia, promo, reparto, cuota, cuenta, semana, ofertas, puja, firmar, promocionar, efecto, fuel, temporal, cancela, crisis, decidir, empezar, tick, valido, enCasa };
  }
  const E = { RIVALES, TITULOS, CAMPANA, crear };
  raiz.Mundo = E; if (typeof module !== 'undefined') module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);
