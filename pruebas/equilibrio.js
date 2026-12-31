// Simula partidas con distintas estrategias: node pruebas/equilibrio.js
const M = require('../motor.js'), P = require('../aeropuerto.js');
const k = x => Math.round(x / 1000) + 'k';
// Busca el primer sitio válido para un objeto; amplía la calle de rodaje si hace falta
function poner(s, tipo, zona) {
  const T = P.TIPOS[tipo]; for (let y = 8; y < 46; y++) for (let x = 2; x < 78; x++) { const c = P.comprobar(s.apt, tipo, x, y, 0); if (!c.ok || (zona && s.apt.suelo[P.ix(x, y)] !== String(zona))) continue; if (T.dentro && tipo !== 'puerta' && P.celdas({ tipo, x, y }).some(([a, b]) => b > 32 || b < 26)) continue; const r = M.construir(s, tipo, x, y); if (!r.ok) continue; if (P.problemas(s).some(q => /no se llega|no se puede llegar|no lleva/.test(q.texto))) { M.vender(s, r.id); continue; } return r; }
  if (T.fuera === 'aire' && tipo !== 'rodaje') { let n = 0; for (const x of [58, 60, 62, 64, 66, 68, 24, 22, 20, 18, 16, 14, 12, 10]) if (n < 4 && M.construir(s, 'rodaje', x, 14).ok) n++; if (n) return { ok: false, espera: 1 }; }
  return { ok: false };
}
function juega(nombre, pasos, sem, semilla, o = {}) {
  const s = M.nueva(nombre, semilla), log = [], crisis = {}; // o.decide: 'primera' paga la mejor salida, 'nada' no gasta
  const mira = () => { const c = s.mundo.crisis && M.mundo.crisis(s); if (!c) return; const L = c.opciones, q = o.decide === 'nada' ? L[L.length - 1] : L.find(x => x.puede && x.coste < s.caja * .3) || L[L.length - 1]; crisis[c.tipo + ':' + q.id] = (crisis[c.tipo + ':' + q.id] || 0) + 1; M.mundo.decidir(s, q.id); };
  const plan = () => { s.aviones.forEach(a => a.plan = []); s.aviones.forEach(a => M.rellenar(s, a.id)); for (let i = 0; i < 2; i++) for (const d in s.rutas) { const v = M.vuelosRuta(s, d); if (v.length) s.rutas[d].precio = M.mejorPrecio(s, d, v, { mat: s.rutas[d].mat }).precio; } };
  ['MAD', 'BCN', 'SVQ'].forEach(d => M.abrirRuta(s, d)); plan(); pasos = pasos.slice();
  for (let w = 1; w <= sem && !s.fin; w++) {
    while (Math.floor(s.t / M.SEM) < w && !s.fin) { M.avanzar(s, 60); mira(); }
    while (pasos.length) { const [t, x, y] = pasos[0], c = t === 'avion' ? M.entrada(x) : t === 'obra' ? P.TIPOS[x].coste : t === 'ala' ? 90000 : 0; if (s.caja < c + 200000) break; let r = { ok: true };
      if (t === 'avion') r = M.alquilar(s, x); else if (t === 'obra') r = poner(s, x, y); else if (t === 'ala') { r = M.edificar(s, 'edificio', ...x); } else if (t === 'zona') r = M.edificar(s, ...x); else if (t === 'plantilla') { for (const q in x) s.apt.personal[q] = x[q].slice(); } else if (t === 'pasarela') r = M.pasarela(s, M.apt(s).puestos.find(p => !p.modo.includes('pas')).id);
      if (!r.ok) break; if (t === 'avion') (y || []).forEach(d => M.abrirRuta(s, d)); pasos.shift(); }
    if (o.contratos) for (const q of s.apt.ofertas.slice()) if (s.apt.contratos.length < o.contratos && M.diasLibres(s, q) >= 7) M.firmar(s, q.id);
    if (w % 4 === 0) plan();
    if (w % 13 === 0) { const h = s.historial.slice(-13), S = f => h.reduce((n, x) => n + f(x), 0); log.push(`${k(s.caja)} (sem ${k(S(x => x.result) / 13)}, aerop ${k(S(x => x.netoApt) / 13)}: tiendas ${k(S(x => x.com) / 13)} contr ${k(S(x => x.contr) / 13)}, punt ${Math.round(100 * (1 - S(x => x.tarde) / S(x => x.vuelos)))}, sin embarcar ${S(x => x.noEmb)}, colas ${(S(x => x.colas.facturacion[1]) / S(x => x.colas.facturacion[0])).toFixed(1)}/${(S(x => x.colas.control[1]) / S(x => x.colas.control[0])).toFixed(1)}, sat ${Math.round(s.sat)}, rep ${Math.round(s.rep)}, av ${s.aviones.length}, desv ${S(x => x.desvios)}, crisis ${k(S(x => x.cris))}, cuota ${Math.round(100 * h[h.length - 1].cuota)} | ${Object.entries(s.mundo.rivales).map(([n, r]) => n + ' ' + k(r.res) + ' ' + Object.entries(r.rutas).map(([d, q]) => d + q.frec + '@' + q.precio).join(' ')).join(' | ')})`); }
  }
  console.log(`\n${nombre}: etapa ${s.etapa}, quedan ${pasos.length} pasos ${pasos[0] || ''}${s.fin ? ', QUIEBRA' : ''}\n  ` + log.join('\n  ') + '\n  ' + JSON.stringify(crisis)); return s;
}
const flota = [['avion', 'ATR', ['STN', 'AGP']], ['obra', 'puesto'], ['avion', 'E190', ['TFN', 'BGY']], ['obra', 'puesto'], ['avion', 'E190', ['FCO', 'DUB', 'PMI']], ['obra', 'puestoG'], ['avion', 'A320', ['BRU', 'LIS']]];
const terminal = [['ala', [54, 25, 65, 34]], ['zona', ['embarque', 54, 25, 65, 30]], ['obra', 'tienda', 2], ['obra', 'restaurante', 2], ['obra', 'control'], ['obra', 'facturacion'], ['obra', 'asientos', 2], ['obra', 'asientos', 2], ['obra', 'puerta'], ['plantilla', { facturacion: [4, 4], seguridad: [2, 2], rampa: [3, 3], limpieza: [2, 2] }]];
const CASOS = [
  () => juega('un avión, sin crecer', [], 52, 1), () => juega('un avión y contratos', [], 52, 1, { contratos: 3 }),
  () => juega('solo flota', flota, 104, 1), () => juega('flota y terminal', flota.slice(0, 3).concat(terminal, flota.slice(3)), 104, 1),
  () => juega('flota, terminal y contratos', flota.slice(0, 3).concat(terminal, flota.slice(3)), 104, 1, { contratos: 4 }),
  () => juega('sobre todo aeropuerto', terminal.concat([['obra', 'puestoG'], ['obra', 'puestoG'], ['obra', 'rampa']]), 104, 1, { contratos: 8 }),
  () => juega('flota y terminal, sin gastar en crisis', flota.slice(0, 3).concat(terminal, flota.slice(3)), 104, 1, { decide: 'nada' }), () => juega('flota y terminal, otra semilla', flota.slice(0, 3).concat(terminal, flota.slice(3)), 104, 5),
  () => juega('derroche temprano', terminal.slice(0, 2).concat([['obra', 'hangar'], ['obra', 'restaurante', 2]]), 52, 1)
];
// node pruebas/equilibrio.js 2 4 simula solo esos casos
if (require.main === module) { const n = process.argv.slice(2).map(Number); CASOS.forEach((f, i) => { if (!n.length || n.includes(i)) f(); }); }
module.exports = { juega, poner };
