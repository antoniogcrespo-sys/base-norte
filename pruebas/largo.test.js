// El largo radio debe merecer la pena sin dejar atrás a lo corto
const test = require('node:test'), A = require('node:assert'), M = require('../motor.js'), D = require('../datos.js');
const neto = (s, d, m) => M.mejorSemana(s, d, m).neto, base = id => { const s = M.nueva('x', 3, id); s.mundo.prox = 1e12; return s; };
test('desde una ciudad grande, los tres aviones de largo radio ganan con los mejores destinos', () => {
  for (const id of ['MAD-g', 'LHR-g', 'DXB-g']) { const s = base(id), L = Object.keys(D.DESTINOS).filter(d => D.KM[d] > 4500).sort((a, b) => D.DESTINOS[b].demanda - D.DESTINOS[a].demanda).slice(0, 4); for (const m of ['A321', 'A339', 'B789']) for (const d of L) if (M.puede(m, d)) A.ok(neto(s, d, m) > 0, `${id} ${m} ${d}`); }
});
test('los destinos cortos del juego libre conservan sus viajeros', () => {
  base('MAD-g'); A.deepStrictEqual(['BCN', 'LHR', 'LPA'].map(d => D.DESTINOS[d].demanda), [330,209,153]);
});
test('la previsión de una ruta larga elige entre volar a diario o tres días', () => {
  const s = base('MAD-g'); for (const d of ['JFK', 'DXB']) A.ok([3, 7].includes(M.mejorSemana(s, d, 'A321').n)); A.strictEqual(M.mejorSemana(s, 'BCN', 'A320').n, 7);
});
