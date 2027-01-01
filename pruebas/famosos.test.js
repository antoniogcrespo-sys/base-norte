const t = require('node:test'), a = require('node:assert'), M = require('../motor.js'), P = require('../aeropuerto.js'), D = require('../datos.js'), O = require('../observar.js'), F = require('../famosos.js');
const C = Object.keys(F.LISTA);
t('son ocho, con nombre, visita y sin venderse', () => {
  a.equal(C.length, 8); for (const c of C) { const V = O.ficha(c); a.ok(V.base().nombre && V.real && V.lema && V.paradas.length >= 5, c); a.ok(!D.VENTA[c], c); a.ok(D.base(c + '-gf'), c); for (const [, , f] of V.paradas) a.equal(f.length, 3); }
  const s = M.nueva('X', 1, 'SDR'); s.caja = 1e12; for (const c of C) { let r; try { r = M.ven.comprar && M.ven.comprar(s, c); } catch (e) { r = { ok: false }; } a.ok(!r || !r.ok, c); }
});
for (const c of C) t('plano de ' + c + ': todo encaja, todo se alcanza y todos los puestos llegan a la pista', () => {
  const s = O.crear(c), A = s.apt, d = P.calc(A); for (const m of A.objs) { if (m.tipo === 'acceso') continue; const r = P.comprobar(A, m.tipo, m.x, m.y, m.r || 0, m.id, m.n || 0); a.ok(r.ok, `${m.tipo} en ${m.x},${m.y}: ${r.msg}`); }
  a.equal(d.sueltos.length, 0); a.ok(d.puestos.length >= 22); a.deepEqual(P.problemas(s).map(p => p.texto).filter(x => /llega|tapa|alcanza|control/.test(x)), []);
});
t('los doce en venta también se pueden observar y traen visita', () => { const L = O.lista(); a.equal(L.length, 20); for (const f of L) { a.ok(O.paradas(f.cod).length >= 5, f.cod); a.ok(f.vuelos > 0 && f.puestos > 0, f.cod); } });
t('un día normal sale bien y repetirlo da lo mismo', () => { const r = O.mideYa('SIN', []), q = O.mideYa('SIN', []); a.deepEqual(r, q); a.ok(r.vuelos >= 50 && r.punt > .9 && r.sat > 80 && r.espera < 8 && r.perdidos === 0, JSON.stringify(r)); });
t('de madrugada hay personal donde hay vuelos', () => { const s = O.crear('DXB'); O.avanza(s, 230); a.ok(P.nPersonal(s.apt, 'seguridad', s.t) > 0); const n = M.nueva('X', 1, 'SDR'); a.equal(P.nPersonal(n.apt, 'seguridad', 1440 + 120), 0); });
t('los cambios empeoran lo que deben y se pueden sumar', () => {
  const r = O.mideYa('LHR', []), m = O.mideYa('LHR', ['mitad']), p = O.mideYa('LHR', ['tormenta', 'pista']); a.ok(m.espera > r.espera * 3); a.ok(m.sat < r.sat); a.ok(p.aire > r.aire * 20 && p.punt < .8); const L = O.lectura(r, m); a.ok(L.length && L.every(x => x.texto && typeof x.bien === 'boolean')); a.deepEqual(O.lectura(r, r), []);
});
t('cada cambio que se ofrece cambia algo del aeropuerto', () => { for (const c of ['MAD', 'SIN', 'CDG']) for (const k of O.sirven(c)) { const x = O.crear(c).apt, y = O.crear(c, [k]).apt; a.notEqual(JSON.stringify([x.objs, x.p2, x.contratos]), JSON.stringify([y.objs, y.p2, y.contratos]), c + ' ' + k); } });
t('observar no cambia una partida que ya existe', () => { const s = M.nueva('Mía', 7, 'SDR'); M.avanzar(s, 300); const antes = JSON.stringify(s); O.mideYa('GMZ', ['vuelos']); a.equal(JSON.stringify(s), antes); M.situar(s); a.equal(D.BASE.id, 'SDR'); const z = JSON.parse(antes); M.avanzar(s, 600); M.avanzar(z, 600); a.equal(JSON.stringify(s), JSON.stringify(z)); });
