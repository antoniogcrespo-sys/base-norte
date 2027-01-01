// Pista, cabeceras y puestos satélite. No conoce la pantalla.
(function (raiz) {
  function crear(D, P, H) {
    const DIA = 1440, SIN = 'No tienes dinero suficiente.', mal = msg => ({ ok: false, msg }), LADOS = { oeste: 'oeste', este: 'este' };
    const meta = (lado, x, y) => y === P.PISTA.y1 + 1 && (lado === 'oeste' ? x >= P.PISTA.x0 && x <= P.PISTA.x0 + 4 : x >= P.PISTA.x1 - 5 && x < P.PISTA.x1 - 1);
    const memo = { rev: -1, A: null, r: {} };
    // Tramo de rodaje más corto que une lo que ya hay con una cabecera, sin tocar ningún objeto
    function ruta(A, lado) {
      if (memo.A !== A || memo.rev !== A.rev) { memo.A = A; memo.rev = A.rev; memo.r = {}; } if (memo.r[lado]) return memo.r[lado];
      const d = P.calc(A), previo = new Map(), Q = [], clave = (x, y) => x + ',' + y, obra = new Set(A.obras.flatMap(o => o.celdas));
      const libre = (x, y) => (y > P.PISTA.y1 + 1 || meta(lado, x, y)) && [0, 1].every(i => [0, 1].every(j => { const a = x + i, b = y + j; if (!P.hay(a, b) || b > P.via(A) - 12 || P.natural(A, a, b)) return false; const k = P.ix(a, b); return !d.ocu[k] && !d.suelo[k] && !obra.has(k); }));
      for (const m of A.objs) if (m.tipo === 'rodaje') { previo.set(clave(m.x, m.y), null); Q.push([m.x, m.y]); }
      for (let i = 0; i < Q.length; i++) { const [x, y] = Q[i]; if (i >= 0 && previo.get(clave(x, y)) && meta(lado, x, y)) { const L = []; let c = [x, y]; while (c && previo.get(clave(...c))) { L.push(c); c = previo.get(clave(...c)); } return memo.r[lado] = L.reverse(); }
        for (const [a, b] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) { const n = [x + a, y + b], k = clave(...n); if (previo.has(k) || !libre(...n)) continue; previo.set(k, [x, y]); Q.push(n); } }
      return memo.r[lado] = [];
    }
    const unida = (A, lado) => P.calc(A).cabeceras[lado], enObra = (A, lado) => !unida(A, lado) && A.objs.some(m => m.tipo === 'rodaje' && m.listo > 0 && !m.hecho && meta(lado, m.x, m.y));
    // Espera semanal en la pista con el horario de ahora y con otro tiempo de ocupación
    const espera = (s, oc) => H.franjas(s, oc).espera;
    function estado(s) {
      const A = s.apt, d = P.calc(A), hoy = espera(s), con = q => espera(s, Object.assign({ a: d.ocA, d: d.ocD }, q)), una = d.cabeceras.oeste || d.cabeceras.este, base = d.cabeceras.oeste && d.cabeceras.este ? 3 : una ? 5 : 7;
      const cab = Object.keys(LADOS).map(lado => { const si = d.cabeceras[lado], L = si ? [] : ruta(A, lado), b = una && !si ? 3 : 5, menos = base - b; return { lado, unida: si, obra: enObra(A, lado), n: L.length, coste: L.length * P.TIPOS.rodaje.coste, mant: L.length * P.TIPOS.rodaje.mant, espera: si ? hoy : con({ a: Math.max(1, d.ocA - menos), d: Math.max(1, d.ocD - menos) }) }; });
      const mej = Object.entries(P.PISTAS).map(([k, q]) => ({ k, q, hecha: !!(A.pm && A.pm[k]), obra: A.pmObra && A.pmObra[k] || 0, falta: k === 'apartadero' && !una ? 'Antes hay que unir una cabecera al rodaje.' : '', espera: k === 'salidas' ? con({ a: Math.max(1, d.ocA - 1) }) : k === 'apartadero' ? con({ d: Math.max(1, d.ocD - 1) }) : hoy }));
      return { ocA: d.ocA, ocD: d.ocD, hora: H.ops && H.ops().lento(s) ? H.ops().porHora(s) : A.p2 ? Math.floor(60 / d.ocA) + Math.floor(60 / d.ocD) : Math.floor(60 / d.ocup), espera: hoy, cab, mej };
    }
    function mejorar(s, k) {
      const A = s.apt, q = P.PISTAS[k]; if (!q) return mal('Esa mejora no existe.'); if (A.pm && A.pm[k]) return mal('Ya la tienes.'); if (A.pmObra && A.pmObra[k]) return mal('La obra ya está en marcha.'); const c = P.calc(A).cabeceras;
      if (k === 'apartadero' && !c.oeste && !c.este) return mal('Antes hay que unir una cabecera al rodaje.'); if (s.caja < q.coste) return mal(SIN); H.paga(s, q.coste); (A.pmObra = A.pmObra || {})[k] = s.t + q.dias * DIA; return { ok: true };
    }
    function conectar(s, lado) {
      const A = s.apt; if (!LADOS[lado]) return mal('Esa cabecera no existe.'); if (unida(A, lado)) return mal('Esa cabecera ya está unida.'); if (enObra(A, lado)) return mal('La obra ya está en marcha.');
      const L = ruta(A, lado); if (!L.length) return mal('No hay paso libre hasta esa cabecera. Mueve o vende lo que estorba.'); const coste = L.length * P.TIPOS.rodaje.coste; if (s.caja < coste) return mal(SIN);
      H.paga(s, coste); for (const [x, y] of L) A.objs.push({ id: A.nid++, tipo: 'rodaje', x, y, listo: s.t + P.TIPOS.rodaje.dias * DIA }); P.proxima(A); A.rev++; return { ok: true, n: L.length };
    }
    function diario(s) { const A = s.apt; let L = []; for (const k in A.pmObra || {}) if (s.t >= A.pmObra[k]) { delete A.pmObra[k]; (A.pm = A.pm || {})[k] = 1; A.rev++; L.push(P.PISTAS[k].nombre); } if (A.p2Obra && s.t >= A.p2Obra) { delete A.p2Obra; A.p2 = 1; A.pista2 = 0; A.rev++; L.push('Segunda pista'); } for (const m of A.objs) if (m.nuevo && s.t >= m.nuevo.listo) { const o = A.objs.find(x => x.id === m.par); m.con = m.nuevo.con; m.pag = m.nuevo.pag; if (o) o.con = m.con; delete m.nuevo; delete m.lt; A.rev++; L.push(P.ENLACES[m.con].nombre); } return L; }
    // Une un puesto a una puerta concreta, siempre en autobús. Sin puerta, vuelve a la más cercana
    function satelite(s, id, puerta) {
      const A = s.apt, d = P.calc(A), m = d.ids.get(id), p = d.puestos.find(q => q.id === id); if (!m || !p) return mal('Ese puesto no está en servicio.'); if (!puerta) { delete m.sat; A.rev++; return { ok: true, msg: 'El puesto usa otra vez la puerta más cercana.' }; }
      if (m.pas) return mal('Este puesto tiene pasarela: no necesita autobús.'); if (!d.L('puerta').some(g => g.id === puerta)) return mal('Esa puerta no está en servicio.'); m.sat = puerta; A.rev++; return { ok: true, msg: 'Puesto satélite: sus viajeros irán en autobús desde esa puerta.' };
    }
    // ---------- Edificio satélite: dónde caben los accesos y cuánto cuesta cada conexión ----------
    const sm = { A: null, rev: -1, r: null };
    function sitios(s0, q) {
      const s = Object.assign({}, s0, { apt: Object.assign({}, s0.apt, { objs: s0.apt.objs.slice() }) }), A = s.apt, d = P.calc(A), C = q.celdas.map(P.xy), cx = C.reduce((n, c) => n + c[0], 0) / C.length, cy = C.reduce((n, c) => n + c[1], 0) / C.length, cabe = (x, y) => P.comprobar(A, 'acceso', x, y, 0, undefined, 0).ok;
      const T = []; for (let y = 16; y < P.Y1 - 1; y++) for (let x = P.X0; x < P.X1 - 1; x++) { const i = P.ix(x, y); if (d.suelo[i] === 2 && !d.edif[i] && cabe(x, y)) T.push({ x, y, z: Math.abs(x - cx) + Math.abs(y - cy) }); } T.sort((a, b) => a.z - b.z);
      const antes = P.problemas(s).length, prueba = (L, otro) => { for (const c of L.slice(0, 40)) { const m = { id: -7, tipo: 'acceso', x: c.x, y: c.y, listo: 0, con: 'bus', par: -8 }; A.objs.push(m); A.rev++; const mal1 = P.problemas(s).length > antes; A.objs.pop(); A.rev++; if (!mal1) return c; } return null; };
      const a = prueba(T); let b = null; if (a) { const Z = C.filter(([x, y]) => cabe(x, y)).map(([x, y]) => ({ x, y, z: Math.abs(x - a.x) + Math.abs(y - a.y) })).sort((x, y) => x.z - y.z); b = prueba(Z); } return a && b ? { a, b } : null;
    }
    const suyos = (A, q) => A.objs.filter(m => m.tipo === 'acceso' && q.celdas.includes(P.ix(m.x, m.y))).map(m => m.pri ? m : A.objs.find(o => o.id === m.par)).find(Boolean) || null;
    function satelites(s) {
      const A = s.apt; if (sm.A === A && sm.rev === A.rev) return sm.r; const N = P.calc(A).sats.length, r = [];
      for (let i = 0; i < N; i++) {
        const d = P.calc(A), q = d.sats[i], pri = suyos(A, q), par = pri && A.objs.find(o => o.id === pri.par), W = pri ? null : sitios(s, q), n = pri && par ? P.lejosDe(pri, par) : W ? P.lejosDe(W.a, W.b) : 0, dd = P.calc(A), G = dd.L('puerta').filter(g => dd.edif[P.ix(g.x, g.y)] === q.k), ids = new Set(G.map(g => g.id));
        r.push({ clave: q.clave, n: q.celdas.length, puertas: G.length, puestos: dd.puestos.filter(p => ids.has(p.puerta)).length, ids: dd.puestos.filter(p => ids.has(p.puerta)).map(p => p.id), tipo: q.con ? q.con.tipo : null, obra: pri && pri.listo > 0 && !pri.hecho ? { con: pri.con, listo: pri.listo } : pri && pri.nuevo || null, W, lejos: n, cabe: !!(pri || W),
          op: Object.entries(P.ENLACES).map(([k, E]) => ({ k, E, cap: Math.round(E.cap * (P.mej(A).cap || 1)), coste: Math.round((E.fijo + E.por * n) * (P.mej(A).sat || 1)), mant: E.mant + E.mantC * n, min: E.min(n) })) });
      }
      sm.A = A; sm.rev = A.rev; return sm.r = r;
    }
    // Aviones que han usado los puestos de un satélite esta semana y la pasada
    function usoDe(s, q) { const suma = w => { const n = w && w.est && w.est.puN || {}; return q.ids.reduce((k, i) => k + (n[i] || 0), 0); }; return { ahora: suma(s.semana), antes: s.historial.length ? suma(s.historial[s.historial.length - 1]) : null }; }
    function usoSat(s, k) { if (![-1, 0, 1].includes(k)) return mal('Ese reparto no existe.'); s.apt.usoSat = k; return { ok: true }; }
    function enlazar(s, clave, k) {
      const A = s.apt, E = P.ENLACES[k], q = satelites(s).find(z => z.clave === clave); if (!E) return mal('Esa conexión no existe.'); if (!q) return mal('Ese edificio satélite ya no está.'); if (q.obra) return mal('La obra ya está en marcha.'); if (q.tipo === k) return mal('Ya tiene esa conexión.');
      if (!q.cabe) return mal('No hay sitio para los accesos: deja libres dos por dos casillas en el embarque de la terminal y en el satélite.'); const c = q.op.find(o => o.k === k).coste; if (s.caja < c) return mal(SIN); H.paga(s, c); const listo = s.t + E.dias * DIA, pri = suyos(A, P.calc(A).sats.find(z => z.clave === clave));
      if (pri) { pri.nuevo = { con: k, listo, pag: c }; A.rev++; return { ok: true, dias: E.dias }; }
      const a = { id: A.nid++, tipo: 'acceso', x: q.W.a.x, y: q.W.a.y, de: s.t, listo, con: k, pri: 1, pag: c }, b = { id: A.nid++, tipo: 'acceso', x: q.W.b.x, y: q.W.b.y, de: s.t, listo, con: k, par: a.id }; a.par = b.id; A.objs.push(a, b); P.proxima(A); A.rev++; return { ok: true, dias: E.dias };
    }
    // ---------- Segunda pista: aterrizajes en la nueva y despegues en la de siempre ----------
    const movMax = s => Math.max(s.semana.est && s.semana.est.mov || 0, ...s.historial.map(h => h.est && h.est.mov || 0));
    function segunda(s) { const A = s.apt, d = P.calc(A), R = D.BASE.reserva, Z = R ? Object.assign({}, P.PISTA2, R) : P.PISTA2, mov = movMax(s), inv = !!R || !!P.mej(A).pista2, una = d.cabeceras.oeste || d.cabeceras.este; return Object.assign({ hecha: !!A.p2, obra: A.p2Obra || 0, mov, inv, abierta: inv || mov >= Z.hito, reserva: !!R, falta: D.BASE.unaPista ? 'Aquí no cabe otra pista: solo puedes sacar más partido a la que tienes.' : una ? '' : 'Antes hay que unir una cabecera al rodaje.', espera: A.p2 ? null : H.franjas(s, { a: d.ocA - d.mezcla, d: d.ocD - d.mezcla, dos: 1 }).espera, hora: H.ops().lento(s) ? 2 * Math.floor(60 / H.ops().separa(s)) : Math.floor(60 / (d.ocA - d.mezcla)) + Math.floor(60 / (d.ocD - d.mezcla)) }, Z); }
    function construir2(s) { const A = s.apt, q = segunda(s); if (q.hecha) return mal('Ya tienes la segunda pista.'); if (q.obra) return mal('La obra ya está en marcha.'); if (!q.abierta) return mal(`Investiga «Segunda pista» o llega a ${q.hito} movimientos en una semana.`); if (q.falta) return mal(q.falta); if (s.caja < q.coste) return mal(SIN); H.paga(s, q.coste); A.p2Obra = s.t + q.dias * DIA; A.rev++; return { ok: true }; }
    // Carretera de servicio: lo que falta por asfaltar para llegar a los puestos indicados, o a todos los de autobús
    const trazos = new WeakMap();
    function carreteras(s, id) {
      const A = s.apt, d = P.calc(A), k = id || 0; let m = trazos.get(d); if (!m) trazos.set(d, m = new Map()); if (m.has(k)) return m.get(k);
      const F = d.puestos.filter(p => p.modo === 'bus' && (!id || p.id === id)).map(p => mas => P.viaPuesto(A, p, mas)).concat(id ? [] : d.sats.filter(q => q.con && q.con.tipo === 'bus').map(q => mas => P.viaAcceso(A, q.con, mas))), R = F.map(f => f());
      // Cada recorrido aprovecha la carretera de los anteriores; se repasan hasta que no falte nada
      const mas = new Set(); for (let v = 0, n = -1; v < 6 && n !== mas.size; v++) { n = mas.size; for (const f of F) { const r = f(mas); if (r) for (const [x, y] of r.falta) mas.add(P.ix(x, y)); } }
      const T = P.TIPOS.carretera, n = mas.size, r = { L: [...mas].map(i => P.xy(i)), n, rutas: R.length, sinPaso: R.filter(r => !r).length, asfalto: R.length ? R.reduce((k, r) => k + (r ? r.asfalto : 0), 0) / R.length : 0, coste: n * T.coste, mant: n * T.mant }; m.set(k, r); return r;
    }
    function trazar(s, id) {
      const A = s.apt, q = carreteras(s, id); if (!q.rutas) return mal('Ningún puesto embarca en autobús.'); if (!q.n) return mal(q.sinPaso ? 'No hay paso libre para el autobús: algo cierra el camino.' : 'La carretera ya está completa.'); if (s.caja < q.coste) return mal(SIN);
      H.paga(s, q.coste); const ids = []; for (const [x, y] of q.L) { ids.push(A.nid); A.objs.push({ id: A.nid++, tipo: 'carretera', x, y, de: s.t, listo: 0 }); } A.rev++; return { ok: true, n: q.n, coste: q.coste, ids };
    }
    // Camiones de servicio: lo que falta para que vayan siempre por carretera, con un túnel donde no haya otro paso
    function camiones(s, id) {
      const A = s.apt, d = P.calc(A), k = id || 0; const m = d.caminos.plan; if (m.has(k)) return m.get(k);
      const Q = d.puestos.filter(p => !id || p.id === id), hoy = Q.map(p => Object.values(P.viasServicio(A, p)).filter(Boolean)), mas = new Set(); let imposible = 0;
      for (let v = 0, n = -1; v < 4 && n !== mas.size; v++) { n = mas.size; imposible = 0; for (const p of Q) for (const c of ['combustible', 'rampa']) { if (!d.L(c).length) continue; let q = P.viasServicio(A, p, mas)[c]; if (!q.r) q = P.viasServicio(A, p, mas, 1)[c]; if (!q.r) { imposible++; continue; } for (const [x, y] of q.r.falta) mas.add(P.ix(x, y)); for (const [x, y] of q.r.cava || []) mas.add(P.ix(x, y, -1)); } }
      const L = [...mas].map(i => P.xy(i)), tu = L.filter(q => q[2] < 0).length, ca = L.length - tu, T = P.TIPOS, bien = hoy.filter(V => V.length && V.every(q => q.r && !q.r.falta.length)).length, sin = hoy.filter(V => V.some(q => !q.r)).length;
      const r = { L, tu, ca, n: L.length, puestos: Q.length, bien, sin, imposible, base: d.L('rampa').length + d.L('combustible').length > 0, coste: ca * T.carretera.coste + tu * T.tunel.coste, mant: ca * T.carretera.mant + tu * T.tunel.mant }; m.set(k, r); return r;
    }
    function trazarCamiones(s, id) {
      const A = s.apt, q = camiones(s, id); if (!q.n) return mal(q.imposible ? 'No hay paso ni por debajo: algo cierra el camino.' : 'Los camiones ya van siempre por carretera.'); if (s.caja < q.coste) return mal(SIN);
      H.paga(s, q.coste); const ids = []; for (const [x, y, n] of q.L) { ids.push(A.nid); A.objs.push(Object.assign({ id: A.nid++, tipo: n < 0 ? 'tunel' : 'carretera', x, y, de: s.t, listo: 0 }, n < 0 ? { n: -1 } : {})); } A.rev++; return { ok: true, ca: q.ca, tu: q.tu, coste: q.coste, ids };
    }
    // Puerta de la terminal más ancha y automática
    function automatica(s, id) { const m = P.calc(s.apt).ids.get(id); if (!m || m.tipo !== 'entrada' && m.tipo !== 'salida' && m.tipo !== 'paso') return mal('Solo vale para las puertas y el paso de salida.'); if (m.auto) return mal('Ya es automática.'); if (s.caja < P.PUERTA.coste) return mal(SIN); H.paga(s, P.PUERTA.coste); m.auto = 1; s.apt.rev++; return { ok: true }; }
    return { carreteras, trazar, camiones, trazarCamiones, satelites, usoDe, usoSat, enlazar, segunda, construir2, automatica, estado, mejorar, conectar, diario, satelite, ruta };
  }
  const E = { crear }; raiz.Pista = E; if (typeof module !== 'undefined') module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);
