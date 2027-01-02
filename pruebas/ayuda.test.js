// Secciones de Construir y ayuda al pasajero. node --test pruebas/ayuda.test.js
const test = require('node:test'), A = require('node:assert'), M = require('../motor.js'), P = require('../aeropuerto.js'), PX = require('../pasajeros.js'), SEC = require('../secciones.js');
const paso = (s, n) => { const f = s.t + n; while (s.t < f) { s.caja = 1e8; s.mundo.crisis = null; M.avanzar(s, f - s.t); } }, si = r => { A.ok(r.ok, r.msg); return r; };
const base = () => { const s = M.nueva('x', 5); s.caja = 1e8; s.mundo.prox = 1e12; ['MAD', 'BCN'].forEach(d => { M.abrirRuta(s, d); s.rutas[d].mat = 1; }); M.rellenar(s, s.aviones[0].id); return s; };
const pon = (s, k, z) => { const d = P.calc(s.apt), n0 = P.problemas(s).length; for (let y = 25; y < 35; y++) for (let x = 26; x < 54; x++) if (d.suelo[P.ix(x, y, 0)] === z) { const r = M.construir(s, k, x, y, 0, 0); if (r.ok) { if (P.problemas(s).length <= n0) return r; M.vender(s, r.id); } } A.fail('no cabe ' + k); };
test('cada objeto está en una sola sección', () => { const t = SEC.L.flatMap(s => s.G.flatMap(g => g[1])), T = Object.keys(P.TIPOS).filter(k => P.TIPOS[k].grupo !== 'oculto'); A.deepEqual(t.slice().sort(), T.slice().sort()); });
test('con las ayudas, quien las necesita las usa y sale más contento', () => {
  const nota = con => { const s = base(); for (const m of s.apt.objs.filter(q => q.tipo === 'asientos').slice(0, 3)) M.vender(s, m.id); const n9 = P.problemas(s).length; if (con) { pon(s, 'calma', 2); pon(s, 'aseoada', 2); pon(s, 'asiste', 1); for (let i = 0; i < 4; i++) pon(s, 'senal', 2); A.equal(P.problemas(s).length, n9); } const v = new Set(); let S0 = 0, N = 0; for (let i = 0; i < 1440 * 6; i++) { paso(s, 1); for (const p of s.apt.gente) if (p.e === 'srv') { const m = s.apt.objs.find(q => q.id === p.o); if (m && ['asiste', 'aseoada', 'calma'].includes(m.tipo)) v.add(m.tipo); } } for (const w of [s.semana, ...s.historial]) if (w.ayu) { N += w.ayu[0]; S0 += w.ayu[1]; } return { m: S0 / N, N, v: v.size, noEmb: s.semana.noEmb || 0 }; };
  const a = nota(0), b = nota(1); A.ok(a.N > 40); A.equal(b.v, 3); A.ok(b.m > a.m + 5, a.m + ' ' + b.m); A.ok(b.noEmb <= a.noEmb + 3, a.noEmb + ' ' + b.noEmb); console.log('# ', a, b);
});
test('avisa de dónde no llega una silla de ruedas y el ascensor propuesto lo arregla', () => {
  const s = base(); A.deepEqual(P.sinRampa(s), []); si(M.edificar(s, 'edificio', 26, 25, 53, 34, 1)); paso(s, 4320); si(M.edificar(s, 'embarque', 26, 25, 53, 28, 1)); si(M.construir(s, 'escalera', 37, 25, 1, 0)); const g = s.apt.objs.find(m => m.tipo === 'puerta'); M.vender(s, g.id); si(M.construir(s, 'puerta', g.x, 25, 0, 1));
  const R = P.sinRampa(s); A.equal(R.length, 1); A.ok(R[0].pon); si(M.construir(s, 'ascensor', R[0].pon.x, R[0].pon.y, 0, R[0].pon.n)); A.deepEqual(P.sinRampa(s), []);
});
test('la previsión dice cuánto sube y se agota al llegar al tope', () => { const s = base(); paso(s, 10080); const q = P.preveAyuda(s, 'asiste'); A.ok(q.pts > 0 && q.eur > 0); pon(s, 'asiste', 1); A.equal(P.preveAyuda(s, 'asiste').pts, 0); });
test('la zona internacional tiene su sección en Construir y se puede separar en cualquier partida', () => {
  const s0 = SEC.L.find(x => x.k === 'inter'); A.ok(s0); A.deepEqual(s0.G[0][2], ['intl', 'nointl']); A.equal(SEC.de('pasaporte'), 'inter'); A.equal(SEC.L.flatMap(x => x.G).filter(g => Array.isArray(g[2]) && g[2].includes('intl')).length, 1);
  const s = M.nueva('Avión', 7, 'SDR'); A.ok(!s.eco); const suelo = s.apt.suelo, i = suelo.indexOf('2'), [x, y] = P.xy(i); A.ok(M.edificar(s, 'intl', x, y, x + 3, y + 2).ok); A.ok(P.calc(s.apt).intl.size > 0); A.ok(M.int.estado(s).hay); A.ok(P.valido(JSON.parse(JSON.stringify(s.apt)))); M.avanzar(s, 3 * 1440);
});
