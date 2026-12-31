// Colas: filas con cinta, prioridad, paso rápido y personal polivalente
const test = require('node:test'), a = require('node:assert'), M = require('../motor.js'), P = require('../aeropuerto.js');
const juego = () => { const s = M.nueva('Colas', 7, 'SDR'); s.caja = 5e6; return s; };
const vuelo = (s, pax, en = 120, id) => { const G = P.calc(s.apt).puestos[0]; return P.crearVuelo(s, () => .5, { key: id || 'x' + s.apt.nid, dep: s.t + en, dest: 'MAD', pax, puesto: G.id, puerta: G.puerta }); };
const corre = (s, n) => { let z = 1; const az = () => (z = (z * 16807) % 2147483647) / 2147483647; for (let i = 0; i < n; i++) { s.t++; P.tick(s, az); } };
const espera = (s, k) => s.semana.colas[k][1] / s.semana.colas[k][0];

test('la propuesta pone una fila para los mostradores juntos y otra para el control', () => {
  const s = juego(), c0 = s.caja, r = M.ordenaColas(s), d = P.calc(s.apt); a.ok(r.ok); a.equal(s.caja, c0 - r.coste);
  a.equal(d.filas.length, 2); for (const m of d.L('facturacion').concat(d.L('control'))) a.ok(d.fila.has(m.id)); a.ok(P.valido(s.apt)); a.deepEqual(P.problemas(s), []); a.ok(!M.ordenaColas(s).ok);
});
test('no se puede poner una fila lejos, encima de otra, fuera ni en embarque', () => {
  const s = juego(); M.ordenaColas(s); const f = s.apt.filas[0];
  a.match(M.fila(s, f.x, f.y, f.x + 1, f.y + 1, 0).msg, /ya hay una fila/); a.match(M.fila(s, 2, 40, 5, 42, 0).msg, /zona pública/); a.match(M.fila(s, 45, 26, 46, 27, 0).msg, /pública|en medio/);
  a.match(P.comprobar(s.apt, 'planta', f.x, f.y).msg, /fila/); a.match(P.comprobarZona(s.apt, 'derribo', f.x, f.y, f.x, f.y).msg, /fila/);
});
test('quitarla devuelve la mitad y deshacer lo devuelve todo', () => {
  const s = juego(), c = s.caja, r = M.ordenaColas(s); M.quitaFila(s, r.ids[0], 1); M.quitaFila(s, r.ids[1], 1); a.equal(s.caja, c); a.equal(s.apt.filas.length, 0);
  const q = M.ordenaColas(s); for (const id of q.ids) M.quitaFila(s, id); a.equal(s.caja, c - q.coste / 2);
});
test('todos los viajeros pasan por la fila y la espera molesta menos', () => {
  const mide = con => { const s = juego(); if (con) M.ordenaColas(s); s.t = 600; vuelo(s, 90, 130); corre(s, 128); const c = s.semana.colas; return { n: c.control[0], molesta: (c.control[2] || 0) + (c.facturacion[2] || 0), quedan: s.apt.gente.filter(p => p.e === 'col').length }; };
  const x = mide(0), y = mide(1); a.equal(x.n, 90); a.equal(y.n, 90); a.equal(y.quedan, 0); a.ok(y.molesta <= x.molesta, `${y.molesta} ${x.molesta}`);
});
test('con prioridad, quien tiene prisa espera menos', () => {
  const mide = prio => { const s = juego(); M.ordenaColas(s); if (prio) for (const f of s.apt.filas) M.ajustaFila(s, f.id, 'prio'); s.t = 600; vuelo(s, 140, 80, 'tarde'); const v = vuelo(s, 60, 45, 'pronto'); let tot = 0; for (let i = 0; i < 43; i++) { corre(s, 1); tot += s.apt.gente.filter(p => p.v === v.id && p.e === 'col').length; } return tot; };
  a.ok(mide(1) < mide(0));
});
test('el paso rápido cobra, solo existe en los controles y ayuda cuando no tiene cola', () => {
  const s = juego(); s.apt.personal.seguridad = [2, 2]; const d = P.calc(s.apt), c = d.L('control')[0]; let r; for (let x = c.x + 3; x < 54 && !(r && r.ok); x++) r = M.construir(s, 'control', x, c.y, 0, 0); a.ok(r.ok, r.msg);
  M.ordenaColas(s); const F = P.calc(s.apt).filas.filter(f => f.f.tipo === 'control'), fa = s.apt.filas.find(f => f.tipo === 'facturacion'); a.ok(!M.ajustaFila(s, fa.id, 'rapida').ok);
  a.equal(F.length, 1); a.equal(F[0].serv.length, 2); const sr = M.separaRapida(s, F[0].f.id); a.ok(sr.ok, sr.msg); a.ok(P.valido(s.apt)); a.deepEqual(P.problemas(s), []);
  const R = P.calc(s.apt).filas.find(f => f.f.id === sr.id); a.equal(R.serv.length, 1); a.equal(R.f.rapida, 1); s.t = 600; vuelo(s, 160, 100); let rap = 0; for (let i = 0; i < 98; i++) { corre(s, 1); rap = Math.max(rap, s.apt.gente.filter(p => p.e === 'srv' && p.o === R.serv[0].id && !p.pr).length); }
  a.ok(s.semana.tiendas.rapida > 0); a.ok(rap > 0, 'ayuda a la cola normal'); a.equal(s.semana.tiendas.rapida % P.FILA.pase, 0);
});
test('el personal polivalente va donde hay cola y nunca sobran ni faltan personas', () => {
  const s = juego(); s.apt.personal.facturacion = [1, 1]; s.apt.personal.seguridad = [1, 1]; const antes = P.sueldos(s.apt); M.polivalente(s); a.ok(P.sueldos(s.apt) > antes);
  s.t = 600; vuelo(s, 120, 120); for (let i = 0; i < 118; i++) { corre(s, 1); if (s.apt.rep) { a.equal(s.apt.rep[0] + s.apt.rep[1] <= 2, true); a.ok(s.apt.rep[1] >= 1); } } a.ok(P.valido(s.apt)); M.polivalente(s); a.equal(P.sueldos(s.apt), antes); a.equal(s.apt.rep, undefined);
});
test('avisa si algo tapa un control que ya no se usa', () => {
  const s = juego(), c = P.calc(s.apt).L('control')[0]; let r; for (let x = 27; x < 54 && !(r && r.ok); x++) if (Math.abs(x - c.x) > 3) r = M.construir(s, 'control', x, c.y, 0, 0); a.ok(r.ok, r.msg); a.ok(!P.problemas(s).some(p => p.tapado));
  const m = P.calc(s.apt).ids.get(r.id); for (const [x, y] of P.borde(m)) if (P.calc(s.apt).suelo[P.ix(x, y)] === 1) M.construir(s, 'planta', x, y, 0, 0); const t = P.problemas(s).find(p => p.tapado); a.ok(t); a.equal(t.id, m.id); a.equal(M.consejoColas(s)[0].a, 'verobj');
});
test('una partida anterior se abre con las colas de siempre y recibe el aviso', () => {
  const s = juego(); delete s.apt.filas; const n = s.avisos.length; M.migrar(s); a.deepEqual(s.apt.filas, []); a.ok(s.avisos.length > n); const k = s.avisos.length; M.migrar(s); a.equal(s.avisos.length, k); a.ok(P.valido(s.apt));
  s.apt.filas = [{ id: 1, x: 0, y: 0, w: 900, h: 9, tipo: 'control' }]; a.ok(!P.valido(s.apt));
});
test('una semana entera con todo activado no pierde a nadie', () => {
  const s = juego(); M.ordenaColas(s); s.apt.filas.forEach(f => M.ajustaFila(s, f.id, 'prio')); M.polivalente(s); M.abrirRuta(s, 'MAD'); M.rellenar(s, s.aviones[0].id); let g = 0; while (s.t < 10080 && g++ < 400) M.avanzar(s, 60);
  const w = s.historial[0]; a.ok(w && w.pax > 0); a.equal(w.noEmb, 0); a.ok(M.costeColas(s, w).pts >= 0); a.ok(!P.colasAhora(s).some(q => q.n > 60));
});
test('los viajeros entran por la abertura de la fila y nadie cruza la cinta', () => {
  const s = juego(); M.ordenaColas(s); const d = P.calc(s.apt); s.t = 600; vuelo(s, 90, 120); let cruces = 0, llegan = 0, vistos = new Set();
  for (const f of d.filas) { a.ok(!d.cinta.has(P.ix(...f.entra, f.f.n)), 'la entrada queda fuera de la cinta'); a.equal(f.celdas.length * P.FILA.porCasilla, f.cabe); }
  for (let i = 0; i < 118; i++) { corre(s, 1); for (const p of s.apt.gente) { const f = d.fila.get(p.o);
    if (p.e === 'and') { const k = p.id + '/' + p.t0; if (vistos.has(k)) continue; vistos.add(k); for (const [x, y, n] of P.camino(s.apt, p.o, p.m, p.x, p.y, p.n)) if (Number.isInteger(x) && d.cinta.has(P.ix(x, y, n))) cruces++; }
    if (p.e === 'col') { llegan++; a.deepEqual([p.x, p.y], f.entra); } if (p.e === 'srv' && f && p.f < 2) a.ok(!d.cinta.has(P.ix(p.x, p.y, p.n)), 'atendido fuera de la cinta'); } }
  a.ok(llegan > 0); a.equal(cruces, 0); a.equal(s.semana.colas.control[0], 90);
});
test('una fila que cierra todo el paso no deja a nadie sin llegar', () => {
  const s = juego(); const r = M.fila(s, 26, 31, 37, 32, 0); if (r.ok) { s.t = 600; vuelo(s, 60, 120); corre(s, 118); a.equal(s.semana.colas.control[0], 60); a.deepEqual(P.problemas(s), []); } else a.match(r.msg, /medio|mostrador/);
});
test('una fila antigua que tapaba la puerta se cambia de sitio al abrir la partida', () => {
  const s = juego(); delete s.apt.filasOk; s.apt.filas = [{ id: 9001, x: 28, y: 31, w: 10, h: 3, tipo: 'facturacion', prio: 1 }]; s.apt.rev++; const c = s.caja; M.migrar(s); const f = s.apt.filas.find(q => q.tipo === 'facturacion'); a.ok(f && f.id !== 9001 && f.prio); a.equal(s.caja, c + 6000 - f.w * f.h * P.FILA.coste); const k = JSON.stringify(s.apt.filas); M.migrar(s); a.equal(JSON.stringify(s.apt.filas), k);
});
