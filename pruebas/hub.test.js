// Hub: una alianza te elige como base y llegan oleadas de vuelos: node --test pruebas/hub.test.js
const test = require('node:test'), ok = require('node:assert/strict');
const M = require('../motor.js'), D = require('../datos.js'), P = require('../aeropuerto.js'), H = M.hub;
function sem(n, cada) { const f = (Math.floor(n.t / M.SEM) + 1) * M.SEM; while (n.t < f) { M.avanzar(n, Math.min(cada ? 15 : 1e9, f - n.t)); if (cada) cada(n); if (n.mundo.crisis) M.mundo.decidir(n, M.mundo.crisis(n).opciones.at(-1).id); } return n.historial.at(-1); }
function grande(cod = 'BIO') { const s = M.nuevaTierra('P', 3, 'SDR'); M.con.elegir(s, [s.eco.cand[0].aer]); M.ron.pon(s, true); s.caja = 4e7; s.t = 345; s.historial = Array.from({ length: 12 }, () => ({ netoApt: 1e5, pax: 0, result: 1e5, est: { ajP: 12000 } })); const n = M.ven.mudar(s, cod).s; for (const m of n.apt.objs) m.listo = 0; n.apt.rev++; n.caja = 4e7; sem(n); sem(n); n.eco.cat = Math.max(2, n.eco.cat || 0); n.sat = Math.max(66, n.sat); n.historial.at(-1).visTarde = 0; return n; }
const copia = JSON.parse, tal = JSON.stringify;

test('un aeropuerto que empieza no es candidato y se le dice qué falta', () => { const s = M.nuevaTierra('P', 1, 'SDR'); M.con.elegir(s, [s.eco.cand[0].aer]); ok.equal(H.ofertas(s).length, 0); ok.ok(H.falta(s).filter(x => !x.ok).length >= 4); ok.ok(H.falta(s).every(x => x.ok || x.ir || x.obra)); });
test('las partidas antiguas no tienen hub', () => { const s = M.nueva('P', 1, 'SDR'); ok.ok(!H.on(s)); ok.deepEqual(H.ofertas(s), []); ok.deepEqual(H.hoy(s, 0, () => .5), []); });

