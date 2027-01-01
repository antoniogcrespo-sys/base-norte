// Control de pasaportes y filas en las puertas de embarque
const test = require('node:test'), a = require('node:assert'), M = require('../motor.js'), P = require('../aeropuerto.js'), D = require('../datos.js');
const juego = (b = 'SDR') => { const s = M.nueva('Frontera', 7, b); s.caja = 5e6; return s; };
const E = ['pasaporte', 'puerta'];
const vuelo = (s, pax, en, dest, id) => { const G = P.calc(s.apt).puestos[0]; return P.crearVuelo(s, () => .5, { key: id || 'x' + s.apt.nid, dep: s.t + en, dest, pax, puesto: G.id, puerta: G.puerta }); };
const corre = (s, n, f) => { let z = 1; const az = () => (z = (z * 16807) % 2147483647) / 2147483647; for (let i = 0; i < n; i++) { s.t++; P.tick(s, az); if (f) f(); } };
const cabina = (s, n = 1) => { const ids = []; for (let y = 30; y > 24 && ids.length < n; y--) for (let x = 27; x < 54 && ids.length < n; x++) { const c = P.comprobar(s.apt, 'pasaporte', x, y, 0); if (!c.ok) continue; const r = M.construir(s, 'pasaporte', x, y, 0, 0); if (!r.ok) continue; if (P.problemas(s).length) { M.vender(s, r.id); continue; } ids.push(r.id); } a.equal(ids.length, n); return ids; };

