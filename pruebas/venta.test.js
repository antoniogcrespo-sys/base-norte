// Comprar otro aeropuerto: fichas, inspección, mudanza, nieve y terreno cerrado
const test = require('node:test'), ok = require('node:assert/strict');
const M = require('../motor.js'), P = require('../aeropuerto.js'), D = require('../datos.js'), V = M.ven, C = M.con, COD = Object.keys(V.LISTA);
const semanas = (s, n) => { for (const f = s.t + n * M.SEM - s.t % M.SEM; s.t < f && !s.fin;) { M.avanzar(s, f - s.t); const c = s.mundo.crisis && M.mundo.crisis(s); if (c) M.mundo.decidir(s, c.opciones.reduce((a, b) => b.coste < a.coste ? b : a).id); } };
const rico = (base = 'SDR', caja = 2e7, t = 0) => { const s = M.nuevaTierra('Prueba', 3, base, 1); C.elegir(s, s.eco.cand.map(q => q.aer)); s.t = t * M.SEM + 345; s.caja = caja; s.historial = Array.from({ length: 12 }, () => ({ netoApt: 1e5, pax: 0, result: 1e5, est: { ajP: 12000 } })); return s; };
const sinOcultos = (c, f) => { const L = V.LISTA[c].ocultos; V.LISTA[c].ocultos = []; try { return f(); } finally { V.LISTA[c].ocultos = L; } };

