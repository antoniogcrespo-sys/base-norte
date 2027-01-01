const test = require('node:test'), assert = require('node:assert'), M = require('../motor.js'), P = require('../aeropuerto.js'), { marcas } = require('../desafios.js'), { poner } = require('./equilibrio.js');
const DS = M.des(), ids = Object.keys(DS.LISTA), semana = s => { if (s.mundo.crisis) { const L = M.mundo.crisis(s).opciones; M.mundo.decidir(s, (L.find(x => !x.coste) || L.at(-1)).id); } M.ron.hasta(s, (Math.floor(s.t / M.SEM) + 1) * M.SEM); };
const juega = s => { M.ron.pon(s, true); while (!s.fin && !s.desafio.fin) semana(s); return s; };

test('Cada desafío empieza con su dinero, sus vuelos y sin estrellas', () => {
  for (const id of ids) { const s = DS.empezar(id, 'Prueba'), T = DS.LISTA[id]; assert.equal(s.caja, T.caja, id); assert.equal(s.desafio.n, 0); assert.ok(s.aviones.some(a => a.plan.length), id); assert.ok(s.aviones.every(a => a.puesto), id); assert.equal(DS.quedan(s), T.semanas); assert.equal(M.objetivo(s), null); assert.equal(T.metas.length, 3); assert.ok(DS.valido(s.desafio)); }
});
for (const id of ids) test(`${DS.LISTA[id].nombre}: sin hacer nada no hay estrellas`, () => { const s = juega(DS.empezar(id, 'Prueba')); assert.equal(s.desafio.n, 0); assert.ok(s.desafio.fin); });
test('Limpiar y equipar la terminal en ruinas da las tres estrellas', () => {
  const s = DS.empezar('ruinas', 'Prueba'); s.apt.personal.limpieza = [2, 2]; s.apt.personal.facturacion = [2, 2]; for (const [t, z] of [['aseos', 2], ['asientos', 2], ['facturacion', 1], ['panel', 1], ['planta', 1]]) assert.ok(poner(s, t, z).ok, t); juega(s); assert.equal(s.desafio.n, 3);
});
test('Al terminar, la partida sigue y vuelven los objetivos normales', () => {
  const s = DS.empezar('tierra', 'Prueba'); M.ron.pon(s, true); s.desafio.n = 2; s.desafio.ini -= 15; semana(s); assert.ok(s.desafio.fin); assert.equal(s.desafio.n, 2); assert.ok(M.objetivo(s)); const t = s.t; semana(s); assert.ok(s.t > t); assert.equal(s.desafio.n, 2);
});
test('Una partida normal no cambia: ni desafío ni estrellas', () => { const s = M.nueva('Prueba'); assert.equal(s.desafio, undefined); assert.ok(M.objetivo(s)); assert.equal(DS.activo(s), false); });
test('Las estrellas se guardan aparte y nunca bajan', () => {
  const o = {}, alm = { getItem: k => o[k] ?? null, setItem: (k, v) => { o[k] = v; } }, m = marcas(alm, 'x'); assert.equal(m.de('ruinas'), 0); m.apunta('ruinas', 2); m.apunta('ruinas', 1); assert.equal(m.de('ruinas'), 2); o.x = 'roto'; assert.equal(m.de('ruinas'), 0);
});
test('Avisa si algo impide salir a quien aterriza', () => {
  const s = DS.empezar('ruinas', 'Prueba'), hay = () => P.problemas(s).some(q => /aterriza/.test(q.texto)); assert.equal(hay(), false); for (const [t, x] of [['aseos', 26], ['asientos', 29], ['asientos', 32]]) assert.ok(M.construir(s, t, x, 26, 0, 0).ok); assert.ok(hay());
});
