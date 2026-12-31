// Entrega 26: maletas, cintas, mozos y normas de equipaje
const test = require('node:test'), assert = require('node:assert'), M = require('../motor.js'), P = require('../aeropuerto.js'), D = require('../datos.js');
const G = M.mal(), copia = s => JSON.parse(JSON.stringify(s)), va = (s, n) => { const f = s.t + n; while (s.t < f && !s.fin) M.avanzar(s, f - s.t); };
function partida(vuelos = 1) { const s = M.nueva('Prueba', 7); s.caja = 2e7; s.mundo.prox = 1e12; s.mundo.crisis = null; for (const d of ['MAD', 'BCN', 'SVQ']) M.abrirRuta(s, d); for (let i = 1; i < vuelos; i++) M.alquilar(s, 'ATR'); s.aviones.forEach(a => M.rellenar(s, a.id)); return s; }
const semana = s => { va(s, M.SEM - s.t % M.SEM || M.SEM); return s.historial[s.historial.length - 1]; };

test('sin gestionarlo, las maletas viajan a mano y no tocan el dinero', () => {
  const s = partida(), u = semana(s), z = u.mal; assert(z.s > 50 && z.l > 50, 'hay maletas'); assert.equal(z.rec + z.gar + z.man + z.ing, 0); assert(!u.malOn && !(u.tiendas || {}).equipaje); assert.equal(P.sueldos(s.apt), P.sueldos(Object.assign({}, s.apt, { mal: undefined })));
});
test('cada maleta acaba en un avión, en manos de su dueño o contada', () => {
  const s = partida(); G.empezar(s); const V = new Set(); for (let i = 0; i < 1440 * 2; i++) { M.avanzar(s, 1); for (const b of s.apt.mal.b) { V.add(b.e); assert(G.ESTADO[b.e], b.e); const p = G.sitio(s, b, s.t); if (p) assert(p.slice(0, 3).every(Number.isFinite), b.e); } }
  for (const e of ['mos', 'car', 'mon', 'mue', 'tro', 'bod', 'des', 'llg', 'rec']) assert(V.has(e), 'pasa por ' + e); va(s, 200); assert(s.apt.mal.b.length < 120, 'no se acumulan');
});
test('trazarlo todo une mostradores, sala, muelle y recogida, sin tapar el paso, y se deshace', () => {
  const s = partida(), antes = JSON.stringify(s.apt.objs), caja = s.caja, mal0 = P.problemas(s).length; G.empezar(s); const c = G.proponer(s, 'todo'), r = G.construir(s, 'todo'); assert(r.ok, r.msg); assert.equal(Math.round(r.coste), Math.round(c.coste)); const R = G.red(s.apt), d = P.calc(s.apt);
  assert.equal(R.rutas.size, d.L('facturacion').length + d.L('quiosco').length); assert.equal(R.entrega.size, d.L('cinta').length); assert.deepEqual(G.fallos(s), []); assert(P.problemas(s).length <= mal0);
  for (const q of [...R.rutas.values(), ...R.entrega.values()]) for (let i = 1; i < q.L.length; i++) assert(Math.abs(q.L[i].x - q.L[i - 1].x) + Math.abs(q.L[i].y - q.L[i - 1].y) + Math.abs(q.L[i].n - q.L[i - 1].n) === 1, 'cinta seguida');
  for (const m of d.L('muelle')) for (const p of d.puestos) { const v = G.viaPuesto(s.apt, m.id, p.id); assert(!v.corta); for (const [x, y] of v.L.slice(1, -1)) assert(!d.suelo[P.ix(Math.floor(x), Math.floor(y))], 'el tractor va por fuera'); }
  assert(G.deshacer(s, r).ok); assert.equal(JSON.stringify(s.apt.objs), antes); assert.equal(Math.round(s.caja), Math.round(caja));
});
test('con cintas nadie espera a un mozo y se pierden menos', () => {
  const s = partida(3), a = copia(s); for (const q of [s, a]) { q.apt.personal.facturacion = [3, 3]; G.empezar(q); } assert(G.construir(s, 'todo').ok); const u = semana(s), v = semana(a); assert.equal(u.mal.ca.mozos, 0); assert(u.mal.et / u.mal.en < v.mal.et / v.mal.en, 'se entregan antes');
});
test('escáner sobre una cinta: se pone, se vende y la cinta sigue', () => {
  const s = partida(); G.empezar(s); G.construir(s, 'todo'); const n = P.calc(s.apt).L('banda').length, r = G.construir(s, 'esc'); assert(r.ok, r.msg); assert(G.red(s.apt).escaner); assert.equal(P.calc(s.apt).L('banda').length, n - 1); assert(M.vender(s, r.ids[0]).ok); assert.equal(P.calc(s.apt).L('banda').length, n);
});
test('una cinta suelta avisa', () => { const s = partida(); let r; for (let x = 28; x < 50 && !(r && r.ok); x++) r = M.construir(s, 'banda', x, 32, 0, 0); assert(r.ok, r.msg); assert.equal(G.fallos(s).length, 1); });
test('las normas cambian la previsión y el consejo es lo mejor de lo que se ofrece', () => {
  const s = partida(2); semana(s); G.empezar(s); const c = G.consejo(s); for (const k in c.mejor) G.ajusta(s, k, c.mejor[k]); const d = G.consejo(s); for (const k in d.dif) assert(d.dif[k] <= 200, k + ' ' + d.dif[k]); assert(d.igual); assert(!G.ajusta(s, 'f', 7).ok); assert(!G.ajusta(s, 'kg', 99).ok);
});
test('el dinero cuadra: lo cobrado y lo pagado pasan por caja', () => {
  const s = partida(2); semana(s); G.empezar(s, 1); const caja = s.caja, u = semana(s); assert(u.malOn); assert(Math.abs(s.caja - caja - u.result + (u.inv || 0)) < 5000, 'caja y resultado van juntos'); if (G.normas(s).f) assert(u.mal.ing > 0);
});
test('mozos: se pagan, tienen límite y al dejarlo todo vuelve', () => {
  const s = partida(), base = P.sueldos(s.apt); assert(!G.mozo(s, 0, 1).ok); G.empezar(s); const caja = s.caja; assert(G.mozo(s, 0, 1).ok); assert.equal(caja - s.caja, G.CARRO); assert.equal(P.sueldos(s.apt) - base, G.SUELDO * (s.apt.salario || 1)); assert(!G.mozo(s, 1, -1).ok); assert(G.mozo(s, 1, 1).ok); assert.equal(caja - s.caja, G.CARRO, 'el carro se comparte'); G.dejar(s); assert.equal(P.sueldos(s.apt), base); assert.equal(G.porViajero(s), 0); assert.equal(G.gusto(s), 0);
});
test('la partida guardada vuelve igual', () => { const s = partida(2); G.empezar(s); G.construir(s, 'todo'); va(s, 1440 + 700); const c = copia(s); assert(G.valido(c.apt.mal) && P.valido(c.apt)); M.migrar(c); M.situar(c); va(s, 3000); va(c, 3000); assert.equal(c.caja, s.caja); assert.equal(c.apt.mal.nid, s.apt.mal.nid); assert(!G.valido({ b: 1 })); });
