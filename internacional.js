// Embarque internacional separado por pasaportes: qué hace falta, una propuesta hecha con cabeza y cómo deshacerla. No sabe nada de la pantalla.
(function (raiz) {
  const SEM = 7 * 1440, VEC = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  function crear(D, P, H) {
    const mal = msg => ({ ok: false, msg }), on = s => !!s.eco && s.eco.v === 2, copia = A => Object.assign({}, A, { objs: A.objs.map(m => Object.assign({}, m)) });
    // Salidas de la semana que cruzan una frontera: cuántas, y cuántas puertas piden a la vez
    function demanda(s) {
      const L = [], T = [0, 0, 0, 0], N = [0, 0, 0, 0]; let n = 0, tot = 0; const mete = (ciudad, t, dura, m) => { const k = D.MODELOS[m].tam; tot++; if (!D.frontera(ciudad)) { N[k]++; return; } n++; T[k]++; L.push([t, 1], [t + dura, -1]); };
      for (const c of s.apt.contratos) for (let d = 0; d < 7; d++) if (P.vuela(c, d)) mete(c.ciudad, d * 1440 + c.hora, P.ESCALA, c.modelo); for (const a of s.aviones) for (const p of a.plan) mete(p.dest, p.dia * 1440 + p.dep - 60, 60, a.modelo);
      let k = 0, pico = 0; for (const [, v] of L.sort((a, b) => a[0] - b[0] || a[1] - b[1])) { k += v; pico = Math.max(pico, k); } return { n, tot, pico, T, N };
    }
    function estado(s) {
      const A = s.apt, d = P.calc(A), q = demanda(s), dentro = d.L('puerta').filter(g => P.frente(A, g.id, 3)), X = P.cruces(A), ids = new Set(dentro.map(g => g.id)), u = s.historial[s.historial.length - 1];
      return Object.assign(q, { hay: d.intl.size > 0, n3: d.intl.size, puertas: dentro.length, total: d.L('puerta').length, puestos: d.puestos.filter(p => ids.has(p.puerta)).length, cabinas: X.length, sueltas: d.L('pasaporte').length - X.length, lista: !!(dentro.length && X.length), mant: d.intl.size * P.INTL.mant, gasto: u && u.gInt || 0, pasan: u && u.nInt || 0, sin: u && u.sinPas || 0 });
    }
    // Cuántos de esos vuelos tendrían un puesto de su tamaño con puerta en su parte
    const sirve = (T, L) => { const m = Math.max(0, ...L.map(p => p.tam)); return T.reduce((n, x, k) => n + (k <= m ? x : 0), 0); };
    const memo = { A: null, k: '', r: null };
    // Corta el embarque con una línea recta y se queda con el lado que menos molesta: bastantes puertas, sin partir objetos ni filas y con sitio para las cabinas
    function propon(s) {
      const A = s.apt, k = A.rev + '/' + A.contratos.length + '/' + s.aviones.length; if (memo.A === A && memo.k === k) return memo.r; memo.A = A; memo.k = k; return memo.r = busca(s);
    }
    const VENDE = ['libre', 'tienda', 'cafeteria', 'restaurante', 'maquina', 'prensa', 'farmacia'], GRUPOS = [['aseos'], ['cafeteria', 'restaurante', 'maquina'], ['tienda', 'libre', 'prensa']];
    // De una sola pieza: con dos trozos sueltos habría que salir de uno para ir al otro
    const unida = T => { const L = [T.values().next().value], V = new Set(L); while (L.length) { const [x, y, n] = P.xy(L.pop()); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const j = P.hay(x + a, y + b) ? P.ix(x + a, y + b, n) : -1; if (T.has(j) && !V.has(j)) { V.add(j); L.push(j); } } } return V.size === T.size; };
    function busca(s) {
      const A = s.apt, d = P.calc(A), q = demanda(s); if (d.intl.size) return mal('Ya tienes una zona internacional. Puedes cambiarla pintando.'); const todas = d.L('puerta'); if (todas.length < 2) return mal('Hacen falta al menos dos puertas: una para cada parte.');
      const parte = q.tot ? q.n / q.tot : .34, quiero = Math.max(1, Math.min(Math.max(q.pico, Math.round(todas.length * parte)), todas.length - 1)), cabN = Math.min(4, Math.max(1, Math.ceil((H.pasaportes(s).cabinas || 1) * Math.max(1, q.pico / 2)))), pu = d.puestos.filter(p => p.puerta != null), cand = [];
      const sitio = m => P.ix(m.x, m.y, m.n), emb = k => d.L(k).filter(m => d.suelo[sitio(m)] === 2), antes = GRUPOS.map(G => G.flatMap(emb).length), ventas = VENDE.flatMap(emb), plantas = new Map(); for (const g of todas) { const k = d.edif[P.ix(g.x, g.y)] + '/' + (g.n || 0); plantas.set(k, (plantas.get(k) || []).concat(g)); }
      // Se prueba cada edificio y cada planta con puertas
      for (const [k, puertas] of plantas) {
        const [ed, n0] = k.split('/').map(Number), C = [], g0 = P.capa(n0) * P.GN; for (let i = 0; i < P.GN; i++) if (d.suelo[g0 + i] === 2 && d.edif[i] === ed) C.push(g0 + i);
        const O = A.objs.filter(m => P.TIPOS[m.tipo].dentro && (m.n || 0) === n0 && P.celdas(m).some(([x, y]) => P.hay(x, y) && d.suelo[P.ix(x, y, n0)] === 2 && d.edif[P.ix(x, y)] === ed));
        for (const eje of [0, 1]) for (const lado of [1, -1]) for (const c of [...new Set(C.map(i => P.xy(i)[eje]))].sort((a, b) => a - b).slice(1, -1)) {
          const en = v => lado > 0 ? v >= c : v <= c, dentro = puertas.filter(g => P.celdas(g).every(z => en(z[eje]))), n = dentro.length; if (!n || n >= todas.length) continue; if (O.some(m => { const L = P.celdas(m).map(z => en(z[eje])); return L.some(Boolean) && !L.every(Boolean); })) continue;
          const Z = C.filter(i => en(P.xy(i)[eje])), T = new Set(Z); if (!unida(T) || P.tapaIntl(A, T)) continue; const G = new Set(dentro.map(g => g.id)), den = pu.filter(p => G.has(p.puerta)), fue = pu.filter(p => !G.has(p.puerta)); if (!den.length || !fue.length) continue;
          const quedan = q.n - sirve(q.T, den) + q.tot - q.n - sirve(q.N, fue), cortos = Math.max(0, Math.min(q.pico, pu.length - 1) - den.length), suyo = m => T.has(sitio(m)), vacia = GRUPOS.filter((G, i) => antes[i] && !G.flatMap(emb).some(m => !suyo(m))).length, vende = ventas.length ? ventas.filter(suyo).length / ventas.length : 0;
          cand.push({ eje, lado, c, Z, n, n0, vacia, bien: q.n ? sirve(q.T, den) / q.n : 1, nota: 3000 * quedan / Math.max(1, q.tot) + 300 * cortos + Math.abs(n - quiero) * 400 + 900 * vacia + 1200 * Math.max(0, vende - parte) + Z.length - 60 * (d.L('aseos').some(suyo) ? 1 : 0) });
        }
      }
      const buenos = cand.filter(x => x.bien >= .5); if (cand.length && !buenos.length) return mal('Los aviones internacionales no caben en los puestos de ninguna parte que se pueda separar. Construye otra puerta junto a un puesto de su tamaño y vuelve a mirar.'); let dos = null, mejor = 1e9;
      for (const x of buenos.sort((a, b) => a.nota - b.nota).slice(0, 40)) { const r = monta(s, x, cabN); if (!r) continue; const k = x.nota + 450 * (cabN - r.cab.length); if (k < mejor) { mejor = k; dos = r; } }
      return dos || mal('No encuentro un corte limpio: hay objetos o filas en medio, o no queda sitio para las cabinas. Mueve algo, o pinta tú la zona en Construir.');
    }
    function monta(s, x, cabN) {
      const A = copia(s.apt); A.intl = x.Z.slice(); A.rev = s.apt.rev + .5; let d = P.calc(A); const T = new Set(x.Z), n0 = x.n0, viejas = d.L('pasaporte').filter(m => !P.cruces(A).includes(m)).map(m => m.id), r = x.eje ? 0 : 1, M = [], sitio = [];
      // La cabina ocupa la primera línea de la zona internacional, a lo largo del cristal, con paso libre por los dos lados
      const filaX = [...new Set(x.Z.map(i => P.xy(i)[1 - x.eje]))].sort((a, b) => a - b); for (const v of filaX) { const a = x.eje ? v : x.c, b = x.eje ? x.c : v, L = [0, 1].map(j => x.eje ? [a + j, b] : [a, b + j]), da = x.eje ? 0 : x.lado, db = x.eje ? x.lado : 0, libre = (p, q, z) => { const i = P.hay(p, q) ? P.ix(p, q, n0) : -1; return i >= 0 && d.suelo[i] === 2 && !d.ocu[i] && !d.enFila.has(i) && T.has(i) === z; }; if (L.every(([p, q]) => libre(p, q, true) && libre(p + da, q + db, true) && libre(p - da, q - db, false) && libre(p - 2 * da, q - 2 * db, false))) sitio.push([a, b]); }
      const cs = d.L('control').map(c => P.frente(A, c.id, 2)).filter(Boolean); if (!cs.length || d.L('paso').some(m => !P.frente(A, m.id, 2))) return null; const cerca = z => Math.min(...cs.map(c => Math.hypot(c[0] - z[0], c[1] - z[1]))); sitio.sort((a, b) => cerca(a) - cerca(b));
      const usados = []; for (const z of sitio) { if (usados.length >= cabN) break; if (usados.some(u => Math.abs(u[0] - z[0]) + Math.abs(u[1] - z[1]) < 2)) continue; const id = viejas[usados.length], c = P.comprobar(A, 'pasaporte', z[0], z[1], r, id, n0); if (!c.ok) continue; if (id) { const m = A.objs.find(o => o.id === id); m.x = c.x; m.y = c.y; if (r) m.r = 1; else delete m.r; if (n0) m.n = n0; else delete m.n; M.push({ id, x: c.x, y: c.y, r }); } else { A.objs.push(Object.assign({ id: -9 - usados.length, tipo: 'pasaporte', x: c.x, y: c.y, listo: 0 }, r ? { r: 1 } : {}, n0 ? { n: n0 } : {})); M.push({ x: c.x, y: c.y, r }); } usados.push(z); A.rev += .01; }
      if (!M.length) return null; d = P.calc(A); const X = P.cruces(A), llega = (f, id, modo) => f && P.campo(A, id, modo)[P.ix(f[0], f[1], f[2])] >= 0; if (X.length < M.length) return null;
      // Todo lo que antes se alcanzaba desde el control tiene que seguir alcanzándose
      const d0 = P.calc(s.apt), f0 = d0.L('control').map(c => P.frente(s.apt, c.id, 2)).filter(Boolean); for (const m of d0.L('puerta').concat(d0.L('aseos'), d0.L('cafeteria'), d0.L('tienda'), d0.L('libre'), d0.L('restaurante'))) { if (!f0.some(f => P.campo(s.apt, m.id, 2)[P.ix(f[0], f[1], f[2])] >= 0)) continue; if (!cs.some(f => llega(f, m.id, 2)) && !X.some(p => llega(P.frente(A, p.id, 3), m.id, 3) && cs.some(f => llega(f, p.id, 2)))) return null; }
      const nuevas = M.filter(m => !m.id).length, W = new Set(x.Z), L = k => d.L(k).filter(m => W.has(P.ix(m.x, m.y, m.n))).length;
      return { ok: true, bien: x.bien, n: n0, vacia: x.vacia, piden: cabN, celdas: x.Z, cab: M, puertas: d.L('puerta').filter(g => P.frente(A, g.id, 3)).length, nuevas, movidas: M.length - nuevas, aseos: L('aseos'), tiendas: ['libre', 'tienda', 'cafeteria', 'restaurante', 'maquina'].reduce((n, k) => n + L(k), 0), coste: x.Z.length * P.INTL.coste + nuevas * P.TIPOS.pasaporte.coste, mant: x.Z.length * P.INTL.mant + nuevas * P.TIPOS.pasaporte.mant };
    }
    function separar(s) {
      if (!on(s)) return mal('Esto es de las partidas que empiezan con el aeropuerto y crecen poco a poco.'); const q = propon(s), A = s.apt; if (!q.ok) return q; if (s.caja < q.coste) return mal('No tienes dinero suficiente.'); const un = { coste: q.coste, ids: [], mov: [] };
      H.paga(s, q.coste); A.intl = q.celdas.slice(); for (const c of q.cab) { if (c.id) { const m = A.objs.find(o => o.id === c.id); un.mov.push([m.id, m.x, m.y, m.r || 0, m.n || 0]); m.x = c.x; m.y = c.y; if (c.r) m.r = 1; else delete m.r; if (q.n) m.n = q.n; else delete m.n; } else { un.ids.push(A.nid); A.objs.push(Object.assign({ id: A.nid++, tipo: 'pasaporte', x: c.x, y: c.y, de: s.t, listo: 0 }, c.r ? { r: 1 } : {}, q.n ? { n: q.n } : {})); } } A.rev++; un.rev = A.rev; un.t = s.t; A.unIntl = un; return Object.assign({}, q);
    }
    const reciente = s => !!s.apt.unIntl && s.apt.unIntl.rev === s.apt.rev && s.apt.unIntl.t === s.t;
    function deshacer(s) { const A = s.apt, u = A.unIntl; if (!reciente(s)) return mal('Ya no se puede deshacer: has cambiado otras cosas después.'); delete A.unIntl; delete A.intl; A.objs = A.objs.filter(m => !u.ids.includes(m.id)); for (const [id, x, y, r, n] of u.mov) { const m = A.objs.find(o => o.id === id); if (!m) continue; m.x = x; m.y = y; if (r) m.r = 1; else delete m.r; if (n) m.n = n; else delete m.n; } A.rev++; H.paga(s, -u.coste); return { ok: true }; }
    return { on, demanda, estado, propon, separar, reciente, deshacer };
  }
  const E = { crear }; if (typeof module === 'object') module.exports = E; else raiz.Internacional = E;
})(typeof window === 'object' ? window : globalThis);
