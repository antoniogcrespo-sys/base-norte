// Comodidad: cada sitio donde se espera tiene su nota, según lo que hay cerca, y esa nota cambia el ánimo de quien está allí.
// Un viajero contento gasta más y habla bien del aeropuerto. No sabe nada de la pantalla.
(function (raiz) {
  const cl = (n, a, b) => Math.max(a, Math.min(b, n));
  // Lo que puntúa en cada clase de sitio. La suma siempre es 100
  const PESOS = { puerta: { sentarse: 30, aseos: 15, comer: 15, agradable: 20, servicios: 15, orientarse: 5 }, hall: { sentarse: 20, aseos: 20, comer: 15, agradable: 30, servicios: 0, orientarse: 15 }, cinta: { sentarse: 25, aseos: 30, comer: 10, agradable: 25, servicios: 0, orientarse: 10 } };
  const PARTES = { sentarse: 'Asientos', aseos: 'Aseos', comer: 'Comer y beber', agradable: 'Plantas y arte', servicios: 'Servicios', orientarse: 'Información' };
  const FALTA = { sentarse: 'faltan asientos', aseos: 'los aseos quedan lejos', comer: 'no hay dónde comer ni beber cerca', agradable: 'es un sitio soso', servicios: 'hay pocos servicios', orientarse: 'no hay pantalla de vuelos' };
  const SERVICIOS = ['tienda', 'libre', 'prensa', 'farmacia', 'cambio', 'infantil', 'calma', 'aseoada', 'sala', 'capsulas', 'mesas'], BONITO = { planta: 1, escultura: 4, patio: 9 };
  const RADIO = { cerca: 12, medio: 18 }, NORMAL = 34; // con esta nota, el sitio ni suma ni resta
  // Cuánto cambia el ánimo una espera larga: de -6 a +14 en la puerta; la mitad o menos en los demás sitios
  const puntos = (n, clase) => clase === 'puerta' ? cl((n - NORMAL) * (n > NORMAL ? .215 : .18), -6, 14) : cl((n - NORMAL) * (n > NORMAL ? .075 : .06), -2, 5);
  const gasta = h => cl(1 + (h - 66) / 160, .8, 1.22); // lo que compra cada uno, según su ánimo

  function crear(D, P, H) {
    const on = s => !s.desafio, centro = m => { const q = P.medidas(m); return [m.x + q.w / 2, m.y + q.h / 2]; };
    let ult = null;
    // Los sitios de espera con su nota. Se rehace solo al construir algo
    function sitios(A) {
      const d = P.calc(A); if (ult && ult.d === d) return ult.L; const suelo = m => d.suelo[P.ix(m.x, m.y, m.n || 0)], ed = m => d.edif[P.ix(m.x, m.y, m.n || 0)] || 0, L = [], puestos = new Map();
      for (const p of d.puestos) if (p.puerta) puestos.set(p.puerta, Math.max(puestos.get(p.puerta) || 0, p.tam));
      const nuevo = (id, clase, ms, nec) => { const c = ms.map(centro); L.push({ id, clase, n: ms[0].n || 0, ed: ed(ms[0]), zona: suelo(ms[0]), C: c, nec, x: c.reduce((k, q) => k + q[0], 0) / c.length, y: c.reduce((k, q) => k + q[1], 0) / c.length }); };
      d.L('puerta').forEach((m, i) => nuevo(m.id, 'puerta', [m], [6, 12, 24, 36][puestos.get(m.id) || 0])); L.forEach((z, i) => z.num = i + 1);
      const E = d.L('entrada').filter(m => !(m.n || 0)); if (E.length) nuevo(0, 'hall', E, 12); const B = d.L('cinta'); if (B.length) { const n = B[0].n || 0; nuevo(-1, 'cinta', B.filter(m => (m.n || 0) === n), 9); }
      const dist = (z, x, y) => { let b = 1e9; for (const c of z.C) b = Math.min(b, Math.hypot(c[0] - x, c[1] - y)); return b; }, vale = (z, m) => (m.n || 0) === z.n && ed(m) === z.ed && (z.clase !== 'puerta' || suelo(m) === 2);
      for (const z of L) z.de = z.nota = 0, z.sillas = 0, z.p = {};
      // Cada asiento se reparte entre los sitios que lo tienen cerca
      for (const m of d.L('asientos').concat(d.L('mesas'))) { const [x, y] = centro(m), q = P.medidas(m), plazas = m.tipo === 'mesas' ? 6 : Math.max(3, q.w * q.h), V = L.filter(z => vale(z, m) && dist(z, x, y) <= RADIO.cerca), t = V.reduce((k, z) => k + z.nec, 0); for (const z of V) z.sillas += plazas * z.nec / t; }
      for (const z of L) {
        const W = PESOS[z.clase], cerca = (k, r) => { let b = 1e9; for (const m of d.L(k)) if (vale(z, m)) { const [x, y] = centro(m); b = Math.min(b, dist(z, x, y)); } return b <= r ? 1 : b <= r * 1.8 ? .5 : 0; }, max = (...v) => Math.max(...v);
        z.p.sentarse = Math.min(1, z.sillas / z.nec); z.p.aseos = max(cerca('aseos', RADIO.medio), .6 * cerca('aseoada', RADIO.medio)); z.p.comer = max(cerca('cafeteria', RADIO.medio), cerca('restaurante', RADIO.medio), .55 * cerca('maquina', RADIO.cerca)); z.p.orientarse = max(cerca('panel', RADIO.medio), cerca('info', RADIO.medio));
        let b = 0; for (const k in BONITO) for (const m of d.L(k)) if (vale(z, m)) { const [x, y] = centro(m); if (dist(z, x, y) <= RADIO.cerca) b += BONITO[k]; }
        const ac = A.acab && A.acab[z.n]; if (ac) { let t = 0, pinta = 0; for (const c of z.C) for (let y = Math.floor(c[1]) - 5; y <= c[1] + 5; y++) for (let x = Math.floor(c[0]) - 5; x <= c[0] + 5; x++) if (P.hay(x, y)) { const i = P.ix(x, y, z.n); if (d.suelo[i]) { t++; if (ac[P.ix(x, y)] > 0) pinta++; } } if (t) b += 4 * pinta / t; }
        z.p.agradable = Math.min(1, b / 12); z.serv = SERVICIOS.filter(k => cerca(k, RADIO.medio) === 1); z.p.servicios = Math.min(1, z.serv.length / 4);
        z.nota = Object.keys(W).reduce((k, q) => k + W[q] * z.p[q], 0); z.falta = Object.keys(W).filter(q => W[q] && z.p[q] < .7).sort((a, c) => W[c] * (1 - z.p[c]) - W[a] * (1 - z.p[a]));
      }
      ult = { d, L, por: new Map(L.map(z => [z.id, z])) }; return L;
    }
    const sitio = (A, id) => { sitios(A); return ult.por.get(id); };
    // La suciedad estropea cualquier sitio, por bonito que sea
    const nota = (A, z) => Math.round(z.nota * (.6 + .4 * cl(A.limpio / 75, 0, 1)));
    const suma = (s, p, v) => { p.h += v; const w = s.semana, q = w.cmd || (w.cmd = [0, 0, 0]); q[0] += v; q[1]++; };
    // ---------- Lo que le pasa a cada viajero. Lo llama aeropuerto.js ----------
    function entra(s, p) { if (!on(s)) return; const z = sitio(s.apt, 0); if (z) suma(s, p, puntos(nota(s.apt, z), 'hall')); }
    // En la puerta cuenta la mitad al llegar; el resto, según lo que dure la espera
    function espera(s, p, id) { if (!on(s)) return; const z = sitio(s.apt, id); if (!z) return; p.cm = nota(s.apt, z); suma(s, p, puntos(p.cm, 'puerta') / 2); }
    function embarca(s, p) { if (p.cm == null || !on(s)) return; suma(s, p, puntos(p.cm, 'puerta') / 2 * cl((s.t - p.t0) / 25, 0, 1)); }
    function recoge(s, p) { if (!on(s)) return; const z = sitio(s.apt, -1); if (z) suma(s, p, puntos(nota(s.apt, z), 'cinta')); }
    const compra = (s, p) => on(s) ? gasta(p.h) : 1;

    // ---------- Para la pantalla ----------
    const gente = s => { const H1 = s.historial, u = H1[H1.length - 1]; return s.semana.satN > 400 ? s.semana : u && u.satN ? u : null; };
    // Lo que valen unos puntos de satisfacción media: compras de hoy y, por la reputación, billetes de más adelante
    function dinero(s, pts) { const H1 = s.historial, u = H1[H1.length - 1]; return u && u.satN ? Math.round((u.com * pts / 160 + pts * .35 / 200 / (.75 + s.rep / 200) * (u.ing || 0)) / 10) * 10 : null; }
    // Puntos de satisfacción media que mueve un sitio, contando solo a quien pasa por él
    function peso(s, z) { if (z.clase !== 'puerta') return z.clase === 'hall' ? .48 : .24; const L = sitios(s.apt).filter(q => q.clase === 'puerta'), t = L.reduce((k, q) => k + q.nec, 0); return .46 * z.nec / Math.max(1, t); }
    function resumen(s) {
      const A = s.apt, L = sitios(A).map(z => Object.assign({}, z, { nota: nota(A, z), pts: puntos(nota(A, z), z.clase), peso: peso(s, z) })), media = L.reduce((k, z) => k + z.nota * z.peso, 0) / Math.max(.01, L.reduce((k, z) => k + z.peso, 0));
      return { L: L.sort((a, b) => a.nota - b.nota), media: Math.round(media), pts: L.reduce((k, z) => k + z.pts * z.peso, 0), tope: Math.round(L.reduce((k, z) => k + puntos(100, z.clase) * z.peso, 0)) };
    }

    // ---------- Mejorar un sitio de una vez ----------
    const QUE = { sentarse: ['asientos'], aseos: ['aseos'], comer: ['maquina'], agradable: ['planta', 'escultura'], servicios: ['prensa', 'cambio', 'mesas', 'infantil'], orientarse: ['panel'] };
    // Busca hueco cerca, mejor arrimado a una pared o a otro mueble, y sin estorbar el paso
    function hueco(s, z, tipo) {
      const A = s.apt, d = P.calc(A), T = P.TIPOS[tipo], r = tipo === 'aseos' ? 15 : 10, C = [], n0 = P.problemas(s).length, frente = new Set(); for (const m of A.objs) if (['puerta', 'control', 'paso', 'entrada', 'salida', 'pasaporte', 'cinta', 'escalera', 'ascensor', 'acceso', 'facturacion'].includes(m.tipo) && (m.n || 0) === z.n) for (const [x, y] of P.borde(m)) frente.add(x + ',' + y);
      for (let y = Math.floor(z.y) - r; y <= z.y + r; y++) for (let x = Math.floor(z.x) - r; x <= z.x + r; x++) for (const g of T.gira && T.w !== T.h ? [0, 1] : [0]) {
        const m = { tipo, x, y, n: z.n, r: g }; let lado = 0, mal = 0; if (!P.hay(x, y) || !d.suelo[P.ix(x, y, z.n)] || (d.edif[P.ix(x, y, z.n)] || 0) !== z.ed || (z.clase === 'puerta' ? d.suelo[P.ix(x, y, z.n)] !== 2 : d.suelo[P.ix(x, y, z.n)] !== 1)) continue;
        for (const [a, b] of P.celdas(m)) if (frente.has(a + ',' + b)) mal = 1; if (mal) continue; const B = P.borde(m); for (const [a, b] of B) { const i = P.hay(a, b) ? P.ix(a, b, z.n) : -1; if (i < 0 || !d.suelo[i]) lado += 1; else if (d.ocu[i]) lado += .8; }
        const q = P.medidas(m), D1 = Math.min(...z.C.map(c => Math.hypot(c[0] - x - q.w / 2, c[1] - y - q.h / 2))); if (D1 < RADIO.medio - 2) C.push([D1 - 7 * lado / B.length, x, y, g]);
      }
      C.sort((a, b) => a[0] - b[0]); let n = 0; for (const [, x, y, g] of C) { if (!P.comprobar(A, tipo, x, y, g, undefined, z.n).ok) continue; if (++n > 14) break; const m = { id: A.nid, tipo, x, y, listo: 0, n: z.n || undefined, r: g || undefined }; A.objs.push(m); A.rev++; const mal = P.problemas(s).length > n0; A.objs.pop(); A.rev++; if (!mal) return { tipo, x, y, r: g, n: z.n }; } return null;
    }
    // Qué pondría una persona sensata con este presupuesto: lo que más falta, primero
    function plan(s, id) {
      const c = Object.assign({}, s, { apt: Object.assign({}, s.apt, { objs: s.apt.objs.slice() }) }), L = [], tope = 12, sin = new Set(), z0 = resumen(s).L.find(q => q.id === id); if (!z0) return null; let z = z0, coste = 0, mant = 0;
      while (L.length < tope) {
        const W = PESOS[z.clase], F = Object.keys(W).filter(k => W[k] && z.p[k] < (k === 'agradable' || k === 'servicios' ? .5 : .99)); let b = null;
        for (const k of F) for (const t of QUE[k]) { if (sin.has(t) || t !== 'asientos' && t !== 'planta' && L.some(q => q.tipo === t) || P.TIPOS[t].zona && P.TIPOS[t].zona !== z.zona || P.TIPOS[t].lab && !P.mej(s.apt)[P.TIPOS[t].lab]) continue; const gana = k === 'sentarse' ? 3 / z.nec : k === 'agradable' ? BONITO[t] / 12 : k === 'servicios' ? .25 : k === 'comer' ? .55 - z.p.comer : 1 - z.p[k]; if (gana <= 0) continue; const v = W[k] * Math.min(gana, 1 - z.p[k]) / Math.pow(P.TIPOS[t].coste + 4000, .8); if (!b || v > b.v) b = { v, t }; }
        if (!b) break; const h = hueco(c, z, b.t); if (!h) { sin.add(b.t); continue; } c.apt.objs.push(Object.assign({ id: c.apt.nid++, listo: 0 }, h)); c.apt.rev++; L.push(h); coste += P.TIPOS[b.t].coste; mant += P.TIPOS[b.t].mant; z = sitios(c.apt).find(q => q.id === id) || z;
      }
      ult = null; if (!L.length) return { L, coste: 0, sin: sin.size }; const n1 = nota(s.apt, z), pts = (puntos(n1, z.clase) - z0.pts) * z0.peso, cu = {}; for (const q of L) cu[q.tipo] = (cu[q.tipo] || 0) + 1; return { L, coste, mant, de: z0.nota, a: n1, pts, eur: dinero(s, pts), cuenta: cu };
    }
    function mejorar(s, id) {
      const q = plan(s, id); if (!q || !q.L.length) return { ok: false, msg: 'Aquí no queda hueco sin estorbar el paso. Amplía la zona o mueve algo.' }; if (s.caja < q.coste) return { ok: false, msg: 'No te llega el dinero.' };
      const ids = []; for (const m of q.L) { const r = H.construir(s, m.tipo, m.x, m.y, m.r, m.n); if (r.ok) ids.push(r.id); } return ids.length ? Object.assign({ ok: true, ids }, { coste: q.coste, a: q.a }) : { ok: false, msg: 'No se ha podido colocar nada.' };
    }
    return { on, sitios, nota, puntos, gasta, resumen, plan, mejorar, dinero, gente, PESOS, PARTES, FALTA, SERVICIOS, RADIO, NORMAL, gancho: { entraC: entra, esperaC: espera, embarcaC: embarca, recogeC: recoge, compraC: compra } };
  }
  const E = { crear }; raiz.Comodidad = E; if (typeof module !== 'undefined') module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);
