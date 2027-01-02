// Motor de simulación. No sabe nada de la pantalla: avanza minuto a minuto y es reproducible.
(function (raiz) {
  const D = raiz.DATOS || require('./datos.js'), P = raiz.Aeropuerto || require('./aeropuerto.js'), MU = raiz.Mundo || require('./mundo.js'), AL = raiz.Aerolinea || require('./aerolinea.js'), OPS = raiz.Operaciones || require('./operaciones.js'), LAB = raiz.Investigacion || require('./investigacion.js'), AS = raiz.Asesor || require('./asesor.js'), SOC = raiz.Socios || require('./socios.js'), MUN = raiz.Mundiales || require('./mundiales.js'), OB = raiz.Obras || require('./obras.js'), VT = raiz.VidaTerminal || require('./vida.js'), CAM = raiz.Cambios || require('./cambios.js'), RON = raiz.Rondas || require('./rondas.js'), ACN = raiz.Acciones || require('./acciones.js'), PUN = raiz.Puntualidad || require('./puntualidad.js'), PIS = raiz.Pista || require('./pista.js'), MA = raiz.Maletas || require('./maletas.js'), CMD = raiz.Comodidad || require('./comodidad.js'), DES = raiz.Desafios || require('./desafios.js'), CNC = raiz.Concesion || require('./concesion.js'), PRT = raiz.Partes || require('./partes.js'), VEN = raiz.Venta || require('./venta.js'), RMO = raiz.RutasMotor || require('./rutas.js'), INM = raiz.Internacional || require('./internacional.js'), CTM = raiz.Categorias || require('./categorias.js'), HBM = raiz.Hub || require('./hub.js'), RFM = raiz.Reforma || require('./reforma.js'); VEN.instala(D);
  const DIA = 1440, SEM = 7 * DIA, INICIO = Date.UTC(2027, 2, 1); // lunes 1 de marzo de 2027
  const ABRE = 360, CIERRA = 1410, FUEL = .82, EXTRA = 9, MAX_AVIONES = 30, MAX_PRESTAMO = 3000000, CUOTA = 250000;
  const cl = (x, a, b) => Math.max(a, Math.min(b, x));
  const AIRE = 15; // minutos libres que deja «Rellenar huecos» entre vuelos y antes del cierre
  let OBR, VID, PU, PI, M_, X, C5, O6, L7, S9, B9, MAL, DS, CON, PAR, VE, RT, INT, CAT, HUB, REF; // rivales y crisis; conexiones, cabinas y tripulaciones; slots y estadísticas. Se conectan al final

  function azar(s) { s.rng = (s.rng + 0x6D2B79F5) | 0; let t = Math.imul(s.rng ^ s.rng >>> 15, 1 | s.rng); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  const KM = D.KM, TAM = m => D.MODELOS[m].tam;
  // Pone los datos en la base de esta partida: destinos, distancias y pista
  function situar(s) { const id = s.base || 'SDR', n = s.apt && s.apt.pistaMas || 0; if (D.BASE.id !== id || D.BASE.pista !== D.base(id).pista + n) D.situar(id, n); D.suma(s.destinos); D.tierra = !!s.eco; D.conAlianzas(MUN.on(s), s.cia && s.cia.anclas); }
  const precioRef = d => Math.round(38 + KM[d] * .053);
  const bloque = (m, d) => Math.round((D.MODELOS[m].extra + KM[d] / D.MODELOS[m].vel * 60) / 5) * 5;
  // Duración total de una ida y vuelta: dos vuelos, escala y preparación en base
  const vueltaAcasa = (m, d) => 2 * bloque(m, d) + D.MODELOS[m].giro;
  const apt = s => P.calc(s.apt);
  const giroBase = (m, s) => Math.max(15, D.MODELOS[m].giro + (s ? apt(s).giro + (apt(s).sinCombustible ? 10 : 0) + L7.k(s).giro : 0));
  const rotacion = (m, d, s) => vueltaAcasa(m, d) + giroBase(m, s);
  // Los vuelos largos pueden volver otro día. Si llegarían con el aeropuerto cerrado, esperan en destino para aterrizar al abrir
  const LARGO = 270, ULTIMA = 1350, largo = (m, d) => bloque(m, d) >= LARGO;
  const noche = (m, d, dep) => { if (!largo(m, d)) return 0; const h = (dep + vueltaAcasa(m, d)) % DIA; return h > CIERRA ? DIA - h + ABRE : h < ABRE ? ABRE - h : 0; };
  const llega = (m, d, dep) => dep + vueltaAcasa(m, d) + noche(m, d, dep); // minutos desde las 00:00 del día de salida
  const cabeDep = (m, d, dep) => dep >= ABRE && (largo(m, d) ? dep <= ULTIMA : dep + vueltaAcasa(m, d) <= CIERRA);
  const buenaHora = (m, d) => { const x = CIERRA - vueltaAcasa(m, d); return x >= 390 || !largo(m, d) ? Math.min(540, x) : 1080; };
  // Hora local de la vuelta en los vuelos largos: lo que importa a quien los toma allí
  const husos = d => Math.round((((D.DESTINOS[d].lon - D.BASE.lon) % 360 + 540) % 360 - 180) / 15) * 60;
  const horaVuelta = (m, d, dep) => { const t = dep + bloque(m, d) + D.MODELOS[m].giro; return largo(m, d) ? (t + noche(m, d, dep) + husos(d) + 2 * DIA) % DIA : t; };
  // Semana de prueba de un modelo en una ruta: a diario o, en los vuelos largos, tres días si así queda más dinero tras el alquiler
  const semanaDe = (m, d, n) => (n === 3 ? [0, 2, 4] : [0, 1, 2, 3, 4, 5, 6]).map(dia => ({ dia, dep: buenaHora(m, d), modelo: m }));
  function mejorSemana(s, d, m, mat = 1) { let b = null; for (const n of largo(m, d) ? [7, 3] : [7]) { const x = mejorPrecio(s, d, semanaDe(m, d, n), { mat }), neto = x.margen - n * rotacion(m, d, s) / SEM * D.MODELOS[m].alquiler; if (!b || neto > b.neto) b = Object.assign(x, { n, neto }); } return b; }
  const hh = t => String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(Math.round(t) % 60).padStart(2, '0');
  const SEMANA = 7 * DIA, cruza = (a, b, c, d) => [-SEMANA, 0, SEMANA].some(k => a < d + k && c + k < b); // tramos de la semana, que vuelve a empezar
  const puede = (m, d) => KM[d] <= D.MODELOS[m].alcance && D.MODELOS[m].pista <= D.BASE.pista;
  const fecha = t => new Date(INICIO + t * 60000);
  const mes = t => fecha(t).getUTCMonth();

  const causasVacias = () => ({ averia: 0, arrastre: 0, terminal: 0, rampa: 0, pista: 0, puesto: 0 });
  const semanaVacia = () => ({ ing: 0, comb: 0, trip: 0, mant: 0, tasas: 0, alq: 0, estr: 0, int: 0, serv: 0, con: 0, conIng: 0, perdCon: 0, ali: 0, tri: 0, comp: 0, acu: 0, cms: 0, cod: 0, codIng: 0, soc: {}, com: 0, coches: 0, contr: 0, apt: 0, suel: 0, tiendas: {}, colas: { facturacion: [0, 0], control: [0, 0] }, satS: 0, satN: 0, noEmb: 0, ayuda: 0, visitas: 0, visTarde: 0, desvios: 0, cris: 0, mkt: 0, lab: 0, est: OPS.vacio(), cola: 0, causas: causasVacias(), inv: 0, vuelos: 0, tarde: 0, canc: 0, pax: 0, rutas: {}, av: {} });
  const rutaVacia = () => ({ pax: 0, plazas: 0, ing: 0, gasto: 0, alq: 0, vuelos: 0, tarde: 0, canc: 0, perdidos: 0, con: 0 });
  const regRuta = (s, d) => s.semana.rutas[d] || (s.semana.rutas[d] = rutaVacia());

  function nueva(nombre, semilla, base, t) {
    base = D.base(base) ? base : 'SDR'; D.tierra = false; D.conAlianzas(false); D.situar(base); D.suma([]); const M0 = D.BASE.avion || 'ATR';
    const s = { v: 1, base, nombre: nombre || 'Alas del Norte', t: t || 345, caja: D.BASE.caja, prestamo: 0, rng: semilla == null ? (Math.random() * 2 ** 31) | 0 : semilla, rep: 50, aviones: [], rutas: {}, semana: semanaVacia(), historial: [], avisos: [], nid: 1, etapa: 1, racha: 0, rojos: 0, fin: false, sat: 55, apt: P.nuevo(), cia: C5.nueva(), ops: O6.nuevo(), lab: L7.nuevo(), bol: B9.nuevo() }; if (D.BASE.libre) s.salida = base; L7.sincroniza(s);
    alta(s, M0, 0); s.aviones[0].puesto = P.elegirPuesto(s, M0).id; P.ofertas(s, () => azar(s)); X.nuevo(s); C5.ofertas(s, () => azar(s));
    if (!D.BASE.venta) aviso(s, `Tu primer avión ya está en ${D.BASE.nombre}. Abre una ruta para empezar.`, 'info');
    return s;
  }
  // Empezar sin aviones, con un aeropuerto que vive de otras aerolíneas
  // diario: reglas de las entregas 30 a 34, con vuelos todos los días. Las partidas guardadas entonces las conservan
  function nuevaTierra(nombre, semilla, base, diario) { const s = nueva(nombre, semilla, base); D.tierra = true; CON.nueva(s, diario); situar(s); s.cia.mun = 1; return s; }
  // Adapta las partidas guardadas con versiones anteriores del aeropuerto
  function migrar(s) {
    if (!s.base) s.base = 'SDR'; situar(s);
    // Los acuerdos firmados antes de las alianzas mundiales siguen enlazando en el mismo aeropuerto
    if (MUN.on(s) && s.cia && !s.cia.mun) { s.cia.mun = 1; if (s.cia.soc && s.cia.soc.length) { s.cia.anclas = {}; for (const a of s.cia.soc) s.cia.anclas[a.id] = S9.antes(a.id); situar(s); } if (s.eco.fase === 'aire') aviso(s, 'Novedades: ahora hay seis alianzas mundiales, cada una con su compañía líder, sus socias por el mundo y una ventaja propia. Míralas en Alianzas.', 'info'); }
    if (!s.cia) { s.cia = C5.nueva(); s.semana = Object.assign(semanaVacia(), s.semana); C5.ofertas(s, () => azar(s)); aviso(s, 'Novedades: tus viajeros ya pueden hacer escala en tu aeropuerto, y puedes decidir cabinas, servicio, tripulaciones y colores. Mira Conexiones y A bordo.', 'info'); }
    if (!s.cia.soc) { s.cia.soc = []; for (const k of ['acu', 'cms', 'cod', 'codIng']) s.semana[k] = 0; s.semana.soc = {}; if (s.lab) aviso(s, 'Novedades: Alianzas tiene ahora sección propia, con socios de código compartido que llenan los asientos que te sobran.', 'info'); }
    if (!s.ops) { s.ops = O6.nuevo(); s.semana.est = OPS.vacio(); aviso(s, 'Novedades: ya puedes gestionar los slots de tu pista y ver las estadísticas del aeropuerto. Empiezan a contar ahora.', 'info'); }
    if (!s.bol) { s.bol = B9.nuevo(s); if (s.mundo && s.lab) aviso(s, 'Novedades: puedes vender parte de tu compañía, comprar acciones de otras y, si llegas a mandar en ellas, absorberlas. Míralo en Acciones.', 'info'); }
    if (!s.lab) { s.lab = L7.nuevo(); s.semana.lab = 0; aviso(s, 'Novedades: ya puedes investigar mejoras para tu compañía, y en Dinero, Cuentas, verás cómo ganar más. El alquiler del ATR 72 baja a 30.000 € por semana.', 'info'); }
    if (!s.mundo) { if (s.apt && s.apt.v === 3) { s.semana.cris = 0; s.semana.mkt = 0; } migrarApt(s); X.nuevo(s); aviso(s, 'Dos compañías rivales, Chispa y Granvía, operan ahora cerca de ti. Las verás en Rivales.', 'info'); return s; }
    return migrarApt(s);
  }
  function migrarApt(s) {
    if (s.apt && s.apt.v === 3 && !s.apt.filas) { s.apt.filas = []; aviso(s, 'Novedades: ya puedes ordenar las colas con filas, prioridad y paso rápido de pago. Míralo en Gestionar, Colas.', 'info'); }
    if (s.apt && s.apt.v === 3 && s.apt.filas.length && !s.apt.filasOk) recoloca(s); if (s.apt && s.apt.v === 3) s.apt.filasOk = 1;
    if (s.apt && s.apt.v === 3) { const alta0 = !s.apt.alto; if (P.ampliar(s.apt)) { L7.sincroniza(s); aviso(s, alta0 ? 'Novedades: puedes comprar parcelas y construir en cuatro plantas, del sótano a la segunda. Míralo en Aeropuerto.' : 'Novedades: hay más parcelas a la venta, puedes mover edificios enteros, ajustar cada local y aceptar retos. Míralo en Aeropuerto.', 'info'); } P.arrimaEnlace(s.apt); return s; }
    const vale = s.apt && s.apt.mods ? P.valorAnterior(s.apt) : 0; s.apt = P.paraFlota(s.aviones); s.caja += vale; if (!Number.isFinite(s.sat)) s.sat = 55; s.racha = 0;
    const w = Object.assign(semanaVacia(), s.semana); w.causas = Object.assign(causasVacias(), w.causas); w.inv -= vale; s.semana = w;
    for (const a of s.aviones) { a.vuelo = null; a.puesto = 0; a.libre = Math.min(a.libre || 0, s.t); delete a.pasarela; } P.ofertas(s, () => azar(s));
    aviso(s, 'Tu aeropuerto es nuevo: ahora puedes diseñar la terminal por dentro.' + (vale ? ` Recuperas ${vale.toLocaleString('es-ES')} € de las obras anteriores.` : ''), 'info'); return s;
  }
  function aviso(s, texto, tipo, importante) { s.avisos.unshift({ t: s.t, texto, tipo: tipo || 'info', imp: !!importante, id: s.nid++ }); if (s.avisos.length > 60) s.avisos.length = 60; }
  function alta(s, modelo, espera) {
    const usados = s.aviones.map(a => a.nombre), nombre = (D.BASE.nombres || D.NOMBRES).find(n => !usados.includes(n)) || Array.from({ length: 40 }, (_, i) => (D.BASE.libre ? 'Estrella ' : 'Cantábrico ') + (i + 1)).find(n => !usados.includes(n));
    const a = { id: s.nid++, nombre, modelo, entrega: s.t + espera, plan: [], vuelo: null, libre: 0, puesto: 0 }; s.aviones.push(a); return a;
  }

  // ---------- Demanda ----------
  const campana = (h, c, a) => Math.exp(-((h - c) ** 2) / (2 * a * a));
  function atractivo(dep, neg) {
    const h = (dep % DIA) / 60;
    const n = .28 + .72 * Math.max(campana(h, 7.75, 1.3), campana(h, 18.5, 1.8));
    const o = h < 9 ? .5 + .5 * cl((h - 6) / 3, 0, 1) : h > 19 ? 1 - .5 * cl((h - 19) / 4, 0, 1) : 1;
    return neg * n + (1 - neg) * o;
  }
  const PESO_NEG = [1.15, 1.1, 1.1, 1.15, 1.15, .45, .9], PESO_OCIO = [.9, .75, .8, 1, 1.25, 1.15, 1.15];
  // vuelos: [{dia, dep, modelo}] de una ruta → viajeros esperados en cada trayecto
  function demanda(s, d, vuelos, o) {
    o = o || {}; const Z = D.DESTINOS[d], r = s.rutas[d], precio = o.precio || (r && r.precio) || precioRef(d);
    const mat = o.mat == null ? (r ? r.mat : 1) : o.mat, m = o.mes == null ? mes(s.t) : o.mes;
    const dias = [...new Set(vuelos.map(v => v.dia))].sort(), riv = X.presion(s, d) + (s.eco ? CON.presion(s, d) : 0), yo = riv ? X.mia(s, d, precio) : 1, EF = new Map(), conf = v => { if (v.avion && !EF.has(v.avion)) EF.set(v.avion, C5.efectos(s, v.avion)); return C5.confort(s, v, d, Z.neg, EF.get(v.avion)); };
    const base = Z.demanda * D.TEMPORADA[Z.est][m] * (D.BASE.tempo ? D.BASE.tempo[m] : 1) * (X.promo(s, d) ? 1.15 : 1) * L7.k(s).dem * (s.eco ? CON.tiron(s) * CON.mercado(s, d) : 1) * apt(s).tiron * (.75 + s.rep / 200) * mat * Math.min(2.5, Math.pow((precio + MAL.gusto(s)) / precioRef(d), -1.7));
    return vuelos.map(v => {
      const i = dias.indexOf(v.dia), ant = dias.length === 1 ? 7 : (v.dia - dias[(i + dias.length - 1) % dias.length] + 7) % 7;
      // Quien no encuentra vuelo un día puede esperar, pero solo una parte lo hace
      const q = base * (Z.neg * PESO_NEG[v.dia] + (1 - Z.neg) * PESO_OCIO[v.dia]) * (1 + .45 * Math.min(3, ant - 1));
      const hoy = vuelos.filter(w => w.dia === v.dia);
      const parte = f => { const suma = hoy.reduce((n, w) => n + atractivo(f(w), Z.neg), 0); return q * (1 - Math.exp(-1.15 * suma)) * atractivo(f(v), Z.neg) / suma * (riv ? suma * yo / (suma * yo + riv) : 1); };
      const cf = conf(v); return { ida: cf * parte(w => w.dep), vuelta: cf * parte(w => horaVuelta(w.modelo, d, w.dep)) };
    });
  }
  function costeVuelo(s, m, d, pax, rival) {
    const M = D.MODELOS[m], h = bloque(m, d) / 60, K = L7.k(rival ? {} : s);
    const comb = M.fuel * h * FUEL * K.comb * (rival ? 1 : C5.ahorroAli(s)) * (rival && X.efecto(s, 'combustible') ? 1.35 : X.fuel(s)), trip = M.trip * h * K.trip, mant = M.mant * h * K.mant * (rival ? 1 : apt(s).mantF), tasas = M.tasa + pax * 9, serv = rival ? 0 : pax * C5.costeServ(s, d);
    return { comb, trip, mant, tasas, serv, total: comb + trip + mant + tasas + serv };
  }
  const vuelosRuta = (s, d) => s.aviones.flatMap(a => a.plan.filter(p => p.dest === d).map(p => ({ dia: p.dia, dep: p.dep, modelo: a.modelo, cab: a.cab, avion: a.id, id: p.id })));
  // Resultado semanal previsto, sin alquileres ni estructura
  function prever(s, d, vuelos, o) {
    vuelos = vuelos || vuelosRuta(s, d); const precio = (o && o.precio) || (s.rutas[d] && s.rutas[d].precio) || precioRef(d);
    const K = L7.k(s), R = { pax: 0, plazas: 0, ing: 0, gasto: 0, demanda: 0, margen: 0 };
    demanda(s, d, vuelos, Object.assign({ mat: 1 }, o)).forEach((q, i) => {
      const m = vuelos[i].modelo, pl = C5.plazas(vuelos[i]), rd = C5.rinde(vuelos[i], d), B = S9.bloque(s, d, pl), bn = B ? B.ocupa : 0;
      for (const x of [q.ida, q.vuelta]) { const p = Math.min((pl - (B ? B.n : 0)) * .97, x); R.pax += p + bn; R.demanda += x + bn; R.plazas += pl; R.ing += p * (precio * rd * (1 + K.yield * p / pl) + EXTRA + K.extra) + (B ? B.paga + bn * (EXTRA + K.extra) : 0); R.gasto += costeVuelo(s, m, d, p + bn).total; }
    });
    R.margen = R.ing - R.gasto; R.ocup = R.plazas ? R.pax / R.plazas : 0; return R;
  }
  // Un avión propio no paga alquiler, pero sí seguro y grandes revisiones
  const alqAvion = a => Math.round(D.MODELOS[a.modelo].alquiler * (a.propio != null ? .45 : 1)), alquilerSemanal = s => s.aviones.reduce((n, a) => n + alqAvion(a), 0);
  const estructura = s => (s.eco && s.eco.fase !== 'aire' ? 4000 : 10000) + s.aviones.filter(a => !a.rel).length * 5000 + Object.keys(s.rutas).length * 2000;

  // ---------- Decisiones ----------
  const mal = m => ({ ok: false, msg: m }), bien = x => Object.assign({ ok: true }, x);
  // Viajeros con los que empieza una ruta nueva, sobre 1. Si alguien ya la vuela desde aquí, la gente la conoce
  const mat0 = (s, d) => Math.min(1, Math.max(L7.k(s).mat ? .75 : .55, s.eco ? CON.conocida(s, d) : 0) + S9.sabe(s, d));
  function abrirRuta(s, d) {
    if (!D.DESTINOS[d] || s.rutas[d]) return mal('Esa ruta ya está abierta.');
    if (!Object.keys(D.MODELOS).some(m => KM[d] <= D.MODELOS[m].alcance)) return mal('Ningún avión llega tan lejos.'); const c = D.DESTINOS[d].apertura; if (s.caja < c) return mal('No tienes dinero suficiente para abrirla.');
    if (!D.enLista(d)) { s.destinos = (s.destinos || []).concat(d); D.suma(s.destinos); }
    inversionBN(s,'Apertura · '+D.DESTINOS[d].nombre,c);s.caja -= c; s.semana.inv += c; s.rutas[d] = { precio: precioRef(d), mat: mat0(s, d), desde: s.t }; if (s.eco) CON.entras(s, d); return bien();
  }
  function cerrarRuta(s, d) { if (!s.rutas[d]) return mal('La ruta no existe.'); s.aviones.forEach(a => a.plan = a.plan.filter(p => p.dest !== d)); delete s.rutas[d]; return bien(); }
  function fijarPrecio(s, d, p) { if (!s.rutas[d] || !Number.isFinite(+p)) return mal('Precio no válido.'); const r = precioRef(d); s.rutas[d].precio = cl(Math.round(+p), Math.round(r * .4), Math.round(r * 2.5)); return bien(); }
  const avion = (s, id) => s.aviones.find(a => a.id === id);
  function comprobar(s, a, dia, dep, dest, ignora, aire = 0) {
    if (!s.rutas[dest]) return mal('Abre antes la ruta.');
    if (!puede(a.modelo, dest)) return mal(D.MODELOS[a.modelo].pista > D.BASE.pista ? `El ${D.MODELOS[a.modelo].nombre} necesita una pista más larga.` : `El ${D.MODELOS[a.modelo].nombre} no llega a ${D.DESTINOS[dest].nombre}.`);
    if (dia < 0 || dia > 6) return mal('Día no válido.');
    if (dep < ABRE) return mal('El primer vuelo puede salir a las 06:00.');
    if (!cabeDep(a.modelo, dest, dep)) return mal(largo(a.modelo, dest) ? 'La última salida es a las 22:30.' : 'Volvería después del cierre, a las 23:30.');
    if (aire && !largo(a.modelo, dest) && dep + vueltaAcasa(a.modelo, dest) > CIERRA - aire) return mal('Muy cerca del cierre.');
    const g = giroBase(a.modelo, s) + aire, ini = dia * DIA + dep, fin = dia * DIA + llega(a.modelo, dest, dep) + g;
    if (a.plan.some(p => p.id !== ignora && cruza(ini, fin, p.dia * DIA + p.dep, p.dia * DIA + llega(a.modelo, p.dest, p.dep) + g))) return mal('Se solapa con otro vuelo de este avión.');
    if (O6.lento(s)) {
      const sep = O6.separa(s), L = O6.operan(s, { pid: ignora }), ve = t => { const r = llega(a.modelo, dest, t), x = O6.choca(s, dia * DIA + t, L, sep); return x ? { x, t, sale: 1 } : (y => y ? { x: y, t: r % DIA, sale: 0 } : null)(O6.choca(s, (dia * DIA + r) % SEM, L, sep)); }, q = ve(dep);
      // El mensaje busca la hora libre más cercana solo cuando alguien lo lee
      if (q) { let m = null; const libre = () => { if (m == null) { m = 0; for (let k = 1; k <= 120 && !m; k++) for (const t of [dep + k, dep - k]) if (!m && t >= ABRE && t < CIERRA && comprobar(s, a, dia, t, dest, ignora, aire).ok) m = t; } return m; }, quien = q.x.aer ? `${q.x.aer}, ${q.x.ciudad}` : `tu vuelo de ${D.DESTINOS[q.x.dest].nombre}`;
        return { ok: false, get otra() { return libre(); }, get msg() { return `${q.sale ? 'A esa hora la pista está ocupada' : `La vuelta llegaría a las ${hh(q.t)}, con la pista ocupada`}: a las ${hh(q.x.t % DIA)} ${q.x.sale ? 'despega' : 'aterriza'} otro avión (${quien}) y hacen falta ${sep} minutos entre uno y otro.${libre() ? ` Puedes salir a las ${hh(libre())}.` : ''}`; } }; }
    }
    return bien();
  }
  // Un cambio de hoy con la hora ya pasada empieza la semana próxima
  const marca = (s, dia, dep) => { const hoy = Math.floor(s.t / DIA); return hoy % 7 === dia && dep < s.t % DIA ? hoy : -1; };
  function programar(s, id, dia, dep, dest) {
    const a = avion(s, id); if (!a) return mal('Avión no encontrado.'); dep = Math.round(dep / 5) * 5;
    const c = comprobar(s, a, dia, dep, dest); if (!c.ok) return c; a.reserva = 0;
    const p = { id: s.nid++, dia, dep, dest, ult: marca(s, dia, dep) }; a.plan.push(p); return bien({ vuelo: p });
  }
  function mover(s, id, pid, dia, dep) {
    const a = avion(s, id), p = a && a.plan.find(x => x.id === pid); if (!p) return mal('Vuelo no encontrado.'); dep = Math.round(dep / 5) * 5;
    const c = comprobar(s, a, dia, dep, p.dest, pid); if (!c.ok) return c;
    // Si ya ha salido hoy, no debe volver a salir hoy
    const hoy = Math.floor(s.t / DIA), salio = p.ult === hoy && hoy % 7 === dia; p.dia = dia; p.dep = dep; p.ult = salio ? hoy : marca(s, dia, dep); return bien();
  }
  function quitar(s, id, pid) { const a = avion(s, id); a.plan = a.plan.filter(p => p.id !== pid); return bien(); }
  function vaciar(s, id) { avion(s, id).plan = []; return bien(); }
  function repetirDia(s, id, dia) {
    const a = avion(s, id), hoy = a.plan.filter(p => p.dia === dia); if (!hoy.length) return mal('Ese día no tiene vuelos.');
    a.plan = hoy; let no = 0; for (let d = 0; d < 7; d++) if (d !== dia) for (const p of hoy) { if (!comprobar(s, a, d, p.dep, p.dest).ok) { no++; continue; } a.plan = a.plan.concat({ id: s.nid++, dia: d, dep: p.dep, dest: p.dest, ult: marca(s, d, p.dep) }); }
    return bien({ no });
  }
  // Propuesta automática: correcta, pero sin afinar horas ni dejar mucho margen
  // Reparte los vuelos por la semana: uno al día en cada ruta, a la misma hora. El segundo llega solo si ya sale uno todos los días y van llenos.
  // Si una ruta no da para volar a diario, prueba con días alternos
  const ALTERNOS = [[0, 2, 4, 6], [1, 3, 5], [0, 4], [3, 6]], APARTE = 150, LLENO = .7, MINIMO = 300;
  function rellenar(s, id) {
    const a = avion(s, id); if (!a) return mal('Avión no encontrado.');
    // Una ruta nueva cuenta menos que una conocida: si no, se abandonarían las que ya funcionan
    const o = d => ({ mat: .4 + .6 * s.rutas[d].mat }); let n = 0; const rutas = Object.keys(s.rutas).filter(d => puede(a.modelo, d));
    if (!rutas.length) return mal('Abre una ruta a la que llegue este avión.');
    const hueco = apt(s).ocup, otros = Array.from({ length: 7 }, () => []); for (const x of s.aviones) if (x !== a) for (const p of x.plan) { const r = llega(x.modelo, p.dest, p.dep); otros[p.dia].push(p.dep); otros[(p.dia + Math.floor(r / DIA)) % 7].push(r % DIA); }
    const g0 = giroBase(a.modelo, s) + AIRE, R = rutas.map(d => ({ d })), mira = r => { r.V = vuelosRuta(s, r.d); r.x = prever(s, r.d, r.V, o(r.d)); r.c = [0, 0, 0, 0, 0, 0, 0]; for (const v of r.V) r.c[v.dia]++; r.min = Math.min(...r.c); }; R.forEach(mira);
    for (let vuelta = 0; vuelta < 6; vuelta++) {
      let mas = 0; for (let t = 390; t < CIERRA; t += 15) {
        const pista = [0, 1, 2, 3, 4, 5, 6].filter(dia => !otros[dia].some(x => Math.abs(x - t) < hueco) && !a.plan.some(p => cruza(dia * DIA + t, dia * DIA + t + 1, p.dia * DIA + p.dep, p.dia * DIA + llega(a.modelo, p.dest, p.dep) + g0))); if (!pista.length) continue;
        for (let otra = true; otra;) {
          otra = false; let mejor = null; for (const r of R) {
            if (r.min && r.x.ocup < LLENO) continue; let Z = pista.filter(dia => r.c[dia] === r.min && !r.V.some(v => v.dia === dia && Math.abs(v.dep - t) < APARTE) && comprobar(s, a, dia, t, r.d, null, AIRE).ok); if (!Z.length) continue;
            // Fuera más de un día: no puede salir a diario. Las horas con el aeropuerto cerrado no cuentan como ocupadas
            const dura = llega(a.modelo, r.d, t) + g0 - t, cada = Math.ceil(dura / DIA), util = dura - Math.floor((t + dura) / DIA) * (DIA - CIERRA + ABRE); if (cada > 1) Z = Z.reduce((L, dia) => !L.length || (dia - L[L.length - 1] >= cada && L[0] + 7 - dia >= cada) ? L.concat(dia) : L, []);
            const g = L => prever(s, r.d, r.V.concat(L.map(dia => ({ dia, dep: t, modelo: a.modelo, cab: a.cab, avion: a.id }))), o(r.d)), prueba = L => { const y = g(L), x = y.margen - r.x.margen; return { r, L, g: x, ocup: y.ocup, vale: x / Math.pow(L.length, .6) }; };
            let b = prueba(Z); if (Z.length > 2 && b.ocup < LLENO) for (const P of ALTERNOS) { const L = P.filter(dia => Z.includes(dia)); if (!L.length) continue; const q = prueba(L); if (q.vale > b.vale) b = q; }
            if (b.g > MINIMO * b.L.length) { b.nota = b.g / (b.L.length * util); if (!mejor || b.nota > mejor.nota) mejor = b; }
          }
          if (mejor) { for (const dia of mejor.L) { pista.splice(pista.indexOf(dia), 1); if (programar(s, id, dia, t, mejor.r.d).ok) { n++; mas++; } } mira(mejor.r); otra = pista.length > 0; }
        }
      }
      if (!mas) break;
    }
    return n ? bien({ n }) : mal('No hay huecos que mejoren el resultado.');
  }
  // Cada avión necesita un puesto de su tamaño donde dormir
  const alojar = (c, av) => [1, 2, 3].every(k => av.filter(a => TAM(a.modelo) >= k).length <= c.puestos.filter(p => p.tam >= k).length);
  // Un avión que va a ser sustituido no cuenta: su sitio es para el nuevo
  const cabe = (s, m, sin) => alojar(apt(s), s.aviones.filter(a => a.id !== sin && !s.aviones.some(b => b.rel && b.rel.id === a.id)).concat({ modelo: m }));
  const paga = (s, c, concepto='Mejora del aeropuerto') => {
    inversionBN(s,concepto,c);s.caja-=c;s.semana.inv+=c;
  };
  const pobre = (s, c) => c > 0 && s.caja < c, SIN = 'No tienes dinero suficiente.';
  // Un escáner o un desvío sustituye a la cinta sobre la que se pone
  function encima(s, tipo, m) { const T = P.TIPOS[tipo], coste = T.coste - P.TIPOS.banda.coste; if (pobre(s, coste)) return mal(SIN); paga(s, coste, 'Obra · ' + T.nombre); m.tipo = tipo; m.sobre = 1; m.de = s.t; s.apt.rev++; return bien({ id: m.id, coste, dias: 0 }); }
  function construir(s, tipo, x, y, giro, n, tam) {
    const bajo = MAL.sobreBanda(s.apt, tipo, x, y, n || 0); if (bajo) return encima(s, tipo, bajo);
    const c = P.comprobar(s.apt, tipo, x, y, giro, undefined, n, tam); if (!c.ok) return c; if (pobre(s, c.coste)) return mal(SIN);
    const z = P.colocar(s.apt, s.t, tipo, x, y, giro, n, tam); paga(s, c.coste,'Obra · '+P.TIPOS[tipo].nombre);
    if(!s.obraBN)s.obraBN={t:s.t,nombre:P.TIPOS[tipo].nombre};
    return z;
  }
  // Las filas de la primera versión podían tapar una puerta: se cambian por otras, y se devuelve su precio
  function recoloca(s) {
    const A = s.apt, malas = A.filas.filter(f => { const B = Object.assign({}, A, { filas: A.filas.filter(q => q !== f), rev: -1 }), c = P.comprobarFila(B, f.x, f.y, f.x + f.w - 1, f.y + f.h - 1, f.n || 0); return !c.ok && /Deja libre/.test(c.msg); }); if (!malas.length) return;
    for (const f of malas) quitaFila(s, f.id, 1); for (const c of P.proponerFilas(A)) if (malas.some(f => f.tipo === c.tipo)) { const r = P.ponerFila(A, ...c.q), f = A.filas.find(q => q.id === r.id), v = malas.find(q => q.tipo === c.tipo); if (r.ok) { paga(s, r.coste); if (v.prio) f.prio = 1; } }
    A.rev++; aviso(s, 'Alguna fila tapaba el paso de una puerta y los viajeros tenían que cruzarla. La hemos cambiado de sitio y te hemos devuelto la diferencia. Míralo en Gestionar, Colas.', 'info');
  }
  // Filas para ordenar las colas
  function fila(s, ...q) { const c = P.comprobarFila(s.apt, ...q); if (!c.ok) return c; if (s.caja < c.coste) return mal(SIN); const r = P.ponerFila(s.apt, ...q); paga(s, r.coste); return r; }
  function quitaFila(s, id, todo) { const r = P.quitarFila(s.apt, id); if (r.ok) paga(s, -r.vale * (todo ? 2 : 1)); return r; }
  function ajustaFila(s, id, que) { const f = (s.apt.filas || []).find(q => q.id === id); if (!f) return mal('Esa fila ya no existe.'); if (que === 'prio' ? f.tipo === 'pasaporte' : (que !== 'rapida' || f.tipo !== 'control')) return mal('Eso no se puede cambiar aquí.'); if (f[que]) delete f[que]; else f[que] = 1; s.apt.rev++; return bien(); }
  function ordenaColas(s, clases) { const L = P.proponerFilas(s.apt, clases), coste = L.reduce((n, c) => n + c.coste, 0); if (!L.length) return mal(`No hay sitio libre junto a ${clases ? 'las puertas' : 'los mostradores'} sin fila. Aparta algún objeto y dibújala tú.`); if (s.caja < coste) return mal(SIN); const ids = L.map(c => fila(s, ...c.q)).filter(r => r.ok).map(r => r.id); return bien({ ids, coste }); }
  function separaRapida(s, id) { return P.separarRapida(s.apt, id); }
  function polivalente(s) { const A = s.apt; if (A.flex) { delete A.flex; delete A.rep; } else A.flex = 1; return bien(); }
  // Qué haría mejorar las colas, con su coste. Usa la última semana completa o, si no hay, la actual
  function consejoColas(s) {
    const A = s.apt, d = apt(s), L = [], e = n => Math.round(n).toLocaleString('es-ES', { useGrouping: 'always' }) + ' €', u = s.historial[s.historial.length - 1], w = s.semana.colas.control[0] > 400 || !u || !u.colas ? s.semana : u, su = P.SUELDO * (A.salario || 1), tapa = P.problemas(s).find(p => p.tapado);
    if (tapa) L.push({ tono: 'mal', texto: tapa.texto, a: 'verobj', v: tapa.id, t: 'Ver el control' });
    const esp = k => w.colas[k][0] > 30 ? w.colas[k][1] / w.colas[k][0] : 0, T = [['control', 'seguridad', 'seguridad'], ['facturacion', 'facturacion', 'facturación']], sitio = k => d.L(k).filter(m => !m.cerrado).length - (tapa && k === 'control' ? 1 : 0);
    for (const [k, r, n] of T) {
      const m = esp(k); if (m <= 5 || (tapa && k === 'control')) continue; const i = A.personal[r][0] <= A.personal[r][1] ? 0 : 1, falta = A.personal[r][i] < sitio(k), otro = k === 'control' ? ['facturacion', 'facturacion'] : ['control', 'seguridad'], sobra = !A.flex && Math.min(...A.personal[r]) < sitio(k) && esp(otro[0]) < m / 3 && Math.max(...A.personal[otro[1]]) > 1;
      if (sobra) L.push({ tono: 'mal', texto: `En ${n} se esperan ${Math.round(m)} minutos y en ${k === 'control' ? 'facturación' : 'seguridad'} apenas ${Math.round(esp(otro[0]))}. Con personal polivalente, la gente cambia de puesto según la cola: cuesta ${e(P.costeFlex(A))} más por semana.`, a: 'polivalente', v: '', t: 'Hacerlo polivalente' });
      else if (falta) L.push({ tono: 'mal', texto: `En ${n} se esperan ${Math.round(m)} minutos y hay puestos vacíos por la ${i ? 'tarde' : 'mañana'}. Una persona más cuesta ${e(su)} por semana.`, a: 'mas', v: r + '-' + i, t: 'Contratar por la ' + (i ? 'tarde' : 'mañana') });
      else L.push({ tono: 'mal', texto: `En ${n} se esperan ${Math.round(m)} minutos con todo abierto: ninguna fila lo arregla, faltan puestos. Otro ${k === 'control' ? 'control' : 'mostrador'} cuesta ${e(P.TIPOS[k].coste)}, más ${e(P.TIPOS[k].mant + 2 * su)} por semana con dos turnos.`, a: 'necesito', v: k, t: k === 'control' ? 'Construir control' : 'Construir mostrador' });
    }
    return L;
  }
  // Pasaportes: cuánta gente cruza una frontera con los vuelos de hoy, qué deja y cuántas cabinas hacen falta para no esperar más de diez minutos
  function pasaportes(s) {
    let n = 0, pico = 0; for (const a of s.aviones) for (const p of a.plan) if (D.frontera(p.dest)) { const x = C5.plazas(a) * .8; n += 2 * x; pico = Math.max(pico, x); }
    for (const c of s.apt.contratos) if (D.frontera(c.ciudad)) { const x = D.MODELOS[c.modelo].plazas * (c.oc || .82); n += 2 * P.nd(c) * x; pico = Math.max(pico, x); }
    const hay = apt(s).L('pasaporte').length, w = s.semana.colas.pasaporte && s.semana.colas.pasaporte[0] > 200 ? s.semana : s.historial[s.historial.length - 1], q = w && w.colas && w.colas.pasaporte;
    return { n: Math.round(n), eur: n * P.PASAP.tasa, hay, cabinas: n ? Math.ceil(pico * P.TIPOS.pasaporte.srv / (10 + .1 * pico)) : 0, min: q && q[0] ? q[1] / q[0] : null, ing: w && w.tiendas && w.tiendas.pasaporte || 0 };
  }
  // Lo que la espera resta: puntos de satisfacción y, por la reputación, euros por semana
  function costeColas(s, w) { if (!w || !w.satN || !w.colas) return null; const f = k => (w.colas[k][2] || 0) / w.satN, p = { facturacion: f('facturacion'), control: f('control') }, pts = p.facturacion + p.control; return { p, pts, eur: pts * .35 / 200 / (.75 + s.rep / 200) * (w.ing || 0) }; }
  function edificar(s, modo, x0, y0, x1, y1, n) {
    const c = P.comprobarZona(s.apt, modo, x0, y0, x1, y1, n); if (!c.ok) return c; if (pobre(s, c.coste)) return mal(SIN);
    P.zona(s.apt, s.t, modo, x0, y0, x1, y1, n); paga(s, c.coste,'Obra de terminal · '+modo);
    if (c.dias && REF.cerrado(s)) { for (const q of s.apt.obras) q.listo = Math.min(q.listo, s.t); P.terminarObras(s.apt, s.t); c.dias = 0; } // sin viajeros dentro, el edificio se levanta al momento
    if(c.coste>0&&!s.obraBN)s.obraBN={t:s.t,nombre:modo}; return c;
  }
  const moverObjeto = (s, id, x, y, giro, n) => OBR.mover(s, id, x, y, giro, n);
  function comprarTierra(s, k) { const c = P.comprobarTierra(s.apt, k); if (!c.ok) return c; if (pobre(s, c.coste)) return mal(SIN); P.comprarTierra(s.apt, s.t, k); paga(s, c.coste,'Compra de terreno'); return c; }
  // Coloca un plano entero. Lo que no cabe se salta
  function estampar(s, plano, x, y, n) { const ids = []; let falla; for (const [tipo, a, b, r, tw, th] of plano.L) { const z = construir(s, tipo, x + a, y + b, r, n, tw && [tw, th]); if (z.ok) ids.push(z.id); else falla = falla || z.msg; } return ids.length ? bien({ ids, faltan: plano.L.length - ids.length }) : mal(falla); }
  // Vende de una vez los objetos indicados. Los que no se puede, se quedan
  function venderVarios(s, L) {
    const hechos = []; let total = 0, falla, quedan = L.filter(id => apt(s).ids.has(id)), n = -1; // otra pasada: una calle de rodaje se puede vender cuando ya no está su puesto
    while (quedan.length && quedan.length !== n) { n = quedan.length; quedan = quedan.filter(id => { const m = apt(s).ids.get(id), v = valorVenta(s, id), c = Object.assign({}, m), r = vender(s, id); if (r.ok) { hechos.push(c); total += v; } else falla = r.msg; return !r.ok; }); }
    if (!quedan.length) falla = undefined; return hechos.length ? bien({ hechos, total, falla, quedan }) : mal(falla || 'Ahí no hay nada que vender.');
  }
  // Qué problemas aparecerían al vender esos objetos y esas filas. No cambia nada
  function trasVender(s, ids, filas = []) { const A = s.apt, q = new Set(ids), ya = new Set(P.problemas(s).map(p => p.texto)), B = Object.assign({}, A, { objs: A.objs.filter(m => !q.has(m.id)), filas: (A.filas || []).filter(f => !filas.includes(f.id)) }); return [...new Set(P.problemas(Object.assign({}, s, { apt: B })).map(p => p.texto))].filter(t => !ya.has(t)); }
  // Deshace esa venta: devuelve el dinero y repone los objetos cuyo sitio siga libre
  function revender(s, q) { if (s.caja < q.total) return mal(SIN); const A = s.apt, antes = A.objs.slice(); let L = q.hechos.slice(), n = -1; while (L.length && L.length !== n) { n = L.length; L = L.filter(m => { if (!P.comprobar(A, m.tipo, m.x, m.y, m.r, -1, m.n || 0, m.tw && [m.tw, m.th]).ok) return true; A.objs.push(m); A.rev++; return false; }); } if (L.length) { A.objs = antes; A.rev++; return mal('El sitio ya está ocupado.'); } paga(s, q.total); return bien(); }
  function guardarPlano(s, nombre, L) { const p = { nombre: String(nombre).trim().slice(0, 30) || 'Plano', L }; if (!P.planoValido(p)) return mal('Ese plano no se puede guardar.'); if (s.apt.planos.length >= 8) return mal('Caben ocho planos: borra uno antes.'); s.apt.planos.push(p); return bien(); }
  // Se recupera la mitad de lo pagado, o todo si está en obras o recién puesto
  function valorVenta(s, id) { const m = apt(s).ids.get(id); if (!m) return 0; const q = m.tipo === 'acceso' && (m.pri ? m : apt(s).ids.get(m.par)), c = P.costeDe(m) + (m.pas ? P.PASARELA : 0) + (P.mod(m) ? P.mod(m).coste : 0) + (q && q.pag || 0); return (m.listo && !m.hecho) || s.t - m.de < 60 ? c : Math.round(c / 2); }
  function vender(s, id) {
    const A = s.apt, m = apt(s).ids.get(id); if (!m) return mal('Ya no está.');
    if (A.visitas.some(x => x.puesto === id) || s.aviones.some(a => a.puesto === id)) return mal('Hay un avión en ese puesto.');
    if (!REF.cerrado(s) && ['puesto', 'puestoG', 'puestoX', 'rodaje'].includes(m.tipo)) { const c = P.calc(Object.assign({}, A, { objs: A.objs.filter(x => x !== m) })), q = new Set(c.puestos.map(p => p.id)); if (!alojar(c, s.aviones)) return mal('Tus aviones se quedarían sin puesto.'); if (s.aviones.concat(A.visitas).some(a => a.puesto && !q.has(a.puesto))) return mal('Dejaría aislado a un avión.'); }
    if (m.sobre) { const v = s.t - m.de < 60 ? 1 : .5; paga(s, -Math.round((P.TIPOS[m.tipo].coste - P.TIPOS.banda.coste) * v)); m.tipo = 'banda'; delete m.sobre; A.rev++; return bien(); }
    paga(s, -valorVenta(s, id)); A.objs = A.objs.filter(x => x !== m && !(m.tipo === 'acceso' && x.id === m.par)); A.rev++; return bien();
  }
  // Instala la versión moderna en los objetos indicados, si ya está investigada
  function modernizar(s, ids) {
    const d = apt(s), L = ids.map(i => d.ids.get(i)).filter(m => m && !m.mod && P.MODERNO[m.tipo] && !(m.listo > 0 && !m.hecho)); if (!L.length) return mal('Ahí no hay nada que modernizar.'); if (L.some(m => !P.mej(s.apt)[P.MODERNO[m.tipo].lab])) return mal('Antes tienes que investigarlo.');
    const coste = L.reduce((n, m) => n + P.MODERNO[m.tipo].coste, 0); if (pobre(s, coste)) return mal(SIN); paga(s, coste); for (const m of L) m.mod = 1; s.apt.rev++; return bien({ n: L.length, coste });
  }
  function pasarela(s, id) {
    const p = apt(s).puestos.find(q => q.id === id), m = apt(s).ids.get(id); if (!p || m.pas) return mal('Este puesto no la admite.'); if (p.modo !== 'pie' || p.dist > 9) return mal('El puesto debe estar junto al edificio, con una puerta de embarque cerca.');
    if (pobre(s, P.PASARELA)) return mal(SIN); paga(s, P.PASARELA); m.pas = 1; s.apt.rev++; return bien();
  }
  function contratar(s, rol, turno, n) { const q = s.apt.personal[rol]; if (!q || turno !== 0 && turno !== 1 || !Number.isFinite(n)) return mal('Turno no válido.'); q[turno] = cl(Math.round(n), 0, 12); return bien(); }
  // Viajeros por hora que pueden pasar por facturación y seguridad en cada turno
  function capacidad(s, t) { const d = apt(s), suma = L => L.reduce((n, m) => n + 60 / P.vel(s.apt, d, m), 0), f = suma(P.abiertos(s.apt, 'facturacion', t).concat(d.L('quiosco'))) / .58, c = suma(P.abiertos(s.apt, 'control', t)); return { cap: Math.round(Math.min(f, c)), freno: f < c ? 'facturación' : 'seguridad' }; }
  // Días de la semana en los que un avión ajeno encontraría puesto libre
  function diasLibres(s, q) {
    const c = apt(s), a0 = q.hora, a1 = q.hora + P.ESCALA + 10, otros = s.apt.contratos.filter(z => z !== q && z.hora < a1 && z.hora + P.ESCALA + 10 > a0); let n = 0;
    for (let dia = 0; dia < 7; dia++) { if (!P.vuela(q, dia)) continue; const casa = s.aviones.filter(a => !a.plan.some(p => [-SEMANA, 0, SEMANA].some(k => p.dia * DIA + p.dep + k <= dia * DIA + a0 && p.dia * DIA + llega(a.modelo, p.dest, p.dep) + k >= dia * DIA + a1))).concat(otros.filter(z => P.vuela(z, dia))); if (alojar(c, casa.concat(q))) n++; }
    return n;
  }
  // Atascos previstos con el horario actual
  function analizar(s) {
    const c = apt(s), dias = Array.from({ length: 7 }, () => []);
    for (const d in s.rutas) { const V = vuelosRuta(s, d); demanda(s, d, V, { mat: s.rutas[d].mat }).forEach((q, i) => { const v = V[i], pl = C5.plazas(v), r = llega(v.modelo, d, v.dep); dias[v.dia].push({ t: v.dep, pax: Math.min(pl, q.ida) }); dias[(v.dia + Math.floor(r / DIA)) % 7].push({ t: r % DIA, pax: 0 }); }); }
    for (const q of s.apt.contratos) for (const [i, L] of dias.entries()) if (P.vuela(q, i)) L.push({ t: q.hora, pax: 0 }, { t: q.hora + P.ESCALA, pax: D.MODELOS[q.modelo].plazas * (q.oc || .82) });
    let pico = { pax: 0, uso: 0, cap: capacidad(s, 480).cap }, cola = 0, peor = { min: 0 }, n = 0;
    dias.forEach((L, dia) => { L.sort((a, b) => a.t - b.t); let fin = 0; L.forEach((e, i) => { n++; let p = 0; for (let j = i; j >= 0 && e.t - L[j].t < 60; j--) p += L[j].pax; const k = capacidad(s, Math.max(240, e.t - 60)), uso = k.cap ? p / k.cap : p ? 9 : 0; if (uso > pico.uso) pico = { pax: p, uso, dia, t: e.t, cap: k.cap, freno: k.freno }; const w = Math.max(0, fin - e.t); cola += w; if (w > peor.min) peor = { min: w, dia, t: e.t }; fin = Math.max(fin, e.t) + (s.apt.p2 ? c.ocup / 2 : c.ocup); }); });
    return { pico, cola, peor, movimientos: n };
  }
  // Empezando con el aeropuerto, cada avión que añades a la flota pide una entrada mayor
  const entrada = (m, s) => Math.round((D.MODELOS[m].entrada || D.MODELOS[m].alquiler * 4) * (D.tierra ? CNC.PAGO + CNC.SUBE * Math.min(8, s ? s.aviones.length : 0) : 1));
  // Dinero que quedaría tras alquilarlo si no llega a cubrir cuatro semanas de alquileres y estructura; si llega, null
  const justo = (s, m, coste) => { const q = s.caja - (coste == null ? entrada(m, s) : coste); return q < 4 * (alquilerSemanal(s) + D.MODELOS[m].alquiler + estructura(s)) ? q : null; };
  function alquilar(s, m) {
    if (s.aviones.length >= MAX_AVIONES) return mal('Has llegado al máximo de treinta aviones.');
    if (D.MODELOS[m].pista > D.BASE.pista) return mal(`Necesita una pista de ${D.MODELOS[m].pista.toLocaleString('es-ES', { useGrouping: 'always' })} metros.`);
    if (!cabe(s, m)) return mal(TAM(m) === 3 ? 'No queda un puesto de largo radio libre en el aeropuerto. Construye uno primero.' : TAM(m) === 2 ? 'No queda un puesto grande libre en el aeropuerto. Construye uno primero.' : 'No quedan puestos libres en el aeropuerto. Construye uno primero.');
    const c = entrada(m, s); if (s.caja < c) return mal('No tienes dinero para el pago inicial.');
    inversionBN(s,'Entrada · '+D.MODELOS[m].nombre,c);s.caja -= c; s.semana.inv += c; const a = alta(s, m, 5 * DIA); aviso(s, `${a.nombre} (${D.MODELOS[m].nombre}) llegará en cinco días.`); return bien({ avion: a });
  }
  function devolver(s, id) {
    const a = avion(s, id); if (!a) return mal('Avión no encontrado.'); if (a.rel || s.aviones.some(b => b.rel && b.rel.id === id)) return mal('Ese avión está pendiente de un cambio. Anúlalo antes en Flota.'); if (enVuelo(a)) return mal(`Espera a que el avión vuelva a ${D.BASE.nombre}.`);
    if (a.propio != null) { const v = valorAvion(s, a); s.caja += v; s.semana.inv -= v; remata(s, a); s.aviones = s.aviones.filter(x => x !== a); return bien(); }
    const c = D.MODELOS[a.modelo].alquiler * 2; if (s.caja < c) return mal('No puedes pagar la penalización.');
    inversionBN(s,'Devolución · '+D.MODELOS[a.modelo].nombre,c);s.caja -= c; s.semana.inv += c; remata(s, a); s.aviones = s.aviones.filter(x => x !== a); return bien();
  }
  // Un avión de largo radio puede estar siempre fuera a medianoche: al devolverlo se cobra su viaje de vuelta y no hace falta esperar
  const enVuelo = a => !!a.vuelo && !largo(a.modelo, a.vuelo.dest);
  function remata(s, a) { const f = a.vuelo; if (f && ['rodOut', 'ida', 'escala'].includes(f.fase)) { const q = reservas(s, a, f, true); cobrar(s, a, f, Math.min(C5.plazas(a), q), q, 0, null); } }
  // Comprar un avión alquilado. Pierde valor con los años
  const valorAvion = (s, a) => Math.round(D.MODELOS[a.modelo].precio * Math.max(.3, .88 - .08 * (s.t - a.propio) / (52 * SEM)) / 1000) * 1000;
  function comprar(s, id) {
    const a = avion(s, id); if (!a) return mal('Avión no encontrado.'); if (a.propio != null) return mal('Este avión ya es tuyo.'); if (s.t < a.entrega) return mal('Espera a que llegue.');
    const c = D.MODELOS[a.modelo].precio; if (s.caja < c) return mal(SIN); paga(s, c,'Compra · '+D.MODELOS[a.modelo].nombre); a.propio = s.t; return bien();
  }
  // Alargar la pista, si la base lo permite
  function ampliacion(s) { const A = s.apt, n = A.pistaN || 0, B = D.base(s.base), q = B.libre ? B.ampliar.find(x => x.hasta > D.BASE.pista) : B.ampliar[n], z = q && B.libre ? { m: q.hasta - D.BASE.pista, coste: q.coste } : q; return z ? { m: z.m, coste: z.coste, dias: 28, final: D.BASE.pista + z.m, obra: A.obraPista || null } : null; }
  function alargar(s) { const z = ampliacion(s); if (!z) return mal('La pista ya no se puede alargar más.'); if (z.obra) return mal('La obra ya está en marcha.'); if (s.caja < z.coste) return mal(SIN); paga(s, z.coste,'Ampliación de pista'); s.apt.obraPista = { listo: s.t + z.dias * DIA, m: z.m }; return bien(); }
  function pedir(s) { if (s.prestamo + CUOTA > MAX_PRESTAMO) return mal('Has llegado al límite de crédito.'); s.prestamo += CUOTA; s.caja += CUOTA; return bien(); }
  function pagar(s) { const c = Math.min(CUOTA, s.prestamo); if (!c) return mal('No debes nada.'); if (s.caja < c) return mal('No tienes dinero suficiente.'); s.prestamo -= c; s.caja -= c; return bien(); }

  // ---------- Operación ----------
  const riesgo = (s, a) => { const E = C5.efectos(s, a.id); return .13 * apt(s).averias * L7.k(s).averias * (1 - .25 * E.puntual - .15 * E.exp); };
  const retraso = (s, a, v) => {
    const extraer=s[P.ensayo]?s[P.ensayo]('demora/'+v.pid+'/'+(v.dep??v.dep0)+'/'+!!v.fase):()=>azar(s);
    return extraer() < riesgo(s, a) + .45 * Math.max(X.temporal(s), VID.niebla(s), P.helada(s)) * (apt(s).ils ? .5 : 1) ? 10 + Math.floor(extraer() ** 2 * 75) : 0; };
  // Reservas de un trayecto: viajeros que querrían volar
  function reservas(s, a, x, vuelta) {
    const vs = vuelosRuta(s, x.dest); let i = vs.findIndex(q => q.id === x.pid);
    if (i < 0) { vs.push({ dia: x.dia, dep: x.hora, modelo: a.modelo, cab: a.cab, avion: a.id, id: x.pid }); i = vs.length - 1; }
    const q = demanda(s, x.dest, vs, s.rutas[x.dest] ? null : { precio: x.precio, mat: 1 })[i];
    const muestreo=s[P.ensayo];
    const factor=muestreo?muestreo('reservas/'+x.pid+'/'+(x.dep??x.dep0)+'/'+vuelta)():azar(s);
    return Math.round((vuelta ? q.vuelta : q.ida) * (.82 + factor * .36));
  }
  // Los vuelos que salieron ayer y ya vienen de vuelta suman ahora a quienes enlazan hoy, en los asientos que les quedan
  function deAyer(s) {
    for (const a of s.aviones) { const f = a.vuelo; if (!f || f.fase !== 'vuelta' || f.cx && f.cx.length) continue; let hueco = C5.plazas(a) - f.pax; const L = []; for (const x of C5.lista(s, f.pid, 'a')) { const n = C5.vigente(s, x) ? Math.min(x.n, hueco) : 0; if (n > 0) { L.push(Object.assign({}, x, { n })); hueco -= n; } } const n = C5.cuenta(L); if (!n) continue;
      const w = s.semana, r = regRuta(s, f.dest), c0 = costeVuelo(s, a.modelo, f.dest, f.pax), c1 = costeVuelo(s, a.modelo, f.dest, f.pax + n), ing = n * (f.precio * (1 - s.cia.desc) + EXTRA + L7.k(s).extra), g = c1.total - c0.total; f.cx = L; f.pax += n;
      s.caja += ing - g; w.ing += ing; w.conIng += ing; for (const k of ['comb', 'trip', 'mant', 'tasas', 'serv']) w[k] += c1[k] - c0[k]; w.pax += n; r.pax += n; r.con += n; r.ing += ing; r.gasto += g; }
  }
  function cobrar(s, a, f, pax, quiere, con, Q) { // Q: asientos de un socio de código compartido
    const d = f.dest, pl = C5.plazas(a), c = costeVuelo(s, a.modelo, d, pax), w = s.semana, r = regRuta(s, d), dx = D.DESTINOS[d] ? C5.rinde(a, d) : 1, K = L7.k(s), ex = EXTRA + K.extra, ingC = con * (f.precio * (1 - s.cia.desc) + ex), qn = Q ? Math.min(Q.n, pax - con) : 0, ingQ = Q ? (Q.fijo ? Q.ing : Q.n ? Q.ing * qn / Q.n : 0) + qn * ex : 0, ing = (pax - con - qn) * (f.precio * dx * (1 + K.yield * pax / pl) + ex) + ingC + ingQ, comb0 = c.comb, trip0 = c.trip;
    c.comb *= 1 - .03 * C5.efectos(s, a.id).sobria; c.trip *= 1 - C5.cubre(s, a, bloque(a.modelo, d) / 60); c.total += c.comb - comb0 + c.trip - trip0; w.conIng += ingC; r.con += con; if (Q) { w.cod += qn; w.codIng += ingQ; const z = w.soc[Q.id] || (w.soc[Q.id] = { n: 0, ing: 0 }); z.n += qn; z.ing += ingQ; }
    s.caja += ing - c.total; w.ing += ing; for (const k of ['comb', 'trip', 'mant', 'tasas', 'serv']) w[k] += c[k];
    if (w.mal && MAL.activo(s)) w.mal.ing += pax * MAL.porViajero(s);
    w.vuelos++; w.pax += pax; r.vuelos++; r.pax += pax; r.plazas += pl; r.ing += ing; r.gasto += c.total; r.perdidos += Math.max(0, quiere - pl);
    const u = w.av[a.id] || (w.av[a.id] = {}); u[d] = (u[d] || 0) + bloque(a.modelo, d); f.pax = pax;
  }
  // Abre los vuelos del día dos horas antes y los ajusta si cambia el horario
  // Avión de reserva en casa y listo para hacer el vuelo de otro
  function suplente(s, a, dest, pax) { return s.aviones.find(b => b !== a && b.reserva && !b.plan.length && b.entrega <= s.t && !b.vuelo && !b.rel && b.puesto && !(b.parado > s.t) && (!b.serv || b.serv.t1 && b.serv.t1 <= s.t + 10) && puede(b.modelo, dest) && C5.plazas(b) >= pax && !s.apt.vuelos.some(v => v.av === b.id)); }
  // Si un avión no va a llegar a tiempo, su vuelo pasa al de reserva
  function cubre(s) {
    if (!s.aviones.some(a => a.reserva)) return; for (const v of s.apt.vuelos) {
      if (!v.av || v.due || v.emb || s.t < v.dep - 45) continue; const a = avion(s, v.av); if (!a) continue; const g = giroBase(a.modelo, s), listo = a.vuelo ? regreso(s, a) + 5 + g : a.serv ? a.serv.t1 || s.t + g : 0; if (listo - v.dep <= PUN.CUBRE) continue;
      const b = suplente(s, a, v.dest, v.pax); if (!b) continue; v.due = a.id; v.av = b.id; v.av1 = 0; s.semana.cub = (s.semana.cub || 0) + 1; aviso(s, `${b.nombre} sale de la reserva y cubre el vuelo a ${D.DESTINOS[v.dest].nombre}, porque ${a.nombre} viene con retraso.`, 'bien');
    }
  }
  function abrirVuelos(s) {
    const A = s.apt, hoy = Math.floor(s.t / DIA), dia = hoy % 7, min = s.t % DIA; if (min >= 200 && s.cia.con.hoy !== hoy) { C5.abrirDia(s, () => azar(s)); deAyer(s); }
    for (const v of A.vuelos.slice()) {
      if (!v.av) continue; const a = avion(s, v.av), dueno = v.due ? avion(s, v.due) : a, p = a && dueno && dueno.plan.find(q => q.id === v.pid);
      if (!p || p.dia !== v.dia || v.hoy !== hoy) { P.anularVuelo(s, v); continue; } v.hora = p.dep; v.dep = hoy * DIA + p.dep; const no = X.cancela(s, a, v.dep); if (no != null) { P.anularVuelo(s, v); anular(s, p, v.dest, hoy, no); continue; }
      const lejos = largo(a.modelo, v.dest); if (s.t >= v.dep && (lejos ? min > CIERRA : min + vueltaAcasa(a.modelo, v.dest) > CIERRA + 45)) {
        p.ult = hoy; P.apunta(s, p.id, { can: 'Cancelado' }); P.anularVuelo(s, v); s.semana.canc++; regRuta(s, v.dest).canc++; s.rep = Math.max(5, s.rep - .8); s.caja -= 1500; s.semana.tasas += 1500; regRuta(s, v.dest).gasto += 1500;
        aviso(s, `Vuelo a ${D.DESTINOS[v.dest].nombre} cancelado: el retraso acumulado no permitía ${lejos ? 'salir' : 'volver'} antes del cierre.`, 'mal');
      }
    }
    // Con el relevo ya aquí, un avión de vuelos largos no abre más: puede no tener nunca una noche libre
    const cede = a => s.aviones.some(b => b.rel && b.rel.id === a.id && b.entrega <= s.t) && a.plan.some(p => largo(a.modelo, p.dest));
    for (const a of s.aviones) for (const p of a.plan) {
      if (p.dia !== dia || p.ult === hoy || min < p.dep - (C5.lista(s, p.id, 'b').length ? AL.MAX : 120) || a.entrega > hoy * DIA + p.dep || A.vuelos.some(v => v.pid === p.id) || cede(a)) continue; let b = a, no = X.cancela(s, a, hoy * DIA + p.dep); if (no != null && a.parado > hoy * DIA + p.dep) { const c = suplente(s, a, p.dest, C5.plazas(a) * .8); if (c && X.cancela(s, c, hoy * DIA + p.dep) == null) { b = c; no = null; } } if (no != null) { anular(s, p, p.dest, hoy, no); continue; }
      const x = { av: b.id, pid: p.id, dest: p.dest, dia, hoy, hora: p.dep, dep: hoy * DIA + p.dep, precio: s.rutas[p.dest].precio }; x.q = reservas(s, a, x, false); if (b !== a) { x.due = a.id; x.av1 = 0; s.semana.cub = (s.semana.cub || 0) + 1; aviso(s, `${b.nombre} sale de la reserva y cubre el vuelo a ${D.DESTINOS[p.dest].nombre}, porque ${a.nombre} está averiado.`, 'bien'); } const pl = C5.plazas(b), Q = S9.asientos(s, p.id, p.dest, pl, 'o'), qs = Q ? Q.sitio : 0; x.pax = Math.min(Math.max(0, pl - qs - Math.min(pl, C5.cuenta(C5.lista(s, p.id, 'b')))), x.q) + (Q ? Q.n : 0); if (Q) { x.q += Q.n; x.soc = Q; } const vu = P.crearVuelo(s, () => azar(s), x); if (!b.puesto) P.anuncia(s, vu, b.modelo);
    }
  }
  const usarPista = (s, ajeno, sale) => { O6.movimiento(s, ajeno); const C = apt(s); s.apt[s.apt.p2 && !sale ? 'pista2' : 'pista'] = s.t + (sale ? C.ocD : C.ocA) + (s.apt.obraPista ? 1 : 0) + Math.round((C.ils ? 2 : 4) * Math.max(X.temporal(s), VID.niebla(s), P.helada(s))); };
  // Cancelación por avería o temporal: el viajero recibe un cambio de billete
  function anular(s, p, d, hoy, rep) { p.ult = hoy; P.apunta(s, p.id, { can: 'Cancelado' }); const r = regRuta(s, d); s.semana.canc++; r.canc++; s.caja -= 900; s.semana.tasas += 900; r.gasto += 900; s.rep = Math.max(5, s.rep - rep); }
  // Busca puesto; si hace falta uno grande, remolca un avión pequeño a otro sitio
  // Con el embarque separado, el avión va a la parte de su próximo vuelo
  function prox(s, a) { if (!apt(s).intl.size || !a.plan.length) return undefined; const q = p => ((p.dia * DIA + p.dep - s.t) % SEMANA + SEMANA) % SEMANA; return { dest: a.plan.reduce((x, y) => q(y) < q(x) ? y : x).dest }; }
  function buscarPuesto(s, a) {
    const v0 = s.apt.vuelos.filter(v => v.av === a.id && v.anun).sort((x, y) => x.dep - y.dep)[0], va = v0 || prox(s, a), p = P.elegirPuesto(s, a.modelo, s.apt.vuelos.some(v => v.anun) ? P.anunciados(s, v0 ? v0.id : -1) : null, va); const k = TAM(a.modelo); if (p || k < 2) return p;
    const G = apt(s).puestos.filter(q => q.tam >= k), L = P.libres(s).filter(q => q.tam < k).sort((x, y) => y.tam - x.tam), libre = L[0], b = libre && s.aviones.find(x => x !== a && x.puesto && TAM(x.modelo) <= libre.tam && !x.vuelo && !(x.serv && x.libre > s.t) && G.some(q => q.id === x.puesto) && !s.apt.vuelos.some(v => v.av === x.id && v.abierto));
    if (!b) return null; const q = G.find(z => z.id === b.puesto); b.puesto = libre.id;
    s.semana.remolquesBN=(s.semana.remolquesBN||0)+1;
    return q;
  }
  // Prepara el avión en base. Si llega tarde para su próximo vuelo, se corre más
  function sirve(s, a) {
    const g = giroBase(a.modelo, s), h = Math.floor(s.t / DIA), p = a.plan.filter(q => q.dia === h % 7 && q.ult !== h && !s.apt.vuelos.some(v => v.pid === q.id && v.due)).sort((x, y) => x.dep - y.dep)[0], c = p ? PU.acorta(g, s.t + g - h * DIA - p.dep, s.refuerzo) : { n: 0, pago: 0 };
    P.servir(s, a, g - c.n); if (a.serv.t1 && c.pago) s.semana.refu = (s.semana.refu || 0) + 1;
  }
  function moverAvion(s, a) {
    const f = a.vuelo, M = D.MODELOS[a.modelo], A = s.apt, C = apt(s), w = s.semana, az = () => azar(s);
    if (f) {
      if (s.t < f.t1) return; const b = bloque(a.modelo, f.dest) - 5, pasa = (fase, dur) => { f.fase = fase; f.t0 = s.t; f.t1 = s.t + dur; };
      if (f.fase === 'rodOut') {
        if (A.pista > s.t) { f.pis++; w.cola++; w.est.espH[Math.floor(s.t % DIA / 60)]++; return; } usarPista(s, 0, 1); P.despega(s, a.modelo); f.tarde = s.t - f.dep0 - f.tx > 15; if (f.tarde) { w.tarde++; regRuta(s, f.dest).tarde++; const c = w.causas; c.averia += f.av1; c.arrastre += f.arr; c.rampa += f.ram; c.terminal += f.ter; c.pista += f.pis; } registrarSalida(s,a,f); P.apunta(s, f.pid, { sal: s.t, pu: f.de }); pasa('ida', b);
      }
      else if (f.fase === 'ida') { f.av2 = retraso(s, a, f); let q = M.giro + f.av2; q -= PU.acorta(M.giro, s.t + q - f.prevV, false).n; pasa('escala', q + aguarda(a, f, s.t + q + b)); }
      else if (f.fase === 'escala') { const q = reservas(s, a, f, true), pl = C5.plazas(a); f.cx = C5.lista(s, f.pid, 'a').filter(x => C5.vigente(s, x)); const Q = f.sv !== undefined ? f.sv : S9.asientos(s, f.pid, f.dest, pl, 'v'), qs = Q ? Q.sitio : 0, qn = Q ? Q.n : 0; let c = C5.cuenta(f.cx); if (c > pl - qs) { f.cx = []; c = 0; } cobrar(s, a, f, Math.min(pl - qs - c, q) + c + qn, q + c + qn, c, Q); f.tarde = s.t - f.prevV > 15; if (f.tarde) { w.tarde++; regRuta(s, f.dest).tarde++; w.causas.averia += f.av2; w.causas.arrastre += Math.max(0, s.t - f.prevV - f.av2); } pasa('vuelta', b); }
      else if (f.fase === 'vuelta' || f.fase === 'circuito') {
        if (REF.cerrado(s)) { a.vuelo = null; a.serv = null; a.puesto = 0; a.libre = s.t; return; } // aterriza en otro aeropuerto
        if (f.fase === 'vuelta') pasa('circuito', 0); if ((A.p2 ? A.pista2 || 0 : A.pista) > s.t) { w.cola++; w.est.espH[Math.floor(s.t % DIA / 60)]++; return; }
        const p = buscarPuesto(s, a); if (!p) { w.causas.puesto++;
          if(!f.sinPuestoBN){f.sinPuestoBN=true; w.sinPuestoBN=(w.sinPuestoBN||0)+1}
          return; } usarPista(s); P.apunta(s, f.pid, { lle: s.t, pl: p.id }); a.puesto = p.id; w.est.puN[p.id] = (w.est.puN[p.id] || 0) + 1; pasa('rodIn', p.tx);
      }
      else if (f.fase === 'rodIn') { const L = f.cx || [], cx = C5.enlaza(s, L); P.llegan(s, az, f.pax - C5.cuenta(L), a.puesto, cx, f.dest); a.vuelo = null; a.serv = {}; a.libre = P.NUNCA; }
      return;
    }
    if (s.t < a.entrega || REF.cerrado(s)) return; if (a.rel && !M_.cam.releva(s, a)) return;
    if (!a.puesto) { const p = buscarPuesto(s, a); if (!p) return; a.puesto = p.id; }
    if (a.serv && !a.serv.t1) sirve(s, a);
    let v = null; for (const x of A.vuelos) if (x.av === a.id && (!v || x.dep < v.dep)) v = x;
    if (!v) return; const p = C.puestos.find(q => q.id === a.puesto); if (!p) return; v.puesto = p.id; v.puerta = p.puerta; delete v.anun;
    if (!v.abierto && s.t >= v.dep - (M.tam === 3 ? 60 : 35) && P.medio(s, a)) v.abierto = 1;
    if (s.t < v.dep || s.t < a.libre) return; if (v.av1 == null) v.av1 = retraso(s, a, v);
    const listo = Math.max(v.dep + v.av1, a.serv && a.serv.t1 || 0); if (s.t < listo || !(P.completo(v) && s.t >= (v.ult || 0)) && s.t < listo + 14) return;
    const esp = a.serv && a.serv.esp || 0, tarde = Math.max(0, (a.serv && a.serv.t1 || 0) - v.dep), pl = ((v.due ? avion(s, v.due) : a) || a).plan.find(q => q.id === v.pid); if (pl) pl.ult = v.hoy;
    a.vuelo = { fase: 'rodOut', t0: s.t, t1: s.t + p.tx, tx: p.tx, de: p.id, av1: v.av1, ram: Math.min(esp, tarde), arr: Math.max(0, tarde - esp), ter: s.t - listo, pis: 0, dest: v.dest, pid: v.pid, dia: v.dia, hora: v.hora, dep0: v.dep, prevV: v.dep + b0(a, v) + M.giro + noche(a.modelo, v.dest, v.hora), precio: v.precio, pax: 0 }; if (largo(a.modelo, v.dest)) a.vuelo.sv = S9.asientos(s, v.pid, v.dest, C5.plazas(a), 'v'); // la vuelta puede salir ya otro día
    { const T = s.semana.embT || (s.semana.embT = {}), h = Math.floor((v.dep % DIA) / 60), q = T[h] || (T[h] = [0, 0]); q[0]++; q[1] += Math.max(0, s.t - Math.max(listo, v.dep)); } // esperas de embarque por hora
    cobrar(s, a, a.vuelo, v.emb, v.q, v.embC || 0, v.soc); w.est.sal += v.emb; w.noEmb += P.cerrarVuelo(s, v); P.corriente(s, a.puesto, a.modelo); a.puesto = 0; a.serv = null; a.libre = s.t;
  }
  // ---------- Panel de salidas y llegadas ----------
  // A qué hora volverá un avión que está fuera
  // Espera en destino para no aterrizar de noche
  function aguarda(a, f, t) { if (!largo(a.modelo, f.dest)) return 0; const h = t % DIA; return h < ABRE ? ABRE - h : h > CIERRA && noche(a.modelo, f.dest, f.hora) ? DIA - h + ABRE : 0; }
  function regreso(s, a) { const f = a.vuelo; if (!f) return 0; const x = regreso0(s, a); return f.fase === 'rodOut' || f.fase === 'ida' ? x + aguarda(a, f, x) : x; }
  function regreso0(s, a) { const f = a.vuelo; const b = bloque(a.modelo, f.dest) - 5, g = D.MODELOS[a.modelo].giro, r = Math.max(0, f.t1 - s.t) + s.t; return f.fase === 'rodOut' ? r + 2 * b + g : f.fase === 'ida' ? r + g + b : f.fase === 'escala' ? r + b : f.fase === 'vuelta' ? r : s.t; }
  const siglas = n => { const L = n.toUpperCase().normalize('NFD').replace(/[^A-Z ]/g, '').split(' ').filter(x => x && !/^(DEL?|LAS?|LOS|EL|Y)$/.test(x)); return (L.length > 1 ? L[0][0] + L[1][0] : (L[0] || 'BN').slice(0, 2)).padEnd(2, 'X'); };
  // Todos los vuelos de hoy en el aeropuerto, propios y ajenos. De noche, tras el cierre, los de mañana
  function panelVuelos(s) {
    const manana = s.t % DIA > CIERRA + 60 && !s.aviones.some(a => a.vuelo && regreso(s, a) < Math.ceil(s.t / DIA) * DIA) ? 1 : 0, hoy = Math.floor(s.t / DIA) + manana, dia = hoy % 7, t0 = hoy * DIA, A = s.apt, C = apt(s), reg = s.panel && s.panel.hoy === hoy ? s.panel.r : {}, salidas = [], llegadas = [];
    const nP = new Map(C.puestos.map((p, i) => [p.id, i + 1])), nG = new Map(C.L('puerta').map((m, i) => [m.id, i + 1])), puerta = id => { const p = C.puestos.find(q => q.id === id); return p && nG.get(p.puerta) || ''; };
    const tarde = (est, prog) => est - prog > 10 ? { texto: 'Retrasado', hora: est, tono: 'mal' } : null, E = (texto, tono = '', h) => ({ texto, tono, hora: h });
    for (const a0 of s.aviones) {
      for (const p of a0.plan) {
        // El avión que hace este vuelo: el suyo o el de reserva
        const vp = A.vuelos.find(q => q.pid === p.id), a = s.aviones.find(z => z.vuelo && z.vuelo.pid === p.id && z !== a0) || vp && vp.due && avion(s, vp.av) || a0, f = a.vuelo, vuelve = f ? regreso(s, a) + 5 + giroBase(a.modelo, s) : 0;
        const lle0 = llega(a.modelo, p.dest, p.dep), mas = Math.floor(lle0 / DIA);
        // Salió otro día y vuelve hoy
        if (mas && (p.dia + mas) % 7 === dia) { const mio = f && f.pid === p.id && f.dep0 < t0, r = reg[p.id] || {}, prog = t0 + lle0 % DIA; if (mio || r.lle) { const lle = mio ? regreso(s, a) : prog; llegadas.push({ clave: String(p.id), cod: siglas(s.nombre) + ' ' + (100 + p.id % 900), cia: s.nombre, propio: true, dest: p.dest, ciudad: D.DESTINOS[p.dest].nombre, modelo: a.modelo, avion: a.nombre, t: prog, puerta: r.pl ? nP.get(r.pl) || '' : '', estado: r.lle ? E('Ha aterrizado', 'hecho', r.lle) : f.fase === 'circuito' ? E('Esperando pista', 'ojo') : tarde(lle, prog) || (f.fase === 'vuelta' ? E('En vuelo', 'bien') : E('A su hora')), fin: r.lle || 0 }); } }
        if (p.dia !== dia) continue; const r = reg[p.id] || {}, dep = t0 + p.dep, prog = t0 + lle0, mio = f && f.pid === p.id && f.dia === dia, v = A.vuelos.find(q => q.pid === p.id && q.hoy === hoy);
        if (a.entrega > dep || (!manana && !mio && !v && !r.sal && !r.can && p.ult === hoy)) continue;
        const base = { clave: String(p.id), cod: siglas(s.nombre) + ' ' + (100 + p.id % 900), cia: s.nombre, propio: true, dest: p.dest, ciudad: D.DESTINOS[p.dest].nombre, modelo: a.modelo, avion: a.nombre }, no = r.can || (!r.sal && !mio && X.cancela(s, a, dep) != null ? 'Cancelado' : ''), sale = Math.max(dep, !mio && !r.sal ? vuelve : 0, !r.sal && !mio ? Math.min(s.t, dep + 600) : 0);
        const es = no ? E(no, 'mal') : r.sal ? E('Ha salido', 'hecho', r.sal) : mio ? (f.fase === 'rodOut' ? E('En pista', 'bien') : E('Ha salido', 'hecho')) : v && v.abierto ? (s.t >= dep - 8 ? E('Última llamada', 'ojo') : E('Embarcando', 'bien')) : tarde(sale, dep) || (v && s.t >= dep - 120 ? E('Facturación') : E('A su hora'));
        salidas.push(Object.assign({}, base, { t: dep, puerta: r.pu ? puerta(r.pu) : v && v.puerta ? nG.get(v.puerta) || '' : '', estado: es, fin: r.sal || (no ? dep : 0) }));
        if (mas) continue; const lle = mio ? regreso(s, a) : r.sal ? prog : prog + sale - dep;
        const el = r.lle ? E('Ha aterrizado', 'hecho', r.lle) : no ? E(no, 'mal') : mio && f.fase === 'circuito' ? E('Esperando pista', 'ojo') : tarde(lle, prog) || (mio && f.fase === 'vuelta' ? E('En vuelo', 'bien') : E('A su hora'));
        llegadas.push(Object.assign({}, base, { t: prog, puerta: r.pl ? nP.get(r.pl) || '' : '', estado: el, fin: r.lle || (no ? prog : 0) }));
      }
    }
    for (const c of A.contratos) {
      if (c.desde > t0 + c.hora || !P.vuela(c, hoy)) continue; const k = 'c' + c.id, r = reg[k] || {}, x = !manana && A.visitas.find(q => q.c === c.id), v = x && A.vuelos.find(q => q.id === x.v), lle = t0 + c.hora, dep = lle + P.ESCALA; if (!x && !r.lle && !r.can && s.t > lle) continue;
      const base = { clave: k, cod: siglas(c.aer) + ' ' + (100 + c.id % 900), cia: c.aer, rival: c.rival, propio: false, dest: null, ciudad: c.ciudad, modelo: c.modelo }, est = x && x.fase === 'aire' ? Math.max(x.t1, s.t) : lle;
      llegadas.push(Object.assign({}, base, { t: lle, puerta: r.pu ? nP.get(r.pu) || '' : '', estado: r.can ? E(r.can, 'mal') : r.lle ? E('Ha aterrizado', 'hecho', r.lle) : x && x.esp ? E((A.p2 ? A.pista2 || 0 : A.pista) > s.t ? 'Esperando pista' : 'Esperando puesto', 'ojo') : tarde(est, lle) || (x ? E('En vuelo', 'bien') : E('A su hora')), fin: r.lle || (r.can ? lle : 0) }));
      const sale = Math.max(dep, r.lle ? s.t : est + 40); salidas.push(Object.assign({}, base, { t: dep, puerta: r.pu ? puerta(r.pu) : '', estado: r.can ? E('Cancelado', 'mal') : r.sal ? E('Ha salido', 'hecho', r.sal) : x && x.fase === 'rodOut' ? E('En pista', 'bien') : v && v.abierto ? (s.t >= dep - 8 ? E('Última llamada', 'ojo') : E('Embarcando', 'bien')) : tarde(sale, dep) || E(x && x.fase === 'puesto' ? 'Facturación' : 'A su hora'), fin: r.sal || (r.can ? dep : 0) }));
    }
    const orden = (a, b) => a.t - b.t || (a.clave < b.clave ? -1 : 1); return { manana: !!manana, salidas: salidas.sort(orden), llegadas: llegadas.sort(orden) };
  }
  // Aviones en el aire de otras compañías con contrato: de dónde vienen, adónde van y por dónde andan
  function ajenos(s, t) {
    const L = [], dia = Math.floor(s.t / DIA) * DIA, reg = s.panel && s.panel.hoy * DIA === dia ? s.panel.r : {};
    for (const c of s.apt.contratos) {
      const o = D.lugar(c.ciudad); if (!o) continue; const b = 20 + D.km(D.BASE, o) / D.MODELOS[c.modelo].vel * 60, x = s.apt.visitas.find(q => q.c === c.id), r = reg['c' + c.id] || {}, cod = siglas(c.aer) + ' ' + (100 + c.id % 900), pon = (ida, k) => k > 0 && k < 1 && L.push({ clave: 'c' + c.id, cod, aer: c.aer, rival: c.rival, lugar: o, ida, k });
      for (const d of [-1, 0, 1]) {
        if (!P.vuela(c, dia / DIA + d + 7)) continue; const lle = d ? dia + d * DIA + c.hora : x && x.fase === 'aire' ? Math.max(x.t1, t + .5) : r.lle || dia + c.hora, sal = d ? dia + d * DIA + c.hora + P.ESCALA : r.sal || (x || r.lle ? 0 : dia + c.hora + P.ESCALA);
        if (lle >= c.desde && !(d === 0 && (r.lle || r.can))) pon(false, 1 - (lle - t) / b); if (sal && sal >= c.desde && t >= sal && !(d === 0 && r.can) && (d || r.sal)) pon(true, (t - sal) / b);
      }
    } return L;
  }
  const b0 = (a, v) => bloque(a.modelo, v.dest);
  // Lo que gana o pierde el aeropuerto por sí mismo
  const netoApt = w => (w.com || 0) + (w.coches || 0) + (w.contr || 0) - (w.apt || 0) - (w.suel || 0);
  // La región apoya a los aeropuertos pequeños el primer año: completa seis meses y la mitad otros seis
  const salida = s => D.base(s.salida || s.base || 'SDR'); // los objetivos y las ayudas son los del tamaño con el que se empezó
  const ayuda = s => { if (s.eco) { PAR.cobra(s, s.semana); return CON.cobraSubs(s) + CAT.semana(s); } const n = salida(s).ayuda || 0, sem = Math.round(s.t / SEM); return sem <= 26 ? n : sem <= 52 ? n / 2 : 0; };
  // Objetivo de la etapa actual, con su estado en palabras
  function objetivo(s) {
    if (DS.activo(s)) return null; // durante un desafío mandan sus metas
    if (CON.tierra(s)) return CON.meta(s);
    const B = salida(s), F = B.fuera || 'fuera de Europa', G = B.metas, w = s.historial[s.historial.length - 1], n = Object.keys(s.rutas).length, e = x => Math.round(x).toLocaleString('es-ES', { useGrouping: 'always' }) + ' €', p = x => Math.round(x * 100) + ' %', gana = !!w && w.result > 0;
    if (s.etapa === 1) return { texto: 'Tres rutas con beneficio tras alquiler y al menos 4 trayectos cada una, durante 4 semanas seguidas', estado: w ? `La última semana tuviste ${w.rentables}. Cuenta el alquiler del avión.` : 'Se comprueba cada domingo a medianoche.', cumple: !!w && w.rentables >= 3 };
    if (s.etapa===2&&s.base==='LEN'&&s.regionalBN){
      const activas=w?Object.values(w.rutas).filter(r=>r.vuelos>=4).length:0;
      return {texto:'Conectividad regional · 4 destinos con 4 trayectos cada uno, 80 % de puntualidad y beneficio sin ayuda durante 4 semanas',estado:activas+' destinos activos.',cumple:!!w&&activas>=4&&w.punt>=.8&&w.result>w.ayuda};
    }
    if (s.etapa === 2) { const a = s.aviones.filter(x => x.entrega <= s.t).length; return { texto: `${G.av} aviones, 75 % de puntualidad y beneficios durante cuatro semanas seguidas`, estado: w && w.punt != null ? `Última puntualidad: ${p(w.punt)}. Aviones en servicio: ${a}.` : '', cumple: gana && a >= G.av && w.punt >= .75 }; }
    if (s.etapa === 3) return { texto: `${G.r3} rutas abiertas, un aeropuerto que gane dinero, satisfacción de 65 y beneficios durante cuatro semanas seguidas`, estado: `Rutas: ${n}. Aeropuerto: ${w && w.netoApt != null ? e(w.netoApt) : '–'}. Satisfacción: ${Math.round(s.sat)}.`, cumple: gana && n >= G.r3 && w.netoApt > 0 && s.sat >= 65 };
    if (s.etapa === 4) return { texto: `${G.r4} rutas abiertas, el ${p(B.cuota)} de los viajeros de ${D.BASE.nombre} en ellas, reputación de 60 y beneficios durante cuatro semanas seguidas`, estado: `Rutas: ${n}. Viajeros: ${p(X.cuota(s))}. Reputación: ${Math.round(s.rep)}.`, cumple: gana && n >= G.r4 && w.cuota >= B.cuota && s.rep >= 60 };
    if (s.etapa === 5) { const H = s.historial.slice(-52), b = H.reduce((x, h) => x + h.result, 0), l = Object.keys(s.rutas).filter(d => D.DESTINOS[d].zona === 'lej' && w && w.rutas[d] && w.rutas[d].vuelos).length; return { texto: `${G.r5} rutas abiertas, una con vuelos ${F}, y ${e(G.ben)} de beneficio en un año, durante cuatro semanas seguidas`, estado: `Rutas: ${n}. Con vuelos ${F}: ${l}. Beneficio de las últimas ${H.length} semanas: ${e(b)}.`, cumple: n >= G.r5 && l > 0 && H.length >= 52 && b >= G.ben }; }
    return null;
  }
  // Crecer en el juego libre: más viajeros y mejor pista convierten el aeropuerto en uno del tamaño siguiente
  function tamano(s) {
    const B = D.base(s.base || 'SDR'); if (!B.libre) return null; const T = D.LIBRE.TAMANOS, u = D.LIBRE.SUBE[B.tam], w = s.historial[s.historial.length - 1], o = { tam: B.tam, nombre: T[B.tam].nombre, total: B.total, sig: null }; if (!u) return o;
    const id = B.cod + '-' + u.a + (B.venta ? 'v' : ''), N = D.base(id); return Object.assign(o, { sig: { id, nombre: T[u.a].nombre, total: N.total, pista: N.pista, pax: u.pax, tienes: w ? w.pax : 0, semanas: s.crece || 0, okPista: D.BASE.pista >= N.pista } });
  }
  function crecer(s) {
    const c = tamano(s), g = c && c.sig; if (!g) return; s.crece = g.tienes >= g.pax ? Math.min(4, (s.crece || 0) + 1) : 0; if (s.crece < 4 || !g.okPista) return;
    const pista = D.BASE.pista; s.base = g.id; s.crece = 0; s.apt.pistaMas = pista - D.base(g.id).pista; situar(s);
    aviso(s, `${D.BASE.nombre} ya es un aeropuerto ${g.nombre.toLowerCase()}: sus viajeros posibles pasan de ${c.total.toLocaleString('es-ES', { useGrouping: 'always' })} a ${g.total.toLocaleString('es-ES', { useGrouping: 'always' })} al día en todas las rutas. Añade vuelos o sube precios para aprovecharlo. También atraerá a más rivales.`, 'bien', true);
  }
  const LOGRO = s => ['', '', 'Objetivo logrado: tres rutas rentables durante un mes. Ahora, a por una compañía regional.', `Objetivo logrado: ya eres una compañía regional. Toca convertir ${D.BASE.nombre} en una referencia.`, `Objetivo logrado: ${D.BASE.nombre} ya es una referencia. Ahora, a ganar a tus rivales.`, 'Objetivo logrado: mandas en tu mercado. Queda el gran salto: volar ' + (salida(s).fuera || 'fuera de Europa') + ' y ganar dinero todo un año.', `Lo has conseguido: ${s.nombre} es una compañía internacional con base en ${D.BASE.nombre}. Puedes seguir jugando libremente o probar otro aeropuerto.`][s.etapa];
  // Guardar hitos operativos, nunca fotogramas ni pasajeros individuales.
  function inversionBN(s,texto,valor){
    if(valor>0)s.gastosBN=[...(s.gastosBN||[]),{t:s.t,texto,valor}].sort((a,b)=>b.valor-a.valor).slice(0,8);
  }
  function registrarSalida(s,a,f) {
    const w=s.semana, t=s.t, retraso=Math.max(0, t-f.dep0-f.tx);
    const causas={arrastre:f.arr,rampa:f.ram,embarque:f.ter,pista:f.pis,imprevisto:f.av1};
    const causa=Object.keys(causas).sort((a,b)=>causas[b]-causas[a])[0];
    const e={t,pid:f.pid,av:a.id,d:f.dest,pax:f.pax,puesto:f.de,retraso,causa,arr:f.arr};
    const puesto=apt(s).puestos.find(p=>p.id===f.de);
    if(puesto){
      e.puerta=puesto.puerta;
      if(puesto.modo==='bus'&&!w.busBN)w.busBN=e;
    }
    if(!w.primera)w.primera=e;if(!s.debutBN)s.debutBN=e;
    if(retraso>15&&!w.primeraDemoraBN)w.primeraDemoraBN=e;
    if(retraso>15&&(!w.demora||retraso>w.demora.retraso))w.demora=e;
    if(f.arr>0&&!w.cadena)w.cadena={...e,anterior:w.ultimaSalida?.[a.id]?.d||null};
    (w.ultimaSalida ||= {})[a.id]=e;
  }
  function bitacoraBN(s,w){
    const rutas=Object.keys(w.rutas).filter(d=>w.rutas[d].vuelos);
    const n=Math.floor(s.t/SEM);
    const j=s.diarioBN||={hitos:[],imagenes:[]};
    function hito(id,texto){if(!j.hitos.some(h=>h.id===id))j.hitos.push({id,texto,n})}
    if(w.primera)hito('vuelo','Primer despegue registrado · '+w.primera.d);
    if(s.obraBN)hito('obra','Primera obra · '+s.obraBN.nombre);
    if(s.mundo.hechos.length)hito('crisis','Primera crisis registrada · '+s.mundo.hechos.at(-1).opcion);
    if(s.etapa>1)hito('meta'+s.etapa,s.etapa===6?'Compañía internacional':'Etapa '+s.etapa);
    for(const d of rutas)if(!j.mejor||w.rutas[d].neto>j.mejor.neto)j.mejor={d,neto:w.rutas[d].neto,n};
    if(rutas.length&&j.imagenes.at(-1)?.rutas.join()!==rutas.join()){
      j.imagenes.push({n,rutas,caja:w.caja,av:s.aviones.length});
      if(j.imagenes.length>16)j.imagenes.splice(1,1);
    }
    const m=s.misionBN;
    if(m&&!m.fin&&s.t>=m.inicio+SEM){
      const cumple=m.tipo==='bahia'?w.contr>0&&w.punt>=.8&&w.netoApt>0:
        m.tipo==='region'?rutas.length>=3&&w.result>w.ayuda&&w.punt>=.8:
        m.tipo==='libre'?rutas.length>=m.rutas&&rutas.some(d=>KM[d]>=m.km)&&w.result>0:
        w.punt>=.8&&w.pax>=m.pax&&w.desvios===0;
      m.racha=cumple?m.racha+1:0;
      if(m.racha>=3||s.t>=m.inicio+8*SEM){
        m.fin=true;m.exito=m.racha>=3;
        if(m.exito)hito('reto'+m.tipo,'Distintivo · '+m.nombre);
        aviso(s,m.exito?'Reto superado · '+m.nombre:'Reto finalizado · '+m.nombre,m.exito?'bien':'info',true);
      }
    }
  }
  function cerrarSemana(s) {
    // Con el aeropuerto cerrado toda la semana no hay negocio que cerrar
    if (REF.entera(s)) { const inv = s.semana.inv; REF.cierra(s); s.semana = semanaVacia(); s.semana.inv = inv; s.rojos = s.caja < 0 ? s.rojos + 1 : 0; if (s.rojos >= 4) { s.fin = true; aviso(s, 'Cuatro semanas sin dinero: la compañía ha quebrado.', 'mal', true); } return; }
    const w = s.semana; w.fin = s.t;
    for (const a of s.aviones) {
      const dias = cl((s.t - a.entrega) / DIA, 0, 7), alq = alqAvion(a) * dias / 7; w.alq += alq;
      const u = w.av[a.id] || {}, tot = Object.values(u).reduce((x, y) => x + y, 0); for (const d in u) regRuta(s, d).alq += alq * u[d] / tot;
    }
    if (w.mal && MAL.activo(s)) w.malOn = 1; VID.cierre(s, w); w.estr = estructura(s); w.int = s.prestamo * .09 / 52; w.apt = apt(s).mant; w.suel = P.sueldos(s.apt) + (w.asistidos||0)*6 + PUN.PAGO * (w.refu || 0); w.ayuda = ayuda(s); C5.costes(s); const div = B9.cobra(s); s.caja += div; s.caja -= w.alq + w.estr + w.int + w.apt + w.suel + w.ali + w.tri + w.comp + w.acu - w.ayuda; if (s.eco) CON.cierra(s, w, w.alq + w.estr + w.ali + w.tri + w.comp + w.acu);
    w.result = w.ing - w.comb - w.trip - w.mant - w.tasas - w.serv - w.ali - w.tri - w.comp - w.acu + w.cms - w.alq - w.estr - w.int - (w.cris || 0) - (w.mkt || 0) - (w.lab || 0) + (w.ayuda || 0) + netoApt(w) + div; const divp = B9.pagan(s, w.result); w.result -= divp; s.caja -= divp; w.caja = s.caja; w.punt = w.vuelos ? 1 - w.tarde / w.vuelos : null;
    let rent = 0; for (const d in w.rutas) { const r = w.rutas[d]; r.neto = r.ing - r.gasto - r.alq; if (r.neto > 0 && r.vuelos > 3) rent++; } w.rentables = rent;
    if (w.satN > 30) s.sat = cl(s.sat * .4 + .6 * w.satS / w.satN, 5, 100); w.sat = s.sat; w.netoApt = netoApt(w);
    if (w.vuelos) { let caro = 0, n = 0; for (const d in s.rutas) { caro += s.rutas[d].precio / precioRef(d); n++; } s.rep = cl(s.rep + (cl(92 * w.punt - 12 - 25 * (n ? caro / n - 1 : 0) + .35 * (s.sat - 55) + C5.fama(s), 10, 95) - s.rep) * .12, 5, 98); }
    for (const d in s.rutas) { const v = w.rutas[d]; s.rutas[d].mat = v && v.vuelos ? Math.min(1, s.rutas[d].mat + (L7.k(s).mat ? .12 : .07)) : Math.max(.45, s.rutas[d].mat - .05); }
    const A = s.apt; for (const m of A.objs) { if (m.venta != null) { m.antes = m.venta; m.venta = 0; } if (m.cli != null) { m.cliA = m.cli; m.cli = 0; } } for (const f of A.filas || []) { f.pico0 = f.sem ? f.pico || 0 : null; f.pico = 0; f.sem = (f.sem || 0) + 1; }
    if (s.eco) CON.semana(s, w); else for (const c of A.contratos.slice()) { if (s.t <= c.desde) continue; c.semanas--; if (c.semanas > 0) continue; if (c.vuelos && c.tarde / c.vuelos < .3) { c.semanas = 12; c.tarifa = Math.round(c.tarifa * 1.04 / 10) * 10; c.vuelos = c.tarde = 0; aviso(s, `${c.aer} renueva su contrato por 12 semanas y paga algo más.`, 'bien'); } else { P.romper(s, c.id); aviso(s, `${c.aer} no renueva su contrato: demasiados retrasos.`, 'mal'); } }
    if (Math.round(s.t / SEM) % 2 === 0) { if (!s.eco) P.ofertas(s, () => azar(s)); if (!CON.tierra(s)) X.ofertas(s); }
    w.rep = s.rep; delete w.av; delete w.ultimaSalida; s.historial.push(w); O6.poda(s); w.cuota = X.semana(s); B9.repaso(s); if (s.historial.length > 104) s.historial.shift(); s.semana = semanaVacia();
    if (w.vuelos || s.eco) aviso(s, `Semana cerrada: ${w.result >= 0 ? 'ganas' : 'pierdes'} ${Math.abs(Math.round(w.result)).toLocaleString('es-ES', { useGrouping: 'always' })} €.`, w.result >= 0 ? 'bien' : 'mal');
    C5.repaso(s, () => azar(s), Math.round(s.t / SEM) % 2 === 0); S9.repaso(s); s.rojos = s.caja < 0 ? s.rojos + 1 : 0;
    if (s.rojos >= 4) { s.fin = true; aviso(s, 'Cuatro semanas sin dinero: la compañía ha quebrado.', 'mal', true); }
    else if (s.rojos) aviso(s, `Estás en números rojos. Te ${4 - s.rojos === 1 ? 'queda 1 semana' : `quedan ${4 - s.rojos} semanas`} para recuperarte.`, 'mal', true);
    const O = objetivo(s); s.racha = O && O.cumple ? s.racha + 1 : 0;
    if (s.racha >= 4 && !s.fin && CON.tierra(s)) CON.licencia(s);
    if (s.racha >= 4 && !s.fin) { s.racha = 0; s.etapa++; aviso(s, LOGRO(s), 'bien', true); }
    bitacoraBN(s,w);
    crecer(s); DS.cierre(s, w); REF.semana(s);
  }
  const PLAZAS = {}; for (const m in D.MODELOS) PLAZAS[m] = D.MODELOS[m].plazas;
  function avanzar(s, minutos) {
    situar(s);
    const antes = s.avisos.length ? s.avisos[0].id : 0;
    for (let i = 0; i < minutos && !s.fin; i++) {
      s.t++; if (s.t % SEM === 0) cerrarSemana(s);
      const A = s.apt, w = s.semana, antesT = w.com + w.coches, az = () => azar(s); const obra = REF.cerrado(s); if (s.t % 5 === 0 && !obra) CON.aire(s, () => { abrirVuelos(s); cubre(s); });
      for (const q of PI.diario(s)) { w.obraBN??={t:s.t,texto:q}; aviso(s, `Obra terminada: ${q.toLowerCase()}.`, 'bien', true); }
      if (A.obraPista && s.t >= A.obraPista.listo) { A.pistaMas = (A.pistaMas || 0) + A.obraPista.m; A.pistaN = (A.pistaN || 0) + 1; delete A.obraPista; w.obraBN??={t:s.t,texto:'Ampliación de pista'}; situar(s); aviso(s, `La pista ya mide ${D.BASE.pista.toLocaleString('es-ES', { useGrouping: 'always' })} metros.`, 'bien', true); }
      if (!obra) { X.tick(s); VID.tick(s); } MAL.tick(s); P.tick(s, az); s.caja += w.com + w.coches - antesT;
      if (s._obras) { const n = [...new Set(s._obras)].map(k => k === 'edificio' ? 'edificio' : k.startsWith('tierra:') ? P.TIERRAS[k.slice(7)].nombre.toLowerCase() : P.TIPOS[k].nombre.toLowerCase()); delete s._obras; if(n.length)w.obraBN??={t:s.t,texto:n.join(', ')}; if (n.length) aviso(s, `Obra terminada: ${n.join(', ')}.`, 'bien'); }
      const mueve = () => { for (const a of s.aviones.slice()) { if (s.t === a.entrega && !a.rel) aviso(s, `${a.nombre} ya está en ${D.BASE.nombre}, listo para volar.`, 'bien', true); CON.aire(s, () => moverAvion(s, a)); } }, primero = s.ops.prio === 'propios'; if (primero) mueve();
      O6.mira(s); if (s.t % DIA === 600) O6.diario(s, az); if (s.t % DIA === 300) L7.diario(s); if (s.t % DIA === 1435) S9.diario(s);
      P.visitas(s, az, PLAZAS, sale => usarPista(s, 1, sale), k => C5.enlaza(s, C5.lista(s, k, 'a').filter(x => C5.vigente(s, x)))); if (s._desvio) { aviso(s, `${s._desvio} se ha desviado: no había puesto libre.`, 'mal'); delete s._desvio; }
      if (!primero) mueve();
      if (s.avisos.length && s.avisos[0].id > antes && s.avisos.some(x => x.id > antes && x.imp)) return true; // pide pausa
    }
    return false;
  }

  // Explica el resultado de una ruta con palabras
  function explicar(s, d) {
    const r = s.rutas[d], v = vuelosRuta(s, d), Z = D.DESTINOS[d], out = []; if (!r) return out;
    if (!v.length) return ['No tiene vuelos programados.'];
    const p = prever(s, d, v, { mat: r.mat }), rel = r.precio / precioRef(d), est = D.TEMPORADA[Z.est][mes(s.t)];
    if (p.demanda > p.plazas * 1.1) out.push('Hay más viajeros que plazas.');
    if (p.ocup < .6) out.push('Vuelas con muchos asientos vacíos.');
    if (rel > 1.15) out.push('Tu precio está por encima de lo habitual y frena la demanda.');
    if (rel < .85) out.push(mejorPrecio(s, d, v, { mat: r.mat }).precio > r.precio * 1.05 ? 'Tu precio atrae viajeros, pero ganas poco con cada uno.' : 'Vendes barato para llenar el avión, y aquí es lo que más rinde.');
    const riv = X.reparto(s, d).filter(q => q.id !== 'tu').sort((a, b) => b.n - a.n)[0]; if (riv && riv.cuota > .12) out.push(`${MU.RIVALES[riv.id].nombre} se lleva ${riv.cuota > .45 ? 'cerca de la mitad' : riv.cuota > .28 ? 'cerca de un tercio' : 'una parte'} de los viajeros: vuela ${riv.frec} veces por semana a ${riv.precio} €.`);
    if (r.mat < .85) out.push('La ruta es nueva y aún se está dando a conocer.');
    if (est < .8) out.push('Es temporada baja en este destino.'); else if (est > 1.2) out.push('Es temporada alta en este destino.');
    const at = v.reduce((n, w) => n + atractivo(w.dep, Z.neg), 0) / v.length; if (at < .65) out.push(Z.neg >= .5 ? 'Las horas no encajan: aquí se prefiere salir a primera hora o por la tarde.' : 'Las horas no encajan: aquí se prefiere volar entre las 9 y las 19.');
    if (v.length > 21 && p.ocup < .7) out.push('Tienes demasiados vuelos para la demanda actual.');
    if (s.rep < 40) out.push('Tu mala reputación aleja viajeros.');
    const cx = C5.prevision(s).rutas[d]; if (cx && cx.pax >= 1) out.push(`Unos ${Math.round(cx.pax)} viajeros por semana la usan para enlazar con otra ruta tuya.`);
    const so = S9.prevision(s).rutas[d]; if (so && so.pax >= 1) out.push(`Unos ${Math.round(so.pax)} viajeros por semana siguen viaje con tu socio desde allí.`);
    return out.length ? out : ['La ruta está bien ajustada.'];
  }
  // ---------- Informe ----------
  // Viajeros por vuelo necesarios para no perder, contando el alquiler
  const umbral = r => { if (!r.vuelos || !r.pax) return null; const porPax = r.ing / r.pax - 9, fijo = (r.gasto - 9 * r.pax + r.alq) / r.vuelos; return { lleva: r.pax / r.vuelos, necesita: porPax > 0 ? fijo / porPax : Infinity, plazas: r.plazas / r.vuelos }; };
  function umbralPrevisto(s, d, precio) {
    const V = vuelosRuta(s, d); if (!V.length) return null; const p = prever(s, d, V, { mat: s.rutas[d].mat, precio: precio || s.rutas[d].precio }); let alq = 0;
    for (const a of s.aviones) { const min = x => bloque(a.modelo, x.dest), tot = a.plan.reduce((n, x) => n + min(x), 0); if (tot) alq += alqAvion(a) * a.plan.filter(x => x.dest === d).reduce((n, x) => n + min(x), 0) / tot; }
    return Object.assign(umbral({ pax: p.pax, vuelos: 2 * V.length, ing: p.ing, gasto: p.gasto, alq, plazas: p.plazas }), { neto: p.margen - alq, alq });
  }
  function informe(s, w, ant) {
    const rutas = Object.keys(w.rutas).map(d => { const r = w.rutas[d], u = umbral(r); let causa;
      if (!u) causa = r.canc ? 'Solo tuvo vuelos cancelados.' : 'No llevó viajeros.';
      else if (u.necesita > u.plazas) causa = 'Ni con el avión lleno cubrirías los gastos: vuela más horas con él, sube el precio o usa otro avión.';
      else if (r.neto < 0) { const n = Math.max(1, Math.ceil(u.necesita - u.lleva)); causa = n === 1 ? 'Casi cubre gastos: faltó un viajero por vuelo.' : `Faltaron unos ${n} viajeros por vuelo para no perder.`; }
      else if (r.perdidos > r.pax * .08) causa = `Va llena: ${r.perdidos} personas se quedaron sin plaza.`;
      else { const n = Math.floor(u.lleva - u.necesita); causa = n < 2 ? 'Cubre gastos por muy poco.' : `Llevaste unos ${n} viajeros por vuelo más de los necesarios.`; }
      return { d, neto: r.neto, u, causa }; }).sort((a, b) => b.neto - a.neto);
    const margen = rutas.reduce((n, r) => n + r.neto, 0), usado = Object.values(w.rutas).reduce((n, r) => n + r.alq, 0), partidas = rutas.map(r => ({ tipo: 'ruta', d: r.d, valor: r.neto }));
    if (w.alq - usado > 1) partidas.push({ nombre: 'Aviones sin volar', valor: -(w.alq - usado) });
    partidas.push({ nombre: 'Estructura de la compañía', valor: -w.estr }, { nombre: 'Aeropuerto', tipo: 'apt', valor: netoApt(w) }); if (w.ayuda) partidas.push({ nombre: 'Ayuda de la región', valor: w.ayuda }); if (w.cris) partidas.push({ nombre: 'Crisis', valor: -w.cris }); if (w.mkt) partidas.push({ nombre: 'Publicidad', valor: -w.mkt }); if (w.lab) partidas.push({ nombre: 'Investigación', valor: -w.lab }); if (w.tri) partidas.push({ nombre: 'Tripulaciones propias', valor: -w.tri }); if (w.ali) partidas.push({ nombre: 'Cuota de la alianza', valor: -w.ali }); if (w.acu || w.cms) partidas.push({ nombre: 'Acuerdos con otras compañías', valor: (w.cms || 0) - (w.acu || 0) }); if (w.comp) partidas.push({ nombre: 'Conexiones perdidas', valor: -w.comp }); if (w.div) partidas.push({ nombre: 'Dividendos de otras compañías', valor: w.div }); if (w.divp) partidas.push({ nombre: 'Dividendos a tus accionistas', valor: -w.divp }); if (w.int) partidas.push({ nombre: 'Intereses', valor: -w.int });
    const cambios = [];
    if (ant) {
      for (const d of new Set(Object.keys(w.rutas).concat(Object.keys(ant.rutas)))) {
        const a = ant.rutas[d], b = w.rutas[d], dif = (b ? b.neto : 0) - (a ? a.neto : 0); let por;
        if (!a || !a.vuelos) por = 'ruta que empieza a volar'; else if (!b || !b.vuelos) por = 'dejó de volar';
        else { const pa = a.pax ? a.ing / a.pax : 0, pb = b.pax ? b.ing / b.pax : 0, E = [[(b.pax - a.pax) * (pa - 9), b.pax > a.pax ? `${b.pax - a.pax} viajeros más` : `${a.pax - b.pax} viajeros menos`], [(pb - pa) * b.pax, pb > pa ? 'billetes más caros' : 'billetes más baratos'], [-(b.gasto - 9 * b.pax - a.gasto + 9 * a.pax), b.vuelos > a.vuelos ? 'más vuelos que pagar' : b.vuelos < a.vuelos ? 'menos vuelos que pagar' : 'cambio en los costes de vuelo'], [a.alq - b.alq, b.alq > a.alq ? 'más parte del alquiler' : 'menos parte del alquiler']]; por = E.filter(e => Math.sign(e[0]) === Math.sign(dif)).sort((x, y) => Math.abs(y[0]) - Math.abs(x[0])).map(e => e[1])[0] || 'varios cambios pequeños'; }
        cambios.push({ d, dif, por });
      }
      const sin = x => x.alq - Object.values(x.rutas).reduce((n, r) => n + r.alq, 0), otro = (nombre, dif, por) => cambios.push({ nombre, dif, por });
      otro('Aviones sin volar', sin(ant) - sin(w), 'alquiler de aviones parados'); otro('Estructura', ant.estr - w.estr, 'aviones y rutas abiertas'); otro('Aeropuerto', netoApt(w) - netoApt(ant), [['com', 'ventas en tiendas'], ['coches', 'aparcamiento'], ['contr', 'aerolíneas invitadas'], ['apt', 'mantenimiento'], ['suel', 'sueldos']].sort((x, y) => Math.abs((w[y[0]] || 0) - (ant[y[0]] || 0)) - Math.abs((w[x[0]] || 0) - (ant[x[0]] || 0)))[0][1]); otro('Crisis', (ant.cris || 0) - (w.cris || 0), w.cris ? 'lo que pagaste para resolverla' : 'esta vez no hubo que pagar'); otro('Publicidad', (ant.mkt || 0) - (w.mkt || 0), w.mkt ? 'campaña nueva' : 'sin campañas nuevas'); otro('Investigación', (ant.lab || 0) - (w.lab || 0), w.lab ? 'cambio en los proyectos' : 'ningún proyecto en marcha'); otro('Ayuda de la región', (w.ayuda || 0) - (ant.ayuda || 0), w.ayuda ? 'la ayuda se reduce a la mitad' : 'la ayuda ha terminado'); otro('Tripulaciones propias', (ant.tri || 0) - (w.tri || 0), 'cambio en la plantilla de vuelo'); otro('Cuota de la alianza', (ant.ali || 0) - (w.ali || 0), 'es una parte de tus ingresos'); otro('Acuerdos con otras compañías', (w.cms || 0) - (w.acu || 0) - (ant.cms || 0) + (ant.acu || 0), 'cuotas y comisiones'); otro('Conexiones perdidas', (ant.comp || 0) - (w.comp || 0), 'compensaciones a viajeros'); otro('Intereses', ant.int - w.int, 'cambio en la deuda'); otro('Dividendos de otras compañías', (w.div || 0) - (ant.div || 0), 'acciones que tienes y lo que ganan'); otro('Dividendos a tus accionistas', (ant.divp || 0) - (w.divp || 0), 'son una parte de tu beneficio');
    }
    return { margen, fijos: w.result - margen, rutas, partidas, cambios: cambios.filter(c => Math.abs(c.dif) >= 500).sort((a, b) => Math.abs(b.dif) - Math.abs(a.dif)).slice(0, 5), dif: ant ? w.result - ant.result : null };
  }

  // ---------- Asesor ----------
  // Prueba todos los precios permitidos y devuelve el de mayor margen semanal
  function mejorPrecio(s, d, vuelos, o) {
    const ref = precioRef(d); let m = null;
    for (let p = Math.round(ref * .4); p <= Math.round(ref * 2.5); p++) { const x = prever(s, d, vuelos, Object.assign({}, o, { precio: p })); if (!m || x.margen > m.margen) m = Object.assign(x, { precio: p }); }
    return m;
  }
  // Ensaya cambios reales sobre la ruta y se queda con los que ayudan
  function consejos(s, d) {
    const r = s.rutas[d], V = r ? vuelosRuta(s, d) : []; if (!V.length) return [];
    const o = { mat: r.mat }, P = v => prever(s, d, v, o), hoy = P(V), out = [];
    const mete = (texto, x, accion) => out.push({ texto, ocup: x.ocup, dOcup: x.ocup - hoy.ocup, dMargen: x.margen - hoy.margen, accion });
    const cuando = v => `${['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'][v.dia]} a las ${String(Math.floor(v.dep / 60)).padStart(2, '0')}:${String(v.dep % 60).padStart(2, '0')}`;
    const op = mejorPrecio(s, d, V, o);
    if (hoy.ocup < .8) {
      // Precio más alto que llena el 85 %, solo si no es ya el recomendado
      for (let p = r.precio - 1; p >= Math.round(precioRef(d) * .4); p--) { const x = prever(s, d, V, { mat: r.mat, precio: p }); if (x.ocup >= .85) { if (p < op.precio && x.margen > 0) mete(`Baja el precio a ${p} € para llenar más el avión.`, x, { tipo: 'precio', precio: p }); break; } }
    }
    const q = demanda(s, d, V, o), flojos = V.map((v, i) => ({ v, n: Math.min(1, q[i].ida / C5.plazas(v)) + Math.min(1, q[i].vuelta / C5.plazas(v)) })).sort((a, b) => a.n - b.n).slice(0, 3);
    let mov = null, qui = null;
    for (const { v } of flojos) {
      const sin = V.filter(w => w !== v), a = avion(s, v.avion);
      for (let dia = 0; dia < 7; dia++) for (let dep = 390; dep < CIERRA; dep += dia === v.dia ? 30 : 60) { if (dia === v.dia && dep === v.dep || !comprobar(s, a, dia, dep, d, v.id).ok) continue; const x = P(sin.concat(Object.assign({}, v, { dia, dep }))); if (!mov || x.margen > mov.x.margen) mov = { x, v, dia, dep }; }
    }
    if (V.length > 1) for (const v of V) { const x = P(V.filter(w => w !== v)); if (!qui || x.margen > qui.x.margen) qui = { x, v }; }
    if (mov && mov.x.margen - hoy.margen > 250 && mov.x.ocup > hoy.ocup) mete(`Pasa el vuelo del ${cuando(mov.v)} al ${cuando(mov)}.`, mov.x, { tipo: 'mover', avion: mov.v.avion, id: mov.v.id, dia: mov.dia, dep: mov.dep });
    if (qui && qui.x.margen - hoy.margen > 250) mete(`Quita el vuelo del ${cuando(qui.v)}: cuesta más de lo que aporta.`, qui.x, { tipo: 'quitar', avion: qui.v.avion, id: qui.v.id });
    if (hoy.ocup >= .8) {
      let mas = null; for (const a of s.aviones) if (puede(a.modelo, d)) for (let dia = 0; dia < 7; dia++) for (let dep = 390; dep < CIERRA; dep += 30) { if (!comprobar(s, a, dia, dep, d).ok) continue; const x = P(V.concat({ dia, dep, modelo: a.modelo, cab: a.cab, avion: a.id })); if (!mas || x.margen > mas.x.margen) mas = { x, a, dia, dep }; }
      if (mas && mas.x.margen - hoy.margen > 250) mete(`Añade un vuelo el ${cuando(mas)} con ${mas.a.nombre}.`, mas.x, { tipo: 'anadir', avion: mas.a.id, dia: mas.dia, dep: mas.dep });
    }
    if (hoy.ocup < .65) {
      let ch = null; for (const m in D.MODELOS) { if (!puede(m, d) || !V.some(v => D.MODELOS[v.modelo].plazas > D.MODELOS[m].plazas)) continue; const x = P(V.map(v => D.MODELOS[v.modelo].plazas > D.MODELOS[m].plazas ? Object.assign({}, v, { modelo: m }) : v)); if (!ch || x.margen > ch.x.margen) ch = { x, m }; }
      if (ch && ch.x.margen > hoy.margen) mete(`Vuela esta ruta con un ${D.MODELOS[ch.m].nombre}, que tiene menos asientos.`, ch.x, null);
    }
    return out;
  }
  function aplicar(s, d, a) {
    if (!a) return mal('Este cambio hay que hacerlo a mano.');
    return a.tipo === 'precio' ? fijarPrecio(s, d, a.precio) : a.tipo === 'mover' ? mover(s, a.avion, a.id, a.dia, a.dep) : a.tipo === 'quitar' ? quitar(s, a.avion, a.id) : programar(s, a.avion, a.dia, a.dep, d);
  }
  L7 = LAB.crear(D, P, { con: (A, tipo) => Object.assign({}, A, { objs: A.objs.concat({ id: -1, tipo, x: 0, y: 47, n: -1, listo: 0 }) }), aviso, vuelosRuta, mejorPrecio, total: s => C5.total(s), ligera: (s, a) => { const L = C5.compararCabinas(s, a, 1), x = L.find(q => q.c === 'ligera'); return x ? x.total - Math.max(...L.filter(q => q !== x).map(q => q.total)) : 0; }, reforma: a => C5.reforma(a) });
  // Lo que se cobra por las maletas entra en las mismas previsiones que el resto de ingresos por viajero
  { const base = L7.k; L7.k = s => { const r = base(s); return MAL && MAL.activo(s) ? Object.assign({}, r, { extra: r.extra + MAL.porViajero(s) }) : r; }; }
  const parte = (s, k) => B9.parte(s, k);
  X = MU.crear(D, P, { ops: () => O6, con: () => CON, parte, precioRef, vuelosRuta, atractivo, costeVuelo, rotacion, puede, mes, avion, aviso, EXTRA });
  C5 = AL.crear(D, P, { hub: () => HUB, KM, llega, extra: s => EXTRA + L7.k(s).extra, abre: s => L7.k(s).abre, precioRef, bloque, vueltaAcasa, vuelosRuta, demanda, prever, comprobar, mover, avion, mes, aviso, puede, quita: (s, d, pl) => S9.quita(s, d, pl), empuja: s => S9.empuja(s), resta: (s, d) => S9.resta(s, d), socios: (s, p) => S9.prevision(s, p), abreDia: (...a) => S9.abre(...a), cuotas: s => S9.cuotas(s), socValido: C => S9.valido(C) });
  B9 = ACN.crear(D, P, { RIVALES: MU.RIVALES, SOCIOS: SOC.SOCIOS, MAX_AVIONES, aviso, valorAvion, rotacion, puede, precioRef, vuelosRuta, mejorPrecio, programar, alta, alojan: (s, L) => alojar(apt(s), L), total: s => C5.total(s), retira: (s, k) => X.retira(s, k) });
  S9 = SOC.crear(D, P, { par: (a, b) => C5.par(a, b), noche, parte, KM, precioRef, bloque, vuelosRuta, mes, aviso, plazas: a => C5.plazas(a), espera: t => C5.espera(t), locales: s => C5.locales(s), enlaces: (s, d, l) => C5.enlaces(s, d, l), total: s => C5.total(s), margen: (s, d) => EXTRA + L7.k(s).extra - 9 - C5.costeServ(s, d) });
  O6 = OPS.crear(D, P, { llega, diasLibres, comprobar, aviso, total: s => C5.total(s), firmar: (s, id) => X.firmar(s, id), rival: (s, az) => X.puja(s, az) });
  RT = RMO.crear(D, P, { azar, aviso, ops: () => O6, fe: (s, a) => CON.fe(s, a), vuelos: (s, d) => vuelosRuta(s, d), segunda: (s, c) => CON.segunda(s, c), tipo: a => CON.tipo(a), aguante: a => (CON.CARACTER[a] || { aguante: 1 }).aguante });
  INT = INM.crear(D, P, { paga: (s, c) => paga(s, c, 'Embarque internacional'), pasaportes }); CAT = CTM.crear(D, P, { aviso, intl: () => INT }); HUB = HBM.crear(D, P, { aviso, ops: () => O6, cat: () => CAT, con: () => CON, rut: () => RT, par: (a, b) => C5.par(a, b) }); P.gancho.hub = HUB.enlaza;
  CON = CNC.crear(D, P, { cat: () => CAT, hub: () => HUB, rut: () => RT, azar, aviso, ven: () => VE, ops: () => O6, cumple: OPS.TODAS, par: () => PAR, vuelos: (s, d) => vuelosRuta(s, d), ref: precioRef }); PAR = PRT.crear(D, P, { con: () => CON }); VE = VEN.crear(D, P, { con: () => CON, INICIO, nueva, aviso, sincroniza: s => L7.sincroniza(s) });
  const M = { con: CON, int: INT, cat: CAT, hub: HUB, rut: RT, par: PAR, ven: VE, mat0, nuevaTierra, obr: () => OBR, vid: () => VID, mal: () => MAL, des: () => DS, modernizar, pis: () => PI, PUN, pun: () => PU, mejorSemana, semanaDe, largo, noche, llega, cabeDep, buenaHora, enVuelo, ULTIMA, bol: B9, ACN, separaRapida, pasaportes, consejoColas, fila, quitaFila, ajustaFila, ordenaColas, polivalente, costeColas, venderVarios, trasVender, revender, comprarTierra, estampar, guardarPlano, cia: C5, AL, MUN, soc: S9, SOC, lab: L7, LAB, plazas: a => C5.plazas(a), situar, tamano, panelVuelos, ajenos, siglas, objetivo, comprar, valorAvion, alqAvion, ampliacion, alargar, titulo: t => X.titulo(t), apt, giroBase, migrar, cabe, construir, edificar, moverObjeto, valorVenta, vender, pasarela, contratar, capacidad, diasLibres, netoApt, mundo: X, RIVALES: MU.RIVALES, TITULOS: MU.TITULOS, CAMPANA: MU.CAMPANA, firmar: (s, id) => X.firmar(s, id), romper: (s, id) => P.romper(s, id), analizar, informe, umbral, umbralPrevisto, mejorPrecio, ops: O6, OPS, consejos, aplicar, DIA, SEM, ABRE, CIERRA, MAX_AVIONES, MAX_PRESTAMO, CUOTA, KM, EXTRA, precioRef, bloque, rotacion, vueltaAcasa, puede, fecha, mes, nueva, demanda, prever, vuelosRuta, alquilerSemanal, estructura, justo, abrirRuta, cerrarRuta, fijarPrecio, avion, comprobar, programar, mover, quitar, vaciar, repetirDia, rellenar, entrada, alquilar, devolver, pedir, pagar, avanzar, explicar, atractivo };
  M.asesor = AS.crear(D, P, M); M.ron = RON.crear(D, M); M.cam = CAM.crear(D, P, Object.assign(M, { alta, aviso })); OBR = OB.crear(D, P, { paga, alojar, pobre, cerrado: s => REF.cerrado(s) }); VID = VT.crear(D, P, { pobre, aviso }); MAL = MA.crear(D, P, { paga, pobre, construir, vender, valor: valorVenta, copia: s => M.asesor.copia(s), neto: s => M.asesor.neto(s) }); Object.assign(P.gancho, MAL.gancho); M.com = CMD.crear(D, P, { construir }); Object.assign(P.gancho, M.com.gancho); PI = PIS.crear(D, P, { paga, franjas: (s, oc) => O6.franjas(s, oc), ops: () => O6 }); PU = PUN.crear(D, P, { pista: s => PI.estado(s), CIERRA, MAX: MAX_AVIONES, bloque, noche, llega, giroBase, riesgo, puede, plazas: a => C5.plazas(a), total: s => C5.total(s), comprobar, quitar, mover, avion, cabe, entrada, quieto: (s, a) => M.cam.quieto(s, a), colas: s => consejoColas(s), costeLab: (s, id) => L7.costeSem(s, id) * LAB.PROYECTOS[id].sem, libreLab: (s, id) => !!s.lab && L7.libre(s, id) }); DS = DES.crear(D, P, M);
  REF = RFM.crear(D, P, { paga, alojar, aviso, valor: valorVenta, par: () => PAR, libres: diasLibres, ingreso: c => O6.ingreso(c) }); M.ref = REF;
  // Lo que compra la aerolínea sale de su caja cuando hay dos
  for (const [o, L] of [[M, ['abrirRuta', 'alquilar', 'devolver', 'comprar']], [X, ['promocionar']], [C5, ['contratar', 'despedir', 'entrar', 'salir', 'cambiarCabina', 'aplicar']], [S9, ['firmar']], [M.cam, ['sustituir', 'anular', 'aplicar']], [CON, ['ceder']]]) for (const k of L) if (o[k]) { const f = o[k]; o[k] = (s, ...q) => CON.aire(s, () => f(s, ...q)); }
  M_ = M; raiz.Motor = M; if (typeof module !== 'undefined') module.exports = M;
})(typeof window !== 'undefined' ? window : globalThis);
