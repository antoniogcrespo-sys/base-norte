// Movimiento dibujado de los viajeros: nadie cruza una cinta ni salta. node --test pruebas/dibujo.test.js
const test = require('node:test'), A = require('node:assert'), fs = require('node:fs'), R = __dirname + '/../', nada = () => {};
// Un lienzo falso basta para ejecutar plano.js y anotar dónde dibuja a cada persona
const ctx = new Proxy({}, { get: (o, k) => k in o ? o[k] : k === 'measureText' ? () => ({ width: 10 }) : k === 'createPattern' ? () => ({ setTransform: nada }) : /^create/.test(String(k)) ? () => ({ addColorStop: nada }) : nada, set: (o, k, v) => { o[k] = v; return true; } });
const el = () => ({ getContext: () => ctx, addEventListener: nada, style: {}, parentElement: { getBoundingClientRect: () => ({ width: 1360, height: 700 }) }, toDataURL: () => '' });
global.DOMMatrix = class { scale() { return this; } }; global.Path2D = class { constructor() { return new Proxy({}, { get: () => nada }); } }; global.window = global; global.document = { getElementById: el, createElement: el, addEventListener: nada }; global.matchMedia = () => ({ matches: false }); global.addEventListener = nada;
for (const f of 'mundo-datos libre datos pasajeros personas aeropuerto mundo cias mundiales aerolinea operaciones investigacion socios acciones asesor cambios puntualidad pista rondas obras vida maletas comodidad desafios concesion partes venta rutas internacional categorias hub reforma motor'.split(' ')) (0, eval)(fs.readFileSync(R + f + '.js', 'utf8'));
let src = fs.readFileSync(R + 'plano.js', 'utf8'), cintas = [], gente = new Map(); const c0 = 'const pinta = (p, a, b, ang, anda) => {', c1 = 'cinta = (a, b) => { ';
test('plano.js conserva los puntos que esta prueba observa', () => { A.ok(src.includes(c0) && src.includes(c1)); });
global.verPersona = (p, x, y) => gente.set(p.id, { x, y, e: p.e }); global.verCinta = (a, b) => cintas.push([a, b]); (0, eval)(src.replace(c0, c0 + ' verPersona(p, a, b);').replace(c1, c1 + 'verCinta(a, b); '));
const cruza = (p, q, a, b) => { const o = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); return o(p, q, a) * o(p, q, b) < 0 && o(a, b, p) * o(a, b, q) < 0; };
function mide(prepara) {
  const M = Motor, s = M.nueva('x', 5); s.caja = 1e7; s.mundo.prox = 1e12; ['MAD', 'BCN'].forEach(d => { M.abrirRuta(s, d); s.rutas[d].mat = 1; s.rutas[d].precio = Math.round(M.precioRef(d) * .7); }); for (let d = 0; d < 7; d++) { M.programar(s, s.aviones[0].id, d, 480, 'MAD'); M.programar(s, s.aviones[0].id, d, 840, 'BCN'); } A.ok(M.ordenaColas(s).ok); prepara(s); M.avanzar(s, 1440 + 395 - s.t % 1440);
  let ant = new Map(), cruces = 0, saltos = 0, cola = 0; for (let i = 0; i < 90 * 20; i++) { if (i && i % 20 === 0) M.avanzar(s, 1); cintas = []; gente = new Map(); Plano.pintar(s, i % 20 / 20, { piso: 0 }); for (const [id,z] of Plano.visibles()) {
    const p=gente.get(id);if(p){p.x=z.x;p.y=z.y}
  }
  for (const [id, p] of gente) { if (p.e === 'col') cola++; const a = ant.get(id); if (!a || !['col', 'srv', 'and', 'esp'].includes(a.e) || !['col', 'srv', 'and', 'esp'].includes(p.e)) continue; if (Math.hypot(p.x - a.x, p.y - a.y) > 1.8) saltos++; if (cintas.some(c => cruza([a.x, a.y], [p.x, p.y], ...c))) cruces++; } ant = gente; }
  return { cruces, saltos, cola };
}
test('con las filas propuestas nadie cruza una cinta ni salta', () => { const r = mide(() => {}); console.log(r); A.ok(r.cola > 100); A.equal(r.cruces, 0); A.equal(r.saltos, 0); });
test('tampoco cuando la fila se queda pequeña y sobra gente', () => { const r = mide(s => { const L = s.apt.filas.map(f => Object.assign({}, f)); for (const f of L) { Motor.quitaFila(s, f.id); Motor.fila(s, f.x, f.y, f.x + 1, f.y + 1, f.n || 0); } A.ok(s.apt.filas.length); s.apt.personal.facturacion = [1, 1]; s.apt.personal.seguridad = [1, 1]; }); console.log(r); A.ok(r.cola > 100); A.equal(r.cruces, 0); A.equal(r.saltos, 0); });
