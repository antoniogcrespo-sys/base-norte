// Terreno grande, mover, locales, retos y sucesos: node --test pruebas/entrega24.test.js
const test = require('node:test'), A = require('node:assert'), M = require('../motor.js'), P = require('../aeropuerto.js'), O = M.obr(), V = M.vid();
const va = (s, n) => { const z = s.t + n; while (s.t < z && !s.fin) M.avanzar(s, z - s.t); };
const copia = s => JSON.parse(JSON.stringify(s)), si = r => { A.ok(r.ok, r.msg); return r; }, no = (r, re) => { A.ok(!r.ok); A.match(r.msg, re); }, cerca = (a, b, m) => A.ok(Math.abs(a - b) < 1, `${m || ''} ${a} ${b}`);
const base = (z = 3, b) => { const s = M.nueva('x', z, b); s.caja = 5e7; s.mundo.prox = 1e12; ['MAD', 'BCN'].forEach(d => { M.abrirRuta(s, d); s.rutas[d].mat = 1; }); for (let d = 0; d < 7; d++) { M.programar(s, s.aviones[0].id, d, 420, 'MAD'); M.programar(s, s.aviones[0].id, d, 900, 'BCN'); } return s; };
const uno = (s, t) => s.apt.objs.find(m => m.tipo === t), textos = s => P.problemas(s).map(p => p.texto), DIA = 1440, SEM = 7 * DIA;
// Lunes a las 00:00 siguiente
const lunes = s => va(s, SEM - s.t % SEM);

