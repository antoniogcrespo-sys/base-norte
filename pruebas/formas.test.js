// Los tres aeropuertos con formas especiales: redondo, en estrella y hexagonal
const test = require('node:test'), ok = require('node:assert/strict');
const M = require('../motor.js'), P = require('../aeropuerto.js'), D = require('../datos.js'), V = M.ven, C = M.con;
const semanas = (s, n) => { for (const f = s.t + n * M.SEM - s.t % M.SEM; s.t < f && !s.fin;) { M.avanzar(s, f - s.t); const c = s.mundo.crisis && M.mundo.crisis(s); if (c) M.mundo.decidir(s, c.opciones.reduce((a, b) => b.coste < a.coste ? b : a).id); } };
const rico = () => { const s = M.nuevaTierra('Prueba', 3, 'SDR', 1); C.elegir(s, s.eco.cand.map(q => q.aer)); s.t = 345; s.caja = 4e7; s.historial = Array.from({ length: 12 }, () => ({ netoApt: 1e5, pax: 0, result: 1e5, est: { ajP: 12000 } })); return s; };
const anda = (c, sem, f = () => 0) => { const L = V.LISTA[c].ocultos; V.LISTA[c].ocultos = []; try { const n = V.mudar(rico(), c).s; f(n); n.apt.rev++; if (sem) semanas(n, sem); return n; } finally { V.LISTA[c].ocultos = L; } };
const pon = (n, tipo, x, y, r = 0) => { const q = P.comprobar(n.apt, tipo, x, y, r); ok.ok(q.ok, `${tipo} ${x},${y}: ${q.msg}`); n.apt.objs.push(Object.assign({ id: n.apt.nid++, tipo, x: q.x, y: q.y, listo: 0 }, r ? { r: 1 } : {})); n.apt.rev++; };
const corte = s => P.problemas(s).filter(q => /todas las puertas/.test(q.texto)), cola = n => { const q = n.historial.at(-1).colas.control; return q[1] / q[0]; }, suma = (n, k) => n.historial.reduce((a, w) => a + w[k], 0);
test('desde cualquier control se llega a todas las puertas, y si se corta el paso el juego avisa', () => {
  for (const c in V.LISTA) ok.equal(corte(anda(c, 0)).length, 0, c);
  const n = anda('TXL', 0); for (let x = 0; x < 38; x++) if (n.apt.suelo[P.ix(x, 46)] === '2') n.apt.objs.push({ id: n.apt.nid++, tipo: 'maquina', x, y: 46, listo: 0 }); n.apt.rev++; const q = P.problemas(n); ok.ok(corte(n).length && q.some(z => z.tapado), q.map(z => z.texto).join());
});
test('París: más controles quitan la cola, y cubrir el patio acorta el camino', () => {
  const a = anda('CDG', 2), b = anda('CDG', 2, n => { pon(n, 'control', 43, 58); pon(n, 'control', 49, 58); n.apt.personal.seguridad = [4, 4]; }); ok.ok(cola(a) > 20 && cola(b) < cola(a) / 2, cola(a) + ' ' + cola(b)); ok.ok(b.sat > a.sat + 5);
  ok.equal(M.pis().satelites(a).length, 7); ok.ok(suma(a, 'viaS') > 5000);
  const c = anda('CDG', 2, n => { const A = n.apt; ok.equal(P.comprobar(A, 'control', 35, 58, 0).ok, false); const T = A.suelo.split(''); for (let y = 52; y <= 61; y++) for (let x = 33; x <= 44; x++) T[P.ix(x, y)] = y < 59 ? '2' : '1'; A.suelo = T.join(''); A.rev++; pon(n, 'control', 35, 58); pon(n, 'control', 38, 58); pon(n, 'tienda', 36, 53); A.personal.seguridad = [4, 4]; ok.equal(P.problemas(n).length, 0); }); ok.ok(suma(c, 'netoApt') > suma(a, 'netoApt') && c.sat > a.sat + 5, suma(a, 'netoApt') + ' ' + suma(c, 'netoApt'));
});
test('Pekín: está medio vacío, y al llenarlo gana más del doble', () => {
  const a = anda('PKX', 2), L = V.LISTA.PKX, v = L.vuelos; ok.ok(a.apt.contratos.filter(q => !q.rival).length < P.calc(a.apt).puestos.length); let b; try { L.vuelos = v.concat(v.map(q => [q[0], q[1], q[2], q[3] + 30, q[4]])); b = anda('PKX', 2); } finally { L.vuelos = v; } ok.equal(b.historial.at(-1).desvios, 0); ok.ok(suma(b, 'netoApt') > 1.9 * suma(a, 'netoApt'), suma(a, 'netoApt') + ' ' + suma(b, 'netoApt'));
});
test('Berlín: no más de 26 vuelos, y una cafetería y un aseo al sur se pagan solos', () => {
  // Una cafetería y un aseo a cada lado, en el primer hueco que no tape el paso
  const sur = n => { for (const [x0, x1] of [[13, 31], [46, 64]]) for (const t of ['cafeteria', 'aseos']) { let va = 0; for (let y = 67; y > 43 && !va; y--) for (let x = x0; x < x1 && !va; x++) for (const r of [0, 1]) { const q = P.comprobar(n.apt, t, x, y, r); if (!q.ok || n.apt.suelo[P.ix(q.x, q.y)] !== '2') continue; n.apt.objs.push(Object.assign({ id: n.apt.nid++, tipo: t, x: q.x, y: q.y, listo: 0 }, r ? { r: 1 } : {})); n.apt.rev++; if (P.problemas(n).length) { n.apt.objs.pop(); n.apt.rev++; continue; } va = 1; break; } ok.ok(va, t); } };
  const a = anda('TXL', 2), b = anda('TXL', 2, sur); ok.equal(D.base('TXL-gv').maxVuelos, 26); ok.ok(suma(b, 'com') > 1.3 * suma(a, 'com'), suma(a, 'com') + ' ' + suma(b, 'com')); ok.ok(a.apt.contratos.length <= 26);
});
