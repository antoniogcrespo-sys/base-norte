// Acuerdos con otras compañías: billete combinado, código compartido y bloques de asientos. No conoce la pantalla.
(function (raiz) {
  const MUN = raiz.Mundiales || require('./mundiales.js');
  const DIA = 1440, SEM = 7 * DIA, cl = (x, a, b) => Math.max(a, Math.min(b, x));
  const CIUDADES = { Funchal: [32.698, -16.7745], 'Ponta Delgada': [37.7412, -25.6979], 'São Paulo': [-23.4356, -46.4731], Recife: [-8.1265, -34.9236], Estrasburgo: [48.5383, 7.6282], Varsovia: [52.1657, 20.9671], Tokio: [35.5494, 139.7798], Hamburgo: [53.6304, 9.9882], Estocolmo: [59.6519, 17.9186], Zagreb: [45.7429, 16.0688], Singapur: [1.3644, 103.9915], Glasgow: [55.8719, -4.4331], Manchester: [53.3537, -2.275], Belfast: [54.6575, -6.2158], Oslo: [60.1939, 11.1004], Riga: [56.9236, 23.9711], Gdansk: [54.3776, 18.4662], Bari: [41.1389, 16.7606], Catania: [37.4668, 15.0664], 'Sofía': [42.6967, 23.4114], Tirana: [41.4147, 19.7206], Bangkok: [13.69, 100.7501], Delhi: [28.5562, 77.1], 'Sídney': [-33.9399, 151.1753], Chicago: [41.9742, -87.9073], 'Los Ángeles': [33.9416, -118.4085], Miami: [25.7959, -80.287], Toronto: [43.6777, -79.6248], 'Bogotá': [4.7016, -74.1469], 'Ciudad de México': [19.4363, -99.0721], 'Buenos Aires': [-34.8222, -58.5358], Lima: [-12.0219, -77.1143], Helsinki: [60.3172, 24.9633], Bergen: [60.2934, 5.2181], 'Seúl': [37.4602, 126.4407] };
  // hub: aeropuerto donde enlaza. olas: horas en que se cruzan sus vuelos, en tu reloj. red: ciudad y viajeros por día que irían desde Santander
  const SOCIOS = {
    meseta: { nombre: 'Meseta', color: '#b3541e', hub: 'MAD', ali: '', olas: [540, 795, 1170], red: [['Bogotá', 9], ['Ciudad de México', 8], ['Buenos Aires', 8], ['Lima', 7], ['Gran Canaria', 14]], lema: 'La puerta a Latinoamérica. Enlaza a cualquier hora, pero desde muy cerca.' },
    tejo: { nombre: 'Tejo', color: '#1f7a55', hub: 'LIS', ali: 'meridiano', olas: [660, 1005], red: [['Funchal', 9], ['Ponta Delgada', 6], ['São Paulo', 9], ['Recife', 5], ['Boston', 5]], lema: 'Islas portuguesas y Brasil.' },
    sequana: { nombre: 'Sequana', color: '#2c4a9e', hub: 'CDG', ali: 'meridiano', olas: [585, 810, 1140], red: [['Montreal', 7], ['Tokio', 7], ['Estrasburgo', 7], ['Varsovia', 7], ['Praga', 7]], lema: 'Red enorme en un aeropuerto caro. Da volumen todo el año.' },
    rhenia: { nombre: 'Rhenia', color: '#4b5563', hub: 'FRA', ali: 'meridiano', olas: [630, 870, 1095], red: [['Hamburgo', 9], ['Estocolmo', 7], ['Zagreb', 6], ['Varsovia', 7], ['Singapur', 6]], lema: 'Muchos viajes de trabajo al norte y al este.' },
    polder: { nombre: 'Polder', color: '#d2691e', hub: 'AMS', ali: '', olas: [600, 855, 1080], red: [['Oslo', 7], ['Helsinki', 6], ['Bergen', 4], ['Hamburgo', 7], ['Seúl', 5]], lema: 'Buena para el norte de Europa.' },
    eirwing: { nombre: 'Eirwing', color: '#2f8f5b', hub: 'DUB', ali: 'arco', olas: [675, 960], red: [['Nueva York', 13], ['Boston', 8], ['Glasgow', 6], ['Manchester', 6]], lema: 'La forma barata de llegar a Estados Unidos.' },
    anglia: { nombre: 'Anglia Jet', color: '#a11d3a', hub: 'STN', ali: 'arco', olas: [570, 825, 1110], red: [['Glasgow', 7], ['Belfast', 6], ['Oslo', 6], ['Riga', 4], ['Gdansk', 5]], lema: 'Ciudades británicas y bálticas a precio bajo.' },
    lombarda: { nombre: 'Lombarda', color: '#0f7c8a', hub: 'BGY', ali: 'arco', olas: [615, 915], red: [['Bari', 7], ['Catania', 8], ['Sofía', 5], ['Tirana', 4]], lema: 'El sur de Italia y los Balcanes.' },
    hudson: { nombre: 'Hudson', color: '#27348b', hub: 'JFK', ali: 'horizonte', olas: [885, 960], red: [['Chicago', 10], ['Los Ángeles', 12], ['Miami', 12], ['Toronto', 8]], lema: 'Todo Estados Unidos desde Nueva York.' },
    perla: { nombre: 'Perla del Golfo', color: '#7d5a12', hub: 'DXB', ali: 'horizonte', olas: [840, 930], red: [['Bangkok', 13], ['Delhi', 9], ['Singapur', 9], ['Sídney', 8]], lema: 'Asia y Oceanía con una sola escala más.' }
  };
  const NIVELES = {
    1: { nombre: 'Billete combinado', alta: 6000, cuota: 300, vol: .45, com: 0, lema: 'Un solo billete para los dos vuelos. Cada compañía vende con su nombre.' },
    2: { nombre: 'Código compartido', alta: 30000, cuota: 1400, vol: 1, com: .06, conf: 40, rep: 42, lema: 'Cada una vende los vuelos de la otra como propios. Más viajeros, y una comisión por el tramo que vuela tu socio.' }
  };
  const MODOS = {
    normal: { nombre: 'A medias', parte: .8, vol: 1, conf: 0, lema: 'Cobras el 80 % de tu billete.' },
    generoso: { nombre: 'Precio de amigo', parte: .67, vol: 1.2, conf: 1.5, lema: 'Cobras el 67 %. Te envía más gente y se fía antes de ti.' },
    exigente: { nombre: 'Precio alto', parte: .95, vol: .72, conf: -3, lema: 'Cobras el 95 %. Te envía menos y cuesta ganarse su confianza: conviene si te sobran pocos asientos.' },
    bloque8: { nombre: 'Bloque de 8', bloque: 8, conf: .5, lema: 'Te paga 8 asientos por vuelo, vayan llenos o no. Dejas de venderlos tú.' },
    bloque16: { nombre: 'Bloque de 16', bloque: 16, conf: .5, lema: 'Como el anterior, con 16 asientos.' }
  };
  const TOPE = 3, TOPE_ALI = 5, OCUPA = .8, MARCA = { alta: 5000, com: .22, quita: .06 };

  function crear(D, P, H) { // H: funciones del motor
    const mal = msg => ({ ok: false, msg }), bien = x => Object.assign({ ok: true }, x), paga = (s, c) => { s.caja -= c; s.semana.inv += c; };
    const lugares = new Map(), lugar = n => { if (!lugares.has(n)) { const c = CIUDADES[n]; lugares.set(n, c ? { nombre: n, lat: c[0], lon: c[1] } : D.lugar(n)); } return lugares.get(n); };
    // En el juego libre los socios enlazan en los grandes aeropuertos de esa parte del mundo
    const DE_CASA = {}; for (const id in SOCIOS) DE_CASA[id] = { hub: SOCIOS[id].hub, red: SOCIOS[id].red, lema: SOCIOS[id].lema, ali: SOCIOS[id].ali, olas: SOCIOS[id].olas };
    const ANTES = Object.keys(DE_CASA); for (const x of MUN.SOCIAS) if (!SOCIOS[x.id]) SOCIOS[x.id] = { nombre: x.nombre, color: x.color, hub: '-', ali: '', olas: [], red: [], lema: '', nueva: 1 };
    const lemaDe = (h, red) => red.length ? `Desde ${D.DESTINOS[h].nombre} lleva a ${red.slice(0, 2).map(x => x[0]).join(' y ')}${red.length > 2 ? ', entre otras' : ''}.` : 'Tiene poca red más allá de su aeropuerto.', antes = id => D.BASE.libre ? D.BASE.hubs[ANTES.indexOf(id)] || '-' : DE_CASA[id] ? DE_CASA[id].hub : '-';
    // Con las alianzas mundiales cada compañía enlaza en su propia casa, estés donde estés
    function mundial() { for (const x of MUN.SOCIAS) { const Z = SOCIOS[x.id], fija = D.anclas && D.anclas[x.id], h = fija || x.hub, hay = D.DESTINOS[h], fija0 = !D.BASE.libre && DE_CASA[x.id], red = !hay ? [] : fija0 ? MUN.completa(D, h, fija0.red, lugar) : MUN.red(D, h, x.lider ? 7 : 5); Object.assign(Z, { hub: h, ali: x.ali, lider: x.lider, olas: DE_CASA[x.id] && (fija || fija0) ? DE_CASA[x.id].olas : MUN.olas(D.KM[h] || 0), red, lema: fija0 ? fija0.lema : hay ? lemaDe(h, red) : '' }); } }
    function ajusta() { const B = D.BASE; if (D.mundial) return mundial(); for (const id in SOCIOS) Object.assign(SOCIOS[id], DE_CASA[id] || { hub: '-', ali: '', olas: [], red: [], lema: '' }); ANTES.forEach((id, i) => { const Z = SOCIOS[id]; if (!B.libre) { Object.assign(Z, DE_CASA[id]); return; } const h = B.hubs[i], red = h ? B.enlaza(h) : []; Object.assign(Z, { hub: h || '-', red, lema: lemaDe(h, red) }); }); }
    ajusta(); D.alSituar.push(ajusta);
    const hub = id => SOCIOS[id].hub, disponible = id => !!D.DESTINOS[hub(id)], ficha = (s, id) => s.cia.soc.find(a => a.id === id);
    const manda = (s, id) => H.parte(s, id) >= 51, contraria = (s, id) => { if (manda(s, id)) return false; const x = SOCIOS[id].ali; return !!(s.cia.ali && x && s.cia.ali.id !== x); }, hermana = (s, id) => !!(s.cia.ali && s.cia.ali.id === SOCIOS[id].ali);
    // Con un socio de otra alianza solo se puede tener billete combinado
    const nivel = (s, a) => contraria(s, a.id) ? 1 : a.nivel, modo = (s, a) => nivel(s, a) < 2 && MODOS[a.modo].bloque ? 'normal' : a.modo;
    const tope = s => s.cia.ali ? TOPE_ALI : TOPE, alta = (s, id, n) => NIVELES[n].alta * (hermana(s, id) ? .5 : 1), cuota = (s, a) => manda(s, a.id) ? 0 : NIVELES[nivel(s, a)].cuota * (hermana(s, a.id) ? .5 : 1), cuotas = s => s.cia.soc.reduce((n, a) => n + cuota(s, a), 0);

    // ---------- Bloques de asientos ----------
    function bloque(s, d, pl) { const L = s.cia.soc; if (!L.length) return null; const a = L.find(x => hub(x.id) === d); if (!a) return null; const M = MODOS[modo(s, a)]; if (!M.bloque) return null; const n = Math.min(M.bloque, Math.floor(pl * .3)); return { id: a.id, n, ocupa: Math.round(n * OCUPA), paga: n * H.precioRef(d) * .6 * (.85 + .3 * a.conf / 100) }; }
    const quita = (s, d, pl) => { const b = bloque(s, d, pl); return b ? b.n : 0; };

    // ---------- Viajeros que siguen con el socio ----------
    let base = '', escala = 1; const talla = () => { if (base !== D.BASE.id) { base = D.BASE.id; const T = i => Object.values(D.AEROPUERTOS).reduce((n, a) => n + a.dem[i], 0); escala = (D.BASE.libre ? D.BASE.total : T(D.BASE.d)) / T(0); } return escala; };
    // Cuánta gente iría a esa ciudad pasando por el aeropuerto del socio, y qué cuesta el segundo tramo
    const mercados = new Map(); function mercado(id, ciudad, peso) { const k = D.BASE.id + id + hub(id) + ciudad; let m = mercados.get(k); if (m) return m; const h = D.DESTINOS[hub(id)] || D.AEROPUERTOS[hub(id)], c = lugar(ciudad), km = D.km(D.BASE, c), dos = D.km(h, c), rodeo = (H.KM[hub(id)] + dos) / Math.max(1, km); m = { q: km < 350 ? 0 : peso * talla() * cl((1.75 - rodeo) / .55, 0, 1), sigue: 38 + dos * .053, km: dos }; mercados.set(k, m); return m; }
    const fama = (s, a) => (.75 + s.rep / 200) * (.7 + .6 * a.conf / 100);
    const directa = (s, ciudad) => Object.keys(s.rutas).some(d => D.DESTINOS[d].nombre === ciudad && H.vuelosRuta(s, d).length);
    // Calidad del enlace de un vuelo con cada hora de cruce: [ida, vuelta]
    function encaje(id, dep, modelo) { const h = hub(id), l0 = dep + H.bloque(modelo, h), lle = l0 % DIA, sal = (l0 + D.MODELOS[modelo].giro + H.noche(modelo, h, dep)) % DIA; let i = 0, v = 0; for (const o of SOCIOS[id].olas) { i += H.espera(o + 45 - lle); v += H.espera(sal - (o - 45)); } return { i, v, lle, sal }; }
    // ---------- En qué rutas pones el código ----------
    // Con las alianzas mundiales eliges unas pocas ciudades de cada socia: en esas vendes más y cobras comisión; en las demás queda el billete combinado
    const CODIGO = { vol: 1.25, resto: .55, trae: 1.5 }, cupo = a => 3 + (a.conf >= 60 ? 1 : 0) + (a.conf >= 80 ? 1 : 0), cupoMio = a => cupo(a) - 1;
    // Lo que añade el código a una ciudad: las que ya se vendían sin él ganan menos
    const gana = solo => solo ? CODIGO.vol : CODIGO.vol - CODIGO.resto;
    const elige = (s, a) => D.mundial && nivel(s, a) === 2 && !MODOS[modo(s, a)].bloque;
    const vendibles = id => SOCIOS[id].red.filter(([c, q]) => mercado(id, c, q).q > 0);
    function conCodigo(s, a) { const L = vendibles(a.id), n = cupo(a); if (a.cod) return a.cod.filter(c => L.some(x => x[0] === c)).slice(0, n); const ref = H.precioRef(hub(a.id)), r = s.rutas[hub(a.id)], pr = r ? r.precio : ref, pt = MODOS[modo(s, a)].parte || .8, mg = r ? H.margen(s, hub(a.id)) : 0;
      return L.map(([c, q, solo]) => { const m = mercado(a.id, c, q), deja = pr * pt + mg; return { c, n: m.q * (directa(s, c) ? .25 : 1) * Math.min(1.6, Math.pow((pr + m.sigue) / (ref + m.sigue), -1.7)) * (gana(solo) * deja + CODIGO.vol * NIVELES[2].com * m.sigue) }; }).sort((x, y) => y.n - x.n).slice(0, n).map(x => x.c); }
    const mismas = (s, id) => Object.keys(s.rutas).filter(d => d !== hub(id) && H.vuelosRuta(s, d).length && H.par(hub(id), d) + H.par(d, hub(id)) > 0);
    function miasCon(s, a) { const L = mismas(s, a.id), n = cupoMio(a); if (a.mias) return a.mias.filter(d => L.includes(d)).slice(0, n); const q = d => H.par(hub(a.id), d) + H.par(d, hub(a.id)); return L.sort((x, y) => q(y) - q(x) || (x < y ? -1 : 1)).slice(0, n); }
    // Parejas de tus rutas que una socia vende con su código: traen más escalas
    function empuja(s) { if (!D.mundial || !s.cia.soc.length) return null; const R = new Set(); for (const a of s.cia.soc) { if (!elige(s, a) || !disponible(a.id) || !s.rutas[hub(a.id)]) continue; for (const d of miasCon(s, a)) { R.add(hub(a.id) + d); R.add(d + hub(a.id)); } } return R.size ? R : null; }
    const pre = s => { const loc = H.locales(s); return { loc, dias: [0, 1, 2, 3, 4, 5, 6].map(i => H.enlaces(s, i, loc)) }; };
    // Lo que da cada ciudad de cada socia por semana
    function enlacesDe(s, P) { const R = new Map(); for (const a of s.cia.soc) { if (!disponible(a.id) || !s.rutas[hub(a.id)] || MODOS[modo(s, a)].bloque) continue; const C = elige(s, a) ? conCodigo(s, a) : null; for (const [c, , solo] of vendibles(a.id)) R.set(a.id + c, { id: a.id, ciudad: c, cod: !!C && C.includes(c), solo: !!solo, pax: 0, neto: 0 }); } prevision(s, P || pre(s), (c, id, n, v) => { const x = R.get(id + c); x.pax += n; x.neto += v; }); return [...R.values()].sort((a, b) => b.neto - a.neto); }
    // Cuánto cambiaría la semana con otra lista de ciudades, sin tocar la partida
    function pruebaCod(s, id, L, P) { const a = ficha(s, id), antes = a.cod; try { const n = prevision(s, P).neto; a.cod = L; return prevision(s, P).neto - n; } finally { if (antes) a.cod = antes; else delete a.cod; } }
    function pruebaMia(s, id, L) { const a = ficha(s, id), antes = a.mias; try { const n = H.total(s); a.mias = L; return H.total(s) - n; } finally { if (antes) a.mias = antes; else delete a.mias; } }
    // Pone o quita el código en una ciudad. Si no caben más, sale la que menos deja
    function cambia(s, id, que, x) {
      const a = ficha(s, id); if (!a || !elige(s, a)) return mal('Para elegir rutas necesitas código compartido con esta compañía.'); const suya = que === 'cod', L = suya ? conCodigo(s, a) : miasCon(s, a), todas = suya ? vendibles(id).map(z => z[0]) : mismas(s, id); if (!todas.includes(x)) return mal('Esa ruta no se puede compartir.');
      a[que] = L.includes(x) ? L.filter(z => z !== x) : sinSitio(s, a, que, L).concat(x); return bien();
    }
    const flojo = (id, E) => { const L = E.filter(z => z.id === id && z.cod).sort((x, y) => x.neto * gana(x.solo) - y.neto * gana(y.solo)); return L[0] ? L[0].ciudad : ''; };
    function sinSitio(s, a, que, L) { if (L.length < (que === 'cod' ? cupo(a) : cupoMio(a))) return L; if (que === 'cod') { const f = flojo(a.id, enlacesDe(s)); return L.filter(c => c !== f); } const q = d => H.par(hub(a.id), d) + H.par(d, hub(a.id)), f = L.slice().sort((x, y) => q(x) - q(y))[0]; return L.filter(d => d !== f); }
    function automatico(s, id) { const a = ficha(s, id); if (!a) return mal('No tienes acuerdo con esta compañía.'); delete a.cod; delete a.mias; return bien(); }
    // Vender una ciudad con tu código la da a conocer: una ruta propia empezaría con más viajeros
    const SABE = { max: 13, k: .02 }, sabe = (s, d) => D.mundial && s.cia.sabe && D.DESTINOS[d] ? SABE.k * (s.cia.sabe[D.DESTINOS[d].nombre] || 0) : 0;
    function aprende(s, w) { if (!D.mundial || !w) return; for (const a of s.cia.soc) { const r = w.rutas[hub(a.id)]; if (!elige(s, a) || !r || !r.vuelos) continue; const K = s.cia.sabe || (s.cia.sabe = {}); for (const c of conCodigo(s, a)) K[c] = Math.min(SABE.max, (K[c] || 0) + 1); } }
    // Reparte un día. loc: demanda local de cada vuelo. con: conexiones ya colocadas en la base
    function dia(s, d7, loc, con, saca) {
      const R = {}, L = s.cia.soc.filter(a => disponible(a.id) && s.rutas[hub(a.id)] && !MODOS[modo(s, a)].bloque); if (!L.length) return R; const G = new Map(), usa = { a: {}, b: {} }; for (const x of con) { usa.a[x.a] = (usa.a[x.a] || 0) + x.n; usa.b[x.b] = (usa.b[x.b] || 0) + x.n; }
      for (const a of L) { const h = hub(a.id), Z = SOCIOS[a.id], N = NIVELES[nivel(s, a)], M = MODOS[modo(s, a)], pr = s.rutas[h].precio, ref = H.precioRef(h), CO = elige(s, a) ? conCodigo(s, a) : null;
        for (const av of s.aviones) for (const p of av.plan) { if (p.dia !== d7 || p.dest !== h) continue; const q = loc.get(p.id); if (!q) continue; const e = encaje(a.id, p.dep, av.modelo), pl = H.plazas(av) * .97; R[p.id] = { id: a.id, d: h, lo: Math.max(0, pl - q.ida - (usa.b[p.id] || 0)), lv: Math.max(0, pl - q.vuelta - (usa.a[p.id] || 0)), o: 0, v: 0, oi: 0, vi: 0 };
          for (const [ciudad, peso, solo] of Z.red) { const cc = CO && CO.includes(ciudad); if (solo && !cc) continue; const m = mercado(a.id, ciudad, peso); if (!m.q) continue; const k = (CO ? cc ? CODIGO.vol : CODIGO.resto : N.vol) * M.vol * fama(s, a) * Math.min(1.6, Math.pow((pr + m.sigue) / (ref + m.sigue), -1.7)) * m.q; if (!G.has(ciudad)) G.set(ciudad, { x: directa(s, ciudad) ? .25 : 1, T: D.TEMPORADA.ciudad[H.mes(s.t)], i: [], v: [] }); const g = G.get(ciudad), deja = pr * M.parte + (CO && !cc ? 0 : N.com) * m.sigue; if (e.i) g.i.push({ p: p.id, w: e.i, k, deja }); if (e.v) g.v.push({ p: p.id, w: e.v, k, deja }); } } }
      const O = []; for (const [ciudad, g] of G) for (const [lado, L1] of [['o', g.i], ['v', g.v]]) { const suma = L1.reduce((n, x) => n + x.w, 0); for (const x of L1) O.push({ ciudad, lado, p: x.p, deja: x.deja, n: x.k * g.x * g.T * (1 - Math.exp(-1.2 * suma)) * x.w / suma }); }
      O.sort((a, b) => b.deja - a.deja || a.p - b.p); for (const x of O) { const r = R[x.p], l = x.lado === 'o' ? 'lo' : 'lv', n = Math.min(x.n, r[l]); if (n < .01) continue; r[l] -= n; r[x.lado] += n; r[x.lado + 'i'] += n * x.deja; if (saca) saca(x.ciudad, r.id, n, n * x.deja + n * H.margen(s, r.d)); } return R;
    }
    // Asientos vacíos por semana en los vuelos al aeropuerto del socio, y ocupación sin él
    function hueco(s, id) { const h = hub(id), loc = H.locales(s); let n = 0, t = 0; for (const av of s.aviones) for (const p of av.plan) { const q = p.dest === h && loc.get(p.id); if (!q) continue; const pl = H.plazas(av) * .97; t += 2 * pl; n += Math.max(0, pl - q.ida) + Math.max(0, pl - q.vuelta); } return { n, ocup: t ? 1 - n / t : 0 }; }
    // Resumen semanal: viajeros y dinero de cada socio, sin contar la cuota
    function prevision(s, pre, saca) {
      const T = { pax: 0, neto: 0, socios: {}, rutas: {} }; if (!s.cia.soc.length) return T; const loc = pre ? pre.loc : H.locales(s);
      const suma = (id, d, n, neto) => { const a = T.socios[id] || (T.socios[id] = { pax: 0, neto: 0 }), r = T.rutas[d] || (T.rutas[d] = { pax: 0, neto: 0 }); for (const z of [T, a, r]) { z.pax += n; z.neto += neto; } };
      for (let i = 0; i < 7; i++) { const R = dia(s, i, loc, pre ? pre.dias[i] : H.enlaces(s, i, loc), saca); for (const k in R) { const x = R[k], n = x.o + x.v; suma(x.id, x.d, n, x.oi + x.vi + n * H.margen(s, x.d)); } } return T;
    }
    // Reservas reales del día, redondeadas. Solo gasta azar si hay acuerdos
    function abre(s, d7, loc, con, az) { const R = dia(s, d7, loc, con), K = {}; for (const k in R) { const x = R[k], f = n => Math.floor(n * (.8 + az() * .4) + az()), o = Math.min(f(x.o), Math.ceil(x.lo + x.o)), v = Math.min(f(x.v), Math.ceil(x.lv + x.v)); if (o || v) K[k] = { id: x.id, o, oi: x.o ? x.oi / x.o : 0, v, vi: x.v ? x.vi / x.v : 0 }; } return K; }
    // Asientos de socios en un trayecto: { id, n viajeros, sitio que ocupan, dinero }
    function asientos(s, pid, d, pl, lado) { if (!s.cia.soc.length) return null; const b = bloque(s, d, pl); if (b) return { id: b.id, n: b.ocupa, sitio: b.n, ing: b.paga, fijo: 1 }; const C = s.cia.con, x = C.K && C.hoy === Math.floor(s.t / DIA) && C.K[pid]; if (!x || !x[lado] || !ficha(s, x.id)) return null; return { id: x.id, n: x[lado], sitio: x[lado], ing: x[lado] * x[lado + 'i'] }; }

    // ---------- Decisiones ----------
    function requisitos(s, id, n) {
      const d = hub(id), a = ficha(s, id), v = s.rutas[d] ? H.vuelosRuta(s, d).length : 0, L = [{ texto: `Al menos 3 vuelos por semana a ${D.DESTINOS[d] ? D.DESTINOS[d].nombre : ''}`, ok: v >= 3, hay: String(v) }];
      if (n === 2) { L.push({ texto: `Confianza de ${NIVELES[2].conf}`, ok: !!a && (a.conf >= NIVELES[2].conf || H.parte(s, id) >= 25), hay: String(Math.round(a ? a.conf : 0)) }, { texto: `Reputación de ${NIVELES[2].rep}`, ok: s.rep >= NIVELES[2].rep || H.parte(s, id) >= 25, hay: String(Math.round(s.rep)) }); if (contraria(s, id)) L.push({ texto: 'No pertenecer a una alianza distinta de la suya', ok: false, hay: '' }); }
      return L;
    }
    function firmar(s, id, n) {
      if (!Object.prototype.hasOwnProperty.call(SOCIOS, id) || !disponible(id) || !NIVELES[n]) return mal('Ese acuerdo no existe.'); const a = ficha(s, id), c = alta(s, id, n);
      if (n === 1 && a) return mal('Ya tienes un acuerdo con esta compañía.'); if (n === 2 && !a) return mal('Empieza por el billete combinado.'); if (n === 2 && a.nivel === 2) return mal('Ya compartís código.');
      if (!a && s.cia.soc.length >= tope(s)) return mal(`Tu equipo comercial no puede llevar más de ${tope(s)} acuerdos.`); const e = (s.cia.enfado || {})[id]; if (!a && e > s.t) return mal(`No quiere volver a firmar hasta dentro de ${Math.ceil((e - s.t) / SEM)} semanas.`);
      if (!requisitos(s, id, n).every(r => r.ok)) return mal('Todavía no cumples sus condiciones.'); if (s.caja < c) return mal('No tienes dinero suficiente.'); paga(s, c);
      if (a) a.nivel = 2; else s.cia.soc.push({ id, nivel: 1, modo: 'normal', conf: hermana(s, id) ? 40 : 25, desde: s.t }); return bien();
    }
    function ponModo(s, id, m) { const a = ficha(s, id); if (!a || !Object.prototype.hasOwnProperty.call(MODOS, m)) return mal('Trato no válido.'); if (MODOS[m].bloque && nivel(s, a) < 2) return mal('Los bloques de asientos necesitan código compartido.'); a.modo = m; return bien(); }
    function acabar(s, id, malo) { if (!ficha(s, id)) return mal('No tienes acuerdo con esta compañía.'); s.cia.soc = s.cia.soc.filter(a => a.id !== id); (s.cia.enfado || (s.cia.enfado = {}))[id] = s.t + (malo ? 16 : 8) * SEM; return bien(); }
    // Ensaya una lista de acuerdos distinta sin tocar la partida
    function ensaya(s, L) { const antes = s.cia.soc; s.cia.soc = L; try { return H.total(s) - cuotas(s); } finally { s.cia.soc = antes; } }
    const con = (s, id, x) => s.cia.soc.filter(a => a.id !== id).concat(x ? [Object.assign({ id, nivel: 1, modo: 'normal', conf: hermana(s, id) ? 40 : 25, desde: s.t }, ficha(s, id), x)] : []);
    // Lo que deja cada trato por semana, ya pagada la cuota, frente a no tener acuerdo
    function comparar(s, id) { const a = ficha(s, id); if (!a) return []; const sin = ensaya(s, con(s, id)); return Object.keys(MODOS).filter(m => !MODOS[m].bloque || nivel(s, a) === 2).map(m => ({ m, sem: ensaya(s, con(s, id, { modo: m })) - sin })); }
    // Lo que aportaría firmar o subir de nivel, con la confianza actual
    function valor(s, id, n) { const a = ficha(s, id); return ensaya(s, con(s, id, { nivel: n })) - ensaya(s, a ? s.cia.soc : con(s, id)); }
    // Lo mismo cuando la ruta sea conocida: se llena más sola y queda menos sitio
    const nueva = (s, id) => { const r = s.rutas[hub(id)]; return !!r && r.mat < .9; };
    function valorMadura(s, id, n) { const r = s.rutas[hub(id)], m = r.mat; r.mat = 1; try { return valor(s, id, n); } finally { r.mat = m; } }
    // Con un vuelo diario de cada hora buena: viajeros por semana si hubiera sitio
    function potencial(s, id) { let n = 0; for (const [c, q, solo] of SOCIOS[id].red) n += solo ? 0 : mercado(id, c, q).q * (directa(s, c) ? .25 : 1); return n * 14 * .7 * (.75 + s.rep / 200); }

    // ---------- Vender los vuelos de quien opera en tu aeropuerto ----------
    // Asientos que venderías cada día en sus vuelos, y la comisión
    function marca(s, c) { const X = D.lugar(c.ciudad); if (!X || c.rival) return { n: 0, com: 0 }; const k = Object.keys(D.DESTINOS).find(d => D.DESTINOS[d].nombre === c.ciudad), gente = (k ? D.DESTINOS[k].demanda * .11 : 7 * talla()) * (.6 + s.rep / 250), n = Math.min(D.MODELOS[c.modelo].plazas * .3, gente * 2); return { n, com: n * MARCA.com * (38 + D.km(D.BASE, X) * .053), propia: k && s.rutas[k] ? k : null }; }
    const resta = (s, d) => { for (const c of s.apt.contratos) if (c.cod && c.ciudad === D.DESTINOS[d].nombre) return 1 - MARCA.quita; return 1; };
    function valorMarca(s, c) { const m = marca(s, c), antes = c.cod; c.cod = 1; const a = H.total(s); c.cod = 0; const b = H.total(s); if (antes === undefined) delete c.cod; else c.cod = antes; return { trae: P.nd(c) * (c.fia || 1) * m.com, quita: b - a, n: P.nd(c) * m.n, propia: m.propia }; }
    function vender(s, id) { const c = s.apt.contratos.find(x => x.id === id); if (!c || c.rival) return mal('Con esta compañía no se puede compartir código.'); if (c.cod) { c.cod = 0; return bien(); } if (s.caja < MARCA.alta) return mal('No tienes dinero suficiente.'); paga(s, MARCA.alta); c.cod = 1; return bien(); }
    // Al final del día se cobran las comisiones de los vuelos que han operado
    function diario(s) { const hoy = Math.floor(s.t / DIA); for (const c of s.apt.contratos) { if (!c.cod) continue; if (c.nop === hoy) { s.rep = Math.max(5, s.rep - .15); continue; } if (c.hoy !== hoy) continue; const m = marca(s, c); s.caja += m.com; s.semana.cms += m.com; } }

    // ---------- Cierre de semana ----------
    function repaso(s) {
      const w = s.historial[s.historial.length - 1]; aprende(s, w); for (const a of s.cia.soc.slice()) { const r = w && w.rutas[hub(a.id)], Z = SOCIOS[a.id], antes = a.conf; let k = -6; if (s.t - a.desde < SEM) k = 0; else if (r && r.vuelos) { const punt = 1 - r.tarde / r.vuelos; k = punt >= .75 && !r.canc ? 4 : punt < .55 || r.canc > 1 ? -5 : 1; k += MODOS[modo(s, a)].conf + (hermana(s, a.id) ? 1 : 0); }
        if (H.parte(s, a.id) >= 25) k += 2; a.conf = cl(a.conf + k, manda(s, a.id) ? 60 : 0, 100); a.dif = k; if (a.conf <= 5) { acabar(s, a.id, 1); H.aviso(s, `${Z.nombre} rompe el acuerdo contigo: demasiadas semanas sin vuelos o con retrasos en ${D.DESTINOS[hub(a.id)].nombre}.`, 'mal', true); } else if (antes < NIVELES[2].conf && a.conf >= NIVELES[2].conf && a.nivel === 1 && !contraria(s, a.id)) H.aviso(s, `${Z.nombre} ya se fía de ti: puedes proponerle código compartido en Alianzas.`, 'bien'); else if (k < 0 && antes >= 20 && a.conf < 20) H.aviso(s, `${Z.nombre} está perdiendo la confianza en ti. Si llega a 5, romperá el acuerdo.`, 'mal'); }
    }
    // La mejor mejora disponible, para el asesor
    function idea(s) {
      let b = null; const mira = x => { if (x.sem > (x.coste ? 300 : 500) && (!b || x.sem - x.coste / 26 > b.sem - b.coste / 26)) b = x; };
      for (const id in SOCIOS) { if (!disponible(id)) continue; const a = ficha(s, id), n = a ? 2 : 1; if (a && a.nivel === 2 || !a && (s.cia.soc.length >= tope(s) || (s.cia.enfado || {})[id] > s.t) || !requisitos(s, id, n).every(r => r.ok)) continue; mira({ id, tipo: 'firma', n, sem: nueva(s, id) ? Math.min(valor(s, id, n), valorMadura(s, id, n)) : valor(s, id, n), coste: alta(s, id, n) }); }
      for (const a of s.cia.soc) { const L = comparar(s, a.id), hoy = L.find(x => x.m === modo(s, a)), t = L.reduce((x, y) => y.sem > x.sem ? y : x); if (hoy && t !== hoy) mira({ id: a.id, tipo: 'trato', m: t.m, sem: t.sem - hoy.sem, coste: 0 }); } return b;
    }
    const valido = C => C.soc == null || (Array.isArray(C.soc) && C.soc.every((a, i) => a && Object.prototype.hasOwnProperty.call(SOCIOS, a.id) && C.soc.findIndex(z => z.id === a.id) === i && Object.prototype.hasOwnProperty.call(NIVELES, a.nivel) && Object.prototype.hasOwnProperty.call(MODOS, a.modo) && [a.conf, a.desde].every(Number.isFinite) && [a.cod, a.mias].every(L => L == null || Array.isArray(L) && L.every(x => typeof x === 'string'))) && (C.sabe == null || typeof C.sabe === 'object' && Object.values(C.sabe).every(Number.isFinite)) && (C.enfado == null || (typeof C.enfado === 'object' && Object.values(C.enfado).every(Number.isFinite))));
    return { flojo, CODIGO, SABE, cupo, cupoMio, elige, vendibles, conCodigo, miasCon, mismas, empuja, pre, enlacesDe, pruebaCod, pruebaMia, cambia, automatico, sabe, antes, lugar, hueco, hub, disponible, ficha, contraria, hermana, nivel, modo, tope, alta, cuota, cuotas, bloque, quita, mercado, encaje, dia, prevision, abre, asientos, requisitos, firmar, ponModo, acabar, comparar, valor, valorMadura, nueva, potencial, marca, resta, valorMarca, vender, diario, repaso, idea, valido };
  }
  const E = { SOCIOS, NIVELES, MODOS, TOPE, TOPE_ALI, MARCA, crear }; raiz.Socios = E; if (typeof module !== 'undefined') module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);
