// Alquilar el aeropuerto por partes y competir con una aerolínea en su ruta
const { test } = require('node:test'), ok = require('node:assert/strict'), D = require('../datos.js'), M = require('../motor.js'), P = require('../aeropuerto.js'), C = M.con, R = M.par;
const nueva = (b = 'SDR', semilla = 7) => { const s = M.nuevaTierra('Prueba', semilla, b, 1); ok.ok(C.elegir(s, s.eco.cand.map(q => q.aer)).ok); return s; };
const semanas = (s, n) => { const fin = (Math.floor(s.t / M.SEM) + n) * M.SEM; while (s.t < fin && !s.fin) { M.avanzar(s, fin - s.t); const c = s.mundo.crisis && M.mundo.crisis(s); if (c) M.mundo.decidir(s, c.opciones.find(o => o.puede).id); } };
const fila = (s, k) => R.mercado(s).find(q => q.k === k), fe = (s, n) => { for (const a in s.eco.cias) s.eco.cias[a].fe = n; };
const conRuta = (modelo = 'ATR') => { const s = nueva(); semanas(s, 1); s.eco.lic = 1; s.caja = 3000000; ok.ok(C.crea(s, 1500000).ok); ok.ok(M.alquilar(s, modelo).ok); const c = s.apt.contratos[0], d = Object.keys(D.DESTINOS).find(x => D.DESTINOS[x].nombre === c.ciudad); return { s, c, d }; };

