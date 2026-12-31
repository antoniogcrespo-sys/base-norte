// Vuelos largos que salen un día y vuelven otro
const test = require('node:test'), A = require('node:assert'), M = require('../motor.js'), D = require('../datos.js');
const DIA = 1440, madrid = (sem = 3) => { const s = M.nueva('x', sem, 'MAD-g'); s.caja = 5e7; s.mundo.prox = 1e12; s.aviones[0].modelo = 'A321'; for (const d of ['JFK', 'BOG', 'BCN']) { M.abrirRuta(s, d); s.rutas[d].mat = 1; } return s; };
const corre = (s, min, cada, f) => { const fin = s.t + min; while (s.t < fin) { M.avanzar(s, cada); if (s.mundo.crisis) M.mundo.decidir(s, M.mundo.crisis(s).opciones.filter(o => o.puede).pop().id); if (f) f(); } };

test('un vuelo largo sale a las 18:00 y vuelve al día siguiente', () => {
  const s = madrid(), a = s.aviones[0]; A.ok(M.programar(s, a.id, 0, 1080, 'JFK').ok); const r = M.llega('A321', 'JFK', 1080);
  A.ok(r > DIA && r < 2 * DIA); A.ok(!M.comprobar(s, a, 1, 600, 'BCN').ok, 'sigue fuera'); A.ok(M.comprobar(s, a, 1, 840, 'BCN').ok);
  A.match(M.comprobar(s, a, 2, 1300, 'BCN').msg, /23:30/); A.ok(!M.comprobar(s, a, 2, 1380, 'JFK').ok);
});
test('la semana da la vuelta: el domingo por la tarde ocupa el lunes', () => {
  const s = madrid(), a = s.aviones[0]; M.programar(s, a.id, 6, 1080, 'JFK'); A.ok(!M.comprobar(s, a, 0, 420, 'BCN').ok); A.ok(M.comprobar(s, a, 0, 840, 'BCN').ok);
  M.vaciar(s, a.id); M.programar(s, a.id, 0, 420, 'BCN'); A.ok(!M.comprobar(s, a, 6, 1080, 'JFK').ok);
});
test('nunca aterriza con el aeropuerto cerrado', () => {
  for (const m in D.MODELOS) for (const d of ['JFK', 'BOG', 'EZE', 'DXB']) { madrid(); if (!M.puede(m, d)) continue; for (let dep = M.ABRE; dep <= M.ULTIMA; dep += 15) { const h = M.llega(m, d, dep) % DIA; A.ok(h >= M.ABRE && h <= M.CIERRA, `${m} ${d} ${dep}`); } }
});
test('copiar un día a toda la semana no solapa vuelos', () => {
  const s = madrid(), a = s.aviones[0]; M.programar(s, a.id, 0, 600, 'BOG'); const r = M.repetirDia(s, a.id, 0); A.ok(r.ok);
  for (const p of a.plan) A.ok(M.comprobar(s, a, p.dia, p.dep, p.dest, p.id).ok); A.strictEqual(a.plan.length + r.no, 7);
});
test('vuela toda la semana, cobra ida y vuelta y se ve la llegada en el panel', () => {
  const s = madrid(), a = s.aviones[0]; for (let d = 0; d < 7; d++) A.ok(M.programar(s, a.id, d, 1080, 'JFK').ok); let vista = 0;
  corre(s, 3 * 7 * DIA, 30, () => { if (s.t % DIA >= 390 && s.t % DIA < 600 && M.panelVuelos(s).llegadas.some(x => x.dest === 'JFK')) vista++; });
  const h = s.historial[s.historial.length - 1]; A.strictEqual(h.vuelos, 14); A.strictEqual(h.canc, 0); A.ok(vista > 5);
});
test('partida guardada en pleno vuelo nocturno: sigue igual', () => {
  const s = madrid(), a = s.aviones[0]; for (let d = 0; d < 7; d++) M.programar(s, a.id, d, 1080, 'JFK'); corre(s, 5 * DIA - s.t % DIA, 30); A.ok(a.vuelo);
  const g = JSON.parse(JSON.stringify(s)); corre(s, 3 * DIA, 30); M.situar(g); corre(g, 3 * DIA, 30); A.strictEqual(JSON.stringify(g), JSON.stringify(s));
});
test('se puede devolver un avión que siempre está fuera, y cobra su vuelta', () => {
  const s = madrid(), a = s.aviones[0]; for (let d = 0; d < 7; d++) M.programar(s, a.id, d, 1080, 'JFK'); corre(s, 5 * DIA - s.t % DIA, 30); A.strictEqual(a.vuelo.fase, 'ida');
  const n = s.semana.vuelos; A.ok(M.devolver(s, a.id).ok); A.strictEqual(s.semana.vuelos, n + 1); corre(s, DIA, 30);
});
test('rellenar huecos con destinos largos no solapa y no sale dos veces el mismo día', () => {
  const s = madrid(), a = s.aviones[0]; M.cerrarRuta(s, 'BCN'); s.rutas.JFK.precio = 235; M.rellenar(s, a.id); const V = new Set();
  for (const p of a.plan) { A.ok(M.comprobar(s, a, p.dia, p.dep, p.dest, p.id).ok); const k = p.dest + p.dia; A.ok(!V.has(k)); V.add(k); } A.ok(a.plan.length > 0);
});

test('las llegadas de vuelos del día anterior también enlazan, y su gente viaja y se cobra', () => {
  const s = madrid(), a = s.aviones[0], C = M.cia; M.abrirRuta(s, 'BOG'); M.alquilar(s, 'A320'); corre(s, 8 * DIA, 30); const b = s.aviones[1], r = M.llega('A321', 'JFK', 1080) % DIA;
  for (const d of [0, 2, 4]) { A.ok(M.programar(s, a.id, d, 1080, 'JFK').ok); const h = Math.ceil((r + 75) / 15) * 15; A.ok(M.programar(s, b.id, d + 1, h, 'BCN').ok, 'BCN'); }
  s.rutas.JFK.precio = Math.round(s.rutas.JFK.precio * 1.5); s.rutas.BCN.precio = Math.round(s.rutas.BCN.precio * 1.6);
  const P = C.prevision(s), ids = new Set(a.plan.map(p => p.id)), de = d => P.dias[d].filter(x => ids.has(x.a)); A.ok(de(1).length && de(3).length, 'enlaza al día siguiente'); A.equal(de(0).length, 0, 'el día de salida aún no ha vuelto'); A.ok(de(1).every(x => x.ta === r && x.min >= 45));
  let traen = 0, sobra = 0; const n0 = s.historial.length; corre(s, 21 * DIA, 1, () => { const f = a.vuelo; if (f && f.cx && f.cx.length && f.fase === 'rodIn' && !f.visto) { f.visto = 1; traen += f.cx.reduce((n, x) => n + x.n, 0); if (f.pax > D.MODELOS.A321.plazas) sobra++; } });
  A.ok(traen > 0, 'trae gente que enlaza'); A.equal(sobra, 0); A.ok(s.historial.slice(n0).some(w => w.con > 0 && w.conIng > 0)); A.ok(Number.isFinite(s.caja));
});