test('la oferta es una oleada: juntos, sin pisarse en la pista y con sitio', () => {
  const s = grande(), antes = tal(s), L = H.ofertas(s); ok.ok(L.length >= 2); ok.equal(tal(s), antes, 'mirar no cambia nada');
  for (const o of L) { const V = o.vuelos, sep = M.ops.separa(s); ok.ok(V.length >= 3); ok.ok(o.pax > 20 && o.sem > 0); ok.equal(new Set(V.map(v => v.ciudad)).size, V.length); ok.ok(Math.max(...V.map(v => v.hora)) - Math.min(...V.map(v => v.hora)) <= 75); for (const a of V) for (const b of V) if (a !== b) ok.ok(Math.abs(a.hora - b.hora) >= sep); }
});
test('firmar y deshacer deja la partida igual', () => {
  const s = grande(), L = H.ofertas(s), limpia = x => { const y = copia(tal(x)); delete y.apt.nid; delete y.apt.rev; return y; }, antes = limpia(s), r = H.firmar(s, L[0].id); ok.ok(r.ok, r.msg); ok.equal(s.apt.contratos.filter(c => c.hub).length, L[0].vuelos.length); ok.ok(H.reciente(s)); ok.ok(H.deshacer(s).ok); ok.deepEqual(limpia(s), antes);
  H.firmar(s, H.ofertas(s)[0].id); M.avanzar(s, 5); ok.ok(!H.deshacer(s).ok);
});
test('los viajeros cambian de avión andando por la terminal, pagan y nadie se pierde', () => {
  const s = grande(); H.firmar(s, H.ofertas(s)[0].id); sem(s); let vistos = 0, perdidos = 0; const caja0 = s.caja, w = sem(s, n => { vistos = Math.max(vistos, n.apt.gente.filter(p => p.c === 2).length); perdidos = Math.max(perdidos, n.apt.gente.filter(p => p.c === 2 && p.e === 'per').length); });
  ok.ok(vistos > 5, 'se ven: ' + vistos); ok.equal(perdidos, 0); ok.ok(w.hub.n > 60, tal(w.hub)); ok.ok(w.hub.mal < w.hub.n * .3); ok.ok(Math.abs(w.hub.eur - (w.hub.n - w.hub.mal) * H.TRATO[s.eco.hub.ali].paga) < .01);
  ok.equal(w.perdCon, 0, 'no se cobra a tu aerolínea'); ok.equal(w.comp, 0); ok.ok(Number.isFinite(s.caja) && s.caja > caja0);
  const e = H.estado(s); ok.ok(Math.abs(e.pax - w.hub.n) < e.pax * .35, `previsto ${e.pax}, real ${w.hub.n}`);
});
test('crece cuando va bien, a tu elección, y se puede deshacer', () => {
  const s = grande(); H.firmar(s, H.ofertas(s)[0].id); ok.ok(!H.elegir(s, 'dias').ok, 'todavía no'); let i = 0; while (!s.eco.hub.pts && i++ < 30) sem(s); ok.ok(i >= 3 && i < 30, 'semanas ' + i);
  const C = H.crecer(s); ok.ok(C.length >= 2); ok.ok(C.every(x => x.no || Number.isFinite(x.sem) && x.mas > 0)); const x = C.find(q => !q.no), n0 = P.semanales(s.apt), antes = tal(s.apt.contratos); const r = H.elegir(s, x.k); ok.ok(r.ok, r.msg); ok.equal(P.semanales(s.apt), n0 + x.mas); ok.equal(s.eco.hub.pts, 0); ok.ok(H.deshacer(s).ok); ok.deepEqual(copia(tal(s.apt.contratos)), copia(antes)); ok.equal(s.eco.hub.pts, 1);
});
test('con muchos retrasos no crece, pero no se pierde nada', () => {
  const s = grande(); H.firmar(s, H.ofertas(s)[0].id); sem(s); const w = sem(s); w.visTarde = w.visitas; w.sat = 20; w.hub.mal = w.hub.n * .5; const F = H.frena(s); ok.deepEqual(F.map(f => f.k), ['enlaces', 'tarde', 'sat']); ok.ok(F.every(f => f.t && f.como && f.boton && (f.ir || P.TIPOS[f.obra]))); const b = s.eco.hub.buenas; H.semana(s, w); ok.equal(s.eco.hub.buenas, b); ok.ok(H.hay(s));
});
test('dejarlo conserva los vuelos como rutas normales', () => { const s = grande(); H.firmar(s, H.ofertas(s)[0].id); sem(s); const n = s.apt.contratos.length; ok.ok(H.dejar(s).ok); ok.equal(s.apt.contratos.length, n); ok.ok(!s.apt.contratos.some(c => c.hub)); sem(s); ok.ok(H.ofertas(s).length >= 0); ok.ok(!s.semana.hub); });
test('guardar y cargar en mitad de una oleada da el mismo resultado', () => {
  const s = grande(); H.firmar(s, H.ofertas(s)[0].id); sem(s); M.avanzar(s, 650); const z = copia(tal(s)); ok.ok(M.con.valido(z.eco)); sem(s); sem(z); ok.equal(tal(z), tal(s)); z.eco.hub.ali = 'otra'; ok.ok(!M.con.valido(z.eco));
});
test('al mudarse a otro aeropuerto se empieza sin hub', () => { const s = grande(); H.firmar(s, H.ofertas(s)[0].id); sem(s); s.caja = 9e7; while (s.historial.length < 14) s.historial.unshift(copia(tal(s.historial[0]))); const r = M.ven.mudar(s, 'GVA'); ok.ok(r.s, r.msg); ok.ok(!H.hay(r.s)); ok.ok(!r.s.apt.contratos.some(c => c.hub)); sem(r.s); ok.ok(!r.s.eco.hub); });
