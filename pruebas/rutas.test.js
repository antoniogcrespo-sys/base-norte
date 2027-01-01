// Rutas de otras aerolíneas: ocupación propia, más días, segunda hora, cierres y ayudas
const { test } = require('node:test'), ok = require('node:assert/strict');
const M = require('../motor.js'), P = require('../aeropuerto.js'), D = require('../datos.js'), C = M.con, R = M.rut, SEM = M.SEM;
const nueva = (base = 'SDR', sem = 3) => { const s = M.nuevaTierra('X', sem, base); C.elegir(s, [s.eco.cand[0].aer]); return s; };
const con = (s, mas) => { const c = Object.assign({ id: ++s.nid + 9000, aer: 'Celtia Air', ciudad: 'Oporto', modelo: 'ATR', hora: 900, dias: [1, 4], tarifa: 500, porPax: 5, semanas: 90, desde: 0, vuelos: 0, tarde: 0, gana: 0, mat: 1, nac: -20, cam: -20, oc: .7, H: [], g: 1 }, mas); s.apt.contratos.push(c); return c; };
// Ajusta el gusto de la ciudad para que la ruta tienda a esa ocupación
const fija = (s, c, oc) => { c.oc = oc; c.g = 1; const x = R.buscan(s, c) / (P.nd(c) * D.MODELOS[c.modelo].plazas); c.g = -Math.log(1 - oc / .97) / 1.8 / x; };
const lunes = (s, n = 1) => { for (let i = 0; i < n; i++) { s.t += SEM; R.semana(s); } };

