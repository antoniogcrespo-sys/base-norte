// Pantalla de Cambios en partidas con dos cajas: node --test pruebas/mesa.test.js
const { test, after } = require('node:test'), ok = require('node:assert/strict');
const D = require('../datos.js'), M = require('../motor.js'), C = M.con;
const vivas = []; after(() => vivas.forEach(m => m.reset()));
const espera = n => new Promise(r => setTimeout(r, n));
// Una partida que empezó con el aeropuerto y ya vuela. Las dos cajas tienen cantidades muy distintas
function partida() {
  const s = M.nuevaTierra('Prueba', 11, 'SDR'); ok.ok(C.elegir(s, [s.eco.cand[0].aer]).ok); s.mundo.prox = 1e12; s.eco.lic = 1; s.caja = 9e6; ok.ok(C.crea(s, 2e6).ok); ok.ok(M.alquilar(s, 'ATR').ok);
  s.t = s.aviones[0].entrega + 5; for (const d of ['MAD', 'BCN']) ok.ok(M.abrirRuta(s, d).ok); ok.ok(M.rellenar(s, s.aviones[0].id).ok); return s;
}
function pantalla(s) {
  const q = { pintadas: 0, hechos: [], html: '' }, btn = (a, v, t, c, x) => `<button data-a="${a}" ${x || ''}>${t}</button>`;
  global.window = {}; global.DATOS = D; global.Motor = M; global.document = { oyentes: [], addEventListener(k, f) { this.oyentes.push(f); }, getElementById: () => ({ close() { }, classList: { add() { } } }) };
  delete require.cache[require.resolve('../mesa.js')]; require('../mesa.js'); const Mesa = global.window.Mesa; delete global.window; vivas.push(Mesa);
  const pinta = () => { q.pintadas++; q.html = C.aire(s, () => Mesa.resumen()); };
  Mesa.init({ s: () => s, btn, eur: n => Math.round(n) + ' €', num: String, hora: String, esc: String, hecho: r => q.hechos.push(r), pintar: pinta, dialogo: h => { q.dialogo = h; }, dosPasos: (k, f) => f(), confirma: () => null, ocupado: () => false });
  q.marca = (k, si) => global.document.oyentes[0]({ target: { dataset: { marca: k }, checked: si } }); q.pinta = pinta; q.Mesa = Mesa; return q;
}
test('Con dos cajas, el cálculo de mejoras termina y la pantalla deja de repintarse', async () => {
  const s = partida(), q = pantalla(s); q.pinta(); ok.match(q.html, /Calculando/); await espera(1500); ok.doesNotMatch(q.html, /Calculando/); const n = q.pintadas; ok.ok(n <= 3, 'pintadas ' + n); await espera(400); ok.equal(q.pintadas, n); q.Mesa.reset();
});
test('Aplicar usa lo que has marcado, no lo recomendado', () => {
  const s = partida(), q = pantalla(s); for (const r of Object.values(s.rutas)) { r.mat = 1; r.precio = Math.round(r.precio * .6); }
  C.aire(s, () => q.Mesa.pantalla()); const L = C.aire(s, () => M.cam.propuestas(s)); ok.ok(L.some(x => x.k === 'cerrar-MAD') && L.length >= 2, L.map(x => x.k).join());
  for (const x of L) q.marca(x.k, x.k === 'cerrar-MAD'); q.Mesa.ACC['mesa-aplica'](); ok.ok(q.hechos[0].ok, q.hechos[0].msg); ok.deepEqual(Object.keys(s.rutas), ['BCN']); ok.ok(s.aviones[0].plan.every(p => p.dest === 'BCN')); q.Mesa.reset();
});
test('Cambiar de modelo mira el dinero de la aerolínea, no el del aeropuerto', () => {
  const s = partida(), q = pantalla(s), id = s.aviones[0].id; s.eco.aire = 1000; q.Mesa.ACC.sustituir(id); ok.match(q.dialogo, /no puedes cambiarlo por ningún otro/); ok.equal(s.caja > 1e6, true); ok.equal(s.eco.aire, 1000);
});