test('sabe qué viajes cruzan una frontera, también desde fuera de España', () => {
  juego(); for (const x of ['STN', 'DUB', 'JFK', 'Marrakech', 'Edimburgo', 'Bogotá']) a.ok(D.frontera(x), x); for (const x of ['MAD', 'CDG', 'GVA', 'París', 'Vigo', '', undefined, 'Atlántida']) a.ok(!D.frontera(x), String(x));
  juego('LHR-g'); a.ok(D.frontera('CDG')); a.ok(!D.frontera('EDI')); juego();
});
test('solo enseña el pasaporte quien cruza una frontera, y deja dinero', () => {
  const s = juego(); cabina(s); s.t = 600; vuelo(s, 50, 130, 'MAD'); corre(s, 120); a.equal(s.semana.colas.pasaporte, undefined); a.equal(s.semana.tiendas.pasaporte, undefined);
  const q = juego(); cabina(q); q.t = 600; vuelo(q, 50, 130, 'STN'); corre(q, 120); a.equal(q.semana.colas.pasaporte[0], 50); a.equal(q.semana.tiendas.pasaporte, 50 * P.PASAP.tasa); a.equal(q.apt.gente.filter(p => p.e === 'esp').length, 50);
});
test('quien aterriza de fuera también pasa, y todos salen a la calle', () => {
  const s = juego(); cabina(s, 2); s.t = 600; const u = P.calc(s.apt).puestos[0].id; P.llegan(s, () => .5, 80, u, [], 'STN'); P.llegan(s, () => .5, 40, u, [], 'MAD'); corre(s, 120); a.equal(s.semana.colas.pasaporte[0], 80); a.equal(s.apt.gente.length, 0); a.equal(s.semana.satN, 120);
});
test('con una sola cabina y un vuelo enorme nadie pierde el avión por el pasaporte', () => {
  const s = juego(); cabina(s); s.apt.personal.seguridad = [1, 1]; s.t = 600; const v = vuelo(s, 300, 130, 'JFK'); corre(s, 128); a.ok(!s.apt.gente.some(p => p.v === v.id && p.e === 'col' && P.calc(s.apt).ids.get(p.o).tipo === 'pasaporte'));
});
test('si la cabina se avería o se vende, la gente sigue su camino', () => {
  for (const modo of ['roto', 'vender']) { const s = juego(), [id] = cabina(s); s.t = 600; const u = P.calc(s.apt).puestos[0].id; P.llegan(s, () => .5, 90, u, [], 'STN'); corre(s, 12); a.ok(s.apt.gente.some(p => p.e === 'col')); if (modo === 'roto') P.calc(s.apt).ids.get(id).roto = s.t + 900; else a.ok(M.vender(s, id).ok); corre(s, 60); a.equal(s.apt.gente.length, 0, modo); }
});
test('las filas de embarque se proponen aparte, se guardan y se deshacen', () => {
  const s = juego(); cabina(s); M.ordenaColas(s); const n = s.apt.filas.length; a.ok(!s.apt.filas.some(f => E.includes(f.tipo))); const c = s.caja, r = M.ordenaColas(s, E); a.ok(r.ok, r.msg); a.ok(s.apt.filas.slice(n).every(f => E.includes(f.tipo))); a.ok(P.valido(JSON.parse(JSON.stringify(s.apt)))); a.deepEqual(P.problemas(s), []);
  const d = P.calc(s.apt); for (const f of d.filas.slice(n)) { a.equal(f.serv.length >= 1, true); if (f.f.tipo === 'puerta') a.equal(f.serv.length, 1); a.ok(!d.cinta.has(P.ix(...f.entra, f.f.n))); for (const [x, y] of f.celdas) a.equal(d.suelo[P.ix(x, y)], 2); }
  for (const id of r.ids) M.quitaFila(s, id, 1); a.equal(s.caja, c);
});
test('una fila no mezcla zonas ni tapa el control', () => {
  const s = juego(), c = P.calc(s.apt).L('control')[0], { h } = P.medidas(c); const r = P.comprobarFila(s.apt, c.x - 2, c.y - 2, c.x + 2, c.y + h + 1, 0); a.ok(!r.ok);
  const f = P.frente(s.apt, c.id, 2), q = P.comprobarFila(s.apt, f[0], f[1], f[0] + 1, f[1] - 1, 0); a.match(q.msg, /control|medio/);
});
test('con fila en la puerta se embarca antes y todos suben', () => {
  const mide = con => { const s = juego(); if (con) a.ok(M.ordenaColas(s, E).ok); s.t = 600; const v = vuelo(s, 90, 130, 'MAD'); corre(s, 118); v.abierto = 1; let t = 0; while (v.emb < 90 && t++ < 60) corre(s, 1); a.equal(v.emb, 90); return t; };
  a.ok(mide(1) < mide(0));
});
test('el embarque prioritario cobra y pone delante a quien paga', () => {
  const s = juego(); M.ordenaColas(s, E); const f = s.apt.filas.filter(q => q.tipo === 'puerta'); for (const q of f) a.ok(M.ajustaFila(s, q.id, 'prio').ok); a.ok(!M.ajustaFila(s, f[0].id, 'rapida').ok);
  s.t = 600; const v = vuelo(s, 90, 130, 'MAD'); corre(s, 118); const pagan = s.apt.gente.filter(P.pagaPrio).length; a.ok(pagan > 2 && pagan < 40); v.abierto = 1; corre(s, 1); a.ok(s.apt.gente.filter(p => p.e === 'bor').slice(0, 3).every(P.pagaPrio)); corre(s, 30); a.equal(s.semana.tiendas.prioritario, pagan * P.FILA.prio);
});
test('sin nada nuevo construido, la semana sale igual que siempre', () => {
  const s = juego(); M.abrirRuta(s, 'STN'); M.rellenar(s, s.aviones[0].id); let g = 0; while (s.t < 10080 && g++ < 400) M.avanzar(s, 60); const w = s.historial[0]; a.equal(w.colas.pasaporte, undefined); a.equal(w.tiendas.pasaporte, undefined); a.ok(M.pasaportes(s).n > 0);
});
test('una semana con pasaportes y filas deja dinero y nadie pierde el vuelo', () => {
  const s = juego(); const q0 = M.pasaportes(s); a.equal(q0.n, 0); cabina(s, 2); M.ordenaColas(s, E); M.abrirRuta(s, 'STN'); M.rellenar(s, s.aviones[0].id); const q = M.pasaportes(s); let g = 0; while (s.t < 10080 && g++ < 400) M.avanzar(s, 60); const w = s.historial[0]; a.ok(w.tiendas.pasaporte > 100); a.equal(w.noEmb, 0); a.ok(w.tiendas.pasaporte < q.eur * 1.5 && w.tiendas.pasaporte > q.eur * .3, `${w.tiendas.pasaporte} ${q.eur}`);
});
