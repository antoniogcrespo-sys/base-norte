// Comprar otro aeropuerto: vendes el tuyo y te mudas. Siempre llevas uno solo. Aquí están los que se venden, ya construidos. No sabe nada de la pantalla.
(function (raiz) {
  const DIA = 1440, SEM = 7 * DIA;
  const MINSEM = 12, SEMANAS = 20, OBRA = .4, INSPECCION = 40000, COLCHON = 250000, TRATO = 1.12; // TRATO: lo que se queda quien hace de intermediario
  // Problemas que solo se ven con una inspección, o al llegar. cuesta: lo que se rebaja del precio si los descubres antes de comprar
  const OCULTOS = {
    factura: { nombre: 'Una obra sin pagar', texto: 'El dueño anterior dejó a deber una obra. La factura la paga quien se queda el aeropuerto.', cuesta: 120000, pon: (s, V) => { s.caja -= 120000; s.semana.inv += 120000; } },
    sueldos: { nombre: 'Sueldos atrasados', texto: 'A la plantilla le deben dos meses. Hay que pagárselos al llegar.', cuesta: 60000, pon: s => { s.caja -= 60000; s.semana.inv += 60000; } },
    firme: { nombre: 'Un puesto con el suelo hundido', texto: 'Uno de los puestos no aguanta el peso de un avión. Estará cerrado tres semanas mientras lo arreglan.', cuesta: 90000, pon: s => { const m = s.apt.objs.filter(q => q.tipo.startsWith('puesto')).pop(); if (m) { m.listo = s.t + 21 * DIA; m.de = s.t; s.apt.prox = Math.min(s.apt.prox, m.listo); s.apt.rev++; } } },
    enfado: { nombre: 'Una aerolínea a punto de irse', texto: 'Está harta del dueño anterior. Si la primera semana no le va bien, se irá con todos sus vuelos.', cuesta: 70000, pon: (s, V) => { const z = s.eco.cias[V.enfada]; if (z) { z.fe = 26; z.por = 'viene enfadada con el dueño anterior'; } } },
    papeles: { nombre: 'Contratos que se acaban', texto: 'Todos los contratos terminan dentro de tres semanas. Solo renovará quien confíe en ti.', cuesta: 50000, pon: s => { for (const c of s.apt.contratos) c.semanas = 3; } }
  };
  // z: cambios sobre el tamaño. base: lo que cambia en la ficha del aeropuerto. cerrado: trozos de finca donde no se puede construir
  // codicia: cuánto se paga de más por lo que promete
  // obra: [tipo, x, y, tumbado]. suelo: [zona, x0, y0, x1, y1], 2 es embarque. vuelos: [aerolínea, código, avión, hora, semanas que quedan]
  const LISTA = {
    GMZ: {
      tam: 'p', orden: 1, real: 'Inspirado en La Gomera, Canarias', lema: 'Una pista diminuta entre el barranco y el mar. Cabe poca cosa, pero nadie más quiere venir y la región ayuda.',
      z: { total: 1500 }, isla: 1,
      base: () => ({ nombre: 'La Gomera', pista: 1500, avion: 'ATR', mar: 1, paisaje: 'costa', temporal: 'Viento fuerte en la isla', ampliar: [{ hasta: 1900, coste: 6500000 }], parcelas: ['sur', 'sur2'], caro: 1.5, cerrado: [['roca', 0, 8, 13, 45], ['agua', 64, 8, 77, 45]] }),
      suelo: [[2, 30, 24, 47, 26], [1, 30, 27, 47, 31]],
      obra: [['rodaje', 38, 8], ['rodaje', 38, 10], ['rodaje', 38, 12], ...[30, 32, 34, 36, 38, 40, 42, 44, 46].map(x => ['rodaje', x, 14]), ['puesto', 31, 16], ['puesto', 40, 16], ['rampa', 24, 17], ['puerta', 36, 24], ['asientos', 31, 25], ['asientos', 41, 25], ['control', 36, 26], ['paso', 42, 26], ['facturacion', 31, 29], ['cinta', 41, 28], ['aseos', 44, 30], ['entrada', 36, 31], ['planta', 30, 31], ['maquina', 34, 31], ['aparcamiento', 24, 36], ['parada', 38, 35]],
      personal: { facturacion: [1, 1], seguridad: [1, 1], rampa: [1, 1], limpieza: [1, 1] }, sat: 54, rep: 48,
      vuelos: [['Brisa Atlántica', 'TFN', 'ATR', 510, 9], ['Brisa Atlántica', 'LPA', 'ATR', 750, 9], ['Azul Express', 'LPA', 'ATR', 1020, 7], ['Brisa Atlántica', 'TFN', 'ATR', 1110, 11]], enfada: 'Azul Express',
      problemas: [['Pista de 1.500 metros', 'Solo aterriza el ATR 72. Alargarla sobre el mar cuesta una fortuna, pero abre la puerta a los reactores.'], ['Sin depósito de combustible', 'Cada escala dura diez minutos más. Construye uno en la plataforma.'], ['Un solo mostrador y un solo control', 'Cuando coinciden dos vuelos, se forma cola.'], ['No hay aseos ni cafetería en la zona de embarque', 'La gente espera incómoda y no gasta.'], ['Barranco a un lado y mar al otro', 'Solo puedes crecer hacia el sur, y hacia arriba.']],
      bien: ['Muy barato', 'Casi sin competencia', 'Los viajeros van y vienen todo el año'], ocultos: ['factura', 'papeles', 'sueldos']
    },
    LCY: {
      tam: 'p', orden: 2, codicia: 1.6, real: 'Inspirado en London City, Londres', lema: 'Entre dos muelles, en medio de las oficinas. Quien viaja por trabajo paga bien, pero no queda un metro libre.',
      z: { total: 3000 }, neg: .72,
      base: () => ({ nombre: 'London City', pista: 1650, avion: 'E190', mar: 1, paisaje: 'muelle', paga: 1.15, maxVuelos: 20, temporal: 'Viento fuerte en el Támesis', ampliar: [], parcelas: [], cerrado: [['agua', 0, 8, 11, 45], ['agua', 62, 8, 77, 45], ['agua', 12, 39, 61, 45]] }),
      suelo: [[2, 14, 24, 55, 26], [1, 14, 27, 55, 31]],
      obra: [['rodaje', 20, 8], ['rodaje', 20, 10], ['rodaje', 20, 12], ...Array.from({ length: 24 }, (_, i) => ['rodaje', 12 + 2 * i, 14]), ...[13, 20, 27, 34, 41].map(x => ['puesto', x, 16]), ['rampa', 49, 16], ['combustible', 55, 16], ['puerta', 16, 24], ['puerta', 23, 24], ['puerta', 30, 24], ['puerta', 37, 24], ['puerta', 44, 24], ['pasaporte', 26, 24], ['aseos', 53, 24], ['asientos', 15, 26], ['asientos', 19, 26], ['asientos', 23, 26], ['asientos', 44, 26], ['asientos', 48, 26], ['control', 32, 26], ['paso', 39, 26], ['facturacion', 17, 29], ['facturacion', 20, 29], ['facturacion', 23, 29], ['cinta', 43, 28], ['cafeteria', 50, 30], ['entrada', 28, 31], ['entrada', 40, 31], ['panel', 36, 29], ['planta', 14, 31], ['planta', 55, 28], ['parada', 32, 35]],
      personal: { facturacion: [2, 2], seguridad: [1, 1], rampa: [2, 2], limpieza: [1, 1] }, sat: 55, rep: 56,
      vuelos: [['Celtia Air', 'DUB', 'E190', 480, 10], ['Lusair', 'AMS', 'E190', 485, 7], ['Norjet', 'FRA', 'E190', 490, 9], ['Celtia Air', 'EDI', 'ATR', 495, 8], ['Brisa Atlántica', 'EDI', 'ATR', 780, 6], ['Celtia Air', 'DUB', 'E190', 1080, 10], ['Lusair', 'AMS', 'E190', 1085, 7], ['Norjet', 'FRA', 'E190', 1090, 9]], enfada: 'Norjet',
      problemas: [['Tope de ruido', 'El barrio no admite más de 20 vuelos diarios de otras aerolíneas. Cuando llegues, tendrás que quedarte con las que mejor pagan o volar tú.'], ['No hay terreno en venta', 'Estás rodeado de agua. Solo puedes crecer hacia arriba, hacia abajo o cambiando lo que hay.'], ['Un solo control de seguridad', 'En la hora punta de las oficinas se forma una cola enorme.'], ['Una sola cabina de pasaportes', 'Casi todos los vuelos cruzan una frontera.'], ['Una sola salida a la pista', 'Los aviones se esperan unos a otros.'], ['La cafetería está en la zona pública', 'La gente pasa el control sin gastar. Muévela o pon otra dentro.']],
      bien: ['Las aerolíneas pagan un 15 % más', 'Viajeros de trabajo, que gastan en salas vip y restaurantes', 'Cinco puestos ya hechos'], ocultos: ['firme', 'enfado', 'factura']
    },
    INN: {
      tam: 'p', orden: 3, codicia: 1.25, real: 'Inspirado en Innsbruck, Austria', lema: 'En un valle de los Alpes. En invierno llega todo el mundo a esquiar, y también llega la nieve.',
      z: { total: 2800 },
      base: () => ({ nombre: 'Innsbruck', pista: 2000, avion: 'E190', nieve: 1, paisaje: 'alpes', temporal: 'Viento fuerte en el valle', ampliar: [{ hasta: 2320, coste: 3800000 }, { hasta: 2700, coste: 7000000 }], parcelas: ['oeste', 'sur', 'sur2', 'suroeste'], caro: 1.2, tempo: [1.18, 1.2, 1.1, .85, .8, .88, .95, .98, .85, .8, .85, 1.15] }),
      suelo: [[2, 24, 25, 55, 28], [1, 24, 29, 55, 35]],
      obra: [['rodaje', 38, 8], ['rodaje', 38, 10], ['rodaje', 38, 12], ...Array.from({ length: 17 }, (_, i) => ['rodaje', 24 + 2 * i, 14]), ['puestoG', 25, 16], ['puesto', 35, 16], ['puestoG', 43, 16], ['rampa', 18, 17], ['combustible', 62, 9], ['puerta', 29, 25], ['puerta', 37, 25], ['puerta', 46, 25], ['asientos', 25, 27], ['asientos', 33, 27], ['asientos', 29, 27], ['asientos', 49, 27], ['aseos', 53, 25], ['cafeteria', 48, 25], ['control', 39, 28], ['paso', 43, 28], ['facturacion', 26, 31], ['facturacion', 29, 31], ['facturacion', 32, 31], ['cinta', 46, 31], ['tienda', 35, 31], ['entrada', 31, 35], ['entrada', 43, 35], ['panel', 41, 33], ['planta', 24, 34], ['planta', 55, 34], ['aparcamiento', 26, 38], ['parada', 42, 37]],
      personal: { facturacion: [2, 2], seguridad: [1, 1], rampa: [2, 2], limpieza: [1, 1] }, sat: 56, rep: 54,
      vuelos: [['Lusair', 'FRA', 'E190', 510, 8], ['Celtia Air', 'AMS', 'E190', 660, 10], ['Norjet', 'CPH', 'E190', 525, 9], ['Brisa Atlántica', 'FRA', 'ATR', 960, 6], ['Lusair', 'AMS', 'E190', 1080, 8]], enfada: 'Lusair',
      problemas: [['Nieve de noviembre a marzo', 'No hay quitanieves ni equipo de deshielo: los días que nieva, cerca de la mitad de los vuelos sale tarde.'], ['Mucha gente en invierno y poca en primavera y otoño', 'Lo que ganes esquiando tendrá que durarte hasta la Navidad siguiente.'], ['Una sola cinta de equipaje', 'Con los esquís y las botas, se llena enseguida.'], ['Pista de 2.000 metros', 'No llega para el A320 ni el 737. Con 320 metros más podrán venir las aerolíneas de bajo coste.']],
      bien: ['Terminal amplia y bien pensada', 'Hay parcelas para crecer al oeste y al sur', 'Temporada de esquí con los aviones llenos'], ocultos: ['sueldos', 'enfado', 'firme']
    }
  };
  function instala(D) { D.VENTA = LISTA; }

  function crear(D, P, H) { // H: funciones del motor
    const mal = msg => ({ ok: false, msg }), bien = x => Object.assign({ ok: true }, x), red = (n, k = 10000) => Math.round(n / k) * k, sem = s => Math.round(s.t / SEM);
    const idDe = cod => `${cod}-${LISTA[cod].tam}v`, on = s => !!s.eco && !s.desafio, cod = s => (D.base(s.base) || {}).cod;
    const reg = s => s.eco.ven || { insp: [], pasado: [] }, apunta = s => s.eco.ven = s.eco.ven || { insp: [], pasado: [] };

    // ---------- Cuánto vale un aeropuerto ----------
    function obras(A, B) {
      let n = 0; for (const m of A.objs) n += P.costeDe(m) + (m.pas ? P.PASARELA : 0) + (P.mod(m) ? P.mod(m).coste : 0);
      for (const p of P.PISOS) for (const c of P.planta(A, p)) if (c !== '0') n += P.SUELO[p][0];
      for (const k in A.tierra || {}) n += P.TIERRAS[k].coste[B.tierra || 'SDR'] * (B.caro || 1); for (const k in A.pm || {}) if (P.PISTAS[k]) n += P.PISTAS[k].coste; if (A.p2) n += P.PISTA2.coste; return n + 9000 * (A.pistaMas || 0);
    }
    const precioDe = (neto, obra) => red(Math.max(250000, SEMANAS * Math.max(0, neto) + OBRA * obra));
    // Lo que te dan por el tuyo: veinte semanas de lo que gana el aeropuerto, más parte de lo construido
    function tuyo(s) {
      const L = s.historial.slice(-8), neto = L.length ? L.reduce((n, w) => n + (w.netoApt || 0), 0) / L.length : 0, obra = obras(s.apt, D.base(s.base)); return { neto, obra, valor: precioDe(neto, obra), porNeto: red(SEMANAS * Math.max(0, neto)), porObra: red(OBRA * obra), semanas: s.historial.length };
    }

    // ---------- Construir el aeropuerto tal como se vende ----------
    function plano(V) {
      const A = P.nuevo(), S = new Array(P.GN).fill('0'); A.objs = []; A.nid = 1; for (const [z, a, b, c, d] of V.suelo) for (let y = b; y <= d; y++) for (let x = a; x <= c; x++) S[P.ix(x, y)] = String(z); A.suelo = S.join('');
      for (const [tipo, x, y, r] of V.obra) A.objs.push(Object.assign({ id: A.nid++, tipo, x, y, listo: 0 }, r ? { r: 1 } : {})); A.personal = JSON.parse(JSON.stringify(V.personal)); A.limpio = 70; A.rev++; return A;
    }
    const planos = new Map(), muestra = c => { if (!planos.has(c)) planos.set(c, plano(LISTA[c])); return planos.get(c); };

    // ---------- El mercado ----------
    const frac = n => n - Math.floor(n);
    // En cada partida toca una combinación distinta de problemas ocultos, siempre la misma para esa partida
    function ocultos(s, c) { let h = 7; for (const q of c + '|' + s.nombre + '|' + (s.salida || s.base)) h = Math.imul(h, 31) + q.charCodeAt(0) | 0; const L = LISTA[c].ocultos.filter((k, i) => frac(Math.sin(h % 9973 + i * 12.9898) * 43758.5453) < .5); return L; }
    function ficha(s, c) {
      const V = LISTA[c], B = D.base(idDe(c)), e = reg(s), insp = e.insp.includes(c), O = ocultos(s, c), K = V.cuentas, lista = red(precioDe(K.neto, obras(muestra(c), B)) * TRATO * (V.codicia || 1)), rebaja = insp ? O.reduce((n, k) => n + OCULTOS[k].cuesta, 0) : 0, T = tuyo(s), precio = lista - rebaja, queda = s.caja + T.valor - precio;
      const msg = s.fin ? 'La partida ha terminado.' : s.eco.fase === 'elige' ? 'Primero elige con qué aerolíneas abre tu aeropuerto.' : T.semanas < MINSEM ? `Nadie compra un aeropuerto sin ver sus cuentas: llevas ${T.semanas} de ${MINSEM} semanas.` : s.mundo.crisis ? 'Resuelve antes la crisis en marcha.' : queda < COLCHON ? `Te faltan ${(COLCHON - queda).toLocaleString('es-ES', { useGrouping: 'always' })} €. Hay que llegar con ${COLCHON.toLocaleString('es-ES', { useGrouping: 'always' })} € para empezar.` : '';
      return { cod: c, id: idDe(c), V, B, insp, ocultos: insp ? O.map(k => OCULTOS[k]) : null, lista, rebaja, precio, venta: T.valor, queda, puede: !msg, msg, cuentas: K };
    }
    const mercado = s => on(s) ? Object.keys(LISTA).filter(c => c !== cod(s) && !reg(s).pasado.some(q => q.cod === c)).sort((a, b) => LISTA[a].orden - LISTA[b].orden).map(c => ficha(s, c)) : [];
    function inspeccionar(s, c) {
      if (!on(s) || !LISTA[c]) return mal('Ese aeropuerto no está en venta.'); if (reg(s).insp.includes(c)) return mal('Ya lo has inspeccionado.'); if (s.caja < INSPECCION) return mal('No tienes dinero suficiente.');
      apunta(s).insp.push(c); s.caja -= INSPECCION; s.semana.inv += INSPECCION; return bien({ n: ocultos(s, c).length });
    }

    // ---------- La mudanza ----------
    // Qué viene contigo. No cambia nada
    function mudanza(s, c) {
      const f = ficha(s, c), cabe = [], vuelve = [], z = { apt: muestra(c), aviones: [] }; let vendidos = 0;
      for (const a of s.aviones) if (!a.rel && D.MODELOS[a.modelo].pista <= f.B.pista && H.alojan(z, z.aviones.concat(a))) { z.aviones.push(a); cabe.push(a); } else { vuelve.push(a); if (a.propio != null) vendidos += H.valorAvion(s, a); }
      const acc = Object.keys(s.bol.acc).reduce((n, k) => n + H.cobro(s, k, s.bol.acc[k]), 0); return Object.assign(f, { cabe, vuelve, vendidos, acc, rutas: Object.keys(s.rutas).length, contratos: s.apt.contratos.filter(q => !q.rival).length });
    }
    function mudar(s, c) {
      if (!on(s) || !LISTA[c] || !mercado(s).some(q => q.cod === c)) return mal('Ese aeropuerto no está en venta.'); const m = mudanza(s, c); if (!m.puede) return mal(m.msg);
      const V = m.V, e = s.eco, mucho = e.fase === 'aire', copia = x => JSON.parse(JSON.stringify(x)), n = H.nueva(s.nombre, s.rng, m.id, s.t), por = Object.keys(s.bol.fus);
      D.tierra = true; n.avisos = []; n.nid = s.nid; n.aviones = m.cabe.map(a => { const b = Object.assign(copia(a), { plan: [], vuelo: null, libre: s.t, puesto: 0, entrega: Math.min(a.entrega, s.t) }); for (const k of ['rel', 'reserva', 'parado', 'pasarela', 'extra']) delete b[k]; return b; });
      n.caja = m.queda; n.prestamo = s.prestamo; n.etapa = s.etapa; n.rep = V.rep; n.sat = V.sat; n.lab = copia(s.lab); for (const k of ['ritmo', 'guiada', 'diarioBN', 'gastosBN']) if (s[k] != null) n[k] = copia(s[k]);
      Object.assign(n.cia, { desc: s.cia.desc, serv: copia(s.cia.serv), marca: copia(s.cia.marca), trip: copia(s.cia.trip).map(t => m.vuelve.some(a => a.id === t.av) ? Object.assign(t, { av: 0 }) : t) });
      n.bol = Object.assign(H.bolsa(n), { tuyo: s.bol.tuyo, en: copia(s.bol.en), fus: copia(s.bol.fus), renta: copia(s.bol.renta), hist: copia(s.bol.hist) });
      const gente = V.cuentas.pax, pasado = reg(s).pasado.concat({ cod: cod(s) || s.base, base: s.base, nombre: D.nombreBase(s.base), hasta: s.t, venta: m.venta, semanas: s.historial.length });
      n.eco = { v: 1, fase: e.fase === 'aire' ? 'aire' : 'tierra', aire: mucho ? e.aire + m.vendidos + m.acc : 0, cias: {}, alq: [], cand: [], subs: [], subOf: [], falta: [], hechos: [], ciudad: '', caja0: n.caja, gente0: gente, ven: { insp: [], pasado } }; if (e.lic) n.eco.lic = 1;
      n.apt = plano(V); n.apt.ofertas = []; H.sincroniza(n); for (const k of por) if (H.esRival(k)) { H.retira(n, k); n.mundo.rivales[k].fus = s.bol.fus[k]; }
      for (const [aer, d, modelo, hora, semanas] of V.vuelos) { H.con().alta(n, aer); const q = H.con().oferta(n, { aer, ciudad: D.DESTINOS[d] ? D.DESTINOS[d].nombre : d, modelo, hora, k: H.con().paga(aer) }, { semanas }); n.apt.ofertas.push(q); P.firmar(n, q.id); }
      for (const c of n.apt.contratos) c.desde = n.t; // ya volaban antes de que llegaras
      // Quien ya te conoce llega con parte de la confianza que te tenía
      for (const a in n.eco.cias) { const z = e.cias[a]; n.eco.cias[a].fe = z ? Math.round(50 + (z.fe - 50) * .5) : 50; }
      for (const a of n.aviones) { const p = P.elegirPuesto(n, a.modelo); a.puesto = p ? p.id : 0; } n.semana.inv = 0;
      const O = ocultos(s, c); for (const k of O) { OCULTOS[k].pon(n, V); if (!m.insp) H.aviso(n, `Sorpresa: ${OCULTOS[k].nombre.toLowerCase()}. ${OCULTOS[k].texto}`, 'mal', false); }
      if (!n.diarioBN) n.diarioBN = { hitos: [], imagenes: [] }; if (!Array.isArray(n.diarioBN.hitos)) n.diarioBN.hitos = []; const h = n.diarioBN.hitos; h.push({ id: 'mudanza' + pasado.length, texto: `Mudanza a ${m.B.nombre}`, n: Math.max(0, ...h.map(q => q.n || 0)) });
      H.con().ofrece(n); H.con().ofrece(n); H.con().propuestas(n, 1); H.aviso(n, `Ya estás en ${m.B.nombre}: el aeropuerto es tuyo.`, 'bien'); return bien({ s: n, sorpresas: m.insp ? 0 : O.length });
    }
    // Las primeras semanas, las rutas propias cuentan con la gente que ya pasaba por aquí
    const gente0 = s => s.eco && s.eco.gente0 || 0;

    // ---------- Nieve ----------
    // Aviso del lunes: cuántos días nevará y qué falta
    function semana(s) {
      if (!D.BASE.nieve) return; let n = 0; for (let i = 0; i < 7; i++) if (P.nieva(s.t + i * DIA + 600)) n++; const k = new Date(H.INICIO + s.t * 60000).getUTCMonth(); if (!n) return;
      const d = P.calc(s.apt), f = ['quitanieves', 'deshielo'].filter(q => !d.L(q).length); H.aviso(s, `${n === 1 ? 'Esta semana nevará un día' : `Esta semana nevará ${n} días`}. ${f.length ? `${f.length === 2 ? 'No tienes quitanieves ni equipo de deshielo' : f[0] === 'quitanieves' ? 'No tienes quitanieves' : 'No tienes equipo de deshielo'}: habrá más retrasos. Se construye en Aviones y pista.` : 'Tus equipos de invierno están listos.'}`, f.length ? 'mal' : 'info');
    }
    const L = Array.isArray, f = Number.isFinite, valido = v => v == null || !!v && L(v.insp) && v.insp.every(c => LISTA[c]) && L(v.pasado) && v.pasado.every(q => q && typeof q.nombre === 'string' && f(q.hasta) && f(q.venta));
    return { on, mercado, tuyo, ficha, inspeccionar, mudanza, mudar, muestra, reg, apunta, ocultos, gente0, semana, valido, obras, MINSEM, INSPECCION, COLCHON, SEMANAS, OBRA, LISTA };
  }
  LISTA.GMZ.cuentas = { pax: 3000, neto: 8500 }; LISTA.LCY.cuentas = { pax: 7800, neto: 44000 }; LISTA.INN.cuentas = { pax: 5200, neto: 23000 };
  const E = { crear, instala, LISTA, OCULTOS }; raiz.Venta = E; if (typeof module !== 'undefined') module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);
