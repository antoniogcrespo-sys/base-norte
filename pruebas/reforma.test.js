// Reforma integral: se vende todo, las rutas esperan y el aeropuerto vuelve a abrir
const test = require('node:test'), A = require('node:assert'), M = require('../motor.js'), P = require('../aeropuerto.js'), D = require('../datos.js'), SEM = M.SEM;
const pasa = (s, n) => { const fin = (Math.floor(s.t / SEM) + n) * SEM; while (s.t < fin && !s.fin) { if (s.mundo.crisis) s.mundo.crisis = null; M.avanzar(s, fin - s.t); } };
function partida(base = 'SDR', semanas = 3) { const s = M.nuevaTierra('Prueba', 7, base); M.con.elegir(s, [s.eco.cand[0].aer]); s.caja = 8e6; pasa(s, semanas); return s; }
// Una terminal nueva, dibujada con las mismas órdenes que usa quien juega
function levanta(s, grande) {
  const ok = r => A.ok(r.ok, r.msg), c = (t, x, y, r) => ok(M.construir(s, t, x, y, r));
  ok(M.edificar(s, 'edificio', 20, 26, 50, 36)); ok(M.edificar(s, 'embarque', 20, 26, 50, 29));
  for (let y = 8; y <= 12; y += 2) c('rodaje', 38, y); for (let x = 38; x <= 56; x += 2) c('rodaje', x, 14); for (let x = 36; x >= 26; x -= 2) c('rodaje', x, 14);
  if (grande) { c('puestoG', 30, 16); c('puestoG', 40, 16); } else c('puesto', 30, 16); c('rampa', 24, 17);
  c('puerta', 32, 26); if (grande) c('puerta', 43, 26); c('control', 39, 29); c('facturacion', 29, 32); c('facturacion', 32, 32); c('entrada', 34, 36); c('aseos', 22, 26);
}