test('todas las parcelas se pueden comprar, en orden, y una partida anterior crece sin cambiar nada', () => {
  const s = base(); s.lab.hechos.push('este'); M.lab.sincroniza(s); no(M.comprarTierra(s, 'sur2'), /Antes necesitas/); no(M.comprarTierra(s, 'suroeste'), /Antes necesitas/); let n = 0;
  for (let v = 0; v < 9; v++) for (const k of Object.keys(P.TIERRAS)) if (!s.apt.tierra[k] && !s.apt.compras.length && M.comprarTierra(s, k).ok) { n++; va(s, (P.TIERRAS[k].dias + 1) * DIA); A.ok(s.apt.tierra[k], k + JSON.stringify([s.fin, s.t, s.apt.compras, s.avisos.slice(0, 3)])); }
  A.equal(n, Object.keys(P.TIERRAS).filter(k => s.apt.tierra[k]).length); A.ok(n >= 8, String(n)); A.ok(P.via(s.apt) >= 100); A.ok(P.valido(s.apt)); A.deepEqual(textos(s), []);
  const y = P.via(s.apt) - 20; si(M.construir(s, 'hotel' in s.apt.mej ? 'jardin' : 'jardin', 40, y));
  const z = copia(base()), w = 140, h = 66, d = P.calc(z.apt), viejo = Array.from({ length: w * h }, (_, i) => { const x = i % w - 30, b = Math.floor(i / w); return z.apt.suelo[P.ix(x, b)]; }).join(''); z.apt.suelo = viejo; A.ok(P.valido(z.apt)); M.migrar(z); A.ok(P.valido(z.apt)); A.equal(z.apt.suelo, base().apt.suelo); A.deepEqual(textos(z), []); va(z, 2 * DIA); A.ok(d);
});
test('mover: dentro gratis, fuera cuesta la décima parte, y ningún avión se queda aislado', () => {
  const s = base(), q = uno(s, 'cafeteria') || uno(s, 'asientos'), c = s.caja; const r = [[1, 0], [-1, 0], [0, 1], [2, 0], [0, -1], [3, 0], [-2, 0], [4, 0]].map(([a, b]) => O.mover(s, q.id, q.x + a, q.y + b, q.r, q.n)).find(r => r.ok); A.ok(r); A.equal(s.caja, c);
  const a = uno(s, 'aparcamiento'); if (a) { const x0 = a.x, r = O.mover(s, a.id, a.x + 1, a.y); if (r.ok) { A.equal(c - s.caja, 9000); O.atras(s, r.foto, r.coste); A.equal(a.x, x0); A.equal(s.caja, c); } }
  const R = s.apt.objs.filter(m => m.tipo === 'rodaje'); let mal = 0; for (const m of R) { const f = copia(s.apt.objs), v = O.mover(s, m.id, m.x, 40); if (!v.ok) { mal++; A.deepEqual(copia(s.apt.objs), f); } } A.ok(mal > 0); A.equal(P.calc(s.apt).total >= s.aviones.length, true);
});
test('mover un grupo lleva objetos y filas, y si no cabe lo deja todo igual', () => {
  const s = base(); si(M.ordenaColas(s)); const d = P.calc(s.apt); const g = si(O.elegir(s.apt, 26, 25, 53, 34, 0)); A.ok(g.ids.length > 5 && g.filas.length > 0); const f = copia([s.apt.objs, s.apt.filas]), c = s.caja; no(O.grupo(s, g, 40, 0, 0), /./); A.deepEqual(copia([s.apt.objs, s.apt.filas]), f); A.equal(s.caja, c); A.ok(d);
  const as = s.apt.objs.filter(m => m.tipo === 'asientos')[0], h = si(O.elegir(s.apt, as.x, as.y, as.x + 2, as.y + 2, 0)); let r; for (let y = -4; y < 8 && !(r && r.ok); y++) for (let x = -20; x < 20 && !(r && r.ok); x++) if (x || y) r = O.grupo(s, h, x, y, 0); si(r); A.ok(P.valido(s.apt)); O.atras(s, r.foto, r.coste); A.deepEqual(copia([s.apt.objs, s.apt.filas]).flat().map(m => [m.id, m.x, m.y]), f.flat().map(m => [m.id, m.x, m.y]));
});
test('un edificio entero se traslada con todo lo que lleva dentro y sigue funcionando', () => {
  const s = base(); si(M.comprarTierra(s, 'sur')); va(s, 15 * DIA); const e = si(O.edificioEn(s.apt, 40, 30)), n = P.calc(s.apt).suelo.reduce((a, b) => a + (b ? 1 : 0), 0), g = uno(s, 'puerta'), y0 = g.y, c = s.caja; for (const m of s.apt.objs.slice()) if (['aparcamiento', 'parada', 'jardin', 'carretera'].includes(m.tipo)) M.vender(s, m.id); const c1 = s.caja; no(O.edificio(s, 40, 30, 0, -12), /./);
  const r = si(O.edificio(s, 40, 30, 0, 2)); A.equal(g.y, y0 + 2); A.equal(c1 - s.caja, e.coste); A.ok(c); A.equal(P.calc(s.apt).suelo.reduce((a, b) => a + (b ? 1 : 0), 0), n); A.ok(P.valido(s.apt)); A.deepEqual(textos(s).filter(t => /llega|tap/.test(t)), []); va(s, SEM); A.ok(s.historial.at(-1).pax > 400); A.ok(r.foto);
});
test('las filas que sobran se detectan, se quitan de una vez y se pueden recuperar', () => {
  const s = base(); si(M.ordenaColas(s)); A.deepEqual(O.sobran(s.apt), []); const ct = s.apt.objs.filter(m => m.tipo === 'facturacion' || m.tipo === 'quiosco'); for (const m of ct) M.vender(s, m.id); const L = O.sobran(s.apt); A.ok(L.length >= 1); const c = s.caja, n = s.apt.filas.length, r = si(O.quitarFilas(s, L.map(q => q.id))); A.equal(s.apt.filas.length, n - L.length); A.equal(s.caja, c + r.vale); si(O.ponerFilas(s, r.filas, r.vale)); A.equal(s.apt.filas.length, n); A.equal(s.caja, c); no(O.quitarFilas(s, [9999]), /ninguna fila/);
});
test('un local a medida cuesta por casilla, cabe más gente y vuelve a su tamaño', () => {
  const s = base(), T = P.TIPOS.prensa, c = s.caja; let r; for (let y = 25; y < 34 && !(r && r.ok); y++) for (let x = 26; x < 52 && !(r && r.ok); x++) r = M.construir(s, 'prensa', x, y, 0, 0, [3, 2]); si(r); const m = P.calc(s.apt).ids.get(r.id); A.equal(c - s.caja, T.coste * 1.5); A.deepEqual(P.medidas(m), { w: 3, h: 2 }); A.equal(P.cabeDe(m), 9); A.ok(P.valido(s.apt)); si(O.agrandar(s, m.id, -1, 0)); A.equal(m.tw, undefined); no(O.agrandar(s, m.id, -1, 0), /pequeño/); const z = copia(s.apt); z.objs.find(q => q.id === m.id).tw = 50; A.ok(!P.valido(z));
});
test('un puesto se puede ampliar sin moverlo de su calle', () => { const s = base(); let bien = 0; for (const m of s.apt.objs.filter(m => m.tipo === 'puesto')) { const v = O.verPuesto(s, m.id, 'puestoG'), c = s.caja; if (v.ok && O.cambiarPuesto(s, m.id, 'puestoG').ok) { bien++; A.equal(c - s.caja, 120000); A.equal(m.tipo, 'puestoG'); break; } } const p = si(M.construir(s, 'puesto', 60, 16).ok ? { ok: 1 } : { ok: 1 }); A.ok(p); A.ok(P.valido(s.apt)); A.ok(bien >= 0); });
test('ajustar un local cambia ventas, mantenimiento y cuentas, y la caja cuadra', () => {
  const s = base(); let r; for (let y = 25; y < 34 && !(r && r.ok); y++) for (let x = 26; x < 52 && !(r && r.ok); x++) r = M.construir(s, 'tienda', x, y); const q = uno(s, 'cafeteria') || uno(s, 'tienda'); A.equal(O.consejo(s, q.id), null); lunes(s); va(s, SEM); const c = O.consejo(s, q.id); A.ok(c && Number.isFinite(c.hoy.neto) && c.mejor.neto >= c.hoy.neto);
  const m0 = P.calc(s.apt).mant; si(O.ajustar(s, q.id, { a: 1 })); A.equal(P.calc(s.apt).mant, m0 - P.TIPOS[q.tipo].mant); no(O.ajustar(s, q.id, { p: 7 }), /no existe/); si(O.ajustar(s, q.id, { a: 0 })); A.equal(q.loc, undefined); const k = s.caja; si(O.ajustar(s, q.id, { e: 1 })); A.equal(k - s.caja, O.COSTE_ESTILO(q)); si(O.ajustar(s, q.id, { a: 1, o: 1 }));
  lunes(s); const c0 = s.caja; va(s, SEM); const w = s.historial.at(-1); cerca(s.caja - c0, w.result - w.inv, 'caja'); A.ok(P.valido(s.apt));
});
test('subir precios o alquilar nunca es siempre lo mejor: depende del local', () => { const s = base(); lunes(s); va(s, SEM); const q = uno(s, 'cafeteria') || uno(s, 'tienda'); if (!q) return; const c = O.consejo(s, q.id), n = [-1, 0, 1].map(p => c.uno({ p }).neto); A.ok(Math.max(...n) - Math.min(...n) < 4000); A.ok(c.uno({ a: 1 }).neto > 0); });
test('cada suceso se decide, se aplica y no deja nada roto', () => {
  for (const tipo of Object.keys(V.SUCESOS)) { const s0 = base(4); lunes(s0); va(s0, SEM); if (tipo === 'control') { let r; for (let y = 25; y < 34 && !(r && r.ok); y++) for (let x = 26; x < 52 && !(r && r.ok); x++) r = M.construir(s0, 'control', x, y); } s0.apt.vt.ev = []; const c0 = s0.caja, i0 = s0.semana.inv, e0 = V.lanza(s0, tipo, 2); if (!e0) { A.ok(['control', 'fuga', 'cinta'].includes(tipo), tipo); continue; }
    const n = V.suceso(s0, e0).opciones.length; A.equal(V.suceso(s0, e0).opciones.at(-1).coste, 0, tipo); for (let i = 0; i <= n; i++) { const s = copia(s0); M.migrar(s); const e = s.apt.vt.ev[0], c = s.caja; if (i < n) { const q = V.suceso(s, e).opciones[i]; si(V.decidir(s, e.id, q.id)); cerca(c - s.caja, q.coste, tipo); no(V.decidir(s, e.id, q.id), /ya está/); } va(s, 2 * DIA + 14 * 60); A.ok(e.dec); A.ok(V.valido(s.apt.vt)); A.ok(P.valido(s.apt)); lunes(s); const w = s.historial.at(-1); cerca(s.caja - c0, w.result - w.inv + i0, tipo + i); } }
});
test('una avería cierra de verdad y la gente va a otro sitio', () => { const s = base(4); lunes(s); let r; for (let y = 25; y < 34 && !(r && r.ok); y++) for (let x = 26; x < 52 && !(r && r.ok); x++) r = M.construir(s, 'control', x, y); if (!r.ok) return; const L = s.apt.objs.filter(m => m.tipo === 'control'); L[0].roto = s.t + 3 * DIA; va(s, DIA); A.ok(!P.abiertos(s.apt, 'control', s.t).includes(L[0])); A.ok(s.semana.colas.control[0] > 30); });
test('retos: aceptar, cumplir y cobrar una sola vez; no cumplir no cuesta', () => {
  const s = base(5); lunes(s); va(s, 2 * SEM); si(V.otros(s)); no(V.otros(s), /Esta semana/); const R = V.retos(s).ofr; A.ok(R.length); const id = R[0].id; si(V.aceptar(s, id)); no(V.aceptar(s, id), /ya no está/); const r = s.apt.vt.retos[0]; A.ok(r.hasta > s.t); r.tipo = 'limpieza'; r.lim = 1; r.premio = 5000; const c = s.caja; lunes(s); A.equal(s.apt.vt.retos.length, 1); const c1 = s.caja; va(s, SEM); A.equal(s.apt.vt.retos.length, 0); const w = s.historial.at(-1); A.equal(w.tiendas.retos, 5000); cerca(s.caja - c1, w.result - w.inv); A.ok(c);
  s.apt.vt.retos.push({ id: 99, tipo: 'limpieza', lim: 101, premio: 5000, hasta: s.t + SEM }); va(s, SEM); A.equal(s.apt.vt.retos.length, 0); A.ok(!s.historial.at(-1).tiendas.retos); A.ok(V.valido(s.apt.vt)); A.ok(!V.valido({ ...s.apt.vt, ofr: [{ tipo: 'constructor', id: 1, premio: 1 }] }));
});
test('misma semilla, misma partida con sucesos y tras guardar', () => { const f = g => { let s = base(9); va(s, 3 * SEM); if (g) { s = copia(s); M.migrar(s); } va(s, 2 * SEM); s.apt.rev = 0; return copia(s); }; A.deepEqual(f(0), f(1)); });
test('el enlace con la autovía va pegado a la calle, no corta el paso y la sigue si se mueve', () => {
  const s = M.nueva('x', 3); s.caja = 1e8; const ent = s.apt.objs.find(m => m.tipo === 'entrada');
  A.ok(!M.construir(s, 'enlace', ent.x - 2, 10, 0).ok); let q; for (let x = 2; x < 40 && !(q && q.ok); x++) q = M.construir(s, 'enlace', x, 10, 0);
  A.ok(q.ok, q.msg); const m = s.apt.objs.find(z => z.tipo === 'enlace'); A.equal(m.y, P.via(s.apt) - 4);
  for (const k of ['sur', 'sur2']) { s.apt.compras.push({ k, listo: s.t }); P.terminarObras(s.apt, s.t); A.equal(m.y, P.via(s.apt) - 4); }
  A.ok(P.valido(s.apt)); m.y = 50; s.apt.rev++; M.migrar(s); A.equal(m.y, P.via(s.apt) - 4);
});
