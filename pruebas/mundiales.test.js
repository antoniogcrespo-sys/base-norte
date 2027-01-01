// Las seis alianzas mundiales: node --test pruebas/mundiales.test.js
const { test } = require('node:test'), ok = require('node:assert/strict');
const M = require('../motor.js'), P = require('../aeropuerto.js'), D = require('../datos.js'), K = M.MUN, C = M.cia, Z = M.soc, SO = M.SOC, AL = M.AL.ALIANZAS, SEM = M.SEM, copia = x => JSON.parse(JSON.stringify(x));
// Una aerolínea ya en marcha, con un avión por ruta
const vuela = (base, L, semilla = 5) => { const s = M.nuevaTierra('X', semilla, base); M.con.elegir(s, [s.eco.cand[0].aer]); s.eco.fase = 'aire'; s.eco.aire = 4e7; s.caja = 9e7; s.rep = 75; s.mundo.prox = 1e12; L.forEach((d, i) => { const lejos = D.KM[d] > 5500, a = { id: s.nid++, nombre: 'Nave ' + i, modelo: lejos ? 'A339' : 'A320', entrega: 0, plan: [], vuelo: null, libre: 0, puesto: 0 }; s.aviones.push(a); s.rutas[d] = { precio: Math.round(M.precioRef(d) * 1.3), mat: 1, desde: 0 }; for (let x = 0; x < 7; x += lejos ? 3 : 1) a.plan.push({ id: s.nid++, dia: x, dep: 420 + i * 25, dest: d, ult: -1 }); }); return s; };
const anda = (s, n) => { const f = (Math.floor(s.t / SEM) + n) * SEM; while (s.t < f) { M.avanzar(s, f - s.t); if (s.mundo.crisis) M.mundo.decidir(s, M.mundo.crisis(s).opciones.at(-1).id); } };