// Defectos que esos aeropuertos traen a propósito y que el juego ya señala
const CONOCIDOS = { LGW: /cochera/, ATL: /cochera|no está conectado/ };
test('los aeropuertos en venta están bien construidos', () => { for (const c of COD) sinOcultos(c, () => {
  const n = V.mudar(rico(), c).s, A = n.apt; ok.deepEqual(P.problemas(n).map(q => q.texto).filter(q => !(CONOCIDOS[c] && CONOCIDOS[c].test(q))), [], c); ok.ok(P.valido(A)); ok.equal(A.contratos.length, V.LISTA[c].vuelos.length);
  for (const m of A.objs) { const z = Object.assign({}, A, { objs: A.objs.filter(q => q !== m), rev: 1e6 + m.id }), r = P.comprobar(z, m.tipo, m.x, m.y, m.r, undefined, m.n || 0); ok.ok(r.ok, `${c} ${m.tipo} ${m.x},${m.y}: ${r.msg}`); }
  for (const q of V.LISTA[c].vuelos) { ok.ok(D.DESTINOS[q[1]], c + ' ' + q[1]); ok.ok(D.MODELOS[q[2]].pista <= D.BASE.pista); ok.ok(D.KM[q[1]] <= D.MODELOS[q[2]].alcance); }
}); });
// Una prueba por aeropuerto: así se pueden repartir entre varios procesos
for (const c of COD) test('las cuentas de la ficha son las de verdad: ' + c, () => { sinOcultos(c, () => {
  const n = V.mudar(rico(), c).s; semanas(n, 7); const H = n.historial.slice(2), m = f => H.reduce((a, w) => a + f(w), 0) / H.length, K = V.LISTA[c].cuentas, neto = m(w => w.netoApt), pax = m(C.gentio);
  ok.ok(Math.abs(neto / K.neto - 1) < .3, `${c}: gana ${neto}`); ok.ok(Math.abs(pax / K.pax - 1) < .25, `${c}: ${pax} viajeros`); ok.equal(H.reduce((a, w) => a + w.desvios, 0), 0);
}); });
test('solo en partidas con aeropuerto, y con doce semanas de cuentas', () => {
  ok.deepEqual(V.mercado(M.nueva('A', 1, 'SDR')), []); const s = rico(); s.historial.length = 11; ok.equal(V.mudar(s, 'GMZ').ok, false); ok.equal(V.mudar(rico('SDR', -4e6), 'LCY').ok, false); ok.equal(V.mudar(rico(), 'XXX').ok, false);
});
test('la mudanza cuadra y no toca la partida de la que sales', () => {
  const s = rico(), f = V.ficha(s, 'LCY'), caja = s.caja, antes = JSON.stringify(s), n = sinOcultos('LCY', () => V.mudar(s, 'LCY').s);
  ok.equal(f.sobra, caja + f.venta - f.precio); ok.ok(f.sobra > 5e6); ok.equal(n.caja, C.CAPITAL); ok.equal(JSON.stringify(s), antes); ok.equal(n.t, s.t); ok.equal(n.historial.length, 0); ok.equal(n.eco.fase, 'tierra'); ok.equal(D.BASE.nombre, 'London City'); ok.equal(V.mercado(n).some(q => q.cod === 'LCY'), false); ok.equal(n.eco.ven.pasado.length, 1);
});
test('la inspección descubre lo mismo que habrías encontrado al llegar, y lo descuenta', () => {
  let c, s = null; for (let i = 0; i < 20 && !s; i++) { const z = rico(); z.nombre = 'N' + i; c = COD.find(q => V.ocultos(z, q).length); if (c) s = z; } const O = V.ocultos(s, c), caja = s.caja, lista = V.ficha(s, c).precio;
  ok.equal(V.ficha(s, c).ocultos, null); ok.ok(V.inspeccionar(s, c).ok); ok.equal(s.caja, caja - V.INSPECCION); ok.equal(V.inspeccionar(s, c).ok, false); const f = V.ficha(s, c); ok.equal(f.ocultos.length, O.length); ok.ok(f.precio < lista); ok.ok(C.valido(s.eco));
  const n = V.mudar(s, c); ok.equal(n.sorpresas, 0); const z = rico(); z.nombre = s.nombre; ok.equal(V.mudar(z, c).sorpresas, O.length);
});
test('cada problema oculto se nota y ninguno arruina', () => { for (const c of COD) for (const k of V.LISTA[c].ocultos) { const L = V.LISTA[c].ocultos; V.LISTA[c].ocultos = [k]; try { const s = rico(); let i = 0; while (!V.ocultos(s, c).length) s.nombre = 'x' + i++; const n = V.mudar(s, c).s, n0 = sinOcultos(c, () => V.mudar(s, c).s); delete n.avisos; delete n0.avisos; ok.notEqual(JSON.stringify(n), JSON.stringify(n0), k); ok.ok(n.caja > 200000, String(n.caja)); } finally { V.LISTA[c].ocultos = L; } } });
test('comprar otro aeropuerto es empezar de nuevas: ni dinero, ni aerolínea, ni licencia, ni investigación, ni deuda', () => {
  const s = rico('MAD-g', 9e6); s.eco.lic = 1; ok.ok(C.crea(s, 5e6).ok); C.aire(s, () => { M.alta(s, 'ATR', 0); M.alta(s, 'A320', 0); M.abrirRuta(s, Object.keys(D.DESTINOS)[0]); }); s.lab.hechos = ['sala']; s.prestamo = 250000; s.caja = 9e6;
  const f = V.ficha(s, 'GMZ'); ok.equal(f.sobra, s.caja + f.venta - 250000 - f.precio); const antes = JSON.stringify(s), n = sinOcultos('GMZ', () => V.mudar(s, 'GMZ').s); ok.equal(JSON.stringify(s), antes);
  ok.equal(n.caja, C.CAPITAL); ok.equal(n.prestamo, 0); ok.equal(n.eco.fase, 'tierra'); ok.equal(n.eco.aire, 0); ok.ok(!n.eco.lic); ok.deepEqual(n.aviones, []); ok.deepEqual(n.rutas, {}); ok.deepEqual(n.lab.hechos, []); ok.deepEqual(n.bol.acc, {}); ok.equal(n.etapa, 1); ok.ok(Object.values(n.eco.cias).every(z => z.fe === 50)); ok.equal(n.eco.ven.pasado[0].aire, 1); ok.ok(C.valido(n.eco)); semanas(n, 2); ok.ok(!n.fin);
});
test('la deuda cuenta al comprar, y sin dinero para pagar no se compra', () => { const s = rico('SDR', 0), f = V.ficha(s, 'LCY'); s.caja = f.precio - f.venta; ok.ok(V.ficha(s, 'LCY').puede); s.prestamo = 250000; ok.equal(V.ficha(s, 'LCY').puede, false); ok.equal(V.mudar(s, 'LCY').ok, false); });
test('en un aeropuerto comprado la licencia pide doce semanas; en uno propio, no', () => {
  const s = rico(); s.sat = 90; s.historial.length = 5; for (const w of s.historial) { w.est.ajP = 9e4; w.ayuda = 0; } ok.ok(C.meta(s).cumple); const n = sinOcultos('CDG', () => V.mudar(rico(), 'CDG').s); n.sat = 90; const w = { netoApt: 1e5, ayuda: 0, pax: 0, est: { ajP: 9e4 } };
  n.historial = Array(8).fill(w); ok.equal(C.meta(n).cumple, false); ok.match(C.meta(n).estado, /8 de 12/); n.historial = Array(9).fill(w); ok.ok(C.meta(n).cumple);
});
test('el aeropuerto comprado tiene aviones desde el primer día', () => { for (const c of COD) sinOcultos(c, () => { const s = rico(); s.t -= s.t % 1440; const n = V.mudar(s, c).s; M.avanzar(n, 1439); ok.ok(n.semana.visitas >= V.LISTA[c].vuelos.length - 1, c + ' ' + n.semana.visitas); }); });
test('la partida nueva se guarda, se abre y sigue igual', () => { const n = V.mudar(rico(), 'INN').s, c = M.migrar(JSON.parse(JSON.stringify(n))); ok.ok(C.valido(c.eco) && P.valido(c.apt)); semanas(n, 1); const a = JSON.stringify(n); semanas(c, 1); ok.equal(JSON.stringify(c), a); });
test('donde hay agua o roca no se construye, y solo se venden las parcelas que existen', () => {
  const g = V.mudar(rico(), 'GMZ').s; ok.equal(P.comprobar(g.apt, 'rampa', 66, 20, 0).ok, false); ok.equal(P.comprobar(g.apt, 'rampa', 4, 20, 0).ok, false); ok.ok(P.comprobarTierra(g.apt, 'sur').ok); ok.equal(P.comprobarTierra(g.apt, 'oeste').ok, false);
  const l = V.mudar(rico(), 'LCY').s; for (const k in P.TIERRAS) ok.equal(P.comprobarTierra(l.apt, k).ok, false); ok.equal(M.ampliacion(l), null); ok.ok(P.comprobar(l.apt, 'asientos', 20, 28, 0).ok); D.situar('SDR'); ok.ok(P.seVende('oeste'));
});
test('solo nieva donde nieva, y solo en invierno', () => {
  D.situar('SDR'); for (let d = 0; d < 400; d++) ok.equal(P.nieva(d * 1440), 0); ok.match(P.comprobar(P.nuevo(), 'deshielo', 10, 20, 0).msg, /nieva/); D.situar('INN-pv'); let n = 0; for (let d = 0; d < 365; d++) if (P.nieva(d * 1440)) { n++; const m = M.fecha(d * 1440).getUTCMonth(); ok.ok(m < 3 || m > 9); } ok.ok(n > 30 && n < 90, String(n));
});
test('quitanieves y deshielo arreglan los retrasos de la nieve', () => { const va = con => sinOcultos('INN', () => {
  const n = V.mudar(rico('SDR', 2e7, 41), 'INN').s; if (con) { for (const [k, x] of [['quitanieves', 12], ['deshielo', 4]]) { ok.ok(P.colocar(n.apt, 0, k, x, 18, 0, 0).ok); n.apt.objs.at(-1).listo = 0; } n.apt.rev++; } semanas(n, 6); return n.historial.reduce((a, w) => a + w.visTarde, 0); }); const sin = va(0), con = va(1); ok.ok(sin >= 10 && con < sin / 3, sin + ' ' + con); });
test('el aeropuerto comprado también puede crecer de tamaño', () => { const s = V.mudar(rico(), 'INN').s, t = M.tamano(s); ok.equal(t.sig.id, 'INN-mv'); D.situar(t.sig.id); ok.equal(D.BASE.nombre, 'Innsbruck'); ok.ok(D.BASE.nieve && D.BASE.total > D.base('INN-pv').total); ok.equal(D.base('BOG-pv'), null); });
