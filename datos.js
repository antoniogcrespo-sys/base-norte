// Aeropuertos, aviones y bases. Las demandas y los costes son estimaciones de juego.
(function (raiz) {
  const D = {
    // Bases donde se puede empezar. d: columna de demanda. vecino: aeropuerto de los rivales y fuerza con la que atrae a tus viajeros.
    BASES: {
      SDR: { d: 0, caja: 900000, dificultad: 'Media', pista: 2320, vecino: { nombre: 'Bilbao', lat: 43.3011, lon: -2.9106, atrae: .25 }, tope: 0, cuota: .85, primeras: 'Barcelona o Londres', metas: { av: 5, r3: 7, r4: 8, r5: 12, ben: 2000000 }, temporal: 'Temporal en el Cantábrico', lema: 'Una bahía, mucho turismo de verano y Bilbao muy cerca. La pista es corta para los aviones grandes, aunque puedes alargarla.', ampliar: [{ m: 300, coste: 3500000 }, { m: 300, coste: 6000000 }] },
      VLC: { d: 1, caja: 900000, dificultad: 'Fácil', pista: 3215, vecino: { nombre: 'Alicante', lat: 38.2822, lon: -.5582, atrae: .5 }, tope: 1, cuota: .75, primeras: 'Madrid o Palma', metas: { av: 5, r3: 8, r4: 10, r5: 15, ben: 4000000 }, temporal: 'Temporal de levante', lema: 'Muchos más viajeros y una pista para cualquier avión. A cambio, los rivales entran antes y aprietan más.', ampliar: [] },
      LEN: { d: 2, caja: 900000, dificultad: 'Difícil', pista: 3000, vecino: { nombre: 'Asturias', lat: 43.5636, lon: -6.0346, atrae: .2 }, tope: -1, cuota: .85, primeras: 'Barcelona o Palma', metas: { av: 3, r3: 5, r4: 6, r5: 9, ben: 1000000 }, ayuda: 16000, temporal: 'Temporal en la meseta', lema: 'Pocos viajeros, pero también poca competencia. La región te ayuda con dinero durante el primer año.', ampliar: [] }
    },
    // dem: viajeros por día y sentido a precio habitual desde Santander, Valencia y León. neg: peso de los viajes de negocios.
    AEROPUERTOS: {
      SDR: { nombre: 'Santander', lat: 43.4271, lon: -3.82, dem: [0, 70, 0], neg: 0.3, est: 'norte', apertura: 25000, zona: 'esp' },
      VLC: { nombre: 'Valencia', lat: 39.4893, lon: -0.4816, dem: [75, 0, 70], neg: 0.3, est: 'playa', apertura: 25000, zona: 'esp' },
      LEN: { nombre: 'León', lat: 42.589, lon: -5.6556, dem: [0, 35, 0], neg: 0.4, est: 'ciudad', apertura: 20000, zona: 'esp' },
      MAD: { nombre: 'Madrid', lat: 40.4719, lon: -3.5626, dem: [165, 230, 110], neg: 0.7, est: 'ciudad', apertura: 30000, zona: 'esp' },
      BCN: { nombre: 'Barcelona', lat: 41.2971, lon: 2.0785, dem: [200, 170, 175], neg: 0.5, est: 'ciudad', apertura: 35000, zona: 'esp' },
      SVQ: { nombre: 'Sevilla', lat: 37.418, lon: -5.8931, dem: [115, 190, 90], neg: 0.3, est: 'sur', apertura: 25000, zona: 'esp' },
      AGP: { nombre: 'Málaga', lat: 36.6749, lon: -4.4991, dem: [135, 130, 110], neg: 0.15, est: 'playa', apertura: 25000, zona: 'esp' },
      PMI: { nombre: 'Palma', lat: 39.5517, lon: 2.7388, dem: [125, 260, 125], neg: 0.1, est: 'playa', apertura: 25000, zona: 'esp' },
      IBZ: { nombre: 'Ibiza', lat: 38.8729, lon: 1.3731, dem: [65, 150, 65], neg: 0.05, est: 'playa', apertura: 25000, zona: 'esp' },
      TFN: { nombre: 'Tenerife Norte', lat: 28.4827, lon: -16.3415, dem: [150, 190, 120], neg: 0.1, est: 'canarias', apertura: 40000, zona: 'esp' },
      LPA: { nombre: 'Gran Canaria', lat: 27.9319, lon: -15.3866, dem: [110, 150, 100], neg: 0.1, est: 'canarias', apertura: 40000, zona: 'esp' },
      ACE: { nombre: 'Lanzarote', lat: 28.9455, lon: -13.6052, dem: [75, 90, 55], neg: 0.05, est: 'canarias', apertura: 40000, zona: 'esp' },
      LIS: { nombre: 'Lisboa', lat: 38.7813, lon: -9.1359, dem: [75, 120, 55], neg: 0.35, est: 'ciudad', apertura: 35000, zona: 'eur' },
      OPO: { nombre: 'Oporto', lat: 41.2481, lon: -8.6814, dem: [40, 70, 20], neg: 0.3, est: 'ciudad', apertura: 30000, zona: 'eur' },
      STN: { nombre: 'Londres Stansted', lat: 51.885, lon: 0.235, dem: [185, 260, 100], neg: 0.3, est: 'norte', apertura: 60000, zona: 'eur' },
      DUB: { nombre: 'Dublín', lat: 53.4213, lon: -6.2701, dem: [110, 120, 55], neg: 0.2, est: 'norte', apertura: 45000, zona: 'eur' },
      EDI: { nombre: 'Edimburgo', lat: 55.95, lon: -3.3725, dem: [70, 85, 35], neg: 0.15, est: 'norte', apertura: 45000, zona: 'eur' },
      BRU: { nombre: 'Bruselas', lat: 50.9014, lon: 4.4844, dem: [105, 150, 55], neg: 0.55, est: 'ciudad', apertura: 50000, zona: 'eur' },
      AMS: { nombre: 'Ámsterdam', lat: 52.3105, lon: 4.7683, dem: [105, 190, 65], neg: 0.45, est: 'ciudad', apertura: 60000, zona: 'eur' },
      CDG: { nombre: 'París', lat: 49.0097, lon: 2.5479, dem: [150, 240, 85], neg: 0.45, est: 'ciudad', apertura: 60000, zona: 'eur' },
      FRA: { nombre: 'Fráncfort', lat: 50.0379, lon: 8.5622, dem: [90, 150, 55], neg: 0.6, est: 'ciudad', apertura: 60000, zona: 'eur' },
      BER: { nombre: 'Berlín', lat: 52.3667, lon: 13.5033, dem: [85, 130, 50], neg: 0.25, est: 'ciudad', apertura: 50000, zona: 'eur' },
      MUC: { nombre: 'Múnich', lat: 48.3537, lon: 11.775, dem: [80, 130, 40], neg: 0.5, est: 'ciudad', apertura: 55000, zona: 'eur' },
      GVA: { nombre: 'Ginebra', lat: 46.2381, lon: 6.1089, dem: [60, 85, 35], neg: 0.5, est: 'ciudad', apertura: 50000, zona: 'eur' },
      BGY: { nombre: 'Milán Bérgamo', lat: 45.6739, lon: 9.7042, dem: [115, 180, 65], neg: 0.25, est: 'ciudad', apertura: 45000, zona: 'eur' },
      VCE: { nombre: 'Venecia', lat: 45.5053, lon: 12.3519, dem: [65, 85, 35], neg: 0.1, est: 'sur', apertura: 45000, zona: 'eur' },
      FCO: { nombre: 'Roma Fiumicino', lat: 41.8003, lon: 12.2389, dem: [120, 200, 65], neg: 0.15, est: 'ciudad', apertura: 50000, zona: 'eur' },
      VIE: { nombre: 'Viena', lat: 48.1103, lon: 16.5697, dem: [60, 90, 35], neg: 0.3, est: 'ciudad', apertura: 50000, zona: 'eur' },
      PRG: { nombre: 'Praga', lat: 50.1008, lon: 14.26, dem: [65, 85, 35], neg: 0.15, est: 'ciudad', apertura: 45000, zona: 'eur' },
      BUD: { nombre: 'Budapest', lat: 47.4298, lon: 19.2611, dem: [60, 90, 30], neg: 0.15, est: 'ciudad', apertura: 45000, zona: 'eur' },
      CPH: { nombre: 'Copenhague', lat: 55.618, lon: 12.656, dem: [55, 85, 30], neg: 0.35, est: 'norte', apertura: 50000, zona: 'eur' },
      KEF: { nombre: 'Reikiavik', lat: 63.985, lon: -22.6056, dem: [35, 45, 20], neg: 0.05, est: 'norte', apertura: 50000, zona: 'eur' },
      ATH: { nombre: 'Atenas', lat: 37.9364, lon: 23.9445, dem: [60, 95, 30], neg: 0.1, est: 'sur', apertura: 50000, zona: 'eur' },
      IST: { nombre: 'Estambul', lat: 41.2753, lon: 28.7519, dem: [75, 130, 40], neg: 0.3, est: 'sur', apertura: 60000, zona: 'lej' },
      RAK: { nombre: 'Marrakech', lat: 31.6069, lon: -8.0363, dem: [65, 110, 35], neg: 0.05, est: 'sur', apertura: 40000, zona: 'lej' },
      CAI: { nombre: 'El Cairo', lat: 30.1219, lon: 31.4056, dem: [45, 80, 20], neg: 0.15, est: 'canarias', apertura: 60000, zona: 'lej' },
      DXB: { nombre: 'Dubái', lat: 25.2532, lon: 55.3657, dem: [130, 180, 65], neg: 0.35, est: 'canarias', apertura: 120000, zona: 'lej' },
      JFK: { nombre: 'Nueva York', lat: 40.6413, lon: -73.7781, dem: [200, 250, 110], neg: 0.4, est: 'ciudad', apertura: 150000, zona: 'lej' },
      BOS: { nombre: 'Boston', lat: 42.3656, lon: -71.0096, dem: [110, 130, 60], neg: 0.4, est: 'norte', apertura: 120000, zona: 'lej' },
      YUL: { nombre: 'Montreal', lat: 45.4706, lon: -73.7408, dem: [85, 110, 45], neg: 0.2, est: 'norte', apertura: 110000, zona: 'lej' }
    },
    BASE: {}, DESTINOS: {}, // los rellena situar()
    // Pistas de Valencia (3.215 m) y León (3.000 m) y alcance del A321XLR (8.700 km): contrastados el 23-12-2026 con ENAIRE y Airbus. El resto, estimaciones de juego con el avión lleno.
    // tam: puesto que necesita (1 pequeño, 2 grande, 3 de largo radio). precio: compra.
    MODELOS: {
      ATR: { nombre: 'ATR 72-600', corto: 'ATR 72', tam: 1, plazas: 72, vel: 500, alcance: 1370, pista: 1315, fuel: 700, trip: 420, mant: 460, tasa: 330, alquiler: 30000, entrada: 144000, precio: 3600000, giro: 30, extra: 25, lema: 'Barato y perfecto para rutas cortas' },
      E190: { nombre: 'Embraer E190-E2', corto: 'E190-E2', tam: 1, plazas: 106, vel: 829, alcance: 4300, pista: 1620, fuel: 1650, trip: 560, mant: 600, tasa: 500, alquiler: 54000, precio: 5400000, giro: 35, extra: 30, lema: 'Llega a más de 4.000 km sin exigir tantos pasajeros' },
      A220: { nombre: 'Airbus A220-300', corto: 'A220', tam: 2, plazas: 137, vel: 829, alcance: 5300, pista: 1890, fuel: 1800, trip: 640, mant: 650, tasa: 600, alquiler: 65000, precio: 6500000, giro: 40, extra: 30, lema: 'Gasta poco y llega lejos: el punto medio' },
      A320: { nombre: 'Airbus A320neo', corto: 'A320neo', tam: 2, plazas: 180, vel: 828, alcance: 5000, pista: 2100, fuel: 2150, trip: 700, mant: 720, tasa: 720, alquiler: 74000, precio: 7400000, giro: 45, extra: 30, lema: 'Muy barato por asiento, si lo llenas' },
      B738: { nombre: 'Boeing 737-8', corto: '737-8', tam: 2, plazas: 186, vel: 839, alcance: 5100, pista: 2250, fuel: 2300, trip: 700, mant: 760, tasa: 740, alquiler: 67000, precio: 6700000, giro: 45, extra: 30, lema: 'Alquiler bajo y algo más de consumo: para volar menos horas' },
      A321: { nombre: 'Airbus A321XLR', corto: 'A321XLR', tam: 2, plazas: 206, vel: 828, alcance: 8700, pista: 2300, fuel: 2550, trip: 900, mant: 880, tasa: 900, alquiler: 102000, precio: 10200000, giro: 55, extra: 30, lema: 'Cruza océanos sin necesitar un avión enorme' },
      A339: { nombre: 'Airbus A330-900', corto: 'A330-900', tam: 3, plazas: 300, vel: 871, alcance: 13300, pista: 2600, fuel: 4100, trip: 1350, mant: 1300, tasa: 1900, alquiler: 175000, precio: 17500000, giro: 75, extra: 30, lema: 'Mucha capacidad para los destinos lejanos con más tirón' },
      B789: { nombre: 'Boeing 787-9', corto: '787-9', tam: 3, plazas: 280, vel: 903, alcance: 14000, pista: 2800, fuel: 3650, trip: 1300, mant: 1250, tasa: 1800, alquiler: 195000, precio: 19500000, giro: 75, extra: 30, lema: 'Más rápido y sobrio que el A330, pero caro y exigente con la pista' }
    },
    // Factor de temporada, de enero a diciembre
    TEMPORADA: {
      ciudad: [.8, .88, .97, 1.08, 1.1, 1.05, 1.0, .95, 1.1, 1.08, .92, 1.02],
      sur: [.75, .9, 1.05, 1.25, 1.15, .95, .85, .85, 1.0, 1.05, .9, 1.0],
      playa: [.5, .55, .7, .95, 1.1, 1.4, 1.65, 1.7, 1.3, .9, .55, .65],
      canarias: [1.1, 1.15, 1.1, 1.05, .85, .85, 1.0, 1.1, .9, 1.0, 1.05, 1.15],
      norte: [.65, .75, .85, 1.05, 1.15, 1.3, 1.4, 1.4, 1.2, 1.0, .75, .85]
    },
    NOMBRES: ['Cabo Mayor', 'Picos de Europa', 'El Sardinero', 'Altamira', 'Liébana', 'Oyambre', 'Peña Cabarga', 'Saja', 'Santoña', 'Comillas', 'Valderredible', 'Ansón', 'Suances', 'Laredo', 'Potes', 'Covalanas', 'Ebro', 'Somo', 'Reinosa', 'Cabuérniga', 'Tres Mares', 'Campoo']
  };
  // Prepara los datos para la base de una partida: qué destinos tiene, a qué distancia y con cuánta demanda
  function km(a, b) { const r = Math.PI / 180, h = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lon - a.lon) * r / 2) ** 2; return Math.round(12742 * Math.asin(Math.sqrt(h))); }
  // Ciudades de otras compañías que no son destinos del juego
  D.CIUDADES = { Vigo: [42.2318, -8.6268], Granada: [37.1887, -3.7774], 'Bogotá': [4.7016, -74.1469], 'Ciudad de México': [19.4363, -99.0721], Miami: [25.7959, -80.287], 'São Paulo': [-23.4356, -46.4731], Doha: [25.2731, 51.6081], Toronto: [43.6777, -79.6248] };
  D.lugar = n => { const a = Object.values(D.AEROPUERTOS).find(x => x.nombre === n), c = D.CIUDADES[n]; return a || (c && { nombre: n, lat: c[0], lon: c[1] }) || D.LIBRE.porNombre(n); };
  // Viajes que pasan frontera: otro país, salvo dentro del espacio Schengen. x: código o nombre de ciudad
  const SCHENGEN = new Set('AT BE BG HR CZ DK EE FI FR DE GR HU IS IT LV LI LT LU MT NL NO PL PT RO SK SI ES SE CH'.split(' ')), OTRAS = { 'Bogotá': 'CO', 'Ciudad de México': 'MX', Miami: 'US', 'São Paulo': 'BR', Doha: 'QA', Toronto: 'CA' }, paises = new Map();
  D.paisDe = x => { if (typeof x !== 'string' || !x) return null; let p = paises.get(x); if (p !== undefined) return p; const cod = /^[A-Z]{3}$/.test(x) ? x : (/\(([A-Z]{3})\)$/.exec(x) || [])[1] || Object.keys(D.AEROPUERTOS).find(k => D.AEROPUERTOS[k].nombre === x), a = cod ? D.LIBRE.lugar(cod) : D.LIBRE.porNombre(x) || D.LIBRE.todos().find(q => q.nombre === x); p = a ? a.pais : OTRAS[x] || null; paises.set(x, p); return p; };
  D.frontera = x => { const a = D.paisDe(String(D.BASE.id || '').slice(0, 3)), b = D.paisDe(x); return !!a && !!b && a !== b && !(SCHENGEN.has(a) && SCHENGEN.has(b)); };
  D.km = km; D.KM = {}; D.VERSION = 0; D.alSituar = []; D.alSumar = []; // funciones que se ajustan al cambiar de base
  (raiz.Libre || require('./libre.js')).instala(D);
  // En el juego libre se puede volar a cualquier aeropuerto. Los que no están en la lista se consultan igual, D.DESTINOS[cod], pero no salen al recorrerla
  const otro = campo => new Proxy({}, { get: (o, k) => { const r = D.BASE.extra && typeof k === 'string' && /^[A-Z]{3}$/.test(k) ? D.BASE.extra(k) : null; return r ? r[campo] : o[k]; } });
  Object.setPrototypeOf(D.DESTINOS, otro('x')); Object.setPrototypeOf(D.KM, otro('km'));
  D.enLista = cod => Object.prototype.hasOwnProperty.call(D.DESTINOS, cod);
  // Añade a la lista los aeropuertos que ha abierto esta partida, siempre en el mismo orden
  let sumados = [];
  D.suma = L => {
    L = D.BASE.extra && Array.isArray(L) ? L.filter((c, i) => typeof c === 'string' && L.indexOf(c) === i && !D.BASE.destinos[c] && D.BASE.extra(c)) : []; if (L.length === sumados.length && L.every((c, i) => c === sumados[i])) return;
    for (const c of sumados) { delete D.DESTINOS[c]; delete D.KM[c]; } for (const c of L) { const r = D.BASE.extra(c); D.DESTINOS[c] = Object.assign({}, r.x); D.KM[c] = r.km; } sumados = L; for (const f of D.alSumar) f();
  };
  D.situar = (id, metros = 0) => {
    const B = D.base(id), X = B.libre ? B : D.AEROPUERTOS[id], nueva = D.BASE.id !== id; if (nueva) {
      for (const k in D.DESTINOS) delete D.DESTINOS[k]; for (const k in D.KM) delete D.KM[k]; sumados = [];
      if (B.libre) { for (const k in B.destinos) { D.DESTINOS[k] = Object.assign({}, B.destinos[k]); D.KM[k] = B.km[k]; } }
      else for (const k in D.AEROPUERTOS) { const a = D.AEROPUERTOS[k]; if (k === id || !a.dem[B.d]) continue; D.DESTINOS[k] = Object.assign({}, a, { demanda: a.dem[B.d] }); D.KM[k] = km(X, a); }
      D.VERSION++;
    }
    D.BASE = Object.assign({}, B, { id, nombre: X.nombre, lat: X.lat, lon: X.lon, pista: B.pista + metros });
    if (nueva) { for (const f of D.alSituar) f(); for (const f of D.alSumar) f(); }
  };
  // Las partidas de crecimiento lento juegan con las seis alianzas mundiales. anclas: aeropuertos de las socias que ya tenían acuerdo antes de la entrega 38
  let orden = ''; D.mundial = false; D.anclas = null;
  D.conAlianzas = (si, anclas) => { const k = si ? JSON.stringify(anclas || 0) : ''; if (k === orden) return; orden = k; D.mundial = si; D.anclas = anclas || null; for (const f of D.alSituar) f(); };
  D.situar('SDR');
  raiz.DATOS = D;
  if (typeof module !== 'undefined') module.exports = D;
})(typeof window !== 'undefined' ? window : globalThis);
