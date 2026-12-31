// Investigación que mejora el aeropuerto: node --test pruebas/mejoras.test.js
const test = require('node:test'), A = require('node:assert'), M = require('../motor.js'), P = require('../aeropuerto.js'), K = require('../investigacion.js'), L = M.lab, T = K.PROYECTOS;
const paso = (s, n) => { for (let i = 0; i < n; i += 30) { M.avanzar(s, Math.min(30, n - i)); if (s.mundo.crisis) M.mundo.decidir(s, M.mundo.crisis(s).opciones.at(-1).id); } };
const base = (z = 3) => { const s = M.nueva('x', z); s.caja = 2e7; s.mundo.prox = 1e12; ['MAD', 'BCN'].forEach(d => { M.abrirRuta(s, d); s.rutas[d].mat = 1; }); for (let d = 0; d < 7; d++) { M.programar(s, s.aviones[0].id, d, 390, 'MAD'); M.programar(s, s.aviones[0].id, d, 900, 'BCN'); } return s; };
const da = (s, ...ids) => { s.lab.hechos = s.lab.hechos.concat(ids); L.sincroniza(s); return s; }, los = (s, t) => s.apt.objs.filter(m => m.tipo === t), ids = (s, lab) => P.sinModerno(s.apt, lab).map(m => m.id);
test('todo lo que abre un proyecto existe en el aeropuerto, y nada queda sin proyecto', () => {
  const abre = new Set(Object.values(T).map(q => q.abre).filter(Boolean)), labs = new Set(Object.values(P.TIPOS).concat(Object.values(P.MODERNO), Object.values(P.TIERRAS)).map(x => x.lab).filter(Boolean));
  for (const l of labs) A.ok(abre.has(l), l); for (const a of abre) if (!['ligeros', 'pista2'].includes(a)) A.ok(labs.has(a), a); for (const id in T) A.ok(K.RAMAS[T[id].rama], id);
});
test('modernizar exige investigarlo, cobra una vez y se recupera al vender', () => {
  const s = base(), c = los(s, 'control')[0]; A.ok(!M.modernizar(s, [c.id]).ok); da(s, 'tunel'); const caja = s.caja, m0 = P.calc(s.apt).mant, X = P.MODERNO.control; A.ok(M.modernizar(s, [c.id]).ok); A.equal(caja - s.caja, X.coste); A.equal(P.calc(s.apt).mant - m0, X.mant); A.ok(!M.modernizar(s, [c.id]).ok);
  A.equal(M.valorVenta(s, c.id), Math.round((P.TIPOS.control.coste + X.coste) / 2)); s.caja = 10; da(s, 'cara'); A.ok(!M.modernizar(s, ids(s, 'mpuerta')).ok); A.ok(los(s, 'puerta').every(m => !m.mod));
});
test('el túnel de escaneo sube la capacidad y acorta la cola', () => {
  const s = da(base(), 'tunel'), v0 = P.vel(s.apt, P.calc(s.apt), los(s, 'control')[0]); M.modernizar(s, ids(s, 'mcontrol')); A.ok(Math.abs(P.vel(s.apt, P.calc(s.apt), los(s, 'control')[0]) / v0 - .6) < 1e-9);
  const f = si => { const s = da(base(6), 'tunel'); s.apt.personal.facturacion = [3, 3]; M.programar(s, s.aviones[0].id, 0, 640, 'MAD'); if (si) M.modernizar(s, ids(s, 'mcontrol')); paso(s, 14 * 1440); return s.historial.reduce((n, w) => n + w.colas.control[1], 0) / s.historial.reduce((n, w) => n + w.colas.control[0], 0); }; A.ok(f(1) < f(0));
});
test('los puestos eléctricos dejan dinero en cada salida y la caja cuadra', () => {
  const s = da(base(), 'toma', 'cobro'); M.modernizar(s, ids(s, 'mtoma')); M.modernizar(s, ids(s, 'mventa')); paso(s, 7 * 1440 + 60); const c = s.caja, H = s.historial.length, w0 = JSON.parse(JSON.stringify(s.semana)); paso(s, 14 * 1440); const h = s.historial[H]; A.ok(h.tiendas.toma >= 45 * 10, String(h.tiendas.toma)); A.equal(h.tiendas.toma % 5, 0);
  const g = w => w.ing - (w.serv || 0) - w.comb - w.trip - w.mant - w.tasas - (w.inv || 0) + w.com + w.coches + w.contr, r = s.historial.slice(H).reduce((n, q) => n + q.result - q.inv, 0) - g(w0) + g(s.semana); A.ok(Math.abs(c + r - s.caja) < 1, String(c + r - s.caja));
});
test('el robot limpia como una persona y la tuneladora abarata', () => {
  const s = da(base(), 'robots'); s.apt.personal.limpieza = [0, 0]; const f = n => { const z = JSON.parse(JSON.stringify(s)); if (n) { let ok = 0; for (let y = 25; y < 35 && !ok; y++) for (let x = 26; x < 53 && !ok; x++) ok = M.construir(z, 'robots', x, y).ok; A.ok(ok); } paso(z, 5 * 1440); return z.apt.limpio; }; A.ok(f(1) > f(0) + 5);
  const c = s => P.comprobarZona(s.apt, 'edificio', 30, 28, 40, 32, -1).coste, q = base(), n = c(q); da(q, 'tunela'); A.equal(c(q), Math.round(n * .75));
});
test('la cola empieza sola, respeta el orden y se guarda', () => {
  const s = base(); A.ok(L.encolar(s, 'quiosco').ok); A.equal(s.lab.cur, 'quiosco'); A.ok(!L.encolar(s, 'tunel').ok); A.ok(L.encolar(s, 'escaner').ok); A.ok(L.encolar(s, 'tunel').ok); A.ok(!L.encolar(s, 'tunel').ok); A.ok(L.valido(JSON.parse(JSON.stringify(s.lab))));
  L.desencolar(s, 'escaner'); A.deepEqual(L.cola(s), []); L.encolar(s, 'escaner'); L.empezar(s, 'robots'); A.equal(s.lab.cur, 'robots'); A.deepEqual(L.cola(s), ['quiosco', 'escaner']); s.lab.av.robots = 27; paso(s, 1440); A.equal(s.lab.cur, 'quiosco'); s.lab.av.quiosco = 27; paso(s, 1440); A.equal(s.lab.cur, 'escaner'); A.deepEqual(L.cola(s), []);
  L.encolar(s, 'tunel'); L.parar(s); A.deepEqual(L.cola(s), []); A.ok(!L.valido({ hechos: [], cur: null, av: {}, cola: ['nada'] }));
});
test('una partida anterior sigue igual, con lo investigado puesto', () => {
  const s = da(base(), 'salida', 'libre'); s.apt.mej = { emb: 1, con: 1, ocup: -1, marco: 1, tierra: 1, obra: 1, libre: 1 }; delete s.lab.cola; s.apt.rev++; const z = JSON.parse(JSON.stringify(s)); M.migrar(z); A.ok(L.valido(z.lab)); A.ok(P.valido(z.apt)); paso(z, 8 * 1440); A.ok(Number.isFinite(z.caja) && Number.isFinite(z.historial.at(-1).result)); for (const x of L.lista(z)) A.ok(!/NaN|undefined|Infinity/.test(JSON.stringify([x.nota, x.sem === undefined ? 0 : x.sem])), x.id);
});
test('las estimaciones no fallan con ni sin objetos', () => { for (const s of [M.nueva('x', 1), da(base(), 'solar')]) { paso(s, 15 * 1440); for (const x of L.lista(s)) { A.ok(!/NaN|undefined/.test(x.nota || ''), x.id + x.nota); if (x.sem != null) A.ok(Number.isFinite(x.sem), x.id); } } });
