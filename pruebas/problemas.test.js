// Aeropuertos medianos y grandes en venta: cada uno con su problema, y su arreglo
const test = require('node:test'), ok = require('node:assert/strict');
const M = require('../motor.js'), P = require('../aeropuerto.js'), D = require('../datos.js'), V = M.ven, C = M.con, COD = Object.keys(V.LISTA);
const semanas = (s, n) => { for (const f = s.t + n * M.SEM - s.t % M.SEM; s.t < f && !s.fin;) { M.avanzar(s, f - s.t); const c = s.mundo.crisis && M.mundo.crisis(s); if (c) M.mundo.decidir(s, c.opciones.reduce((a, b) => b.coste < a.coste ? b : a).id); } };
const rico = (base = 'SDR', caja = 2e7, t = 0) => { const s = M.nuevaTierra('Prueba', 3, base, 1); C.elegir(s, s.eco.cand.map(q => q.aer)); s.t = t * M.SEM + 345; s.caja = caja; s.historial = Array.from({ length: 12 }, () => ({ netoApt: 1e5, pax: 0, result: 1e5, est: { ajP: 12000 } })); return s; };
const sinOcultos = (c, f) => { const L = V.LISTA[c].ocultos; V.LISTA[c].ocultos = []; try { return f(); } finally { V.LISTA[c].ocultos = L; } };

const anda = (c, sem, f, t = 0) => sinOcultos(c, () => { const n = V.mudar(rico('SDR', 4e7, t), c).s; n.caja = 4e7; f(n); for (const m of n.apt.objs) m.listo = 0; n.apt.rev++; semanas(n, sem); return n; }), suma = (n, k) => n.historial.reduce((a, w) => a + w[k], 0);
test('solo hay rachas en Bilbao, sobre todo en invierno, y el radar las arregla', () => {
  D.situar('SDR'); for (let d = 0; d < 400; d++) ok.equal(P.sopla(d * 1440), 0); ok.match(P.comprobar(P.nuevo(), 'radarv', 10, 20, 0).msg, /viento/); D.situar('BIO-mv'); const M12 = Array(12).fill(0); for (let d = 0; d < 365; d++) if (P.sopla(d * 1440)) M12[M.fecha(d * 1440).getUTCMonth()]++; ok.ok(M12[0] + M12[11] + M12[1] > 2 * (M12[5] + M12[6] + M12[7]), M12.join());
  const sin = suma(anda('BIO', 5, () => 0, 40), 'visTarde'), con = suma(anda('BIO', 5, n => ok.ok(P.colocar(n.apt, 0, 'radarv', 70, 20, 0, 0).ok), 40), 'visTarde'); ok.ok(sin >= 30 && con < sin / 5, sin + ' ' + con);
});
test('Ginebra: no cabe otra pista, y unir las cabeceras quita las esperas', () => {
  const a = anda('GVA', 5, () => 0), b = anda('GVA', 5, n => { for (const l of ['oeste', 'este']) ok.ok(M.pis().conectar(n, l).ok); }); ok.ok(suma(a, 'visTarde') > 1.5 * suma(b, 'visTarde')); const q = M.pis().segunda(a); ok.match(q.falta, /no cabe/); a.apt.mej.pista2 = 1; ok.equal(M.pis().construir2(a).ok, false); ok.ok(!a.apt.p2Obra);
});
test('Palma: en verano pasa más del doble de gente que en invierno', () => { const v = suma(anda('PMI', 4, () => 0, 18), 'netoApt'), i = suma(anda('PMI', 4, () => 0, 44), 'netoApt'); ok.ok(v > 1.6 * i && i > 0, v + ' ' + i); });
test('Gatwick: la pista de reserva se abre sin investigar, cuesta menos y quita los retrasos', () => {
  const a = anda('LGW', 4, () => 0), q = M.pis().segunda(a), caja = a.caja; ok.ok(q.abierta && !q.falta && q.coste < P.PISTA2.coste / 2); ok.ok(M.pis().construir2(a).ok); ok.equal(a.caja, caja - q.coste); const b = anda('LGW', 4, n => { n.apt.p2 = 1; }); ok.ok(suma(a, 'visTarde') > 2 * suma(b, 'visTarde'), suma(a, 'visTarde') + ' ' + suma(b, 'visTarde')); ok.equal(P.calc(a.apt).mezcla, 2); ok.equal(P.calc(b.apt).mezcla, 0);
});
test('Múnich y Atlanta: los satélites reciben vuelos, y el tren acaba con la espera del autobús', () => {
  const esp = n => suma(n, 'viaE') / suma(n, 'viaS'), tren = n => { for (const z of M.pis().satelites(n)) if (z.tipo !== 'tren') ok.ok(M.pis().enlazar(n, z.clave, 'tren').ok, z.clave); n.caja = Math.max(n.caja, 2e7); n.t += 0; }, a = anda('MUC', 3, () => 0), b = anda('MUC', 6, tren); ok.ok(suma(a, 'viaS') > 5000); ok.ok(esp(a) > 8, String(esp(a))); const w = b.historial.at(-1); ok.ok(w.viaE / w.viaS < 1);
  const c = anda('ATL', 1, () => 0), S = M.pis().satelites(c); ok.equal(S.length, 3); ok.deepEqual(S.map(z => z.tipo || '').sort(), ['', 'bus', 'tren']); ok.ok(suma(c, 'viaS') > 5000); const d = anda('ATL', 4, tren); ok.ok(M.pis().satelites(d).every(z => z.tipo === 'tren')); ok.equal(P.problemas(d).filter(z => /conectado/.test(z.texto)).length, 0);
});
