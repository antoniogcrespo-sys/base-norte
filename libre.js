// Juego libre: construye una base en cualquier aeropuerto del mundo, con sus destinos, su demanda y sus rivales. No conoce la pantalla.
// Una base libre se identifica con el código del aeropuerto y el tamaño: BOG-p, BOG-m o BOG-g. Con una v detrás es un aeropuerto comprado, con lo que dice venta.js. Los mismos datos dan siempre la misma base.
(function (raiz) {
  const W = raiz.MUNDO || require('./mundo-datos.js'), cl = (x, a, b) => Math.max(a, Math.min(b, x));
  // total: viajeros por día hacia destinos a menos de 4.500 km, parecido al de León, Santander y Valencia
  const TAMANOS = {
    p: { nombre: 'Pequeño', orden: 0, total: 2350, max: 190, pista: 1700, dificultad: 'Difícil', tope: -1, cuota: .85, atrae: .7, metas: { av: 3, r3: 5, r4: 6, r5: 9, ben: 1000000 }, ayuda: 16000, tierra: 'LEN', lema: 'Pocos viajeros y pista corta, pero apenas hay competencia y la región te ayuda con dinero el primer año.' },
    m: { nombre: 'Mediano', orden: 1, total: 3400, max: 260, pista: 2320, dificultad: 'Media', tope: 0, cuota: .85, atrae: 1, metas: { av: 5, r3: 7, r4: 8, r5: 12, ben: 2000000 }, tierra: 'VLC', lema: 'Demanda suficiente para crecer y pista para aviones medianos. Los rivales tardan en llegar.' },
    g: { nombre: 'Grande', orden: 2, total: 4800, max: 330, pista: 3100, dificultad: 'Fácil', tope: 1, cuota: .75, atrae: 1.4, metas: { av: 5, r3: 8, r4: 10, r5: 15, ben: 4000000 }, tierra: 'VLC', lema: 'Muchos viajeros, pista para cualquier avión y un puesto grande más. A cambio, los rivales entran antes.' }
  };
  const LEJOS = .34; // viajeros de largo radio respecto a los demás
  // Para subir de tamaño: viajeros por semana en tus vuelos, durante cuatro semanas seguidas, y la pista del tamaño siguiente
  const SUBE = { p: { a: 'm', pax: 6000 }, m: { a: 'g', pax: 14000 } };
  const PISTAS = [[2000, 2000000], [2320, 3000000], [2700, 5000000], [3100, 6000000]];
  const EST = { c: 'ciudad', p: 'playa', s: 'sur', n: 'norte', k: 'canarias', t: 'tropico' }, NEG = { c: .3, p: .12, s: .2, n: .25, k: .12, t: .2 };
  // Lugares que merece la pena alcanzar con cada clase de avión: hasta dónde y cuántos
  const BANDAS = [[150, 1370, 18], [1370, 4500, 16], [4500, 13300, 12]], AVIONES = ['ATR', 'E190', 'A220', 'A321'];
  const ESTRELLAS = ['Orión', 'Sirio', 'Vega', 'Altair', 'Casiopea', 'Lira', 'Andrómeda', 'Perseo', 'Antares', 'Rigel', 'Capella', 'Pegaso', 'Arturo', 'Aldebarán', 'Mizar', 'Fénix', 'Cisne', 'Polaris', 'Deneb', 'Carina', 'Espiga', 'Centauro'];

  // Aeropuertos pequeños de España: nombre habitual, millones de viajeros al año (estimación de juego) y temporada
  const CERCANOS = { ABC: ['Albacete', .05, 'c'], CDT: ['Castellón', .25, 'p'], EAS: ['San Sebastián', .5, 'n'], GMZ: ['La Gomera', .1, 'k'], GRO: ['Girona', 1.5, 'p'], HSK: ['Huesca', .05, 'c'], ILD: ['Lleida', .05, 'c'], LCG: ['A Coruña', 1.2, 'n'], LEI: ['Almería', .8, 'p'], LEU: ['Andorra-La Seu d’Urgell', .05, 'n'], MLN: ['Melilla', .5, 's'], ODB: ['Córdoba', .05, 's'], PNA: ['Pamplona', .2, 'c'], RJL: ['Logroño', .05, 'c'], RMU: ['Murcia', .9, 'p'], SPC: ['La Palma', 1.4, 'k'], TOJ: ['Madrid Torrejón', .05, 'c'], VDE: ['El Hierro', .3, 'k'], VIT: ['Vitoria', .2, 'c'], VLL: ['Valladolid', .25, 'c'], XRY: ['Jerez', 1, 's'], BJZ: ['Badajoz', .1, 'c'] };
  function instala(D) {
    const HAY = new Map(), G = W.GRANDES.map(([cod, nombre, pais, lat, lon, mm, e, n]) => ({ cod, nombre, pais, lat, lon, mm, e, neg: n ? .5 : NEG[e] })); for (const a of G) HAY.set(a.cod, a);
    let otros = null; const resto = () => { if (!otros) { otros = W.OTROS.split(';').map(t => { const [cod, nombre, pais, lat, lon] = t.split('|'); return { cod, nombre, pais, lat: +lat, lon: +lon, mm: 0, e: 'c', neg: .3 }; }); for (const a of otros) { const n = CERCANOS[a.cod]; if (n) { a.nombre = n[0]; a.viaj = n[1]; a.e = n[2]; } } for (const a of otros) HAY.set(a.cod, a); } return otros; };
    const lugar = cod => HAY.get(cod) || (resto(), HAY.get(cod)) || null, porNombre = new Map(G.map(a => [a.nombre, a]));
    const nombres = typeof Intl !== 'undefined' && Intl.DisplayNames ? new Intl.DisplayNames('es', { type: 'region' }) : null, pais = c => { try { return nombres ? nombres.of(c) : c; } catch { return c; } };
    // En el hemisferio sur el verano cae en enero. En el trópico la temporada apenas cambia
    const T = D.TEMPORADA; T.tropico = [1.12, 1.05, 1.02, .98, .9, .95, 1.05, 1.02, .88, .92, .98, 1.13]; for (const k of ['ciudad', 'sur', 'playa', 'norte', 'canarias']) T[k + 'S'] = T[k].map((x, i, L) => L[(i + 6) % 12]);
    const est = a => EST[a.e] + (a.lat < -18 && a.e !== 't' ? 'S' : ''), ficha = a => { const X = D.AEROPUERTOS[a.cod]; return { neg: X ? X.neg : a.neg, est: est(a) }; };
    const base = new Map();
    // Hay ciudades distintas con el mismo nombre: se distinguen por el código
    let veces = null; const nombreUnico = a => { if (!veces) { veces = new Map(); for (const x of todos()) veces.set(x.nombre, (veces.get(x.nombre) || 0) + 1); } const n = a.nombre.replace(/"/g, ''); return !a.mm && veces.get(a.nombre) > 1 ? `${n} (${a.cod})` : n; };
    function parte(id) { const m = /^([A-Z]{3})-([pmg])([vf]?)$/.exec(typeof id === 'string' ? id : ''), a = m && lugar(m[1]), v = m && m[3] ? ((m[3] === 'f' ? D.FAMOSOS : D.VENTA) || {})[m[1]] : null; return a && (v || !m[3]) ? { a, tam: m[2], v } : null; }

    // Atractivo de un destino: su tamaño pesa y la distancia desanima; muy cerca se va por carretera
    const peso = (X, a, km, isla) => Math.pow(a.mm, .42) * Math.pow(1 + km / 2500, -.9) * (a.pais === X.pais ? 1.7 : 1) * (km < 350 && !isla ? .3 + .7 * (km - 150) / 200 : 1);
    const PEQUE = .05; // millones de viajeros al año que se suponen en los aeropuertos pequeños
    function crea(id) {
      const q = parte(id); if (!q) return null; const X = q.a, V0 = q.v, Z = V0 ? Object.assign({}, TAMANOS[q.tam], V0.z && { total: Math.round(TAMANOS[q.tam].total * V0.z.total / TAMANOS[V0.tam].total) }) : TAMANOS[q.tam];
      const cerca = G.filter(a => a.cod !== X.cod).map(a => ({ a, km: D.km(X, a) })).sort((x, y) => x.km - y.km), V = cerca.find(x => x.km >= 45 && x.a.mm >= 1) || cerca[0];
      const L = cerca.filter(x => (x !== V || V0 && V0.isla) && x.km >= (V0 && V0.isla ? 60 : 150) && x.km <= 13300).map(x => Object.assign(x, { w: peso(X, x.a, x.km, V0 && V0.isla) })).sort((x, y) => y.w - x.w), sel = new Set();
      for (const [a, b, n] of BANDAS) L.filter(x => x.km > (V0 && V0.isla && a === 150 ? 0 : a) && x.km <= b).slice(0, n).forEach(x => sel.add(x));
      for (const x of L) { if (sel.size >= 46) break; sel.add(x); }
      const S = [...sel].sort((x, y) => y.w - x.w), suma = S.reduce((n, x) => n + x.w, 0), corta = S.reduce((n, x) => n + (x.km <= 4500 ? x.w : 0), 0), sitio = cl(Math.pow(suma / 110, .5), .85, 1.15), k = Z.total * sitio / Math.max(corta, .6 * suma), DEST = {}, KM = {}, zona = x => x.a.pais === X.pais ? 'esp' : x.km <= 4000 ? 'eur' : 'lej', apertura = km => Math.min(150000, Math.round((20000 + km * 14) / 5000) * 5000);
      // Una base con pocos destinos lejanos concentra en ellos a sus viajeros de largo radio. Entre 3.500 y 5.000 km el refuerzo entra poco a poco
      const lejos = S.reduce((n, x) => n + (x.km > 4500 ? k * x.w : 0), 0), F = cl(Z.total * LEJOS / Math.max(1, lejos), 1, 2.5), largo = km => 1 + (F - 1) * cl((km - 3500) / 1500, 0, 1);
      // Cualquier otro aeropuerto del mundo, con la misma cuenta de viajeros. Se calcula al pedirlo
      const mas = new Map(), extra = cod => { if (DEST[cod] || cod === X.cod) return null; if (mas.has(cod)) return mas.get(cod); const a = lugar(cod); let r = null; if (a) { const km = D.km(X, a), b = a.mm ? a : Object.assign({}, a, { mm: a.viaj || PEQUE }), w = km < 350 ? peso(X, b, 350) * Math.max(.02, .3 + .7 * (km - 150) / 200) : peso(X, b, km), f = ficha(a); r = { km, x: { nombre: nombreUnico(a), lat: a.lat, lon: a.lon, neg: f.neg, est: f.est, apertura: apertura(km), zona: zona({ a, km }), pais: a.pais, demanda: Math.round(cl(k * w * largo(km), 2, Z.max)) } }; } mas.set(cod, r); return r; };
      for (const x of S) { const f = ficha(x.a), dem = Math.round(cl(k * x.w * largo(x.km), 8, Z.max)); DEST[x.a.cod] = { nombre: x.a.nombre, lat: x.a.lat, lon: x.a.lon, neg: V0 && V0.neg || f.neg, est: f.est, apertura: apertura(x.km), zona: zona(x), pais: x.a.pais, demanda: dem }; KM[x.a.cod] = x.km; }
      // El primer avión es el más barato con el que se llega a seis destinos que importen
      const llega = (m, n) => S.filter(x => x.km <= D.MODELOS[m].alcance * .97 && DEST[x.a.cod].demanda >= 25).length >= n, cortos = S.filter(x => x.km > 200 && x.km <= 1330).slice(0, 4).reduce((n, x) => n + DEST[x.a.cod].demanda, 0), avion = AVIONES.find(m => llega(m, 6) && (m !== 'ATR' || cortos >= 300)) || AVIONES.slice(1).find(m => llega(m, 3)) || 'A321', pista = Math.max(Z.pista, D.MODELOS[avion].pista);
      const alcanza = S.filter(x => x.km <= D.MODELOS[avion].alcance * .97), P1 = alcanza.map(x => ({ x, n: x.w * cl(x.km / 500, .5, 1) })).sort((a, b) => b.n - a.n).map(y => y.x);
      // Aeropuertos donde enlazan los socios: los más grandes, bien repartidos por distancia
      const H = S.filter(x => x.km >= 300).sort((x, y) => y.a.mm * Math.pow(1 + y.km / 2000, -1.5) - x.a.mm * Math.pow(1 + x.km / 2000, -1.5)).slice(0, 10).map(x => x.a.cod);
      const enlaza = cod => { const h = HAY.get(cod); return G.filter(a => a.cod !== cod && a.cod !== X.cod && a !== V.a).map(a => { const km = D.km(X, a), dos = D.km(h, a), r = km < 350 || dos < 250 ? 0 : cl((1.75 - (KM[cod] + dos) / km) / .55, 0, 1); return { a, n: r * Math.pow(a.mm, .45) * (DEST[a.cod] ? .6 : 1) * (a.pais === h.pais ? 1.6 : 1) / (1 + dos / 1500) }; }).sort((x, y) => y.n - x.n).slice(0, 5).filter(x => x.n > 0).map((x, i) => [x.a.nombre, 11 - 1.5 * i]); };
      const primeras = [...new Set(P1.slice(0, 2).map(x => x.a.nombre))].join(' o ');
      const ficha0 = { tam: q.tam, libre: true, cod: X.cod, nombre: X.nombre, lat: X.lat, lon: X.lon, pais: pais(X.pais), caja: 900000 + (avion === 'ATR' ? 0 : avion === 'E190' ? 300000 : 700000), dificultad: Z.dificultad, pista, avion,
        vecino: { nombre: V.a.nombre, cod: V.a.cod, lat: V.a.lat, lon: V.a.lon, km: V.km, atrae: +(cl(.45 - V.km / 1500, .05, .4) * Z.atrae).toFixed(3) }, tope: Z.tope, cuota: Z.cuota, primeras, metas: Z.metas, ayuda: Z.ayuda || 0, temporal: 'Temporal en la región', lema: Z.lema,
        ampliar: PISTAS.filter(p => p[0] > pista).map(p => ({ hasta: p[0], coste: p[1] })), tierra: Z.tierra, granvia: S.filter(x => x.km <= D.MODELOS.E190.alcance).slice(2, 4).map(x => x.a.cod), zonas: { '': 'Todos', esp: pais(X.pais), eur: 'Cerca', lej: 'Más de 4.000 km' }, fuera: 'a más de 4.000 km',
        ciudades: S.filter(x => x.km <= 4500).slice(0, 14).map(x => x.a.nombre), lejos: S.filter(x => x.km > 4500).slice(0, 8).map(x => x.a.nombre), nombres: ESTRELLAS, clima: est(X), hubs: H, enlaza, total: Object.values(DEST).reduce((n, a) => n + a.demanda, 0), destinos: DEST, km: KM, extra };
      return V0 ? Object.assign(ficha0, V0.base(ficha0), { venta: 1, lema: V0.lema }) : ficha0;
    }
    // Ficha de una base, de campaña o libre. Devuelve null si no existe
    D.base = id => { if (Object.prototype.hasOwnProperty.call(D.BASES, id)) return D.BASES[id]; if (!base.has(id)) { if (base.size > 40) base.clear(); base.set(id, crea(id)); } return base.get(id); };
    D.nombreBase = id => { const q = parte(id); return D.AEROPUERTOS[id] ? D.AEROPUERTOS[id].nombre : q ? q.v ? D.base(id).nombre : q.a.nombre : id; };
    // Buscador: sin tildes, por nombre, país o código; primero los más grandes
    const llano = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); let indice = null;
    const todos = () => { resto(); return G.concat(otros); };
    function busca(t, n = 8) { const q = llano(t).trim(); if (!q) return []; if (!indice) indice = todos().map(a => ({ a, t: llano(a.nombre), p: llano(pais(a.pais)), c: a.cod.toLowerCase() })); return indice.map(x => ({ a: x.a, n: x.c === q ? 5 : x.t.startsWith(q) ? 4 : x.t.includes(' ' + q) || x.t.includes('(' + q) ? 3 : x.p.startsWith(q) ? 2 : x.t.includes(q) ? 1 : 0 })).filter(x => x.n).sort((x, y) => y.n - x.n || y.a.mm - x.a.mm).slice(0, n).map(x => x.a); }
    D.LIBRE = { TAMANOS, SUBE, GRANDES: G, todos, lugar, pais, busca, partes: parte, porNombre: n => porNombre.get(n) || null };
  }
  const E = { instala }; raiz.Libre = E; if (typeof module !== 'undefined') module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);
