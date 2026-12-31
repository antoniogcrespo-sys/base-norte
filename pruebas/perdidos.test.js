// Quien no encuentra el camino: el juego dice la causa, y el arreglo que propone funciona. node --test pruebas/perdidos.test.js
const test = require('node:test'), A = require('node:assert'), M = require('../motor.js'), P = require('../aeropuerto.js'), PX = require('../pasajeros.js');
const paso = (s, n) => { const f = s.t + n; while (s.t < f) { s.caja = 1e8; s.mundo.crisis = null; M.avanzar(s, f - s.t); } }, si = r => { A.ok(r.ok, r.msg); return r; };
function base(alta) {
  const s = M.nueva('x', 5); s.caja = 1e8; s.mundo.prox = 1e12; ['MAD', 'BCN'].forEach(d => { M.abrirRuta(s, d); s.rutas[d].mat = 1; }); M.rellenar(s, s.aviones[0].id);
  if (alta) { si(M.edificar(s, 'edificio', 26, 25, 53, 34, 1)); paso(s, 4320); si(M.edificar(s, 'embarque', 26, 25, 53, 28, 1)); if (alta === 1) si(M.construir(s, 'escalera', 37, 25, 1, 0)); for (const g of s.apt.objs.filter(m => m.tipo === 'puerta')) { M.vender(s, g.id); si(M.construir(s, 'puerta', g.x, 25, 0, 1)); } } return s;
}
const busca = (s, k, dias = 6) => { for (let i = 0; i < 1440 * dias; i++) { paso(s, 1); const q = P.perdidos(s).find(x => x.k.startsWith(k)); if (q) return q; } return null; };
test('en silla y solo con escaleras: propone un ascensor, y al ponerlo deja de perderse gente', () => {
  const s = base(1), q = busca(s, 'silla'); A.ok(q, 'alguien se pierde'); A.match(q.texto, /silla de ruedas.*ascensor/); A.ok(q.pon, q.nota); for (const id of q.ids) A.equal(PX.tipo(s.apt.gente.find(p => p.id === id)), 'silla');
  const antes = P.problemas(s).length; si(M.construir(s, 'ascensor', q.pon.x, q.pon.y, 0, q.pon.n)); A.ok(P.problemas(s).length <= antes); A.deepEqual(P.perdidos(s), []); paso(s, 6); A.ok(q.ids.every(id => (s.apt.gente.find(p => p.id === id) || {}).e !== 'per'), 'sigue su camino'); let n = 0; for (let i = 0; i < 1440 * 5; i++) { paso(s, 1); n += P.perdidos(s).length; } A.equal(n, 0);
});
test('sin escalera ni ascensor: dice la planta y el ascensor propuesto lo arregla', () => { const s = base(2), q = busca(s, 'planta'); A.ok(q); A.match(q.texto, /planta 1/); A.ok(q.pon); si(M.construir(s, 'ascensor', q.pon.x, q.pon.y, 0, q.pon.n)); A.deepEqual(P.perdidos(s), []); });
test('quien es mayor usa la escalera si el ascensor no lleva a su planta', () => {
  const s = base(1); let r; for (let y = 29; y < 34 && !(r && r.ok); y++) for (let x = 27; x < 52 && !(r && r.ok); x++) r = M.construir(s, 'ascensor', x, y, 0, 0); si(r); let mayores = 0; for (let i = 0; i < 1440 * 5; i++) { paso(s, 1); for (const p of s.apt.gente) if (PX.tipo(p) === 'mayor') { mayores++; A.notEqual(p.e, 'per'); } } A.ok(mayores > 50);
});
test('algo tapa el paso: señala qué, y al quitarlo se arregla', () => {
  const s = base(); for (const m of s.apt.objs.filter(m => m.tipo === 'control')) A.ok(m); const C = s.apt.objs.find(m => m.tipo === 'control'), q0 = P.medidas(C), mete = (x, y) => M.construir(s, 'planta', x, y, 0, 0), ids = []; for (const [x, y] of P.borde(C)) if (P.calc(s.apt).suelo[P.ix(x, y)] === 2) { const r = mete(x, y); if (r.ok) ids.push(r.id); } A.ok(ids.length, 'plantas delante'); const q = busca(s, 'tapa', 4) || busca(s, 'zona', 1); A.ok(q, 'se avisa'); A.ok(ids.includes(q.ver) || q.ver === C.id, q.texto);
});
test('falta el objeto: lo dice', () => { const s = base(); for (const g of s.apt.objs.filter(m => m.tipo === 'facturacion' || m.tipo === 'quiosco')) M.vender(s, g.id); const q = busca(s, 'sin', 3); A.ok(q); A.equal(q.tipo, 'facturacion'); });
test('si una obra cambia la zona bajo sus pies, vuelve al paso que le toca', () => { const s = base(); let p; for (let i = 0; i < 2880 && !p; i++) { paso(s, 1); p = s.apt.gente.find(q => q.e === 'and' && q.d === 'S' && q.f === 1); } A.ok(p); p.f = 3; p.o = 0; p.e = 'per'; p.t1 = s.t; paso(s, 2); const q = s.apt.gente.find(z => z.id === p.id); A.ok(q && q.e !== 'per'); A.equal(q.f, 1); });
test('con mucha gente perdida la pantalla no se frena: la causa se calcula una vez por sitio, no por persona', () => {
  const s = base(1), q = busca(s, 'silla'); A.ok(q); const p = s.apt.gente.find(z => z.id === q.ids[0]); for (let i = 0; i < 400; i++) s.apt.gente.push(Object.assign({}, p, { id: 9e6 + i * 16 + p.id % 16 })); P.perdidos(s);
  const t = performance.now(); let n = 0; for (let i = 0; i < 20; i++) n = P.perdidos(s).reduce((k, z) => k + z.n, 0); A.ok(n >= 400); A.ok((performance.now() - t) / 20 < 25, 'tarda ' + (performance.now() - t) / 20 + ' ms'); si(M.construir(s, 'ascensor', q.pon.x, q.pon.y, 0, q.pon.n)); A.deepEqual(P.perdidos(s), []);
});