test('La ruta del comienzo nace con su propia ocupación y se va haciendo conocida', () => { const s = nueva(), c = s.apt.contratos[0]; ok.ok(c.oc > .3 && c.oc <= .96); const m = c.mat; lunes(s, 3); ok.ok(c.mat > m); ok.equal(c.H.length, 3); });
test('Lo que se cobra depende de la ocupación', () => { const s = nueva(), c = con(s, { oc: .5 }), a = M.ops.ingreso(c); c.oc = .9; ok.ok(M.ops.ingreso(c) > a); });
test('Más asientos o más competencia llenan menos cada avión', () => { const s = nueva(), c = con(s); fija(s, c, .8); ok.ok(R.prevista(s, c, { dias: [0, 1, 2, 3, 4, 5] }) < .8); con(s, { aer: 'Lusair', hora: 1100, dias: [0, 1, 2, 3, 4, 5] }); ok.ok(R.prevista(s, c) < .8); });
test('Una ruta llena pide más días, y al aceptar vuela esos días', () => {
  const s = nueva(), c = con(s); fija(s, c, .95); for (let i = 0; i < 30 && !c.pide; i++) lunes(s); ok.ok(c.pide, 'pide'); const q = R.peticion(s, c); ok.ok(!q.no); ok.ok(q.mas > 0); ok.ok(q.nuevos.every(d => !c.dias.includes(d)));
  const antes = c.dias.slice(), r = R.ampliar(s, c.id); ok.ok(r.ok, r.msg); ok.equal(P.nd(c), antes.length + q.n); ok.ok(!c.pide); ok.ok(R.deshacer(s, c.id).ok); ok.deepEqual(c.dias, antes); ok.ok(c.pide); ok.ok(R.ampliar(s, c.id).ok); lunes(s); ok.equal(R.deshacer(s, c.id).ok, false);
});
test('Si la pista está ocupada esa hora, lo dice y no amplía', () => { const s = nueva(), c = con(s); fija(s, c, .95); c.pide = { n: 1, cad: 99 }; con(s, { aer: 'Lusair', ciudad: 'Lyon', hora: 900, dias: undefined }); ok.equal(R.peticion(s, c).no, 'pista'); const r = R.ampliar(s, c.id); ok.equal(r.ok, false); ok.match(r.msg, /pista está ocupada/); ok.equal(P.nd(c), 2); });
test('Decir que no la deja tranquila unas semanas', () => { const s = nueva(), c = con(s); fija(s, c, .95); c.pide = { n: 1, cad: 99 }; ok.ok(R.rechazar(s, c.id).ok); lunes(s, 6); ok.ok(!c.pide); });
test('A diario y llena propone una segunda hora', () => { const s = nueva(); s.apt.ofertas = []; s.eco.falta = []; const c = con(s, { dias: undefined }); fija(s, c, .95); const hay = () => s.apt.ofertas.concat(s.eco.falta).find(q => q.ciudad === 'Oporto' && q.otra); for (let i = 0; i < 30 && !hay(); i++) { fija(s, c, .95); lunes(s); } ok.ok(hay()); ok.ok(Math.abs((hay().hora || hay().pref) - c.hora) > 120); });
test('Una ruta vacía avisa antes, luego quita un día y al final se cierra', () => {
  const s = nueva(), c = con(s, { dias: [1, 4] }); const baja = () => fija(s, c, .3); baja(); lunes(s); ok.ok(c.ojo); ok.ok(s.avisos.some(a => /solo llena/.test(a.texto))); for (let i = 0; i < 4; i++) { baja(); lunes(s); ok.equal(P.nd(c), 2); } baja(); lunes(s); ok.equal(P.nd(c), 1);
  for (let i = 0; i < 20 && s.apt.contratos.includes(c); i++) { baja(); lunes(s); } ok.ok(!s.apt.contratos.includes(c));
});
test('Una ruta nueva no se juzga hasta que pasa la prueba', () => { const s = nueva(), n = Math.round(s.t / SEM), c = con(s, { nac: n, cam: n }); for (let i = 0; i < 9; i++) { fija(s, c, .25); lunes(s); ok.ok(!c.ojo); } });
test('El descuento llena más y cobra menos por pasajero', () => { const s = nueva(), c = con(s); fija(s, c, .45); const o = R.opciones(s, c).find(x => x.k === 'dto'); ok.ok(o.oc > .45); const a = M.ops.ingreso(c), r = R.ayudar(s, c.id, 'dto'); ok.ok(r.ok); ok.ok(Math.abs(M.ops.ingreso(c) / a - .75) < .01); ok.equal(R.ayudar(s, c.id, 'publi').ok, false); });
test('La publicidad cuesta lo que dice, se puede deshacer y deja huella', () => { const s = nueva(), c = con(s); fija(s, c, .45); const o = R.opciones(s, c).find(x => x.k === 'publi'), caja = s.caja; ok.ok(R.ayudar(s, c.id, 'publi').ok); ok.equal(s.caja, caja - o.coste); ok.ok(R.deshacer(s, c.id).ok); ok.equal(s.caja, caja); ok.ok(R.ayudar(s, c.id, 'publi').ok); lunes(s, 7); ok.ok(!c.ay); ok.ok(c.fama > 0); });
test('Mientras tiene ayuda no quita días', () => { const s = nueva(), c = con(s); fija(s, c, .2); lunes(s); ok.ok(c.ojo); R.ayudar(s, c.id, 'dto'); lunes(s, 7); ok.equal(P.nd(c), 2); });
test('Partidas de la entrega anterior se adaptan sin perder ingresos', () => { const s = nueva(), c = con(s, { aer: 'Lusair' }); for (const k of ['mat', 'nac', 'cam', 'oc', 'H', 'g']) delete c[k]; const a = M.ops.ingreso(c); lunes(s); ok.ok(c.oc > .7 && c.oc < .9); ok.ok(Math.abs(M.ops.ingreso(c) / a - 1) < .12); ok.ok(!c.ojo && !c.pide); });
test('Las partidas de siempre no cambian', () => { const s = M.nuevaTierra('X', 3, 'SDR', 1); C.elegir(s, s.eco.cand.map(q => q.aer)); ok.equal(R.on(s), false); R.semana(s); ok.ok(s.apt.contratos.every(c => c.oc == null && c.mat == null)); });
test('Guardar conserva las rutas y rechaza ocupaciones rotas', () => { const s = nueva(), c = con(s); R.ayudar(s, c.id, 'dto'); const z = JSON.parse(JSON.stringify(s)); ok.ok(P.valido(z.apt)); z.apt.contratos[1].oc = 4; ok.ok(!P.valido(z.apt)); });