test('cerrar vende todo, conserva el terreno y guarda las rutas', () => {
  const s = partida(); s.apt.tierra.oeste = 1; s.apt.rev++; const v = M.ref.previa(s), caja = s.caja, n = s.apt.contratos.length, pista = D.BASE.pista; A.ok(v.puede, v.no); A.ok(v.obj > 0 && v.edif > 0);
  A.ok(M.ref.cerrar(s).ok); A.equal(Math.round(s.caja), Math.round(caja + v.venta)); A.equal(s.apt.objs.length, 0); A.ok(!/[12]/.test(s.apt.suelo)); A.equal(s.apt.tierra.oeste, 1); A.equal(s.apt.contratos.length, n); A.equal(D.BASE.pista, pista);
  A.ok(P.valido(s.apt)); A.ok(P.valido(JSON.parse(JSON.stringify(s.apt)))); A.ok(!M.ref.cerrar(s).ok); A.ok(!M.ref.abrir(s).ok);
});
test('cerrado no gana ni gasta, y nada pierde confianza', () => {
  const s = partida(); M.ref.cerrar(s); const caja = s.caja, rep = s.rep, h = s.historial.length, fe = JSON.stringify(s.eco.cias), w = s.apt.contratos.map(c => c.semanas).join(); pasa(s, 3);
  A.equal(Math.round(s.caja), Math.round(caja)); A.equal(s.rep, rep); A.equal(s.historial.length, h); A.equal(JSON.stringify(s.eco.cias), fe); A.equal(s.apt.contratos.map(c => c.semanas).join(), w);
});
test('desde el solar vacío se levanta otra terminal y los vuelos vuelven', () => {
  const s = partida(); M.ref.cerrar(s); A.ok(!P.comprobarZona(s.apt, 'edificio', 20, 2, 30, 10).ok); levanta(s, 1); A.ok(/[12]/.test(s.apt.suelo), 'el edificio está al momento');
  const F = M.ref.falta(s).filter(x => !x.ok && !x.op); A.ok(F.length && F.every(x => x.obras), JSON.stringify(F)); A.ok(!M.ref.abrir(s).ok); pasa(s, 1); const r = M.ref.abrir(s); A.ok(r.ok, r.msg); A.ok(r.si > 0);
  const t = s.t; pasa(s, 2); const u = s.historial.at(-1); A.ok(u.visitas > 0); A.equal(u.desvios, 0); A.ok(s.apt.contratos.every(c => c.par != null || c.desde <= t || c.vuelos >= 0));
});
test('al llegar al plazo sin estar listo hay una prórroga, y después se van', () => {
  const s = partida(), v = M.ref.previa(s); M.ref.cerrar(s); const a = s.apt.contratos[0].aer, fe = s.eco.cias[a].fe; pasa(s, v.plazo); A.ok(s.apt.contratos.length); A.equal(Math.round(s.eco.cias[a].fe), Math.round(fe - M.ref.ENFADO)); A.equal(M.ref.quedan(s), M.ref.PRORROGA);
  pasa(s, M.ref.PRORROGA); A.equal(s.apt.contratos.length, 0); A.ok(M.ref.cerrado(s)); A.ok(!s.fin); levanta(s); pasa(s, 1); A.ok(M.ref.abrir(s).ok); A.equal(s.apt.ref, undefined);
});
test('si el plazo acaba con todo listo, abre solo', () => { const s = partida(), v = M.ref.previa(s); M.ref.cerrar(s); levanta(s, 1); pasa(s, v.plazo); A.ok(!M.ref.cerrado(s)); });
test('las rutas sin puesto a su hora esperan y vuelven cuando lo tienen', () => {
  const s = partida(), c = s.apt.contratos[0]; s.apt.contratos = [c, Object.assign({}, c, { id: s.apt.nid++, aer: 'Volantia', hora: c.hora + 5, tarifa: c.tarifa - 50 })]; M.ref.cerrar(s); levanta(s); if (D.MODELOS[c.modelo].tam > 1) for (const q of s.apt.contratos) q.modelo = 'ATR';
  pasa(s, 1); const r = M.ref.abrir(s); A.ok(r.ok, r.msg); A.equal(r.si, 1); A.equal(r.no, 1); A.ok(M.ron.bandeja(Object.assign(s, { ron: s.ron || {} })).some(q => /espera puesto/.test(q.titulo)));
  A.ok(M.construir(s, 'puesto', 46, 16).ok || M.construir(s, 'puesto', 44, 16).ok); pasa(s, 2); A.equal(M.ref.espera(s).length, 0); A.equal(s.apt.contratos.length, 2); A.equal(s.apt.ref, undefined);
});
test('con aviones propios: se ceden sin coste y vuelven a volar', () => {
  const s = M.nueva('Alas', 3, 'SDR'); M.abrirRuta(s, 'MAD'); for (let d = 0; d < 7; d++) M.programar(s, s.aviones[0].id, d, 540, 'MAD'); s.caja = 6e6; pasa(s, 2); A.ok(s.aviones[0].plan.length); A.ok(M.ref.previa(s).puede);
  const hay = s.apt.contratos.length; M.ref.cerrar(s); A.equal(M.ref.quedan(s) == null, !hay, 'sin rutas no hay plazo'); const caja = s.caja; pasa(s, 2); A.ok(Math.abs(s.caja - caja + 2 * s.prestamo * .09 / 52) < 1); A.ok(s.aviones.every(a => !a.vuelo && !a.puesto)); levanta(s, 1); pasa(s, 1); const r = M.ref.abrir(s); A.ok(r.ok, r.msg); pasa(s, 1); const u = s.historial.at(-1); A.ok(u.vuelos >= 6, u.vuelos + ''); A.equal(u.canc, 0);
});
test('no se puede en un desafío, ni con una crisis, ni sin dinero para volver a abrir', () => {
  const s = partida(); s.desafio = { id: 'x' }; A.ok(!M.ref.previa(s).puede); delete s.desafio; s.mundo.crisis = {}; A.ok(!M.ref.previa(s).puede); s.mundo.crisis = null; s.caja = 1000; A.ok(!M.ref.previa(s).puede);
});
test('a media semana también cierra bien, y las obras de siempre no cambian', () => {
  const s = partida(); M.avanzar(s, 3 * 1440 + 700); while (s.t % SEM < 3 * 1440) M.avanzar(s, 500); const h = s.historial.length; M.ref.cerrar(s); pasa(s, 2); A.equal(s.historial.length, h + 1); A.ok(P.valido(s.apt));
  const q = partida(); q.apt.tierra.oeste = 1; const r = M.edificar(q, 'edificio', 20, 25, 25, 28); A.ok(r.ok, r.msg); A.equal(r.dias, 1); A.equal(q.apt.obras.length, 1); A.ok(!M.edificar(q, 'edificio', 60, 26, 64, 30).ok);
});
test('la zona internacional vendida se recuerda en la lista, sin impedir que se abra', () => {
  const s = partida(), z = () => M.ref.falta(s).find(x => x.k === 'intl'), emb = []; for (let i = 0; i < P.GN && emb.length < 1; i++) if (s.apt.suelo[i] === '2') emb.push(i);
  s.apt.contratos[0].ciudad = 'Londres Heathrow'; s.apt.intl = emb; s.apt.rev++; A.ok(M.ref.previa(s).int); A.ok(M.ref.cerrar(s).ok); A.ok(P.valido(JSON.parse(JSON.stringify(s.apt))));
  A.ok(z() && !z().ok && z().op); A.match(z().ayuda, /La tenías/); levanta(s, 1); pasa(s, 1);
  A.ok(M.edificar(s, 'intl', 40, 26, 50, 29).ok); A.ok(!z().ok); A.match(z().ayuda, /pasaportes/); const r = [0, 1].some(g => [26, 27, 28].some(y => [39, 40, 38].some(x => { const q = M.construir(s, 'pasaporte', x, y, g); if (q.ok && !z().ok) M.vender(s, q.id); return q.ok && z().ok; }))); A.ok(r, 'con una cabina en el cristal queda hecha'); A.ok(M.ref.abrir(s).ok);
});
