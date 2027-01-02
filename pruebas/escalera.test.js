// Seguir a un viajero que cambia de planta: siempre se le ve, no se queda quieto en la escalera y la cámara sabe en qué planta está. node --test pruebas/escalera.test.js
const test = require('node:test'), A = require('node:assert'), fs = require('node:fs'), R = __dirname + '/../', nada = () => {};
const ctx = new Proxy({}, { get: (o, k) => k in o ? o[k] : k === 'measureText' ? () => ({ width: 10 }) : k === 'createPattern' ? () => ({ setTransform: nada }) : /^create/.test(String(k)) ? () => ({ addColorStop: nada }) : nada, set: (o, k, v) => { o[k] = v; return true; } });
const el = () => ({ getContext: () => ctx, addEventListener: nada, style: {}, parentElement: { getBoundingClientRect: () => ({ width: 1360, height: 700 }) }, toDataURL: () => '' });
global.DOMMatrix = class { scale() { return this; } }; global.Path2D = class { constructor() { return new Proxy({}, { get: () => nada }); } }; global.window = global; global.document = { getElementById: el, createElement: el, addEventListener: nada }; global.matchMedia = () => ({ matches: false }); global.addEventListener = nada; global.devicePixelRatio = 1; global.ResizeObserver = class { observe() {} };
for (const f of 'mundo-datos libre datos pasajeros personas aeropuerto mundo cias mundiales aerolinea operaciones investigacion socios acciones asesor cambios puntualidad pista rondas obras vida maletas comodidad desafios concesion partes venta rutas internacional categorias hub reforma motor plano'.split(' ')) (0, eval)(fs.readFileSync(R + f + '.js', 'utf8'));
const M = Motor, P = Aeropuerto, paso = (s, n) => { const f = s.t + n; while (s.t < f) { s.caja = 1e8; s.mundo.crisis = null; M.avanzar(s, f - s.t); } }, si = r => { A.ok(r.ok, r.msg); return r; };
function partida(tipo, giro) {
  const s = M.nueva('x', 5); s.caja = 1e8; s.mundo.prox = 1e12; ['MAD', 'BCN'].forEach(d => { M.abrirRuta(s, d); s.rutas[d].mat = 1; }); M.rellenar(s, s.aviones[0].id);
  si(M.edificar(s, 'edificio', 26, 25, 53, 34, 1)); paso(s, 4320); si(M.edificar(s, 'embarque', 26, 25, 53, 28, 1)); let r; for (const y of [25, 26]) for (let x = 27; x < 53 && !(r && r.ok); x++) r = M.construir(s, tipo, x, y, giro, 0); si(r);
  for (const g of s.apt.objs.filter(m => m.tipo === 'puerta')) { M.vender(s, g.id); si(M.construir(s, 'puerta', g.x, 25, 0, 1)); } paso(s, 1440 * 2 + 300); return s;
}
for (const [tipo, giro] of [['escalera', 0], ['escalera', 1], ['ascensor', 0]]) test(`se sigue a quien sube por ${tipo}${giro ? ' girada' : ''}`, () => {
  const s = partida(tipo, giro), vistos = []; let sel = null, piso = 0, hueco = 0, max = 0, plantas, ant, quieto = 0, maxQ = 0, enEsc = 0, salto = 0;
  for (let i = 0; i < 1440 * 20 && vistos.length < 6; i++) {
    if (i && i % 20 === 0) M.avanzar(s, 1);
    if (!sel) { const p = s.apt.gente.find(q => q.e === 'and' && !q.n && !vistos.includes(q.id) && P.camino(s.apt, q.o, q.m, q.x, q.y, q.n, q.asc).some(z => z[2] === 1)); if (!p) continue; sel = p.id; piso = 0; plantas = new Set(); ant = null; }
    const p = s.apt.gente.find(q => q.id === sel); if (!p || p.e !== 'and') { if (plantas.has(1)) vistos.push(sel); sel = null; continue; }
    Plano.pintar(s, i % 20 / 20, { piso, id: sel }); const z = Plano.ubicacion(sel), f = Plano.foco(sel); hueco = z ? 0 : hueco + 1; max = Math.max(max, hueco); plantas.add(f.piso);
    if (z && ant && f.piso === ant.piso) { const d = Math.hypot(z.x - ant.x, z.y - ant.y); salto = Math.max(salto, d); if (f.en && /^esc/.test(f.en)) { enEsc++; quieto = d < .002 ? quieto + 1 : 0; maxQ = Math.max(maxQ, quieto); } }
    ant = z && { x: z.x, y: z.y, piso: f.piso }; piso = f.piso;
  }
  console.log({ vistos: vistos.length, max, maxQ, salto, enEsc }); A.equal(vistos.length, 6); A.ok(max <= 1, 'nunca se pierde de vista: ' + max); A.ok(maxQ <= 5, 'parado en la escalera: ' + maxQ); A.ok(salto < 1.8, 'salto ' + salto); if (tipo === 'escalera') A.ok(enEsc > 20);
});