test('La partida clásica no alquila por partes', () => { const s = M.nueva('X', 3, 'SDR'); ok.equal(s.apt.res, undefined); ok.deepEqual(R.lista(s), []); ok.equal(R.alquilar(s, 'mostrador', 'Brisa', 1).ok, false); });
test('El precio depende de la confianza: con poca solo aceptan barato', () => {
  const s = nueva(), a = fila(s, 'mostrador').C[0].aer; fe(s, 30); ok.equal(R.alquilar(s, 'mostrador', a, 1).ok, false); fe(s, 60); ok.equal(R.alquilar(s, 'mostrador', a, 2).ok, false); const p = fila(s, 'mostrador').C.find(c => c.aer === a).P; ok.ok(p[0] < p[1] && p[1] < p[2]);
});
test('Siempre quedan dos mostradores para todos, y no se alquila dos veces lo mismo', () => {
  const s = nueva(); fe(s, 90); const n = P.calc(s.apt).L('facturacion').length; let r; do r = fila(s, 'mostrador').C.map(c => R.alquilar(s, 'mostrador', c.aer, 1)).some(x => x.ok); while (r);
  const ids = R.lista(s).filter(q => q.k === 'mostrador').map(q => q.obj); ok.equal(new Set(ids).size, ids.length); ok.ok(n - ids.length >= 2); ok.ok(ids.every(id => s.apt.res[id]));
});
test('El mostrador reservado abre sin tu plantilla y solo atiende a los suyos', () => {
  const s = nueva(); fe(s, 90); const X = Object.keys(P.TIPOS); ok.ok(X.length); const d0 = P.calc(s.apt).L('facturacion').length; if (d0 < 3) return ok.equal(fila(s, 'mostrador').libres, 0);
  const a = fila(s, 'mostrador').C[0].aer; ok.ok(R.alquilar(s, 'mostrador', a, 1).ok); const id = R.lista(s)[0].obj; s.apt.personal.facturacion = [0, 0]; ok.ok(P.abiertos(s.apt, 'facturacion', s.t - s.t % 1440 + 600).some(m => m.id === id));
  s.apt.personal.facturacion = [2, 2]; let suyos = 0, ajenos = 0; const fin = s.t + 3 * 1440; while (s.t < fin) { M.avanzar(s, 2); for (const p of s.apt.gente) if (p.o === id && p.d === 'S' && p.f === 0) { const v = s.apt.vuelos.find(q => q.id === p.v); if (v) v.aer === a ? suyos++ : ajenos++; } } ok.ok(suyos > 0, 'nadie lo usa'); ok.equal(ajenos, 0);
});
test('Lo alquilado se cobra al cerrar la semana, y las cuentas cuadran', () => {
  const s = nueva(); fe(s, 80); const q = fila(s, 'rampa').C[0]; ok.ok(R.alquilar(s, 'rampa', q.aer, 1).ok); semanas(s, 2); const w = s.historial.at(-1); ok.ok(w.partes > 0); ok.ok(w.contr >= w.partes); ok.ok(Math.abs(w.partes - q.P[1]) < q.P[1] * .6);
});
test('Sin gestionar las maletas no se pueden alquilar', () => { const s = nueva(); fe(s, 90); const a = fila(s, 'maletas').C[0].aer; if (s.apt.mal) delete s.apt.mal.on; const r = R.alquilar(s, 'maletas', a, 1); ok.equal(r.ok, false); ok.match(r.msg, /maletas/); });
test('Si se va la aerolínea o quitas el objeto, el alquiler termina solo', () => {
  const s = nueva(); fe(s, 90); const a = fila(s, 'rampa').C[0].aer; R.alquilar(s, 'rampa', a, 1); ok.ok(s.apt.ramp[a]); for (const c of s.apt.contratos.filter(c => c.aer === a)) P.romper(s, c.id); R.limpia(s); ok.equal(R.lista(s).length, 0); ok.equal(s.apt.ramp, undefined);
});
test('Terminar un alquiler baja un poco la confianza', () => { const s = nueva(); fe(s, 60); const a = fila(s, 'rampa').C[0].aer; R.alquilar(s, 'rampa', a, 1); ok.ok(R.terminar(s, R.lista(s)[0].id).ok); ok.equal(s.eco.cias[a].fe, 52); ok.equal(R.lista(s).length, 0); });
test('Una ruta que ya funciona empieza con más viajeros y enfada a quien la volaba', () => {
  const { s, c, d } = conRuta(), f = C.fe(s, c.aer), otra = Object.keys(D.DESTINOS).find(x => M.puede('ATR', x) && !C.aqui(s, x).length); ok.ok(M.mat0(s, d) > M.mat0(s, otra)); ok.ok(M.abrirRuta(s, d).ok); ok.equal(s.rutas[d].mat, M.mat0(s, d)); ok.ok(C.fe(s, c.aer) < f); M.abrirRuta(s, otra); ok.ok(s.rutas[otra].mat < s.rutas[d].mat);
});
test('La otra aerolínea reacciona una sola vez a las dos semanas', () => {
  const { s, d } = conRuta(); M.abrirRuta(s, d); M.rellenar(s, s.aviones[0].id); ok.ok(M.vuelosRuta(s, d).length); const n0 = C.aqui(s, d).length; semanas(s, 1); ok.ok(C.aqui(s, d).every(c => !c.vio)); semanas(s, 3); ok.ok(C.aqui(s, d).length < n0 || C.aqui(s, d).some(c => c.vio));
});
test('Bajar precios le quita viajeros a tu ruta, y pagar para que la cedan los devuelve', () => {
  const { s, d } = conRuta(); M.abrirRuta(s, d); M.rellenar(s, s.aviones[0].id); const V = M.vuelosRuta(s, d), dem = () => M.prever(s, d, V, { mat: 1 }).demanda, a = dem(); for (const c of C.aqui(s, d)) c.lucha = s.t + M.SEM; ok.ok(dem() < a);
  fe(s, 80); const caja = s.caja, aire = s.eco.aire; for (const c of C.aqui(s, d).slice()) { const q = C.cesion(s, c), A = s.eco.aire; ok.ok(C.ceder(s, c.id).ok); ok.equal(s.eco.aire, A - q.coste); } ok.equal(s.caja, caja); ok.ok(s.eco.aire < aire); ok.equal(C.aqui(s, d).length, 0); ok.ok(dem() > a);
});
test('Cada avión nuevo pide más entrada, y en la partida clásica no', () => { const s = nueva(); ok.equal(M.entrada('ATR', { aviones: [1] }) > M.entrada('ATR', { aviones: [] }), true); ok.ok(s); M.nueva('X', 3, 'SDR'); ok.equal(M.entrada('ATR', { aviones: [1, 2] }), M.entrada('ATR')); });
test('Guardar y abrir conserva los alquileres, y los datos rotos no valen', () => { const s = nueva(); fe(s, 80); R.alquilar(s, 'rampa', fila(s, 'rampa').C[0].aer, 1); const c = JSON.parse(JSON.stringify(s)); ok.ok(C.valido(c.eco)); semanas(s, 1); semanas(c, 1); ok.equal(JSON.stringify(c), JSON.stringify(s)); c.eco.alq = [{ k: 'nada' }]; ok.equal(C.valido(c.eco), false); });
