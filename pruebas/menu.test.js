// El menú: todo lo que existe se alcanza, y ningún botón lleva a un sitio que no está
const test = require('node:test'), A = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const R = path.join(__dirname, '..'), lee = f => fs.readFileSync(path.join(R, f), 'utf8'), M = require('../motor.js');
const P = require('../aeropuerto.js'), D = require('../datos.js');
// Un documento de mentira: basta con que las filas del menú sepan leer sus propios botones
function pagina(tierra = false) {
  const el = () => { let html = '', H = []; const e = { hidden: false, dataset: {}, style: {}, classList: { toggle() { } }, querySelector: q => H.find(x => q.includes('current') ? x.a['aria-current'] : x.a['aria-pressed'] === true) || null, querySelectorAll: () => H.filter(x => x.dataset.a === 'area'), get children() { return H; }, get innerHTML() { return html; }, set innerHTML(t) { html = t; H = [...t.matchAll(/<button data-a="(\w+)"(?: data-v="([^"]*)")?[^>]*>(.*?)<\/button>/g)].map(m => ({ dataset: { a: m[1], v: m[2] }, a: {}, hidden: false, textContent: m[3], offsetLeft: 0, offsetWidth: 0, setAttribute(k, v) { this.a[k] = v; }, removeAttribute(k) { delete this.a[k]; } })); } }; return e; };
  const E = {}, c = { document: { getElementById: i => E[i] = E[i] || el(), addEventListener() { } }, localStorage: { getItem: () => '["aeropuerto","slots"]', setItem() { } }, Aeropuerto: P, DATOS: D, Motor: M, Secciones: { nombre: k => k, de: () => 'x' }, Gestion: { tierra: () => tierra, on: () => true, elige: () => false }, MisRutas: { on: () => true } };
  c.window = c; vm.runInNewContext(lee('navegacion.js') + ';this.N=Navegacion', c); return { N: c.N, E };
}
const s = { ron: {}, eco: {}, ops: {}, apt: { ofertas: [], t: 0 } }, antes = M.ops.slots; M.ops.slots = () => false; test.after(() => M.ops.slots = antes);
const js = fs.readdirSync(R).filter(f => f.endsWith('.js')), vistas = e => e.filter(x => !x.hidden).map(x => x.dataset.v);

test('todos los botones del juego llevan a un sitio que existe', () => {
  const { N } = pagina(), hay = new Set([...N.hojas(), 'aeropuerto']), mal = [];
  for (const f of js) { const t = lee(f); for (const re of [/'ir', '(\w+)'/g, /a: 'ir', v: '(\w+)'/g, /(?:U|ACC|navUI)\.ir\('(\w+)'/g, /'pest', '(\w+)'/g]) for (const m of t.matchAll(re)) if (!hay.has(m[1]) && f !== 'observarvista.js') mal.push(f + ': ' + m[1]); }
  A.deepEqual(mal, []);
});
test('cada pantalla que se sabe pintar está en el menú, y una sola vez', () => {
  const { N } = pagina(), L = N.hojas(), t = lee('interfaz.js'), pone = t.slice(t.indexOf('pone = { semana:') + 7, t.indexOf('}[vista]')), claves = [...pone.matchAll(/[{,] (\w+)(?=[:,]| })/g)].map(m => m[1]);
  A.equal(new Set(L).size, L.length); A.ok(claves.length >= 20, 'lee bien la lista: ' + claves.length);
  for (const k of claves) A.ok(L.includes(k), k);
  for (const k of L) A.ok(claves.includes(k) || N.plano(k) || k === 'mapa' || k === 'vuelos', 'sin pantalla: ' + k);
});
test('hay seis áreas y veintidós secciones; sin aerolínea, diecisiete', () => {
  for (const [tierra, cuantas] of [[false, 22], [true, 17]]) {
    const { N, E } = pagina(tierra); let n = 0; const A6 = E.areas.children.filter(x => x.dataset.a === 'area'); A.equal(A6.length, 6);
    for (const a of A6) { const k = N.ir(a.dataset.v, s), pl = N.plano(k); N.pintar(pl ? 'aeropuerto' : k, s, pl ? k : 'operacion'); A.equal(A6.find(x => x.a['aria-pressed']).dataset.v, a.dataset.v); n += vistas(E.nav.children).length; A.equal(E.nav.children.filter(x => x.a['aria-current']).length, 1, k); }
    A.equal(n, cuantas);
  }
});
test('el buscador encuentra los sitios por su nombre de ahora y por el de antes', () => {
  const { N } = pagina(), va = { 'Terminal': 'operacion', 'Operación': 'operacion', 'Uso de la pista': 'slots', 'Slots': 'slots', 'Informe': 'semana', 'Retos': 'objetivos', 'Sucesos': 'semana', 'Cuentas': 'compania', 'Compañía': 'compania', 'Aviones': 'flota', 'colas': 'colas', 'PERSONAL': 'personal', 'prestamo': 'credito', 'licencia': 'objetivos' };
  for (const [t, k] of Object.entries(va)) A.equal(N.encuentra(t, s)[0].k, k, t);
  const on = M.int.on; M.int.on = () => true; A.equal(N.encuentra('zona internacional', s)[0].k, '+intl'); A.equal(N.encuentra('internacional', s)[0].k, '+intl'); M.int.on = on;
  A.equal(N.encuentra('xyzw', s).length, 0); A.ok(N.encuentra('', s).length > 30);
  A.ok(N.encuentra('seguridad', s).some(q => q.k === '+control'));
});
test('los favoritos guardados antes siguen valiendo', () => {
  const { N, E } = pagina(); N.pintar('compania', s, 'operacion');
  A.match(E.prefBN.innerHTML, /data-v="operacion"/); A.match(E.prefBN.innerHTML, /data-v="slots"/);
});
test('el mapa y los vuelos del aeropuerto están en Aeropuerto, con o sin aerolínea propia', () => {
  for (const tierra of [false, true]) { const { N, E } = pagina(tierra); N.pintar('aeropuerto', s, 'operacion'); A.equal(vistas(E.nav.children)[1], 'vuelos'); for (const t of ['mapa de rutas', 'panel', 'vuelos']) A.ok(N.encuentra(t, s).some(q => q.k === 'vuelos'), t); }
});
test('la pantalla para crear la aerolínea cuenta con la caja del aeropuerto', () => {
  const t = lee('interfaz.js'), panel = t.slice(t.indexOf('  function panel() {'), t.indexOf('// ---------- Vuelos: panel'));
  A.ok(t.includes("Gestion.tapa(s, 'mapa') || M.con.aire(s, panel)")); A.ok(!panel.includes('Gestion.tapa'), 'dentro de panel() la caja ya es la de la aerolínea');
});
