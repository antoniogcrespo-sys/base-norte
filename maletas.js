// Las maletas: el recorrido de cada una, mozos y carros, cintas, normas y reclamaciones. No conoce la pantalla.
// Lleva su propio azar: mientras no gestiones el equipaje, el resto de la partida sale exactamente igual.
(function (raiz) {
  // cap: maletas por minuto. hueco: las que puede guardar si llegan pronto
  const RED = { banda: 1, escaner: 1, desvio: 1, bajante: 1 }, SALAS = { clasif: { cap: 12, hueco: 60 }, maletas: { cap: 30, hueco: 160 } };
  const LIBRES = 2, CARRO = 6000, SUELDO = 380, CABE = 12, CINTA = 14, CAP = 30, ATASCO = 9, PRONTO = 60, GUARDA = 90, ANDA = 5, TRACTOR = 20, HARTO = 45;
  const TARDE = 60, PERDIDA = 160, MULTA = 300, GARANTIA = 12, PLAZO = 25, AJENA = .8, PRIORIDAD = 4, ETIQUETAS = 250, ERROR = { mano: .0025, sala: .0005, origen: .003 }, RARA = .005;
  const TARIFAS = [0, 3, 6, 9, 12, 15];
  // cuota: cuánta gente factura. gusto: lo que le parece que cambia el precio del billete. neto: combustible por viajero
  const KILOS = { 15: { cuota: .92, gusto: .9, neto: .45 }, 20: { cuota: .97, gusto: .35, neto: .2 }, 23: { cuota: 1, gusto: 0, neto: 0 }, 32: { cuota: 1.06, gusto: -.55, neto: -.6 } };
  const VEC = [[0, 1], [0, -1], [1, 0], [-1, 0]];

  function crear(D, P, H) {
    const mal = msg => ({ ok: false, msg }), bien = x => Object.assign({ ok: true }, x), cl = (x, a, b) => Math.max(a, Math.min(b, x));
    const tasa = n => .08 + .1 * n;
    const NORMAS = { f: 0, kg: 23, pri: 0, gar: 0 };
    function E(s) { const A = s.apt; if (!A.mal) A.mal = { on: 0, nid: 1, rng: (s.t * 7919 + 17) | 0, b: [], tar: [], tro: [], lt: {}, moz: [0, 0], car: 0, pol: Object.assign({}, NORMAS), deb: 0 }; return A.mal; }
    const activo = s => !!(s && s.apt && s.apt.mal && s.apt.mal.on), normas = s => activo(s) ? s.apt.mal.pol : NORMAS;
    function az(e) { e.rng = (e.rng + 0x6D2B79F5) | 0; let t = Math.imul(e.rng ^ e.rng >>> 15, 1 | e.rng); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
    const vacio = () => ({ s: 0, l: 0, tar: 0, per: 0, mul: 0, det: 0, cx: 0, cxt: 0, en: 0, et: 0, pts: 0, rec: 0, gar: 0, man: 0, ing: 0, pico: 0, moz: 0, ocu: 0, ca: { mozos: 0, sala: 0, cinta: 0, justo: 0 } });
    const cuenta = s => s.semana.mal || (s.semana.mal = vacio());
    const paga = (s, k, n) => { if (!activo(s)) return; cuenta(s)[k] += n; E(s).deb += k === 'man' ? n : -n; };

    // ---------- La red de cintas ----------
    const memo = new WeakMap();
    function red(A) { const d = P.calc(A), r = memo.get(d); if (r) return r; const n = deriva(A, d); memo.set(d, n); return n; }
    function deriva(A, d) {
      const nodo = new Map(), grupos = [], ix = P.ix; for (const k in RED) for (const m of d.L(k)) nodo.set(ix(m.x, m.y, m.n), { i: ix(m.x, m.y, m.n), m, x: m.x, y: m.y, n: m.n || 0, v: [], g: 0 });
      const une = (a, b) => { if (b && !a.v.includes(b)) { a.v.push(b); b.v.push(a); } }, toca = new Map();
      const roza = (q, x, y, n) => { if (!P.hay(x, y)) return; const id = d.ocu[ix(x, y, n)], m = id && d.ids.get(id); if (!m || m.listo > 0 && !m.hecho || !['facturacion', 'quiosco', 'cinta', 'clasif', 'maletas', 'almacen', 'muelle'].includes(m.tipo)) return; if (!toca.has(q)) toca.set(q, []); toca.get(q).push(m); };
      for (const q of nodo.values()) { for (const [a, b] of [[0, 1], [1, 0]]) if (P.hay(q.x + a, q.y + b)) une(q, nodo.get(ix(q.x + a, q.y + b, q.n))); for (const [a, b] of VEC) roza(q, q.x + a, q.y + b, q.n); if (q.m.tipo === 'bajante' && q.n > -1) { une(q, nodo.get(ix(q.x, q.y, q.n - 1))); roza(q, q.x, q.y, q.n - 1); } }
      for (const q of nodo.values()) { if (q.g) continue; const g = { id: grupos.length + 1, q: [q], ob: new Map(), cruce: 0, esc: [] }; q.g = g; grupos.push(g); for (const z of g.q) { for (const m of toca.get(z) || []) { if (!g.ob.has(m)) g.ob.set(m, []); g.ob.get(m).push(z); } if (z.m.tipo === 'escaner') g.esc.push(z); if (z.m.tipo === 'banda' && z.v.length > 2) g.cruce++; for (const w of z.v) if (!w.g) { w.g = g; g.q.push(w); } } }
      const con = (g, ...t) => [...g.ob.keys()].filter(m => t.includes(m.tipo));
      // De unas casillas de cinta a otras, por el camino más corto
      const via = (de, a) => { const F = new Set(a), an = new Map(de.map(q => [q, null])), Q = de.slice(); for (const q of Q) { if (F.has(q)) { const L = []; for (let z = q; z; z = an.get(z)) L.push(z); return L.reverse(); } for (const w of q.v) if (!an.has(w)) { an.set(w, q); Q.push(w); } } return null; };
      const corta = (de, L) => L.filter(Boolean).sort((a, b) => a.L.length - b.L.length)[0] || null, capas = g => g.cruce ? ATASCO : CAP;
      for (const g of grupos) { g.sal = con(g, 'facturacion', 'quiosco').length > 0; g.lle = !g.sal && con(g, 'cinta').length > 0; g.cap = capas(g); }
      // De la sala al muelle: por otra cinta o porque se tocan
      const fin = new Map(); function sale(m) { if (fin.has(m)) return fin.get(m); let r = null; const junto = P.borde(m).map(([x, y]) => d.ids.get(d.ocu[ix(x, y, m.n)])).find(q => q && q.tipo === 'muelle'); if (junto) r = { L: [], muelle: junto, g: null }; else r = corta(m, grupos.filter(g => g.ob.has(m)).flatMap(g => con(g, 'muelle').map(q => { const L = via(g.ob.get(m), g.ob.get(q)); return L && { L, muelle: q, g }; }))); fin.set(m, r); return r; }
      const rutas = new Map(), entrega = new Map(), next = new Map(), anda = L => { for (let i = 0; i < L.length - 1; i++) next.set(L[i].i, [L[i + 1].x - L[i].x, L[i + 1].y - L[i].y]); if (L.length > 1 && !next.has(L[L.length - 1].i)) next.set(L[L.length - 1].i, next.get(L[L.length - 2].i)); };
      const escan = (g, de, a) => { if (!g.esc.length) return via(de, a); const p = via(de, g.esc), q = p && via([p[p.length - 1]], a); return q ? p.concat(q.slice(1)) : via(de, a); };
      for (const m of d.L('facturacion').concat(d.L('quiosco'))) { const G = grupos.filter(g => g.ob.has(m)), S = corta(m, G.flatMap(g => con(g, 'clasif', 'maletas').map(q => { const L = sale(q) && escan(g, g.ob.get(m), g.ob.get(q)); return L && { L, sala: q, g, sig: sale(q) }; }))), r = S || corta(m, G.flatMap(g => con(g, 'muelle').map(q => { const L = escan(g, g.ob.get(m), g.ob.get(q)); return L && { L, muelle: q, g }; }))); if (!r) continue; r.esc = r.L.concat(r.sig ? r.sig.L : []).some(q => q.m.tipo === 'escaner'); r.muelle = r.muelle || r.sig.muelle; rutas.set(m.id, r); anda(r.L); if (r.sig) anda(r.sig.L); }
      for (const m of d.L('cinta')) { const r = corta(m, grupos.filter(g => g.lle && g.ob.has(m)).flatMap(g => con(g, 'muelle').map(q => { const L = via(g.ob.get(q), g.ob.get(m)); return L && { L, muelle: q, g }; }))); if (r) { entrega.set(m.id, r); anda(r.L); } }
      const salas = d.L('clasif').concat(d.L('maletas')).filter(sale), alm = d.L('almacen').filter(m => grupos.some(g => g.ob.has(m)) || P.borde(m).some(([x, y]) => { const q = d.ids.get(d.ocu[ix(x, y, m.n)]); return q && SALAS[q.tipo]; }));
      return { nodo, grupos, rutas, entrega, salas, sale, next, alm, escaner: rutas.size > 0 && [...rutas.values()].every(r => r.esc), mudo: grupos.filter(g => ![...rutas.values()].some(r => r.g === g || r.sig && r.sig.g === g) && ![...entrega.values()].some(r => r.g === g)), portal: undefined, vias: new Map() };
    }
    // Sin muelle, los mozos sacan los carros por un portón de la fachada: el que menos camino da
    function portal(A) {
      const R = red(A), d = P.calc(A); if (R.portal !== undefined) return R.portal; const M = d.L('muelle')[0]; if (M) { const f = P.frente(A, M.id, 0), z = P.medidas(M); if (f) return R.portal = { m: M.id, x: f[0], y: f[1], cx: M.x + z.w / 2, cy: M.y + z.h / 2, r: { x: M.x, y: M.y, w: z.w, h: z.h } }; }
      const de = d.L('facturacion').concat(d.L('quiosco'), d.L('cinta')).slice(0, 6).map(m => P.campo(A, m.id, 0)), L = []; if (!de.length) return R.portal = null; const no = new Set(['entrada', 'salida'].flatMap(k => d.L(k)).flatMap(m => P.borde(m)).map(([x, y]) => x + ',' + y)); const PX = d.puestos.length ? d.puestos.reduce((n, p) => n + p.cx, 0) / d.puestos.length : 40, PY = d.puestos.length ? d.puestos.reduce((n, p) => n + p.cy, 0) / d.puestos.length : 18;
      for (let y = P.Y0 + 1; y < P.Y1 - 1; y++) for (let x = P.X0 + 1; x < P.X1 - 1; x++) { const i = P.ix(x, y); if (!d.suelo[i] || d.ocu[i] || d.cinta.has(i) || no.has(x + ',' + y)) continue; for (const [a, b] of VEC) { const j = P.ix(x + a, y + b); if (d.suelo[j] || d.ocu[j] || b > 0) continue; let k = 0; for (const c of de) k += c[i] < 0 ? 60 : c[i]; L.push({ k: k / de.length + .35 * Math.hypot(x - PX, y - PY) + (d.suelo[i] === 2 ? 9 : 0), x, y, a, b }); } }
      const q = L.sort((a, b) => a.k - b.k || a.x - b.x || a.y - b.y)[0]; return R.portal = q ? { m: 0, x: q.x, y: q.y, a: q.a, b: q.b, cx: q.x + .5 + q.a * .5, cy: q.y + .5 + q.b * .5, r: { x: q.x, y: q.y, w: 1, h: 1 } } : null;
    }
    // Casilla de fuera donde paran los tractores: delante del lado largo del muelle, o del portón
    function boca(A, m) {
      if (!m) { const g = portal(A); return g && [g.x + g.a, g.y + g.b]; } const d = P.calc(A), C = P.celdas(m), libre = (x, y) => P.hay(x, y) && !d.suelo[P.ix(x, y)] && !d.ocu[P.ix(x, y)]; for (const [a, b] of m.r ? [[-1, 0], [1, 0]] : [[0, -1], [0, 1]]) if (C.every(([x, y]) => libre(x + a, y + b))) return [C[1][0] + a, C[1][1] + b]; for (const [a, b] of VEC) for (const [x, y] of C) if (libre(x + a, y + b)) return [x + a, y + b]; return null;
    }
    // Por fuera, del muelle o portón al puesto. Nunca atraviesa edificios
    function viaPuesto(A, muelle, puesto) {
      const R = red(A), k = muelle + '-' + puesto; if (R.vias.has(k)) return R.vias.get(k); const d = P.calc(A), p = d.puestos.find(q => q.id === puesto), m = muelle && d.ids.get(muelle), z = m && P.medidas(m), o = m ? { x: m.x, y: m.y, w: z.w, h: z.h } : (portal(A) || {}).r, bo = o && boca(A, m); let r = null;
      if (p && o) { const v = bo && P.rutaBus(A, { x: bo[0], y: bo[1], w: 1, h: 1 }, { x: p.x, y: p.y, w: p.w, h: p.h }, 5, undefined, 1), C = [o.x + o.w / 2, o.y + o.h / 2]; r = v ? { L: [C, [bo[0] + .5, bo[1] + .5]].concat(v.L.map(([x, y]) => [x + .5, y + .5]), [[p.cx + .6, p.cy]]), min: v.L.length / TRACTOR + 1, r: v } : { L: [C, [p.cx, p.cy]], min: Math.hypot(p.cx - C[0], p.cy - C[1]) / TRACTOR + 3, corta: 1 }; } R.vias.set(k, r); return r;
    }
    // A pie, del portón a un mostrador o a una cinta de recogida
    function viaMano(A, id) { const R = red(A), k = 'm' + id; if (R.vias.has(k)) return R.vias.get(k); const g = portal(A); let r = null; if (g) { const c = P.campo(A, id, 0)[P.ix(g.x, g.y)]; if (c >= 0) { const L = P.camino(A, id, 0, g.x, g.y); r = { L: [[g.cx - .5, g.cy - .5, 0]].concat(L), min: Math.max(.5, L.length / ANDA) }; } } R.vias.set(k, r); return r; }

    // ---------- Plantilla ----------
    const turno = t => Math.max(0, P.turno(t)), mozos = (s, t = s.t) => { const e = E(s); return P.turno(t) < 0 && !s.apt.noche ? 1 : Math.min(LIBRES + e.moz[turno(t)], LIBRES + e.car); };
    const sueldos = A => A.mal && A.mal.on ? (A.mal.moz[0] + A.mal.moz[1]) * SUELDO * (A.salario || 1) : 0;

    // ---------- Lo que hace cada maleta ----------
    // mos: junto al mostrador · car: en el carro de un mozo · cin: por la cinta · cla: en clasificación · alm: guardada · ci2: de la sala al muelle · mon: por ordenar a mano · mue: lista en el muelle
    // tro: en el tractor · bod: en la bodega · des: bajando del avión · llg: en el muelle, por entregar · cil: cinta de entrega · rec: en la cinta de recogida
    const pon = (b, e, t0, t1) => { b.e = e; b.t0 = t0; b.t1 = t1; };
    function factura(s, p, m) {
      const e = E(s), w = cuenta(s), b = { i: e.nid++, p: p.id, v: p.v, d: 'S', o: m.id, h: s.t }; w.s++; if (activo(s) && e.pol.pri && az(e) < tasa(P.negocios(s.apt))) { b.pr = 1; p.h += 3; } if (az(e) < RARA) b.ra = 1; e.b.push(b); entra(s, e, b, m); return b;
    }
    function entra(s, e, b, m) { const r = red(s.apt).rutas.get(m.id); if (!r) return pon(b, 'mos', s.t, 0); const k = 'g' + minId(r.g), l = Math.max(s.t, e.lt[k] || 0) + 1 / r.g.cap; e.lt[k] = l; b.k = r.sala ? r.sala.id : 0; b.m = r.muelle.id; pon(b, 'cin', l, l + r.L.length / CINTA); b.x = m.id; }
    const minId = g => g.min || (g.min = Math.min(...g.q.map(q => q.m.id)));
    // Un vuelo aparca: bajan las maletas en tractores de cuarenta
    function llegan(s, L, puesto) {
      const e = E(s), w = cuenta(s), A = s.apt, B = [], c = destino(s); for (const p of L) { const cx = !!p.c; if (cx ? az(e) >= .5 : !p.b) continue; const b = { i: e.nid++, p: p.id, v: cx ? p.v : 0, d: cx ? 'X' : 'L', u: puesto, h: s.t }; if (cx) w.cx++; else { w.l++; b.c = c; if (az(e) < ERROR.origen) b.per = 1; if (activo(s) && e.pol.pri && az(e) < tasa(P.negocios(A))) b.pr = 1; } B.push(b); }
      if (!B.length) return; B.sort((a, b) => (b.d === 'X') - (a.d === 'X') || !!b.pr - !!a.pr || a.i - b.i); const R = red(A), en = c && R.entrega.get(c), mu = en ? en.muelle.id : (portal(A) || { m: 0 }).m, v = viaPuesto(A, mu, puesto), min = v ? v.min : 4;
      for (let i = 0; i < B.length; i += 40) { const t0 = s.t + 3 + i / 20, t1 = t0 + min; e.tro.push({ t0, t1, u: puesto, m: mu, n: Math.min(40, B.length - i), d: 'L' }); for (const b of B.slice(i, i + 40)) { b.m = mu; pon(b, 'des', t0, t1); e.b.push(b); } }
    }
    // La cinta de recogida de cada vuelo: mejor si llegan cintas hasta ella y si tiene menos maletas
    function destino(s) { const A = s.apt, d = P.calc(A), R = red(A), n = new Map(); for (const b of E(s).b) if (b.c) n.set(b.c, (n.get(b.c) || 0) + 1); const q = d.L('cinta').filter(m => !(m.roto > s.t)).map(m => ({ m, k: (n.get(m.id) || 0) + (R.entrega.size && !R.entrega.has(m.id) ? 200 : 0) })).sort((a, b) => a.k - b.k || a.m.id - b.m.id)[0]; return q ? q.m.id : 0; }
    const indice = new WeakMap(); function de(s, pid) { const e = E(s); let q = indice.get(e); if (!q || q.t !== s.t || q.n !== e.nid || q.l !== e.b.length) { q = { t: s.t, n: e.nid, l: e.b.length, M: new Map(e.b.map(b => [b.p, b])) }; indice.set(e, q); } return q.M.get(pid) || null; }
    const quita = (e, b) => { e.b = e.b.filter(q => q !== b); };
    const cinta = (s, p) => { if (!activo(s)) return 0; const b = de(s, p.id); return b && b.c || 0; };
    // El viajero está ante la cinta: ¿sigue esperando su maleta?
    function espera(s, p) {
      const e = E(s), b = de(s, p.id); if (!b || b.d !== 'L') return false; const w = cuenta(s), t = Math.max(0, s.t - p.t0);
      if (!activo(s)) { if (b.e === 'rec') { quita(e, b); w.en++; w.et += t; } else { b.y = p.t0; b.p = 0; } return false; } // sin gestionarlo solo se mide
      if (b.e === 'rec' && !b.per) { quita(e, b); w.en++; w.et += t; const h = t <= 8 ? 3 : -Math.min(14, Math.max(0, t - 12) * .7); p.h += h + (b.pr ? 3 : 0); if (h < 0) w.pts -= h; if (e.pol.gar && s.t - b.h > PLAZO) paga(s, 'gar', GARANTIA); return false; }
      if (t < (b.per ? 18 : HARTO)) return true; quita(e, b); p.pm = 1; p.h -= 25; w.pts += 25; if (b.per) { w.per++; paga(s, 'rec', TARDE * alivio(s.apt)); } else { w.tar++; w.ca[causa(b)]++; paga(s, 'rec', TARDE * alivio(s.apt)); } return false;
    }
    const alivio = A => P.calc(A).L('perdidas').length ? .6 : 1, causa = b => ['mos', 'mon', 'llg', 'car'].includes(b.e) ? 'mozos' : ['cla', 'alm'].includes(b.e) ? 'sala' : ['cin', 'ci2', 'cil'].includes(b.e) ? 'cinta' : 'justo';
    // Se cierra el vuelo: lo que no está en la bodega se queda en tierra
    function cierra(s, v) {
      const e = E(s), w = cuenta(s), B = e.b.filter(b => b.v === v.id && b.d !== 'L'); if (!B.length) return; const falta = new Set(s.apt.gente.filter(p => p.v === v.id && p.e !== 'bor').map(p => p.id)); let n = 0; const S = new Set(B);
      for (const b of B) { if (falta.has(b.p)) continue; const dentro = b.e === 'bod' || b.e === 'tro' && b.t1 <= s.t + 3; if (dentro && b.per) { w.per++; paga(s, 'rec', PERDIDA * alivio(s.apt)); w.pts += 30; if (activo(s)) s.semana.satS -= 30; } else if (dentro) { if (b.mu) { w.mul++; paga(s, 'rec', MULTA); } if (!v.pid) paga(s, 'man', AJENA); } else { w.tar++; n++; w.ca[causa(b)]++; if (b.d === 'X') w.cxt++; paga(s, 'rec', TARDE * alivio(s.apt)); if (activo(s) && e.pol.gar) paga(s, 'gar', GARANTIA); w.pts += 18; if (activo(s)) s.semana.satS -= 18; } }
      e.b = e.b.filter(b => !S.has(b)); if (n) v.sinMaleta = n;
    }
    function anula(s, v) { const e = E(s); e.b = e.b.filter(b => b.v !== v.id || b.d === 'L'); }

    // Encargos de los mozos: recoger en mostradores, entregar en la cinta u ordenar en el muelle
    function encargos(s, e, vu) {
      const A = s.apt, t = s.t, n = mozos(s), w = cuenta(s); w.moz += n; w.ocu += e.tar.length; if (e.tar.length >= n) return; const G = new Map(), urge = b => b.d === 'L' ? b.h + 30 - (b.pr ? 8 : 0) : (vu.get(b.v) || { dep: t }).dep - 25 - (b.pr ? 8 : 0);
      for (const b of e.b) { if (b.tk) continue; const k = b.e === 'mos' ? 'r' + b.o : b.e === 'llg' ? 'l' + (b.c || 0) : b.e === 'mon' ? 'o' + b.m : ''; if (!k) continue; const q = G.get(k); q ? q.push(b) : G.set(k, [b]); } if (!G.size) return;
      const L = [...G].map(([k, B]) => { B.sort((a, b) => urge(a) - urge(b) || a.i - b.i); return { k, B, u: urge(B[0]) - Math.min(20, B.length) }; }).sort((a, b) => a.u - b.u);
      const per = normas(s).kg > 23 ? 1.15 : 1;
      for (const q of L) { while (e.tar.length < n && q.B.length) { const tipo = q.k[0], id = +q.k.slice(1); // espera a llenar algo el carro si no hay prisa
        if (tipo === 'r' && q.B.length < 8 && t - q.B[0].t0 < 6 && urge(q.B[0]) - t > 25) break; let B = q.B.splice(0, CABE); const v = tipo !== 'o' && viaMano(A, id), ida = v ? v.min : tipo === 'o' ? 0 : 5;
        if (tipo === 'r' && B.length < CABE) for (const z of L) if (z !== q && z.k[0] === 'r' && z.B.length && B.length < CABE && cerca(A, id, +z.k.slice(1))) B = B.concat(z.B.splice(0, CABE - B.length));
        const T = { i: e.nid++, k: tipo, o: id, n: B.length, t0: t, t1: tipo === 'r' ? t + ida : tipo === 'l' ? t + ida : t, t2: t + (tipo === 'o' ? 1 : 2 * ida) + B.length * .25 * per }; e.tar.push(T); for (const b of B) { b.tk = T.i; if (tipo === 'l') pon(b, 'car', t, T.t1 + .5); } } if (e.tar.length >= n) break; }
    }
    function cerca(A, a, b) { const d = P.calc(A), p = d.ids.get(a), q = d.ids.get(b); return !!p && !!q && (p.n || 0) === (q.n || 0) && Math.abs(p.x - q.x) + Math.abs(p.y - q.y) <= 9; }
    function tick(s) {
      const e = E(s), A = s.apt, t = s.t; if (e.on && e.pol.pri && t % 1440 === 1380) { e.deb -= ETIQUETAS / 7; } if (e.deb) { const w = s.semana; w.com += e.deb; w.tiendas.equipaje = (w.tiendas.equipaje || 0) + e.deb; e.deb = 0; } if (!e.b.length && !e.tar.length && !e.tro.length) return;
      const R = red(A), d = P.calc(A), vu = new Map(A.vuelos.map(v => [v.id, v])), w = cuenta(s), T = new Map(e.tar.map(q => [q.i, q])), lote = new Map(), rapida = P.mej(A).mcinta ? 1.4 : 1; let retenidas = 0, guardadas = 0; for (const b of e.b) if (b.e === 'cla' && !b.t1) retenidas++; else if (b.e === 'alm') guardadas++;
      if (e.b.length > w.pico) w.pico = e.b.length;
      const orden = b => { const sm = d.ids.get(b.k); if (!sm || !SALAS[sm.tipo]) return pon(b, 'mon', t, 0); const S = SALAS[sm.tipo], lleno = retenidas > S.hueco ? 3 : 1, k = 's' + sm.id, l = Math.max(t, e.lt[k] || 0) + lleno / (S.cap * rapida); e.lt[k] = l; if (az(e) < ERROR.sala / rapida) b.per = 1; pon(b, 'cla', t, l + revisa(b)); };
      const revisa = b => { if (!b.ra) return 0; const r = red(A).rutas.get(b.o); delete b.ra; if (r && r.esc) { w.det++; return 3; } if (az(e) < .8) { w.det++; return 10; } b.mu = 1; return 0; };
      const alMuelle = b => { const sm = d.ids.get(b.k), q = sm && R.sale(sm); if (!q) return pon(b, 'mon', t, 0); b.m = q.muelle.id; b.x = sm.id; let l = t; if (q.g) { const k = 'g' + minId(q.g); l = Math.max(t, e.lt[k] || 0) + 1 / q.g.cap; e.lt[k] = l; } pon(b, 'ci2', l, l + q.L.length / CINTA); };
      const pronto = b => { const v = vu.get(b.v); return v && v.dep - t > PRONTO; };
      for (const b of e.b) {
        if (b.y && b.e === 'rec') { w.en++; w.et += t - b.y; if (t - b.y > HARTO) { w.tar++; w.ca.mozos++; } b.ya = 1; continue; }
        if (b.tk) { const q = T.get(b.tk); if (!q) delete b.tk; else if (q.k === 'r' && b.e === 'mos' && t >= q.t1) pon(b, 'car', q.t1, q.t2); }
        if (b.e === 'mos' && !d.ids.has(b.o)) b.o = (d.L('facturacion')[0] || d.L('quiosco')[0] || { id: b.o }).id;
        if (b.e === 'cla' && !b.t1) { if (!pronto(b)) alMuelle(b); continue; } if (b.e === 'alm') { if (!pronto(b)) alMuelle(b); continue; }
        if (b.e === 'mue') { const v = vu.get(b.v); if (v && v.abierto && v.puesto) { const q = lote.get(v); q ? q.push(b) : lote.set(v, [b]); } continue; }
        if (!b.t1 || t < b.t1) continue;
        if (b.e === 'cin') b.k ? orden(b) : pon(b, 'mon', t, 0);
        else if (b.e === 'cla') { if (pronto(b)) { if (guardadas < R.alm.length * GUARDA) { guardadas++; b.a = R.alm[0].id; pon(b, 'alm', t, 0); } else { retenidas++; pon(b, 'cla', t, 0); } } else alMuelle(b); }
        else if (b.e === 'ci2') pon(b, 'mue', t, 0);
        else if (b.e === 'tro') pon(b, 'bod', t, 0);
        else if (b.e === 'car') { delete b.tk; if (b.d === 'L') pon(b, 'rec', t, 0); else { b.m = (portal(A) || { m: 0 }).m; if (az(e) < ERROR.mano) b.per = 1; pon(b, 'mue', t, 0); const x = revisa(b); if (x) { pon(b, 'ci2', t, t + x); b.x = 0; } } }
        else if (b.e === 'des') { if (b.d === 'X') { const sm = R.salas[0]; if (sm) { b.k = sm.id; orden(b); } else pon(b, 'mon', t, 0); } else { const r = R.entrega.get(b.c); if (r && !b.per) { const k = 'g' + minId(r.g), l = Math.max(t, e.lt[k] || 0) + 1 / r.g.cap; e.lt[k] = l; b.x = b.c; pon(b, 'cil', l, l + r.L.length / CINTA); } else pon(b, 'llg', t, 0); } }
        else if (b.e === 'cil') pon(b, 'rec', t, 0);
      }
      // Los mozos que terminan de ordenar dejan las maletas listas en el muelle
      for (const q of e.tar) if (t >= q.t2 && q.k === 'o') for (const b of e.b) if (b.tk === q.i) { delete b.tk; if (az(e) < ERROR.mano) b.per = 1; pon(b, 'mue', t, 0); const x = revisa(b); if (x) { pon(b, 'ci2', t, t + x); b.x = 0; } }
      if (e.tar.length) e.tar = e.tar.filter(q => t < q.t2); encargos(s, e, vu);
      for (const [v, B] of lote) { const prisa = v.dep - t <= 18, m = B[0].m || 0; if (B.length < 24 && !prisa && t - Math.min(...B.map(b => b.t0)) < 6) continue; const r = viaPuesto(A, m, v.puesto), min = r ? r.min : 4, L = B.slice(0, 60); e.tro.push({ t0: t, t1: t + min, u: v.puesto, m, n: L.length, d: 'S' }); for (const b of L) { b.u = v.puesto; pon(b, 'tro', t, t + min); } }
      if (e.b.some(b => b.ya)) e.b = e.b.filter(b => !b.ya);
      if (e.tro.length) e.tro = e.tro.filter(q => t < q.t1 + (q.t1 - q.t0) + 3);
      // Las que nadie recoge acaban en el almacén de objetos perdidos, y salen del plano
      if (t % 30 === 0) { const G = new Set(A.gente.map(p => p.id)); e.b = e.b.filter(b => b.d === 'L' ? G.has(b.p) || b.y && t - b.h < 180 || t - b.h < 5 : vu.has(b.v)); for (const k in e.lt) if (e.lt[k] < t) delete e.lt[k]; }
    }

    // ---------- Normas: kilos, precio y servicios ----------
    const cuota = (q, neg) => .58 * (1 - q.f / 30) * KILOS[q.kg].cuota * (1.12 - .24 * neg), negS = s => P.negocios(s.apt);
    // Parte de los viajeros que factura, frente al 58 % de siempre
    const factor = s => { if (!activo(s)) return 1; const q = normas(s); return (1 - q.f / 30) * KILOS[q.kg].cuota; };
    const porViajero = (s, q = normas(s)) => { if (!activo(s)) return 0; const n = negS(s), c = cuota(q, n); return q.f * c + (q.pri ? PRIORIDAD * tasa(n) * c : 0) + KILOS[q.kg].neto; };
    // Lo que al comprar el billete parece más caro o más barato
    const gusto = (s, q = normas(s)) => { if (!activo(s)) return 0; const n = negS(s); return q.f * (.62 + .03 * q.f) * cuota(q, n) + KILOS[q.kg].gusto * (1.4 - .8 * n) - (q.pri ? .05 : 0) - (q.gar ? .3 : 0); };
    function ajusta(s, k, v) { const q = E(s).pol; v = +v; if (!activo(s)) return mal('Empieza antes a gestionar el equipaje.'); if (k === 'f' && TARIFAS.includes(v) || k === 'kg' && KILOS[v] || (k === 'pri' || k === 'gar') && (v === 0 || v === 1)) { q[k] = v; return bien(); } return mal('Ese valor no es válido.'); }
    const ult = s => { const u = s.historial[s.historial.length - 1]; return u && u.mal ? u : null; };
    // De cada cien maletas, cuántas llegan fuera del plazo garantizado
    const fallan = s => { const u = ult(s), z = u && u.mal; if (!z || z.en + z.s < 60) return .25; const m = z.en ? z.et / z.en : 6; return cl((z.tar + z.per) / Math.max(1, z.s + z.l) + .02 + Math.max(0, m - 6) * .03, .01, .8); };
    // Valor por semana de unas normas, con las previsiones de siempre del juego
    function vale(s, q) { const c = H.copia(s); c.apt = Object.assign({}, s.apt, { mal: Object.assign({}, E(s), { on: 1, pol: q }) }); const u = ult(s), pax = (u ? u.pax : 0) || 0; return H.neto(c) - (q.gar ? GARANTIA * cuota(q, negS(s)) * fallan(s) * pax : 0) - (q.pri ? ETIQUETAS : 0); }
    const memoC = new WeakMap(); function consejo(s) {
      if (!Object.keys(s.rutas).length || !s.aviones.some(a => a.plan.length)) return null; const e = E(s), k = [s.historial.length, e.on, JSON.stringify(e.pol), s.aviones.reduce((n, a) => n + a.plan.length, 0), Object.values(s.rutas).reduce((n, r) => n + r.precio, 0)].join(); const g = memoC.get(e); if (g && g.k === k) return g.r;
      const hoy0 = activo(s) ? e.pol : NORMAS, base = vale(s, hoy0), dif = {}, V = (q) => vale(s, q) - base; let m = Object.assign({}, hoy0), mv = 0; const OP = { f: TARIFAS, kg: [15, 20, 23, 32], pri: [0, 1], gar: [0, 1] };
      for (const c in OP) for (const v of OP[c]) dif[c + v] = v === hoy0[c] ? 0 : V(Object.assign({}, hoy0, { [c]: v }));
      for (const c in OP) { let b = m[c], bv = mv; for (const v of OP[c]) { if (v === m[c]) continue; const x = V(Object.assign({}, m, { [c]: v })); if (x > bv + 20) { bv = x; b = v; } } m = Object.assign({}, m, { [c]: b }); mv = bv; }
      const poco = activo(s) && mv < 200, r = { mejor: poco ? Object.assign({}, hoy0) : m, gana: poco ? 0 : mv, dif, igual: poco || JSON.stringify(m) === JSON.stringify(hoy0) }; memoC.set(e, { k, r }); return r;
    }

    // ---------- Decisiones ----------
    // Con qué normas y cuántos mozos conviene empezar, y qué cambiaría cada semana
    function arranque(s) {
      const u = ult(s), z = u && u.mal; if (!z || z.s + z.l < 40) return null; const c = consejo(s), R = red(s.apt), n = z.s + z.l, q = z.tar / n, mozos = R.rutas.size && R.entrega.size ? 0 : q > .15 ? 3 : q > .03 ? 2 : q > .006 ? 1 : 0, sueldo = 2 * mozos * SUELDO * (s.apt.salario || 1);
      const pagos = z.s * (ERROR.mano * PERDIDA + RARA * .2 * MULTA) + z.l * ERROR.origen * TARDE + n * .001 * TARDE; return { pol: c ? c.mejor : NORMAS, ingresos: c ? c.gana : 0, mozos, sueldo, carros: Math.max(0, mozos - E(s).car) * CARRO, pagos, gana: (c ? c.gana : 0) - sueldo - pagos };
    }
    function empezar(s, conNormas) {
      const e = E(s); if (e.on) return mal('Ya lo gestionas.'); const c = conNormas && arranque(s); if (c && c.carros && H.pobre(s, c.carros)) return mal('No tienes dinero para los carros.'); e.on = 1; e.desde = s.t;
      if (c) { e.pol = Object.assign({}, c.pol); for (const i of [0, 1]) if (c.mozos > e.moz[i]) mozo(s, i, c.mozos - e.moz[i]); } return bien(c || { gana: 0 });
    }
    function dejar(s) { const e = E(s); if (!e.on) return mal('No lo estabas gestionando.'); e.on = 0; e.pol = Object.assign({}, NORMAS); e.moz = [0, 0]; e.deb = 0; return bien(); }
    function mozo(s, i, n) { const e = E(s); if (!activo(s)) return mal('Empieza antes a gestionar el equipaje.'); if (!Number.isInteger(i) || i < 0 || i > 1) return mal('Ese turno no existe.'); const v = e.moz[i] + n; if (v < 0) return mal('Los dos primeros ya vienen con el aeropuerto.'); if (v > 20) return mal('Veinte más por turno es el máximo.'); const falta = Math.max(0, v - e.car); if (falta) { if (H.pobre(s, falta * CARRO)) return mal('No tienes dinero para otro carro.'); H.paga(s, falta * CARRO); e.car += falta; } e.moz[i] = v; return bien({ carro: falta * CARRO }); }

    // ---------- Trazar las cintas con un botón ----------
    // Camino más barato desde unas casillas hasta otras, recto siempre que se pueda. Baja de planta con un bajante
    function traza(A, de, vale, meta, mas) {
      const g = new Map(), an = new Map(), Q = [], mete = (c, i, v, p) => { const k = i * 5 + v; if (g.has(k) && g.get(k) <= c) return; g.set(k, c); an.set(k, p); (Q[c] = Q[c] || []).push(k); }; for (const i of de) mete(0, i, 4, null);
      for (let c = 0; c < Q.length && c < 500; c++) for (const k of Q[c] || []) { if (g.get(k) !== c) continue; const i = Math.floor(k / 5), v = k % 5; if (meta(i)) { const L = []; for (let z = k; z != null; z = an.get(z)) { const j = Math.floor(z / 5); if (L[L.length - 1] !== j) L.push(j); } return L.reverse(); } const [x, y, n] = P.xy(i); VEC.forEach(([a, b], z) => { if (!P.hay(x + a, y + b)) return; const j = P.ix(x + a, y + b, n); if (vale(j)) mete(c + 2 + (v < 4 && v !== z ? 3 : 0) + (mas ? mas(j) : 0), j, z, k); }); if (n > -1) { const j = P.ix(x, y, n - 1); if (vale(j) && vale(i)) mete(c + 14, j, 4, k); } if (n < 1) { const j = P.ix(x, y, n + 1); if (vale(j)) mete(c + 14, j, 4, k); } }
      return null;
    }
    function terreno(A, ajeno) { // casillas por las que puede ir una cinta sin tapar nada ni rozar lo que no debe
      const d = P.calc(A), R = red(A), no = new Set(), ix = P.ix; for (const m of A.objs) { const T = P.TIPOS[m.tipo]; if (T.fuera) continue; if (!RED[m.tipo] && !T.adorno) for (const q of [0, 1, 2]) { const f = P.frente(A, m.id, q); if (f) no.add(ix(f[0], f[1], f[2])); } if (ajeno.includes(m.tipo)) for (const [x, y] of P.borde(m)) no.add(ix(x, y, m.n)); if (T.sube) for (const n of d.plantas.get(m.id) || []) for (const [x, y] of P.borde(m)) no.add(ix(x, y, n)); if (['entrada', 'salida', 'control', 'paso', 'puerta'].includes(m.tipo)) for (const [x, y] of P.borde(m)) no.add(ix(x, y, m.n)); }
      const g0 = ajeno.includes('cinta') ? 'lle' : 'sal'; for (const g of R.grupos) if (g[g0]) for (const q of g.q) for (const [a, b] of VEC.concat([[0, 0]])) if (P.hay(q.x + a, q.y + b)) no.add(ix(q.x + a, q.y + b, q.n)); const obra = new Set(A.obras.flatMap(o => o.celdas)); return i => i % P.GN >= 0 && !!d.suelo[i] && !d.ocu[i] && !d.enFila.has(i) && !no.has(i) && !obra.has(i);
    }
    const lados = (A, m) => P.borde(m).map(([x, y]) => P.ix(x, y, m.n));
    function dibuja(A, celdas, hechas) { const S = new Set(celdas), L = [], tipo = new Map(); for (const i of S) { const [x, y, n] = P.xy(i); let v = 0; for (const [a, b] of VEC) if (P.hay(x + a, y + b)) { const j = P.ix(x + a, y + b, n); if (S.has(j) || hechas.has(j)) v++; } tipo.set(i, S.has(P.ix(x, y, Math.max(-1, n - 1))) && n > -1 ? 'bajante' : v > 2 ? 'desvio' : 'banda'); } for (const [i, k] of tipo) { const [x, y, n] = P.xy(i); L.push({ tipo: k, x, y, n }); } return L; }
    function sitioMuelle(A, vale, dist, max = 12) { const d = P.calc(A), L = []; if (!d.puestos.length) return []; const cx = d.puestos.reduce((n, p) => n + p.cx, 0) / d.puestos.length, cy = d.puestos.reduce((n, p) => n + p.cy, 0) / d.puestos.length; for (let y = P.Y0 + 1; y < P.Y1 - 1; y++) for (let x = P.X0 + 1; x < P.X1 - 1; x++) { if (!d.suelo[P.ix(x, y)]) continue; for (const r of [0, 1]) { const w = r ? 1 : 3, h = r ? 3 : 1; let ok = true; for (let i = 0; i < 3 && ok; i++) ok = vale(P.ix(x + (r ? 0 : i), y + (r ? i : 0))); if (!ok || !P.comprobar(A, 'muelle', x, y, r).ok) continue; let k = 1e9; for (const [a, b] of P.borde({ tipo: 'muelle', x, y, r })) { const z = dist.get(P.ix(a, b)); if (z != null && z < k) k = z; } const calle = !r && P.hay(x, y + 1) && !d.suelo[P.ix(x, y + 1)] && cy < y; if (k < 1e9) L.push({ x, y, r, k: k + (calle ? 60 : 0) + .45 * Math.hypot(x + w / 2 - cx, y + h / 2 - cy) }); } } return L.sort((a, b) => a.k - b.k || a.x - b.x || a.y - b.y).slice(0, max); }
    // Sitios distintos de verdad, no el mismo corrido una casilla
    const separa = L => { const R = []; for (const q of L) if (R.length < 5 && R.every(z => z.r !== q.r || Math.abs(z.x - q.x) + Math.abs(z.y - q.y) > 5)) R.push(q); return R; };
    function lejania(A, de, vale) { const g = new Map(), Q = []; for (const i of de) if (vale(i)) { g.set(i, 0); Q.push(i); } for (const i of Q) { const [x, y, n] = P.xy(i), z = g.get(i) + 1; for (const [a, b] of VEC) if (P.hay(x + a, y + b)) { const j = P.ix(x + a, y + b, n); if (!g.has(j) && vale(j)) { g.set(j, z); Q.push(j); } } for (const q of [n - 1, n + 1]) if (q >= -1 && q <= 1) { const j = P.ix(x, y, q); if (!g.has(j) && vale(j)) { g.set(j, z + 6); Q.push(j); } } } return g; }
    // El plano con unas piezas de más y otras de menos, para probar antes de construir
    let ensayos = 0; const plano = (A, L, fuera) => Object.assign({}, A, { objs: A.objs.filter(m => !fuera || !fuera.has(m.id)).concat(L.map((q, i) => ({ id: -1000 * (ensayos + 1) - i, tipo: q.tipo, x: q.x, y: q.y, n: q.n || 0, r: q.r || 0, listo: 0 }))), rev: -1e6 - ++ensayos });
    const quejas = (s, A) => P.problemas(Object.assign({}, s, { apt: A })).map(p => p.texto);
    // ¿Estropea algo del paso de los viajeros?
    function limpio(s, L, fuera) { const antes = quejas(s, s.apt), n = t => antes.filter(q => q === t).length, D1 = quejas(s, plano(s.apt, L, fuera)); return D1.every(t => D1.filter(q => q === t).length <= n(t)); }
    const costeDe = L => L.reduce((n, q) => n + P.TIPOS[q.tipo].coste, 0), PLANES = new WeakMap();
    function proponer(s, que) { const d = P.calc(s.apt); let m = PLANES.get(d); if (!m) PLANES.set(d, m = new Map()); if (!m.has(que)) m.set(que, que === 'sal' || que === 'lle' ? linea(s, que) : que === 'todo' ? todo(s) : pieza(s, que)); return m.get(que); }
    const NO_PASO = 'No encuentro por dónde llevar la cinta: algo tapa el camino. Aparta algún objeto, o excava un sótano y volveré a probar por debajo.';
    // Une con cintas los mostradores (o las cintas de recogida) y un muelle de carga
    function linea(s, que) {
      const A = s.apt, d = P.calc(A), R = red(A), sal = que === 'sal'; let O = sal ? d.L('facturacion').concat(d.L('quiosco')).filter(m => !R.rutas.has(m.id)) : d.L('cinta').filter(m => !R.entrega.has(m.id)); if (!O.length) return mal(sal ? 'Todos los mostradores tienen ya su cinta.' : 'Todas las recogidas tienen ya su cinta.');
      const vale = terreno(A, sal ? ['cinta'] : ['facturacion', 'quiosco']), total = O.length; O = O.filter(m => lados(A, m).some(vale)); if (!O.length) return mal(`No hay hueco junto a ${sal ? 'los mostradores' : 'la recogida'} para una cinta. Aparta algún objeto y vuelve a probar.`);
      const G = R.grupos.filter(g => (sal ? g.sal : g.lle) && [...R.rutas.values(), ...R.entrega.values()].some(r => r.g === g)), hechas = new Set(G.flatMap(g => g.q.map(q => q.i))), dist = lejania(A, O.flatMap(m => lados(A, m)), vale), mu = d.L('muelle'), junto = new Set(mu.flatMap(m => lados(A, m)));
      const puestos = hechas.size || [...junto].some(i => dist.has(i)) ? [null] : sitioMuelle(A, vale, dist); if (!puestos.length) return mal('No hay sitio en la fachada para un muelle de maletas. Aparta algún objeto o amplía la terminal.');
      for (const q of puestos) {
        const nuevo = q && { tipo: 'muelle', x: q.x, y: q.y, n: 0, r: q.r }, malas = new Set(nuevo ? P.celdas(nuevo).map(([x, y]) => P.ix(x, y)) : []), va = i => vale(i) && !malas.has(i), cerca1 = new Set(nuevo ? lados(A, nuevo) : junto), arbol = new Set();
        const toca = i => { if (arbol.has(i) || cerca1.has(i)) return true; if (!hechas.size) return false; const [x, y, n] = P.xy(i); return VEC.some(([a, b]) => P.hay(x + a, y + b) && hechas.has(P.ix(x + a, y + b, n))); }, ref = nuevo || mu[0] || O[0], orden = O.slice().sort((a, b) => Math.hypot(a.x - ref.x, a.y - ref.y) - Math.hypot(b.x - ref.x, b.y - ref.y)); let faltan = total - O.length;
        for (const m of orden) { const de = lados(A, m).filter(va); if (de.some(i => arbol.has(i))) continue; const c = traza(A, de, va, toca); if (!c) { faltan++; continue; } c.forEach(i => arbol.add(i)); } if (!arbol.size) continue;
        const L = (nuevo ? [nuevo] : []).concat(dibuja(A, arbol, hechas)); if (!limpio(s, L)) continue; return bien({ L, coste: costeDe(L), largo: arbol.size, faltan });
      }
      return mal(NO_PASO);
    }
    // Clasificación, almacén, escáner y desvíos sobre una red ya puesta
    function pieza(s, que) {
      const A = s.apt, d = P.calc(A), R = red(A), r = [...R.rutas.values()][0], g = r && r.g; if (!['cla', 'alm', 'esc', 'des'].includes(que)) return mal('Eso no se puede construir.'); if (!g) return que === 'cla' ? planSala(s) : mal('Pon antes las cintas de los mostradores.');
      if (que === 'esc') { if (R.escaner) return mal('Todas tus maletas pasan ya por un escáner.'); const todo = q => q.L.concat(q.sig ? q.sig.L : []), sin = [...R.rutas.values()].filter(q => !q.esc), V = sin.map(q => new Set(todo(q))), T = todo(sin[0]).filter(z => z.m.tipo === 'banda').reverse(), q = T.find(z => z.v.length < 3 && V.every(v => v.has(z))) || T[0]; if (!q) return mal('No queda tramo libre para el escáner.'); return bien({ L: [{ tipo: 'escaner', x: q.x, y: q.y, n: q.n }], coste: P.TIPOS.escaner.coste - P.TIPOS.banda.coste }); }
      if (que === 'des') { const L = R.grupos.flatMap(z => z.q).filter(q => q.m.tipo === 'banda' && q.v.length > 2).map(q => ({ tipo: 'desvio', x: q.x, y: q.y, n: q.n })); return L.length ? bien({ L, coste: L.length * (P.TIPOS.desvio.coste - P.TIPOS.banda.coste) }) : mal('No hay ningún cruce sin desvío.'); }
      const tipo = que === 'cla' ? 'clasif' : 'almacen'; if (que === 'cla' && r.sala) return mal('Tus maletas ya pasan por una sala.'); if (que === 'alm' && !r.sala) return mal('El almacén va con la clasificación: ponla antes.'); if (que === 'alm' && R.alm.length) return mal('Ya tienes un almacén. Si se queda corto, añade otro a mano.');
      const vale = terreno(A, ['cinta']), T = P.TIPOS[tipo]; for (const q of r.L.slice().reverse()) for (const rr of [0, 1]) { const w = rr ? T.h : T.w, h = rr ? T.w : T.h; for (let y = q.y - h; y <= q.y + 1; y++) for (let x = q.x - w; x <= q.x + 1; x++) { const m = { tipo, x, y, r: rr, n: q.n }; if (!P.borde(m).some(([a, c]) => a === q.x && c === q.y) || !P.celdas(m).every(([a, c]) => P.hay(a, c) && vale(P.ix(a, c, q.n))) || !P.comprobar(A, tipo, x, y, rr, undefined, q.n).ok || !limpio(s, [m])) continue; return bien({ L: [m], coste: T.coste }); } }
      return que === 'cla' ? planSala(s) : mal(`No cabe el almacén junto a la cinta: hace falta un hueco de ${T.w} × ${T.h}. Aparta algún objeto o amplía la terminal.`);
    }
    // Rehace las cintas de salida para que pasen por una sala, en cualquier planta donde quepa: una línea de ida y otra de vuelta
    function planSala(s) {
      const r = planSala1(s), d = P.calc(s.apt), R = red(s.apt); if (r.ok) return r;
      const suelto = d.L('muelle').filter(m => ![...R.entrega.values()].some(q => q.muelle === m)); const z = planSala1(s, suelto, 1); if (z.ok) return z; const t = proponer(s, 'todo'); return t.ok && t.sala ? t : r; // rehaciéndolo todo o también con otro muelle; el de antes se quita si nadie más lo usa
    }
    // Todo de una vez: salidas, sala si cabe y llegadas. Empieza de cero con las cintas y muelles que haya
    function todo(s) {
      const A0 = s.apt, viejas = A0.objs.filter(m => RED[m.tipo] || m.tipo === 'muelle'), fuera = new Set(viejas.map(m => m.id)), con = A => Object.assign({}, s, { apt: A }), A = plano(A0, [], fuera); let mejor = null;
      for (const f of [q => planSala1(q), q => linea(q, 'sal')]) for (const antes of [0, 1]) { const uno = antes ? linea(con(A), 'lle') : f(con(A)); if (!uno.ok) continue; const B = plano(A0, uno.L, fuera), dos = antes ? f(con(B)) : linea(con(B), 'lle'); if (!dos.ok || uno.faltan || dos.faltan) continue; const L = uno.L.concat(dos.L.filter(q => !uno.L.some(z => z.x === q.x && z.y === q.y && (z.n || 0) === (q.n || 0)))), Q = red(plano(A0, L, fuera)); if (!limpio(s, L, fuera) || !Q.rutas.size || !Q.entrega.size) continue; const sala = [...Q.rutas.values()].some(r => r.sala); const k = costeDe(L) + (sala ? 0 : 1e6); if (!mejor || !mejor.lista || k < mejor.k) mejor = { L, lista: 1, k, sala }; }
      function fin(L, sala) { return bien({ L, fuera: [...fuera], sala, coste: Math.max(0, costeDe(L) - viejas.reduce((n, m) => n + H.valor(s, m.id), 0)), planta: (L.find(q => q.tipo === 'clasif') || { n: 0 }).n || 0 }); }
      return mejor && mejor.lista ? fin(mejor.L, mejor.sala ? 1 : 0) : mal(NO_PASO);
    }
    function planSala1(s, quita = [], otro) {
      const A0 = s.apt, R0 = red(A0), T = P.TIPOS.clasif, viejas = R0.grupos.filter(g => g.sal).flatMap(g => g.q.map(q => q.m)).concat(quita), fuera = new Set(viejas.map(m => m.id)), A = plano(A0, [], fuera), d = P.calc(A), O = d.L('facturacion').concat(d.L('quiosco')), vale = terreno(A, ['cinta']), de = O.flatMap(m => lados(A, m)), dist = lejania(A, de, vale); if (!O.length) return mal('Pon antes un mostrador.');
      const mu = !otro && d.L('muelle')[0], M1 = mu ? [mu] : separa(sitioMuelle(A, vale, dist, 200)).map(q => ({ tipo: 'muelle', x: q.x, y: q.y, n: 0, r: q.r })), no = mal(`No cabe la sala de clasificación con sus cintas: hace falta un hueco de ${T.w} × ${T.h} y sitio para llegar. Amplía la terminal, aparta algún objeto o excava un sótano: por debajo no molesta a nadie.`); if (!M1.length) return no;
      const dM = lejania(A, M1.flatMap(m => lados(A, m)), vale), C = []; const hay = d.L('maletas').concat(d.L('clasif'))[0];
      if (hay) C.push({ m: hay, k: 0, ya: 1 }); else for (const n of [0, -1, 1]) for (const r of [0, 1]) { const w = r ? T.h : T.w, h = r ? T.w : T.h; if (n && !P.planta(A, n)) continue; for (let y = P.Y0; y < P.Y1 - h; y++) for (let x = P.X0; x < P.X1 - w; x++) { if (!vale(P.ix(x, y, n))) continue; const m = { tipo: 'clasif', x, y, n, r }; if (!P.celdas(m).every(([a, b]) => vale(P.ix(a, b, n)))) continue; let a = 1e9, b = 1e9; for (const i of lados(A, m)) { a = Math.min(a, dist.has(i) ? dist.get(i) : 1e9); b = Math.min(b, dM.has(i) ? dM.get(i) : 1e9); } if (a + b < 400) C.push({ m, k: a + b + (n ? 4 : 0) }); } }
      C.sort((a, b) => a.k - b.k); const vistos = []; let prueba = 0;
      for (const c of C) { if (vistos.some(v => v.n === c.m.n && Math.abs(v.x - c.m.x) + Math.abs(v.y - c.m.y) < 3)) continue; vistos.push(c.m); if (++prueba > 14) break; for (const mm of M1) {
        const malas = new Set((c.ya ? [] : P.celdas(c.m).map(([x, y]) => P.ix(x, y, c.m.n))).concat(mm.id ? [] : P.celdas(mm).map(([x, y]) => P.ix(x, y)))), LM = new Set(lados(A, mm)), LS = new Set(lados(A, c.m)), va = i => vale(i) && !malas.has(i), ida = new Set(); let bienv = true;
        for (const m of O.slice().sort((p, q) => Math.hypot(p.x - c.m.x, p.y - c.m.y) - Math.hypot(q.x - c.m.x, q.y - c.m.y))) { const S0 = lados(A, m).filter(i => va(i) && !LM.has(i)); if (S0.some(i => ida.has(i))) continue; const L = traza(A, S0, i => va(i) && !LM.has(i), i => ida.has(i) || LS.has(i)); if (!L) { bienv = false; break; } L.forEach(i => ida.add(i)); } if (!bienv || !ida.size) continue;
        const roce = new Set(ida); for (const i of ida) { const [x, y, n] = P.xy(i); for (const [a, b] of VEC) if (P.hay(x + a, y + b)) roce.add(P.ix(x + a, y + b, n)); } const DM = new Set(O.flatMap(m => lados(A, m))), vu = traza(A, [...LS].filter(i => va(i) && !roce.has(i) && !DM.has(i)), i => va(i) && !roce.has(i) && !DM.has(i), i => LM.has(i)); if (!vu) continue;
        const L = (c.ya ? [] : [c.m]).concat(mm.id ? [] : [mm], dibuja(A, ida, new Set()), dibuja(A, new Set(vu), new Set())); if (!limpio(s, L, fuera)) continue; const B = plano(A0, L, fuera), Q = red(B); if (![...Q.rutas.values()].some(q => q.sala)) continue;
        return bien({ L, fuera: [...fuera], coste: Math.max(0, costeDe(L) - viejas.reduce((n, m) => n + H.valor(s, m.id), 0)), largo: ida.size + vu.length, planta: c.m.n || 0 }); } }
      return no;
    }
    function construir(s, que) {
      const c = proponer(s, que); if (!c.ok) return c; if (H.pobre(s, c.coste)) return mal('No tienes dinero suficiente.'); const habia = new Set(s.apt.objs.map(m => m.id)), quitados = s.apt.objs.filter(m => (c.fuera || []).includes(m.id)).map(m => Object.assign({}, m)), caja = s.caja, ids = []; for (const m of quitados) { H.vender(s, m.id); if (s.apt.objs.some(q => q.id === m.id)) H.vender(s, m.id); }
      for (const q of c.L) { const r = H.construir(s, q.tipo, q.x, q.y, q.r || 0, q.n || 0); if (!r.ok) { deshacer(s, { ids, quitados, coste: caja - s.caja }); return r; } ids.push(r.id); } return bien({ ids, sobre: ids.filter(id => habia.has(id)), tipos: c.L.map(q => q.tipo), quitados, coste: caja - s.caja, largo: c.largo, faltan: c.faltan, planta: c.planta || 0 });
    }
    // Deja las cintas como estaban y devuelve lo pagado
    function deshacer(s, r) { const A = s.apt, X = new Set(r.ids), I = P.calc(A).ids; if (r.tipos && r.ids.some((id, i) => !I.has(id) || I.get(id).tipo !== r.tipos[i])) return mal('Has cambiado otras cosas después: quítalo a mano.'); for (const id of r.sobre || []) { X.delete(id); const m = I.get(id); m.tipo = 'banda'; delete m.sobre; } A.objs = A.objs.filter(m => !X.has(m.id)); const d = P.calc(Object.assign({}, A, { rev: -1e6 - ++ensayos })); for (const m of r.quitados || []) if (P.celdas(m).every(([x, y]) => !d.ocu[P.ix(x, y, m.n)])) A.objs.push(m); A.rev++; P.proxima(A); H.paga(s, -r.coste); return bien(); }
    // Un escáner o un desvío se pone encima de una cinta y la sustituye. Al venderlo, la cinta sigue ahí
    function sobreBanda(A, tipo, x, y, n) { if (tipo !== 'escaner' && tipo !== 'desvio') return null; const d = P.calc(A), m = P.hay(x, y) && d.ids.get(d.ocu[P.ix(x, y, n)]); return m && m.tipo === 'banda' ? m : null; }

    // ---------- Cómo va y qué conviene ----------
    const ptsEur = (s, u) => u.satN ? .35 / 200 / (.75 + s.rep / 200) * (u.ing || 0) / u.satN : 0;
    // Lo que las maletas costaron una semana: dinero pagado y clientes descontentos
    function perdidas(s, u) { const z = u && u.mal; if (!z) return null; const real = z.rec + z.gar, sat = z.pts * ptsEur(s, u), pos = z.tar * TARDE + z.per * PERDIDA * .6 + z.mul * MULTA; return { real, sat, posible: pos, total: (u.malOn ? real : pos) + sat, z }; }
    function ideas(s) {
      const A = s.apt, d = P.calc(A), R = red(A), e = E(s), u = ult(s), L = [], eur = n => Math.round(n).toLocaleString('es-ES', { useGrouping: 'always' }) + ' €'; if (!u) return L; const z = u.mal, daño = perdidas(s, u), por = daño ? daño.total / Math.max(1, z.tar + z.per + z.mul) : 0, sinRuta = d.L('facturacion').concat(d.L('quiosco')).filter(m => !R.rutas.has(m.id)).length;
      const pagar = (coste, gana, mant) => { const g = gana - mant; return g > 50 ? { gana: g, sem: Math.ceil(coste / g) } : null; };
      const maño = z.ca.mozos * por + z.pts * .5 * ptsEur(s, u); if (z.ca.mozos > 3 && (sinRuta || d.L('cinta').some(m => !R.entrega.has(m.id)))) { const c = pagar(CARRO, maño * .5, SUELDO); L.push({ id: 'mozo', gana: c ? c.gana : 0, texto: `${z.ca.mozos} maletas se quedaron sin mozo a tiempo. Otro por turno cuesta ${eur(2 * SUELDO)} por semana, más ${eur(CARRO)} del carro.`, a: 'malmozos', v: 1, t: 'Contratar dos' }); }
      const paso = (que, cuando, fraccion, texto) => { if (!cuando) return; const c = proponer(s, que); if (!c.ok) { if (fraccion * daño.total > 300) L.push({ id: que, gana: 0, texto: texto + ' ' + c.msg, falla: 1 }); return; } const mant = c.L.reduce((k, q) => k + P.TIPOS[q.tipo].mant, 0), q = pagar(c.coste, fraccion, mant); L.push({ id: que, coste: c.coste, gana: q ? q.gana : 0, sem: q ? q.sem : 0, texto: `${texto} Cuesta ${eur(c.coste)}.${q && q.sem < 150 ? ` Te ahorraría unos ${eur(q.gana)} por semana y se paga en ${q.sem} ${q.sem === 1 ? 'semana' : 'semanas'}.` : ' Todavía no compensa: tus mozos dan abasto.'}`, a: 'malpon', v: que, t: `Ponerlo por ${eur(c.coste)}` }); };
      const quit = (e.moz[0] + e.moz[1]) * SUELDO; paso('sal', sinRuta > 0, maño * .6 + quit * .5, `${sinRuta === 1 ? 'Un mostrador no tiene' : sinRuta + ' mostradores no tienen'} cinta y dependen de los mozos.`); paso('lle', d.L('cinta').some(m => !R.entrega.has(m.id)), maño * .4 + quit * .5, 'Las maletas que llegan van a la recogida en carros.');
      if (R.rutas.size) { const r = [...R.rutas.values()][0]; paso('cla', !r.sala, (z.ca.mozos * .6 + z.per * .8) * por, 'En el muelle se ordenan a mano, y ahí se pierden las que cambian de vuelo.'); paso('esc', !R.escaner, z.mul * MULTA + z.det * 6, 'Sin escáner, los objetos prohibidos se buscan abriendo maletas.'); if (r.sala) paso('alm', !R.alm.length, z.ca.sala * por, 'Las maletas que llegan pronto llenan la sala.'); paso('des', R.grupos.some(g => g.cruce), z.ca.cinta * por + 200, 'Hay cruces de cintas sin desvío, y ahí se atascan.'); }
      return L.sort((a, b) => b.gana - a.gana || (a.coste || 0) - (b.coste || 0));
    }
    function fallos(s) { const A = s.apt, R = red(A), d = P.calc(A), L = []; for (const g of R.mudo) { const o = [...g.ob.keys()], t = k => o.some(m => k.includes(m.tipo)); L.push({ id: g.q[0].m.id, texto: t(['facturacion', 'quiosco']) && t(['cinta']) && !t(['muelle']) ? 'Una cinta une mostradores con la recogida, pero no pasa por ningún muelle.' : t(['facturacion', 'quiosco']) ? 'Una cinta sale de un mostrador y no llega a ningún muelle ni a una sala con salida.' : t(['cinta']) ? 'Una cinta llega a la recogida, pero no viene de ningún muelle.' : 'Hay un tramo de cinta que no une nada.' }); } for (const g of R.grupos) if (g.sal && [...g.ob.keys()].some(m => m.tipo === 'cinta')) L.push({ id: g.q[0].m.id, texto: 'La misma cinta toca mostradores y recogida. Sirve solo para las que salen: separa las dos.' }); for (const m of d.L('clasif')) if (!R.sale(m)) L.push({ id: m.id, texto: 'La sala de clasificación no está unida a ningún muelle.' }); for (const m of d.L('almacen')) if (!R.alm.includes(m)) L.push({ id: m.id, texto: 'El almacén de maletas no toca ninguna cinta ni sala.' }); return L; }
    // Resumen de ahora mismo
    function ahora(s) { const e = E(s), n = {}; for (const b of e.b) n[b.e] = (n[b.e] || 0) + 1; const q = (...k) => k.reduce((z, x) => z + (n[x] || 0), 0); return { total: e.b.length, mostrador: q('mos'), mano: q('car', 'mon', 'llg'), cintas: q('cin', 'ci2', 'cil'), sala: q('cla', 'alm'), muelle: q('mue'), pista: q('tro', 'des'), bodega: q('bod'), recogida: q('rec'), mozos: mozos(s), ocupados: e.tar.length }; }

    // ---------- Dónde está cada maleta ----------
    const punto = (L, k) => { if (!L || !L.length) return null; if (L.length < 2) return L[0]; let tot = 0; const l = []; for (let i = 1; i < L.length; i++) { const z = (L[i][2] || 0) !== (L[i - 1][2] || 0) ? 1 : Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]); l.push(z); tot += z; } let q = cl(k, 0, 1) * tot; for (let i = 0; i < l.length; i++) { if (q <= l[i] || i === l.length - 1) { const f = l[i] ? cl(q / l[i], 0, 1) : 0, a = L[i], b = L[i + 1]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, f < .5 ? a[2] || 0 : b[2] || 0, Math.atan2(b[1] - a[1], b[0] - a[0])]; } q -= l[i]; } };
    const enRed = L => L.map(q => [q.x + .5, q.y + .5, q.n]);
    function centro(d, id) { const m = d.ids.get(id); if (!m) return null; const z = P.medidas(m); return [m.x + z.w / 2, m.y + z.h / 2, m.n || 0, 0, z]; }
    function sitio(s, b, t) {
      const A = s.apt, d = P.calc(A), R = red(A), k = b.t1 > b.t0 ? (t - b.t0) / (b.t1 - b.t0) : 1, h = b.i, monton = c => { if (!c) return c; const z = c[4] || { w: 1, h: 1 }, nx = Math.max(2, Math.floor((z.w - .2) / .42)), ny = Math.max(2, Math.floor((z.h - .2) / .36)), i = h % (nx * ny); return [c[0] + (i % nx - (nx - 1) / 2) * (z.w - .3) / nx, c[1] + (Math.floor(i / nx) - (ny - 1) / 2) * (z.h - .3) / ny, c[2], 0]; }, pu = () => { const c = b.m ? centro(d, b.m) : portal(A) && [portal(A).x + .5, portal(A).y + .5, 0]; return monton(c); };
      if (b.e === 'mos') { const f = P.frente(A, b.o, 0), c = centro(d, b.o); return c && [c[0] + (h % 4 - 1.5) * .32, c[1] + (f && f[1] < c[1] ? .75 : -.75) - Math.floor(h / 4) % 5 * .2, c[2], 0]; } // como mucho cinco filas: las demás van encima
      if (b.e === 'car') { const q = E(s).tar.find(z => z.i === b.tk); return q ? carro(s, q, t) : pu(); }
      if (b.e === 'cin') { const r = R.rutas.get(b.x); return r ? punto(enRed(r.L), k) : pu(); } if (b.e === 'ci2') { const m = d.ids.get(b.x), r = m && R.sale(m); return r && r.L.length ? punto(enRed(r.L), k) : pu(); } if (b.e === 'cil') { const r = R.entrega.get(b.x); return r ? punto(enRed(r.L), k) : pu(); }
      if (b.e === 'cla') return monton(centro(d, b.k)); if (b.e === 'alm') return monton(centro(d, b.a)); if (b.e === 'tro' || b.e === 'des') { const v = viaPuesto(A, b.m, b.u); return v && punto(b.e === 'des' ? v.L.slice().reverse() : v.L, cl(k, 0, 1)); } if (b.e === 'bod') { const p = d.puestos.find(q => q.id === b.u); return p && [p.cx, p.cy, 0, 0]; }
      if (b.e === 'rec') return monton(centro(d, b.c)); return pu();
    }
    // Un mozo con su carro: vacío a la ida y lleno a la vuelta, o al revés si entrega
    function carro(s, q, t) { const A = s.apt; if (q.k === 'o') { const c = centro(P.calc(A), q.o) || (portal(A) && [portal(A).x, portal(A).y, 0]); return c && [c[0] + Math.sin(t * 3 + q.i) * .8, c[1] + .9, c[2], 0, 1]; } const v = viaMano(A, q.o); if (!v) return null; const L = v.L.map(c => [c[0] + .5, c[1] + .5, c[2] || 0]), ida = q.t1 - q.t0, k = t < q.t1 ? (t - q.t0) / Math.max(.1, ida) : 1 - (t - q.t1 - 1) / Math.max(.1, ida), z = punto(L, cl(k, 0, 1)); if (t >= q.t1) z[3] = (z[3] || 0) + Math.PI; z[4] = q.k === 'r' ? t >= q.t1 : t < q.t1 + .5; return z; }
    const ESTADO = { mos: 'Junto al mostrador, esperando a un mozo', car: 'En el carro de un mozo', cin: 'En la cinta', cla: 'En clasificación', alm: 'Guardada en el almacén', ci2: 'Camino del muelle', mon: 'En el muelle, por ordenar', mue: 'Lista en el muelle', tro: 'Camino del avión', bod: 'En la bodega', des: 'Bajando del avión', llg: 'En el muelle, camino de la recogida', cil: 'En la cinta de llegadas', rec: 'En la cinta de recogida' };

    function valido(m) { return !!m && Array.isArray(m.b) && m.b.length < 8000 && Array.isArray(m.tar) && Array.isArray(m.tro) && Array.isArray(m.moz) && m.moz.length === 2 && m.moz.every(n => Number.isInteger(n) && n >= 0 && n <= 20) && Number.isInteger(m.car) && m.car >= 0 && !!m.lt && Number.isFinite(m.rng) && Number.isFinite(m.nid) && Number.isFinite(m.deb) && !!m.pol && TARIFAS.includes(m.pol.f) && !!KILOS[m.pol.kg]; }
    const agil = (A, m) => A.mal && A.mal.on && red(A).rutas.has(m.id) ? .9 : 1;
    return { E, activo, normas, tick, red, portal, viaPuesto, viaMano, mozos, sueldos, factor, porViajero, gusto, cuota, ajusta, consejo, arranque, empezar, dejar, mozo, proponer, construir, deshacer, sobreBanda, ideas, fallos, ahora, sitio, carro, perdidas, de, valido, ESTADO, TARIFAS, KILOS, CARRO, SUELDO, LIBRES, PRIORIDAD, GARANTIA, PLAZO, TARDE, PERDIDA, MULTA, vacio, gancho: { factura, llegan, cinta, espera, cierra, anula, factor, sueldos, agil } };
  }
  const E1 = { crear, SALAS, RED }; raiz.Maletas = E1; if (typeof module !== 'undefined') module.exports = E1;
})(typeof window !== 'undefined' ? window : globalThis);
