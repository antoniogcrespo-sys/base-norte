// Investigación: proyectos que mejoran la compañía o desbloquean cosas nuevas. No conoce la pantalla.
(function (raiz) {
  const DIA = 1440, SEM = 7 * DIA;
  const RAMAS = { op: { nombre: 'Operaciones', lema: 'Volar cuesta menos y falla menos.' }, com: { nombre: 'Comercial', lema: 'Más viajeros y más ingresos por cada uno.' }, apt: { nombre: 'Terminal', lema: 'Menos colas y viajeros más contentos.' }, pla: { nombre: 'Pista y plataforma', lema: 'Más vuelos y escalas más cortas.' }, neg: { nombre: 'Negocios y energía', lema: 'El aeropuerto ingresa más y gasta menos.' }, exp: { nombre: 'Terreno y obras', lema: 'Más sitio, y más barato.' } };
  const p = (rama, nombre, coste, sem, pide, da, k, mas) => Object.assign({ rama, nombre, coste, sem, pide, da, k }, mas);
  // coste: por semana con un avión. k: lo que cambia. abre: lo que desbloquea
  const PROYECTOS = {
    rutas: p('op', 'Rutas más directas', 6000, 4, '', 'Todos tus vuelos gastan un 5 % menos de combustible.', { comb: .95 }),
    alas: p('op', 'Puntas de ala curvas', 12000, 7, 'rutas', 'Otro 7 % menos de combustible en toda la flota.', { comb: .93 }),
    escala: p('op', 'Escalas más cortas', 8000, 5, '', 'Cada avión está listo cinco minutos antes. Cabe algún vuelo más y se arrastran menos retrasos.', { giro: -5 }),
    averias: p('op', 'Mantenimiento con sensores', 9000, 6, '', 'El mantenimiento de los vuelos baja un 12 % y hay un 30 % menos de imprevistos.', { mant: .88, averias: .7 }),
    puertas: p('op', 'Embarque por dos puertas', 7000, 5, 'escala', 'La gente sube al avión un 40 % más rápido: menos salidas tarde por embarque lento.', { emb: .6 }),
    turnos: p('op', 'Turnos bien encajados', 10000, 6, 'escala', 'Las tripulaciones externas cuestan un 10 % menos.', { trip: .9 }),
    extras: p('com', 'Venta de extras', 6000, 4, '', 'Cada viajero deja 1,20 € más en maletas, asientos y seguros.', { extra: 1.2 }),
    lanza: p('com', 'Lanzamiento de rutas', 5000, 4, '', 'Tus rutas nuevas empiezan con más viajeros y se dan a conocer casi el doble de rápido.', { mat: 1 }),
    club: p('com', 'Club de viajeros', 10000, 6, 'extras', 'Un 6 % más de gente quiere volar contigo en todas tus rutas.', { dem: 1.06 }),
    ligeros: p('com', 'Asientos ligeros', 9000, 6, 'extras', 'Desbloquea una cabina con un 7 % más de asientos y la misma comodidad.', {}, { abre: 'ligeros' }),
    tarifas: p('com', 'Tarifas inteligentes', 14000, 8, 'club', 'Quien reserva tarde paga más: hasta un 6 % más de ingresos con el avión lleno.', { yield: .06 }),
    // Terminal
    quiosco: p('apt', 'Facturación automática', 6000, 4, '', 'Desbloquea la máquina de facturar: recoge maletas sin necesitar personal.', {}, { abre: 'quiosco' }),
    escaner: p('apt', 'Escáner rápido', 9000, 6, 'quiosco', 'Cada control de seguridad atiende a la mitad más de gente por hora.', { con: 2 / 3 }),
    tunel: p('apt', 'Seguridad sin bandejas', 10000, 6, 'escaner', 'Desbloquea el túnel de escaneo para tus controles: con la misma persona pasan dos tercios más de viajeros por hora.', {}, { abre: 'mcontrol' }),
    cara: p('apt', 'Embarque con la cara', 7000, 5, '', 'Desbloquea los arcos de embarque para tus puertas: la gente sube un 40 % más rápido.', {}, { abre: 'mpuerta' }),
    maletas: p('apt', 'Maletas que se ordenan solas', 7000, 5, 'quiosco', 'Desbloquea la entrega rápida en tus cintas: la mitad de espera para quien llega.', {}, { abre: 'mcinta' }),
    robots: p('apt', 'Robots de limpieza', 5000, 4, '', 'Desbloquea la base de robots: friegan la terminal día y noche y ahorran sueldos.', {}, { abre: 'robots' }),
    sala: p('apt', 'Sala vip', 8000, 5, '', 'Desbloquea una sala de pago para la zona de embarque.', {}, { abre: 'sala' }),
    capsulas: p('apt', 'Descanso por horas', 6000, 4, 'sala', 'Desbloquea las cápsulas para dormir en la zona de embarque.', {}, { abre: 'capsulas' }),
    patio: p('apt', 'Jardines interiores', 6000, 4, '', 'Desbloquea el patio verde: cada uno sube el ánimo de todos los que entran.', {}, { abre: 'patio' }),
    // Pista y plataforma
    salida: p('pla', 'Salidas rápidas de pista', 9000, 6, '', 'Cada avión libera la pista un minuto antes: más slots y menos esperas.', { ocup: -1 }),
    toma: p('pla', 'Puestos eléctricos', 9000, 6, '', 'Desbloquea la toma eléctrica y el guiado en tus puestos: el avión está listo 4 minutos antes y cada salida deja dinero.', {}, { abre: 'mtoma' }),
    marco: p('pla', 'Acuerdos con aerolíneas', 9000, 5, 'salida', 'Las nuevas ofertas y pujas de otras compañías pagan un 10 % más por vuelo.', { marco: 1.1 }),
    pista2: p('pla', 'Segunda pista', 14000, 9, 'suelo', 'Permite construir otra pista: los aterrizajes van por ella y los despegues por la de siempre.', {}, { abre: 'pista2' }),
    // Negocios y energía
    libre: p('neg', 'Tiendas libres de impuestos', 8000, 5, '', 'Desbloquea la tienda que más vende, para la zona de embarque.', {}, { abre: 'libre' }),
    cobro: p('neg', 'Tiendas sin caja', 9000, 5, '', 'Desbloquea el cobro sin caja en tus tiendas, cafeterías y restaurantes: venden un 15 % más y atienden antes.', {}, { abre: 'mventa' }),
    digital: p('neg', 'Publicidad a medida', 6000, 4, '', 'Tus pantallas publicitarias cambian de anuncio según quién pasa e ingresan un 50 % más.', { cartel: 1.5 }),
    hotel: p('neg', 'Hotel de aeropuerto', 9000, 5, '', 'Desbloquea el hotel, que ingresa según los viajeros que pasan.', {}, { abre: 'hotel' }),
    carga: p('neg', 'Transporte de mercancías', 10000, 6, '', 'Desbloquea la terminal de carga: cada avión que sale deja dinero.', {}, { abre: 'carga' }),
    solar: p('neg', 'Energía propia', 5000, 4, '', 'Desbloquea las placas solares: rebajan los gastos del aeropuerto.', {}, { abre: 'solar' }),
    luz: p('neg', 'Edificio inteligente', 9000, 6, 'solar', 'Luz y clima solo donde hay gente: mantener el aeropuerto cuesta un 12 % menos.', { casa: .88 }),
    // Terreno y obras
    suelo: p('exp', 'Compra de suelo', 6000, 4, '', 'Las parcelas cuestan un 25 % menos.', { tierra: .75 }),
    este: p('exp', 'Grandes movimientos de tierra', 9000, 5, 'suelo', 'Permite comprar la parcela este.', {}, { abre: 'este' }),
    obra: p('exp', 'Obra prefabricada', 7000, 4, '', 'Ampliar el edificio cuesta un 20 % menos en todas las plantas y se tarda un día menos en las obras largas.', { obra: .8 }),
    tunela: p('exp', 'Tuneladora', 8000, 5, 'obra', 'El sótano, el edificio satélite y sus conexiones cuestan un 25 % menos, y por cada conexión cabe un 40 % más de gente.', { sat: .75, cap: 1.4 }),
    tren: p('exp', 'Conexión ferroviaria', 12000, 7, 'obra', 'Desbloquea la estación de tren del sótano: un 5 % más de viajeros en tus rutas.', {}, { abre: 'estacion' })
  };
  const NADA = { emb: 1, comb: 1, mant: 1, averias: 1, trip: 1, dem: 1, con: 1, marco: 1, tierra: 1, obra: 1, sat: 1, cap: 1, cartel: 1, casa: 1, giro: 0, extra: 0, yield: 0, ocup: 0, mat: 0, abre: {} };
  function crear(D, P, H) {
    const mal = msg => ({ ok: false, msg }), bien = x => Object.assign({ ok: true }, x), memo = new WeakMap();
    const nuevo = () => ({ hechos: [], cur: null, av: {} });
    // Efecto conjunto de todo lo investigado
    function k(s) {
      const L = s.lab && s.lab.hechos; if (!L || !L.length) return NADA; let r = memo.get(L); if (r) return r;
      r = Object.assign({}, NADA, { abre: {} }); for (const id of L) { const q = PROYECTOS[id]; if (q.abre) r.abre[q.abre] = 1; for (const c in q.k) r[c] = NADA[c] === 1 ? r[c] * q.k[c] : r[c] + q.k[c]; } memo.set(L, r); return r;
    }
    // El plano guarda su parte, porque el aeropuerto no conoce a la compañía
    function sincroniza(s) { const q = k(s); s.apt.mej = Object.assign({ emb: q.emb, con: q.con, ocup: q.ocup, marco: q.marco, tierra: q.tierra, obra: q.obra, sat: q.sat, cap: q.cap, cartel: q.cartel, casa: q.casa }, q.abre); s.apt.rev++; }
    const costeSem = (s, id) => Math.round(PROYECTOS[id].coste * (1 + .15 * Math.max(0, s.aviones.length - 1)) / 100) * 100;
    const dias = (s, id) => s.lab.av[id] || 0, faltan = (s, id) => PROYECTOS[id].sem * 7 - dias(s, id), resta = (s, id) => costeSem(s, id) * faltan(s, id) / 7;
    const hecho = (s, id) => s.lab.hechos.includes(id), libre = (s, id) => !hecho(s, id) && (!PROYECTOS[id].pide || hecho(s, PROYECTOS[id].pide));
    function empezar(s, id) { if (!Object.prototype.hasOwnProperty.call(PROYECTOS, id)) return mal('Ese proyecto no existe.'); if (hecho(s, id)) return mal('Ya lo has terminado.'); if (!libre(s, id)) return mal(`Termina antes «${PROYECTOS[PROYECTOS[id].pide].nombre}».`); if (s.caja < costeSem(s, id)) return mal('No tienes dinero para la primera semana.'); const L = s.lab, C = cola(s).filter(x => x !== id); if (L.cur && L.cur !== id) C.unshift(L.cur); L.cur = id; L.cola = C; ordena(s); return bien(); }
    // Proyectos que empezarán solos, en orden. Cada uno necesita que lo suyo esté hecho o vaya antes
    const cola = s => s.lab.cola || [];
    function ordena(s) { const v = new Set(s.lab.hechos.concat(s.lab.cur || [])), r = []; for (const id of cola(s)) if (!v.has(id) && (!PROYECTOS[id].pide || v.has(PROYECTOS[id].pide))) { v.add(id); r.push(id); } s.lab.cola = r; }
    const cabeCola = (s, id) => !!s.lab.cur && !hecho(s, id) && s.lab.cur !== id && !cola(s).includes(id) && (!PROYECTOS[id].pide || hecho(s, PROYECTOS[id].pide) || s.lab.cur === PROYECTOS[id].pide || cola(s).includes(PROYECTOS[id].pide));
    function encolar(s, id) { if (!Object.prototype.hasOwnProperty.call(PROYECTOS, id)) return mal('Ese proyecto no existe.'); if (!s.lab.cur) return empezar(s, id); if (!cabeCola(s, id)) return mal(cola(s).includes(id) || s.lab.cur === id ? 'Ya está en marcha o en la cola.' : hecho(s, id) ? 'Ya lo has terminado.' : `Pon antes «${PROYECTOS[PROYECTOS[id].pide].nombre}».`); s.lab.cola = cola(s).concat(id); return bien(); }
    function desencolar(s, id) { if (!cola(s).includes(id)) return mal('No está en la cola.'); s.lab.cola = cola(s).filter(x => x !== id); ordena(s); return bien(); }
    function parar(s) { if (!s.lab.cur) return mal('No hay ningún proyecto en marcha.'); s.lab.cur = null; ordena(s); return bien(); }
    // Una vez al día: paga la parte del día y avanza. Sin dinero, espera
    function diario(s) {
      const L = s.lab, id = L.cur; if (!id) return; const c = costeSem(s, id) / 7; if (s.caja < c) return; s.caja -= c; s.semana.lab += c; L.av[id] = dias(s, id) + 1; if (faltan(s, id) > 0) return;
      delete L.av[id]; L.cur = null; L.hechos = L.hechos.concat(id); sincroniza(s); const sig = cola(s).find(x => libre(s, x)); if (sig) { L.cur = sig; ordena(s); } H.aviso(s, `Investigación terminada: ${PROYECTOS[id].nombre.toLowerCase()}. ${PROYECTOS[id].da}${sig ? ` Empieza «${PROYECTOS[sig].nombre.toLowerCase()}».` : ''}`, 'bien', true);
    }
    // Lo que daría cada semana con la compañía de hoy. sem es null si no se puede medir en euros
    const con = (s, id) => Object.assign({}, s, { lab: Object.assign({}, s.lab, { hechos: s.lab.hechos.concat(id) }) });
    const optimo = s => { let n = 0; for (const d in s.rutas) { const V = H.vuelosRuta(s, d); if (V.length) n += H.mejorPrecio(s, d, V, { mat: s.rutas[d].mat }).margen; } return n; };
    function valor(s, id) {
      const u = s.historial.slice(-4), media = f => u.length ? u.reduce((n, w) => n + f(w), 0) / u.length : 0;
      if (['rutas', 'alas', 'averias', 'turnos', 'extras', 'tarifas'].includes(id)) return { sem: H.total(con(s, id)) - H.total(s) };
      if (id === 'club') return { sem: optimo(con(s, id)) - optimo(s), nota: 'Si ajustas los precios.' };
      if (id === 'ligeros') { let n = 0, c = 0; for (const a of s.aviones) if (a.plan.length) { const b = H.ligera(s, a); if (b > 0) { n += b; c += H.reforma(a); } } return { sem: n, extra: c, nota: c ? 'La reforma de los aviones se paga aparte.' : '' }; }
      if (id === 'marco') return { sem: s.apt.contratos.reduce((n, c) => n + P.nd(c) * .1 * c.tarifa * (c.fia || 1), 0), nota: 'Se nota al firmar contratos nuevos.' };
      if (id === 'sala') return { sem: media(w => w.est ? w.est.sal : 0) * P.TIPOS.sala.gana * .6 * P.TIPOS.sala.gasto - P.TIPOS.sala.mant, extra: P.TIPOS.sala.coste, nota: 'Construir la sala se paga aparte.' };
      if (id === 'solar') return { sem: -P.TIPOS.solar.mant, extra: P.TIPOS.solar.coste, nota: 'Por cada grupo de placas, que se paga aparte.' };
      const A = s.apt, falta = () => P.sinModerno(A, PROYECTOS[id].abre), cu = L => L.reduce((n, m) => n + P.MODERNO[m.tipo].coste, 0), ma = L => L.reduce((n, m) => n + P.MODERNO[m.tipo].mant, 0), pl = (n, a, b) => `${n} ${n === 1 ? a : b}`;
      if (id === 'cobro') { const L = falta(), V = new Set(L.map(m => m.tipo)); return { sem: L.length ? media(w => Object.keys(w.tiendas || {}).reduce((n, t) => n + (V.has(t) ? w.tiendas[t] : 0), 0)) * .15 - ma(L) : null, extra: cu(L), nota: L.length ? `Si lo pones en ${pl(L.length, 'local', 'tus ' + L.length + ' locales').replace(/^\d+ tus/, 'tus')}, que se paga aparte.` : 'Aún no tienes tiendas.' }; }
      if (id === 'toma') { const L = falta(), v = s.aviones.reduce((n, a) => n + a.plan.length * P.LUZ[D.MODELOS[a.modelo].tam], 0) + A.contratos.reduce((n, c) => n + P.nd(c) * (c.fia || 1) * P.LUZ[D.MODELOS[c.modelo].tam], 0); return { sem: L.length ? v - ma(L) : null, extra: cu(L), nota: `Si equipas ${L.length === 1 ? 'tu puesto' : `tus ${L.length} puestos`}, que se paga aparte.` }; }
      if (id === 'digital') { const n = A.objs.filter(m => m.tipo === 'cartel').length; return n ? { sem: n * 7 * .5 * P.renta(A, 'cartel', A.med || { pax: 0 }), nota: `Con ${n === 1 ? 'la pantalla que tienes' : `las ${n} pantallas que tienes`}.` } : { sem: null, nota: 'Compensa cuando tengas pantallas publicitarias.' }; }
      if (id === 'luz') return { sem: .12 * (P.calc(A).mant + 1500 * P.calc(A).L('solar').length) };
      if (id === 'robots') { const T = P.TIPOS.robots, n = Math.min(T.max, ...A.personal.limpieza); return n ? { sem: n * (2 * P.SUELDO * (A.salario || 1) - T.mant), extra: n * T.coste, nota: `Con ${pl(n, 'base', 'bases')}, que se ${n === 1 ? 'paga' : 'pagan'} aparte, y quitando ${pl(n, 'persona', 'personas')} de limpieza en cada turno.` } : { sem: null, nota: 'Mantiene limpia la terminal sin contratar a nadie.' }; }
      if (id === 'capsulas') { const T = P.TIPOS.capsulas; return { sem: media(w => w.est ? w.est.sal : 0) * T.gana * .6 * T.gasto - T.mant, extra: T.coste, nota: 'Construirlas se paga aparte.' }; }
      if (id === 'patio') return { sem: null, nota: 'Más satisfacción es más reputación, y con ella más gente quiere volar contigo.' };
      if (id === 'pista2') return { sem: null, nota: A.p2 ? 'Ya la tienes.' : 'Compensa con mucho tráfico, cuando los aviones se esperan unos a otros.' };
      if (id === 'tunela') return { sem: null, nota: 'Compensa si vas a excavar o a hacer un satélite.' };
      const T = P.TIPOS[PROYECTOS[id].abre], dia = s.apt.med || { pax: 0, vue: 0, car: 0 };
      if (id === 'libre') return { sem: media(w => w.est ? w.est.sal : 0) * T.gana * .75 * T.gasto - T.mant, extra: T.coste, nota: 'Construir la tienda se paga aparte.' };
      if (id === 'hotel' || id === 'carga') return { sem: 7 * P.renta(s.apt, id, dia) - T.mant, extra: T.coste, nota: `Construir ${id === 'hotel' ? 'el hotel' : 'la terminal de carga'} se paga aparte.` };
      if (id === 'tren') return { sem: optimo(Object.assign({}, s, { apt: H.con(s.apt, 'estacion') })) - optimo(s) - T.mant, extra: T.coste, nota: 'La estación y el sótano se pagan aparte.' };
      if (id === 'suelo') return { sem: null, nota: 'Compensa si vas a comprar terreno.' }; if (id === 'este') return { sem: null, nota: 'Sitio para unos doce puestos más.' }; if (id === 'obra') return { sem: null, nota: 'Compensa si vas a levantar plantas.' };
      const q = u.reduce((z, w) => { const c = w.colas; if (c) { z.f[0] += c.facturacion[0]; z.f[1] += c.facturacion[1]; z.c[0] += c.control[0]; z.c[1] += c.control[1]; } return z; }, { f: [0, 0], c: [0, 0] }), e = z => z[0] ? z[1] / z[0] : 0, m = n => `${Math.round(n)} ${Math.round(n) === 1 ? 'minuto' : 'minutos'}`;
      if (id === 'cara') { const n = media(w => w.causas ? w.causas.terminal : 0), L = falta(); return { sem: null, nota: `${u.length ? `Ahora el embarque lento te cuesta ${m(n)} de retraso por semana. ` : ''}Instalarlo en ${L.length === 1 ? 'tu puerta' : `tus ${L.length} puertas`} se paga aparte.` }; }
      if (id === 'maletas') return { sem: null, nota: 'Quien llega sale antes y más contento. Instalarla en cada cinta se paga aparte.' };
      if (id === 'puertas') { const n = media(w => w.causas ? w.causas.terminal : 0); return { sem: null, nota: u.length ? `Ahora el embarque lento te cuesta ${m(n)} de retraso por semana.` : 'Útil con aviones grandes.' }; }
      if (id === 'quiosco') return { sem: null, nota: u.length ? `Ahora la espera media en facturación es de ${m(e(q.f))}.` : 'Acorta las colas de facturación.' };
      if (id === 'escaner' || id === 'tunel') return { sem: null, nota: u.length ? `Ahora la espera media en seguridad es de ${m(e(q.c))}.` : 'Acorta las colas de seguridad.' };
      if (id === 'salida') { const o = P.calc(s.apt).ocup; return { sem: null, nota: `De ${Math.floor(30 / o)} a ${Math.floor(30 / Math.max(2, o - 1))} slots cada media hora.` }; }
      if (id === 'lanza') return { sem: null, nota: 'Útil si piensas abrir rutas pronto.' };
      return { sem: null, nota: `Ganas unas ${dec(s.aviones.reduce((n, a) => n + a.plan.length, 0) * 5 / 60)} horas de avión por semana.` };
    }
    const dec = n => n.toFixed(1).replace('.', ',').replace(',0', '');
    // Todos los proyectos con su coste, su efecto y cuál se recupera antes
    function lista(s) {
      const L = Object.keys(PROYECTOS).map(id => { const h = hecho(s, id), v = h ? {} : valor(s, id), q = resta(s, id); return Object.assign({ id, hecho: h, libre: libre(s, id), enCola: cola(s).indexOf(id), cabeCola: cabeCola(s, id), coste: costeSem(s, id), dias: dias(s, id), faltan: faltan(s, id), resta: q, vuelve: v.sem > 0 ? Math.ceil((q + (v.extra || 0)) / v.sem) : null }, v); });
      const c = L.filter(x => x.libre && x.vuelve != null && x.vuelve <= 78).sort((a, b) => a.vuelve - b.vuelve)[0]; if (c) c.mejor = 1; return L;
    }
    const valido = L => !!L && Array.isArray(L.hechos) && new Set(L.hechos).size === L.hechos.length && L.hechos.every(id => typeof id === 'string' && Object.prototype.hasOwnProperty.call(PROYECTOS, id)) && (L.cur === null || Object.prototype.hasOwnProperty.call(PROYECTOS, L.cur) && !L.hechos.includes(L.cur)) && !!L.av && typeof L.av === 'object' && Object.keys(L.av).every(id => Object.prototype.hasOwnProperty.call(PROYECTOS, id) && Number.isFinite(L.av[id]) && L.av[id] >= 0) && (L.cola == null || Array.isArray(L.cola) && new Set(L.cola).size === L.cola.length && L.cola.every(id => typeof id === 'string' && Object.prototype.hasOwnProperty.call(PROYECTOS, id) && !L.hechos.includes(id) && id !== L.cur));
    return { nuevo, k, sincroniza, costeSem, empezar, encolar, desencolar, cola, parar, diario, valor, lista, libre, hecho, valido };
  }
  const E = { RAMAS, PROYECTOS, crear }; raiz.Investigacion = E; if (typeof module !== 'undefined') module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);