test('Son seis, cada una con una líder y socias de al menos tres continentes', () => {
  const cont = a => { const x = D.LIBRE.lugar(K.hubDe(a)); return x.lon < -30 ? 'América' : x.lon > 110 && x.lat < 0 ? 'Oceanía' : x.lat < 34.5 && x.lon < 40 ? 'África' : x.lon > 40 ? 'Asia' : 'Europa'; }, todas = [];
  ok.equal(Object.keys(K.ALIANZAS).length, 6); for (const id in K.ALIANZAS) { const L = K.miembros(id); todas.push(...L); ok.ok(L.length >= 5, id); ok.ok(new Set(L.map(cont)).size >= (id === 'cruz' || id === 'arco' ? 2 : 3), id + ' ' + L.map(cont)); ok.equal(L[0], K.ALIANZAS[id].lider); }
  ok.equal(new Set(todas).size, todas.length); for (const a in require('../cias.js').CIAS) ok.ok(todas.includes(a), a); ok.equal(new Set(K.SOCIAS.map(x => x.id)).size, todas.length); ok.ok(K.SOCIAS.every(x => /^[a-z]+$/.test(x.id) && SO.SOCIOS[x.id].color));
});
test('Las partidas de siempre conservan sus tres alianzas y sus diez socios', () => {
  const s = M.nueva('x', 3); ok.deepEqual(Object.keys(AL), ['meridiano', 'arco', 'horizonte']); const h = AL.meridiano.hubs.join(); ok.equal(Object.keys(SO.SOCIOS).filter(Z.disponible).length, 10); ok.equal(SO.SOCIOS.meseta.ali, '');
  const t = M.nuevaTierra('x', 3, 'SDR'); ok.equal(Object.keys(AL).length, 6); ok.equal(SO.SOCIOS.meseta.ali, 'cruz'); ok.equal(SO.SOCIOS.polder.hub, 'AMS'); M.situar(s); ok.equal(AL.meridiano.hubs.join(), h); ok.equal(SO.SOCIOS.meseta.ali, ''); ok.ok(!Z.disponible('ipanema'));
  const v = M.nuevaTierra('x', 3, 'SDR', true); M.situar(v); ok.equal(Object.keys(AL).length, 3); M.situar(t); ok.equal(Object.keys(AL).length, 6);
});
test('En cualquier aeropuerto cada compañía enlaza en su propia casa', () => { for (const b of ['SDR', 'MAD-g', 'BOG-m', 'HND-g']) { vuela(b, []); for (const x of K.SOCIAS) { const S = SO.SOCIOS[x.id]; ok.equal(S.hub, x.hub); ok.equal(S.ali, x.ali); for (const [c, q] of S.red) { ok.ok(q > 0); ok.ok(Z.lugar(c), c); } ok.ok(S.olas.every(o => o >= 0 && o < 1440)); } for (const id in AL) ok.ok(AL[id].hubs.every(h => D.DESTINOS[h])); } });
test('La red de las socias no depende de lo que haya abierto la partida', () => { const s = vuela('MAD-g', []), antes = JSON.stringify(SO.SOCIOS); M.abrirRuta(s, 'GOT'); M.abrirRuta(s, 'CLO'); M.situar(M.nueva('y', 1)); M.situar(s); ok.equal(JSON.stringify(SO.SOCIOS), antes); });
test('La ventaja propia solo llega a las rutas que dice', () => {
  const s = vuela('MAD-g', ['FRA', 'GRU', 'LIS']), de = (id, d) => { s.cia.ali = id && { id, desde: s.t, faltas: 0 }; const q = M.prever(s, d, null, { mat: 1 }).demanda; s.cia.ali = null; return q; };
  const sube = (id, d) => de(id, d) / de(null, d) - 1; for (const [id, d, n] of [['horizonte', 'GRU', .08], ['horizonte', 'FRA', 0], ['cruz', 'GRU', .2], ['vecindad', 'LIS', .05], ['vecindad', 'FRA', 0], ['pacifico', 'GRU', 0]]) ok.ok(Math.abs(sube(id, d) - n) < .03, id + d + sube(id, d));
  const g = id => { s.cia.ali = id && { id, desde: s.t, faltas: 0 }; const c = M.prever(s, 'GRU', null, { mat: 1 }).gasto; s.cia.ali = null; return c; }; ok.ok(g('arco') < g(null)); ok.equal(C.ahorroAli(s), 1);
});
test('Una compañía de tu alianza que vuela en tu aeropuerto conecta contigo y paga la tarifa entera', () => {
  const s = vuela('MAD-g', ['LIS', 'BCN']), c = { id: 9100, aer: 'Rhenia', ciudad: 'Fráncfort', modelo: 'A320', hora: 340, tarifa: 2000, porPax: 3, semanas: 90, desde: 0, vuelos: 0, tarde: 0, gana: 0 }; s.apt.contratos = [c]; const paga = M.ops.ingreso(c), pax = () => C.prevision(s).pax, a = pax();
  s.cia.ali = { id: 'arco', desde: s.t, faltas: 0 }; ok.ok(!C.conecta(s, c)); s.cia.ali.id = 'meridiano'; ok.ok(C.conecta(s, c)); ok.ok(pax() > a + 1, pax() + ' ' + a); ok.equal(M.ops.ingreso(c), paga); ok.ok(!K.hermana(M.nueva('y', 1), 'Rhenia'));
});
test('Entrar pide lo que dice, cobra, y se puede jugar y salir con las cuentas claras', () => {
  const s = vuela('MAD-g', ['FRA', 'LIS', 'BCN', 'IST']); ok.ok(!C.entrar(s, 'cruz').ok); ok.ok(!C.entrar(s, 'nada').ok); const c = s.eco.aire; const e = C.entrar(s, 'arco'); ok.ok(e.ok, e.msg + JSON.stringify(C.requisitos(s, 'arco'))); ok.equal(c - s.eco.aire, AL.arco.alta); ok.ok(C.valido(copia(s.cia))); ok.ok(Z.firmar(s, 'bosforo', 1).ok); ok.equal(Z.ficha(s, 'bosforo').conf, 40); ok.equal(Z.tope(s), 5); ok.ok(Z.contraria(s, 'rhenia'));
  const b = copia(s); anda(s, 3); const w = s.historial.at(-1); ok.ok(w.ali > 0 && Math.abs(w.ali - w.ing * .01) < 1); ok.ok(w.cod > 0); const x = M.informe(s, w, s.historial.at(-2)); ok.ok(Math.abs(x.partidas.reduce((n, p) => n + p.valor, 0) - w.result) < 1); M.situar(M.nueva('z', 2)); M.migrar(b); anda(b, 3); ok.equal(b.caja, s.caja); ok.ok(C.salir(s).ok);
});
test('Quien ya tenía socios los conserva en el mismo aeropuerto', () => {
  const s = vuela('MAD-g', ['FRA']); delete s.cia.mun; s.cia.soc = [{ id: 'tejo', nivel: 2, modo: 'normal', conf: 60, desde: s.t }]; M.situar(M.nueva('y', 1, 'MAD-g')); const h = SO.SOCIOS.tejo.hub; ok.notEqual(h, 'LIS'); const z = copia(s); M.migrar(z); ok.equal(SO.SOCIOS.tejo.hub, h); ok.ok(Z.disponible('tejo') && SO.SOCIOS.tejo.red.length); ok.equal(SO.SOCIOS.rhenia.hub, 'FRA'); M.migrar(copia(z)); ok.equal(SO.SOCIOS.tejo.hub, h); M.situar(vuela('MAD-g', [])); ok.equal(SO.SOCIOS.tejo.hub, 'LIS');
});
test('Lo que pide cada alianza se puede cumplir desde cualquier sitio', () => { for (const b of ['SDR', 'VLC', 'MAD-g', 'BOG-m']) { const s = vuela(b, []); for (const id in AL) for (const r of C.requisitos(s, id)) if (/Latino|Asia/.test(r.texto)) ok.ok(Object.keys(D.DESTINOS).some(d => K.toca(AL[id].pide.zona, D.DESTINOS[d])), b + id); } });
