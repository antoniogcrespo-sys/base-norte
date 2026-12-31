// Juego por semanas: node --test pruebas/rondas.test.js
const test = require('node:test'), A = require('node:assert'), M = require('../motor.js'), R = M.ron, SEM = M.SEM, DIA = M.DIA;
function juego(sem = 5) { const s = M.nueva('x', sem); s.caja = 5e6; for (const d of ['MAD', 'BCN']) { M.abrirRuta(s, d); s.rutas[d].precio = M.mejorPrecio(s, d, [{ dia: 1, dep: 600, modelo: 'ATR' }], { mat: 1 }).precio; } for (let d = 0; d < 7; d++) { M.programar(s, s.aviones[0].id, d, 480, 'MAD'); M.programar(s, s.aviones[0].id, d, 840, 'BCN'); } return s; }
const semana = s => { do R.dia(s); while (s.t % SEM && !s.fin); }, decide = s => { const c = M.mundo.crisis(s); if (c) M.mundo.decidir(s, c.opciones[c.opciones.length - 1].id); };
test('una semana por rondas da lo mismo que a tiempo real', () => {
  const a = juego(), b = juego(); a.mundo.prox = b.mundo.prox = 1e9; R.pon(b, true); for (let i = 0; i < 6; i++) { do M.avanzar(a, SEM - a.t % SEM); while (a.t % SEM); semana(b); } const q = JSON.parse(JSON.stringify(b)); delete q.ron; delete q.ritmo; A.deepEqual(q, JSON.parse(JSON.stringify(a)));
});
test('las crisis solo llegan al empezar la semana, con frecuencia parecida', () => {
  let n = 0, m = 0; for (let k = 1; k <= 4; k++) { const s = juego(k); s.caja = 5e7; R.pon(s, true); for (let i = 0; i < 52; i++) { do { R.dia(s); if (s.mundo.crisis) A.equal(s.t % SEM, 0); } while (s.t % SEM); if (s.mundo.crisis) n++; decide(s); }
    const z = juego(k); z.caja = 5e7; let v = null; while (z.t < 52 * SEM) { M.avanzar(z, 30); if (z.mundo.crisis && z.mundo.crisis !== v) { v = z.mundo.crisis; m++; } } } console.log('crisis en 4 años: rondas', n, 'tiempo real', m); A.ok(n > m * .75 && n < m * 1.3);
});
test('los siete días suman lo mismo que la semana', () => { const s = juego(); R.pon(s, true); for (let i = 0; i < 5; i++) { semana(s); const u = s.historial[s.historial.length - 1], L = s.ron.ult; A.equal(L.length, 7); for (const [k, z] of [['v', 'vuelos'], ['p', 'pax'], ['t', 'tarde']]) A.equal(L.reduce((n, x) => n + x[k], 0), u[z]); decide(s); } });
test('ver un día en vivo acaba igual que saltarlo', () => { const a = juego(), b = juego(); R.pon(a, true); R.pon(b, true); semana(a); R.hasta(b, 2 * DIA + 400); while (b.t % SEM) R.paso(b, 7); A.deepEqual(a, b); });
test('un paso no cruza la medianoche', () => { const s = juego(); R.pon(s, true); R.paso(s, 99999); A.equal(s.t, DIA); });
test('la bandeja pide lo que falta y no repite avisos', () => {
  const s = M.nueva('x', 3); R.pon(s, true); A.ok(R.bandeja(s).some(x => /primera ruta/.test(x.titulo))); M.abrirRuta(s, 'MAD'); A.ok(R.bandeja(s).some(x => /no tiene vuelos/.test(x.titulo)));
  const z = juego(); R.pon(z, true); A.deepEqual(R.bandeja(z), []); const h = M.ops.horasBuenas(z)[0]; if (h) { A.ok(M.ops.subastar(z, h.hora, h.modelo, 10).ok); semana(z); decide(z); if (z.ops.sub.length) A.ok(R.bandeja(z).some(x => /slot/.test(x.titulo))); }
  const L = R.sucesos(z).map(x => x.texto); A.equal(new Set(L).size, L.length); A.ok(!L.some(x => /^Semana cerrada/.test(x)));
});
test('al volver al tiempo real y al guardar no se pierde nada', () => { const s = juego(); R.pon(s, true); semana(s); const g = JSON.parse(JSON.stringify(s)); A.ok(R.valido(g.ron)); M.migrar(g); semana(s); semana(g); A.deepEqual(JSON.parse(JSON.stringify(s)), JSON.parse(JSON.stringify(g))); R.pon(s, false); A.equal(s.ron, undefined); M.avanzar(s, 100); A.ok(!R.valido({ n: 1 })); });
