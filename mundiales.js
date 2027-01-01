// Las seis alianzas mundiales y sus compañías. Solo datos y cuentas sencillas: no conoce la pantalla.
// Valen en las partidas de crecimiento lento. Las demás conservan las tres alianzas de siempre.
(function (raiz) {
  const CI = raiz.Cias || require('./cias.js');
  // Compañías que solo conocerás como socias: no proponen rutas a tu aeropuerto
  const OTRAS = { 'Siam Uno': 'BKK', 'Neón': 'LAS', Hangang: 'ICN', Ocaso: 'LAX', Riachuelo: 'EZE', Cardo: 'EDI', Medina: 'CMN', Laurentia: 'YUL', Cabo: 'CPT' };
  // Lo que se envía cada socia por dentro del juego. Las diez primeras son las de siempre
  const VIEJAS = { Meseta: 'meseta', Tejo: 'tejo', Sequana: 'sequana', Rhenia: 'rhenia', Polder: 'polder', Eirwing: 'eirwing', 'Anglia Jet': 'anglia', Lombarda: 'lombarda', Hudson: 'hudson', 'Perla del Golfo': 'perla' };
  const COLOR = { Tirreno: '#3d7d3a', 'Albión': '#1f3a68', Fiordo: '#a63a2b', 'Bósforo': '#b01f35', Magnolia: '#8c2f6b', 'Hoja Roja': '#b8322a', 'Anáhuac': '#0d6b52', 'Páramo': '#8a6a00', Ipanema: '#14804a', 'Azafrán': '#c05a00', 'Merlión': '#24407a', 'Gran Canal': '#9c1c1c', Hinode: '#b3203c', Coral: '#c2493d', Sabana: '#7a5b1e', Abisinia: '#2f6b2f', 'Siam Uno': '#6b3fa0', 'Neón': '#a8327d', Hangang: '#2a6f97', Ocaso: '#b5502a', Riachuelo: '#3a78a8', Cardo: '#6a4c93', Medina: '#96502c', Laurentia: '#2c6e8f', Cabo: '#4f6f2a' };
  const clave = a => VIEJAS[a] || a.normalize('NFD').replace(/[^A-Za-z]/g, '').toLowerCase();
  // propio: lo que solo da esa alianza. dem: más viajeros en las rutas que cumplen; comb: parte del combustible que se paga
  const ALIANZAS = {
    meridiano: { nombre: 'Meridiano', tipo: 'Tradicional', color: '#3c4f9a', lider: 'Rhenia', socias: ['Sequana', 'Tejo', 'Tirreno', 'Hoja Roja', 'Sabana'], cuota: .02, alta: 60000, con: 1.5, dem: .1, pide: { rutas: 6, punt: .7, rep: 45, serv: 1 }, propio: { dem: .05, si: 'trabajo', txt: '5 % más de viajeros en ciudades de negocios' }, lema: 'Las compañías de siempre, con horarios que enlazan bien. Exige puntualidad y algo de servicio a bordo. Granvía es socia: no abrirá rutas que tú ya vueles.' },
    arco: { nombre: 'Arco Sur', tipo: 'Bajo coste', color: '#1c7c74', lider: 'Bósforo', socias: ['Anglia Jet', 'Lombarda', 'Eirwing', 'Siam Uno', 'Neón'], cuota: .01, alta: 25000, con: 1.2, dem: .07, pide: { rutas: 4, rep: 40 }, propio: { comb: .97, txt: 'Compráis juntas el combustible: pagas un 3 % menos' }, lema: 'Billetes baratos y cuentas claras. Pide poco, cobra poco y abarata tus vuelos.' },
    horizonte: { nombre: 'Horizonte', tipo: 'Largo radio de lujo', color: '#8a4b14', lider: 'Perla del Golfo', socias: ['Albión', 'Hudson', 'Merlión', 'Cabo'], cuota: .025, alta: 120000, con: 1.3, dem: .12, pide: { rutas: 7, punt: .72, rep: 55, largo: 1 }, propio: { dem: .08, si: 'largo', txt: '8 % más de viajeros en rutas de más de 3.500 km' }, lema: 'Aviones grandes y salas elegantes. Solo para quien ya cruza océanos: es la más cara y la que más llena los vuelos largos.' },
    pacifico: { nombre: 'Anillo del Pacífico', tipo: 'Asia y Pacífico', color: '#b3203c', lider: 'Hinode', socias: ['Gran Canal', 'Azafrán', 'Hangang', 'Coral', 'Ocaso'], cuota: .02, alta: 90000, con: 1.35, dem: .1, pide: { rutas: 6, punt: .7, rep: 50, zona: 'asia' }, propio: { dem: .1, si: 'asia', txt: '10 % más de viajeros en toda Asia y Oceanía' }, lema: 'De Tokio a Sídney y a California. Te abre la mitad del mundo que queda más lejos de Europa.' },
    cruz: { nombre: 'Cruz del Sur', tipo: 'Latinoamérica', color: '#14804a', lider: 'Ipanema', socias: ['Páramo', 'Anáhuac', 'Riachuelo', 'Magnolia', 'Meseta'], cuota: .018, alta: 75000, con: 1.35, dem: .1, pide: { rutas: 6, rep: 48, zona: 'latina' }, propio: { dem: .1, si: 'latina', txt: '10 % más de viajeros en toda Latinoamérica' }, lema: 'De México a Buenos Aires, con un pie en Madrid y otro en Atlanta. Familias, turismo y negocios todo el año.' },
    vecindad: { nombre: 'Vecindad', tipo: 'Regionales', color: '#6a4c93', lider: 'Polder', socias: ['Fiordo', 'Cardo', 'Medina', 'Laurentia', 'Abisinia'], cuota: .01, alta: 15000, con: 1.25, dem: .07, pide: { rutas: 3, rep: 40, corta: 2 }, propio: { dem: .05, si: 'corta', txt: '5 % más de viajeros en rutas de menos de 1.000 km' }, lema: 'Aviones pequeños y ciudades que los grandes olvidan. La más fácil para empezar.' }
  };
  const ASIA = x => x.lon > 60 || x.lon < -150, LATINA = x => x.lon > -118 && x.lon < -34 && (x.lat < 24.5 || x.lon < -98.5 && x.lat < 29);
  // ¿La ruta a este destino recibe la ventaja propia?
  const toca = (si, x, km) => si === 'largo' ? km > 3500 : si === 'corta' ? km < 1000 : si === 'trabajo' ? x.neg >= .5 : si === 'asia' ? ASIA(x) : si === 'latina' ? LATINA(x) : false;
  const ZONA = { asia: 'Asia u Oceanía', latina: 'Latinoamérica' }, hubDe = a => OTRAS[a] || CI.CIAS[a].hub;
  const miembros = id => [ALIANZAS[id].lider, ...ALIANZAS[id].socias], on = s => !!s.eco && s.eco.v === 2;
  const de = {}; for (const id in ALIANZAS) for (const a of miembros(id)) de[a] = id;
  // ¿Esta compañía y tú estáis en la misma alianza mundial?
  const hermana = (s, aer) => on(s) && !!s.cia.ali && de[aer] === s.cia.ali.id;
  const SOCIAS = Object.keys(de).map(a => ({ id: clave(a), nombre: a, hub: hubDe(a), ali: de[a], lider: ALIANZAS[de[a]].lider === a, color: COLOR[a] })), porId = new Map(SOCIAS.map(x => [x.id, x]));
  // A qué hora, en tu reloj, se cruzan sus vuelos. Lejos, cuando llegan los aviones que salen por la mañana, a mediodía y por la noche
  const olas = km => km < 3500 ? [585, 840, 1125] : [500, 780, 1290].map(t => Math.round((t + km / 13.5 + 95) / 15) * 15 % 1440).sort((a, b) => a - b);
  // Ciudades a las que lleva una socia desde su aeropuerto: las grandes, cercanas a él y sin dar mucho rodeo
  // Las n primeras se venden siempre; las demás, solo si pones tu código en ellas
  const TOTAL = 10;
  function red(D, hub, n) {
    const h = D.LIBRE.lugar(hub), B = D.BASE, cerca = B.vecino && B.vecino.cod; if (!h || !D.DESTINOS[hub]) return [];
    return D.LIBRE.GRANDES.filter(a => a.cod !== hub && a.cod !== B.cod && a.cod !== B.id && a.cod !== cerca).map(a => { const km = D.km(B, a), dos = D.km(h, a), r = km < 350 || dos < 250 ? 0 : Math.max(0, Math.min(1, (1.75 - (D.KM[hub] + dos) / km) / .55)); return { a, n: r * Math.pow(a.mm, .45) * ((B.libre ? B.destinos : D.DESTINOS)[a.cod] ? .6 : 1) * (a.pais === h.pais ? 1.6 : 1) / (1 + dos / 1500) }; }).filter(x => x.n > 0).sort((x, y) => y.n - x.n).slice(0, TOTAL).map((x, i) => i < n ? [x.a.nombre, 11 - 1.5 * Math.min(i, 5)] : [x.a.nombre, 4.5, 1]);
  }
  // Una red escrita a mano se completa con ciudades que no repitan las suyas
  const completa = (D, hub, base, lugar) => base.concat(red(D, hub, 0).filter(x => base.every(y => D.km(lugar(x[0]), lugar(y[0])) > 90)).slice(0, TOTAL - base.length));
  const E = { completa, ALIANZAS, SOCIAS, VIEJAS, ZONA, toca, miembros, hubDe, clave, de, hermana, on, porId, olas, red }; raiz.Mundiales = E; if (typeof module !== 'undefined') module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);
