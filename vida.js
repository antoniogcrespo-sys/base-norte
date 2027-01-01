// La vida de la terminal: sucesos que se deciden y retos con premio. No conoce la pantalla.
(function (raiz) {
  const DIA = 1440, SEM = 7 * DIA, H = 60;
  function crear(D, P, X) {
    const mal = msg => ({ ok: false, msg }), cl = (x, a, b) => Math.max(a, Math.min(b, x)), DIAS = ['el lunes', 'el martes', 'el miércoles', 'el jueves', 'el viernes', 'el sábado', 'el domingo'];
    // Azar propio: ni los sucesos ni los retos cambian el resto de la partida
    function azar(V) { V.rng = (V.rng + 0x6D2B79F5) | 0; let t = Math.imul(V.rng ^ V.rng >>> 15, 1 | V.rng); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
    const nuevo = s => ({ rng: (s.rng ^ 0x2f9a31) | 0, nid: 1, ev: [], ef: [], ult: [], retos: [], ofr: [], hechos: [], desde: s.t });
    const V = s => s.apt.vt || (s.apt.vt = nuevo(s)), ult = s => s.historial[s.historial.length - 1], suma = L => (L || []).reduce((a, b) => a + b, 0);
    const pasan = w => w && w.est ? suma(w.est.segN) : 0, espera = w => pasan(w) ? suma(w.est.segT) / pasan(w) : 0, satis = w => w && w.satN > 30 ? w.satS / w.satN : null;
    const eur = n => Math.round(n).toLocaleString('es-ES', { useGrouping: 'always' }) + ' €', hora = t => String(Math.floor(t % DIA / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'), cuando = t => DIAS[Math.floor(t % SEM / DIA)];

    // ---------- Sucesos ----------
    // o(id, título, detalle, coste, efecto). La última salida siempre es gratis: vale si no se decide nada.
    // Efecto: ritmo (minutos por persona en mostradores y controles), h (satisfacción), ventas, niebla, roto (minutos sin funcionar)
    const o = (id, titulo, detalle, coste, ef = {}) => ({ id, titulo, detalle, coste, ef });
    const SUCESOS = {
      cinta: { obj: 'cinta', corto: 'Cinta averiada', titulo: 'Una cinta de equipaje está a punto de pararse', h: 9, dura: 36 * H, si: d => d.L('cinta').length,
        texto: e => `El motor hace un ruido muy feo. Mantenimiento calcula que se parará ${cuando(e.desde)} por la mañana.`,
        op: k => [o('urgente', 'Cambiar el motor esta noche', 'Nadie notará nada.', 1400 * k), o('turno', 'Repararla con calma', 'Estará parada medio día.', 500 * k, { roto: 6 * H }), o('esperar', 'Usarla hasta que se pare', 'Estará parada día y medio, y el equipaje tardará más.', 0, { roto: 36 * H })] },
      control: { obj: 'control', corto: 'Control averiado', titulo: 'El escáner de un control falla', h: 6, dura: 24 * H, si: d => d.L('control').length > 1,
        texto: e => `Da falsas alarmas. Habrá que apagarlo ${cuando(e.desde)}.`,
        op: k => [o('urgente', 'Traer un escáner de repuesto', 'El control no llega a cerrar.', 1700 * k), o('turno', 'Repararlo por la mañana', 'Cerrado cinco horas. Los demás controles se reparten la cola.', 600 * k, { roto: 5 * H }), o('esperar', 'Esperar al servicio técnico', 'Cerrado un día entero.', 0, { roto: 24 * H })] },
      fuga: { obj: 'aseos', corto: 'Aseos cerrados', titulo: 'Hay una fuga de agua en unos aseos', h: 8, dura: 20 * H, si: d => d.L('aseos').length,
        texto: e => `Hay un charco y va a más. Sin arreglo, habrá que cerrarlos ${cuando(e.desde)}.`,
        op: k => [o('urgente', 'Llamar al fontanero ya', 'Queda arreglado antes de abrir.', 700 * k), o('esperar', 'Poner el cartel de cerrado', 'Cerrados casi un día. Si no hay otros aseos cerca, molestará.', 0, { roto: 20 * H })] },
      niebla: { fuera: 1, corto: 'Niebla', titulo: 'Se espera niebla en el aeropuerto', h: 7, dura: 4 * H, si: () => true,
        texto: e => `La previsión anuncia niebla cerrada ${cuando(e.desde)} de 07:00 a 11:00. Con poca visibilidad, los aviones usan la pista más separados.`,
        op: k => [o('guia', 'Reforzar la guía en tierra', 'Coches guía y más personal: casi no se notará.', 2200 * k, { niebla: .25 }), o('esperar', 'Separar más los vuelos', 'Retrasos de unos minutos durante esas horas.', 0, { niebla: .8 })] },
      avalancha: { corto: 'Llega mucha gente', titulo: 'Mucha gente llegará a la vez', h: 6, dura: 6 * H, si: () => true,
        texto: e => `${cuando(e.desde).replace(/^e/, 'E')} cortan un carril de la carretera por la mañana. Quien viaje saldrá antes de casa y llegará de golpe.`,
        op: k => [o('refuerzo', 'Traer refuerzos', 'Mostradores y controles atenderán a su ritmo normal.', 1000 * k, { ritmo: .97 }), o('agua', 'Agua y azafatas en las colas', 'La cola irá lenta, pero sentará mejor.', 350 * k, { ritmo: 1.3, h: 3 }), o('nada', 'Seguir como siempre', 'Hasta las 12:00 las colas irán un 30 % más lentas.', 0, { ritmo: 1.3 })] },
      famoso: { ver: 1, corto: 'Visita famosa', titulo: 'Una cantante muy conocida pasará por aquí', h: 11, dura: 4 * H, si: () => true,
        texto: e => `Vuela ${cuando(e.desde)} a mediodía y su representante pregunta cómo organizar su paso por la terminal.`,
        op: k => [o('firma', 'Montar una firma de discos', 'Las tiendas venden más, pero las colas se entretienen.', 500 * k, { ventas: 1.45, ritmo: 1.1, h: 2 }), o('privado', 'Llevarla por un paso privado', 'Queda encantada y lo cuenta. Sube tu reputación.', 1200 * k, { rep: 1 }), o('nada', 'Que pase como cualquiera', 'Unas fotos y poco más.', 0, { ritmo: 1.05, h: 1 })] },
      coro: { ver: 1, corto: 'Canta un coro', titulo: 'Un coro escolar quiere cantar en la terminal', h: 10, dura: 3 * H, si: () => true,
        texto: e => `Son veinte y vendrían ${cuando(e.desde)} por la mañana.`,
        op: k => [o('escenario', 'Ponerles un pequeño escenario', 'Gusta mucho y la gente se queda por las tiendas.', 450 * k, { h: 5, ventas: 1.2 }), o('si', 'Dejarles un rincón', 'Alegra la mañana y no cuesta nada.', 0, { h: 3 }), o('nada', 'Decir que otro día', 'No pasa nada.', 0)] },
      perro: { ver: 1, corto: 'Un perro suelto', titulo: 'Un perro anda suelto por la terminal', h: 9, dura: 3 * H, si: () => true,
        texto: e => `Viaja ${cuando(e.desde)} con una familia y ya se escapó del transportín en la ida.`,
        op: k => [o('cuidador', 'Tener cerca a un cuidador', 'Lo calma enseguida y la gente aplaude.', 220 * k, { h: 3 }), o('nada', 'Que lo busque su familia', 'Correteará un rato y ensuciará algo.', 0, { h: -1, sucio: 8 })] },
      encuentro: { ver:1, corto:'Reencuentro', titulo:'Una familia prepara una bienvenida', h:10, dura:2*H, si:()=>true,
        texto:e=>'Después de un año fuera, dos hermanos vuelven '+cuando(e.desde)+'. Sus amigos quieren recibirlos con pancartas.',
        op:k=>[o('zona','Reservar un punto de encuentro','Mejora el ambiente y queda paso libre.',220*k,{h:4}),o('libre','Recibirlos en el vestíbulo','Habrá alegría y algo de atasco.',0,{h:1,ritmo:1.04})] },
      objetos: { ver:1, corto:'Maletas iguales', titulo:'Dos grupos viajan con maletas idénticas', h:12, dura:3*H, si:()=>true,
        texto:e=>'Los dos equipos llegan '+cuando(e.desde)+' con la misma equipación. En la ida ya intercambiaron tres bolsas.',
        op:k=>[o('etiquetas','Preparar etiquetas de colores','Recogen su equipaje sin confusiones.',180*k,{h:2}),o('turnos','Comprobar las bolsas por turnos','La espera causa algunas quejas.',0,{h:-2})] },
      excursion: { ver:1, corto:'Excursión', titulo:'Llegan tres autobuses escolares', h:7, dura:2*H, si:()=>true,
        texto:e=>'Los alumnos harán su primer viaje en avión '+cuando(e.desde)+'. Los profesores quieren mantener juntos los grupos.',
        op:k=>[o('guia','Asignar un guía a cada clase','Mejoran las colas y la experiencia.',450*k,{ritmo:.92,h:2}),o('libre','Recibir a las clases en la cola general','El control irá más lento durante dos horas.',0,{ritmo:1.13})] },
      enlace: { ver:1, corto:'Escala breve', titulo:'Varios viajeros tienen muy poco margen de escala', h:13, dura:2*H, si:()=>true,
        texto:e=>'Hay un cambio de horarios '+cuando(e.desde)+'. Un grupo pide indicaciones para llegar a su segunda puerta.',
        op:k=>[o('guia','Destinar personal de apoyo','La gente se orienta mejor y las colas avanzan más deprisa.',380*k,{h:3,ritmo:.95}),o('panel','Señalizar la ruta con carteles','Las dudas ralentizan la atención.',0,{ritmo:1.05})] },
      apoyo: { ver:1, corto:'Asistencia', titulo:'Un grupo necesita ayuda con el equipaje', h:9, dura:3*H, si:()=>true,
        texto:e=>'Una asociación de mayores llega '+cuando(e.desde)+' con varias maletas por persona.',
        op:k=>[o('carros','Reforzar el servicio de asistencia','Los viajeros lo agradecen y tienen tiempo para las tiendas.',300*k,{h:3,ventas:1.09}),o('turnos','Organizar turnos de ayuda','El personal tardará más en atender al resto.',0,{ritmo:1.07})] },
      demora: { ver:1, corto:'Espera larga', titulo:'Una expedición deportiva llega con horas de adelanto', h:12, dura:4*H, si:()=>true,
        texto:e=>'Han adelantado su regreso en autobús '+cuando(e.desde)+' y buscan dónde descansar hasta su vuelo.',
        op:k=>[o('merienda','Ofrecer vales de merienda','Los acompañantes también consumen en los locales.',500*k,{ventas:1.3,h:3}),o('libre','Usar la sala común','Quedan menos asientos y algunos viajeros se quejan.',0,{h:-2})] },
      rodaje: { ver: 1, corto: 'Rodaje de una película', titulo: 'Quieren rodar una película en tu terminal', h: 8, dura: 9 * H, si: () => true,
        texto: e => `La productora vendría ${cuando(e.desde)} y paga por adelantado.`,
        op: k => [o('todo', 'Cederles la terminal', 'Pagan bien, pero cortarán el paso a ratos.', -5200 * k, { ritmo: 1.35, h: -4 }), o('rincon', 'Cederles una esquina', 'Pagan menos y apenas molestan.', -1900 * k, { ritmo: 1.06, h: 1 }), o('nada', 'Decir que no', 'Todo sigue igual.', 0)] }
    };
    const tam = s => cl(pasan(ult(s)) / 7 / 350, .7, 6);
    const redondo = n => Math.sign(n) * Math.max(100, Math.round(Math.abs(n) / 50) * 50);
    // Lo que valdría cada salida: lo que se paga más lo que la satisfacción y las ventas mueven esa semana
    function estima(s, e, q) {
      const u = ult(s), E = q.ef, dia = Math.max(.08, Math.min(1, (e.hasta - e.desde) / (18 * H))) / 7; if (!u) return -q.coste; const cola = Math.min(9, espera(u));
      let pts = E.h || 0; if (E.ritmo) pts -= Math.max(0, E.ritmo - 1) * (9 + cola * 2); if (E.sucio) pts -= 1; if (E.niebla) pts -= E.niebla * 6; let d = dia; if (E.roto) { const n = P.calc(s.apt).L(e.tipo).length; pts -= (e.tipo === 'cinta' ? 7 : e.tipo === 'control' ? 8 + cola : 4) / Math.max(1, n); d = E.roto / (18 * H) / 7; }
      return -q.coste + pts * d * .35 / 200 * (u.ing || 0) * 4 + (E.ventas ? (E.ventas - 1) * (u.com || 0) * dia : 0) + (E.rep || 0) * .005 * (u.ing || 0) * 4;
    }
    function opciones(s, e) { const L = SUCESOS[e.tipo].op(e.k).map(q => Object.assign(q, { coste: q.coste ? redondo(q.coste) : 0 })); let b = null; for (const q of L) { q.puede = q.coste <= 0 || !X.pobre(s, q.coste); q.vale = estima(s, e, q); if (q.puede && (!b || q.vale > b.vale)) b = q; } if (b) b.mejor = 1; return L; }
    const suceso = (s, e) => { const T = SUCESOS[e.tipo], L = opciones(s, e); return { id: e.id, tipo: e.tipo, titulo: T.titulo, texto: T.texto(e), cuando: `${cuando(e.desde)} a las ${hora(e.desde)}`, opciones: L, dec: e.dec, elegida: e.dec && L.find(q => q.id === e.dec), e }; };
    const pendientes = s => s.apt.vt ? s.apt.vt.ev.filter(e => !e.dec && s.t < e.desde).map(e => suceso(s, e)) : [];
    const enMarcha = s => s.apt.vt ? s.apt.vt.ev.filter(e => s.t >= e.desde && s.t < e.hasta && e.dec) : [];
    // Un claro del suelo donde se vea sin tapar el paso a nadie
    function claro(s, V) { const A = s.apt, d = P.calc(A), L = []; for (let y = P.Y0 + 1; y < P.Y1 - 1; y++) for (let x = P.X0 + 1; x < P.X1 - 1; x++) { if (!d.suelo[P.ix(x, y)]) continue; let n = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const i = P.ix(x + a, y + b); if (d.suelo[i] && !d.ocu[i] && !d.cinta.has(i)) n++; } if (n === 9) L.push([x, y, d.suelo[P.ix(x, y)]]); } const Q = L.filter(q => q[2] === 1), R = Q.length ? Q : L; return R.length ? R[Math.floor(azar(V) * R.length)] : null; }
    function lanza(s, tipo, dia) {
      const v = V(s), T = SUCESOS[tipo], d = P.calc(s.apt); if (!T || !T.si(d)) return null; const L = T.obj ? d.L(tipo === 'fuga' ? 'aseos' : tipo) : null, sem = Math.floor(s.t / SEM) * SEM; let desde = sem + dia * DIA + T.h * H; if (desde <= s.t) desde += SEM; const e = { id: v.nid++, tipo, desde, hasta: desde + T.dura, k: Math.round(tam(s) * 10) / 10 };
      if (L) e.o = L[Math.floor(azar(v) * L.length)].id; if (T.ver) { const c = claro(s, v); if (!c) return null; e.x = c[0]; e.y = c[1]; } v.ev.push(e); v.ult.unshift(tipo); v.ult.length = Math.min(4, v.ult.length); return e;
    }
    function semanaNueva(s) {
      const v = V(s), u = ult(s); if (!u || !u.vuelos || s.t - v.desde < SEM || pasan(u) < 120) return; const n = azar(v) < .72 ? azar(v) < .22 ? 2 : 1 : 0; const libre = [1, 2, 3, 4, 5];
      for (let i = 0; i < n; i++) { const d = P.calc(s.apt), T = Object.keys(SUCESOS).filter(k => !v.ult.includes(k) && SUCESOS[k].si(d)), tipo = T[Math.floor(azar(v) * T.length)], dia = libre.splice(Math.floor(azar(v) * libre.length), 1)[0]; if (tipo) lanza(s, tipo, dia); }
      if (v.ofr.length < 3 && (u.n || Math.round(s.t / SEM)) % 2 === 0) ofrece(s);
    }
    const paga = (s, c, tick) => { if (!c) return; if (c > 0) { s.caja -= c; s.semana.cris += c; } else { if (!tick) s.caja -= c; s.semana.com -= c; s.semana.tiendas.sucesos = (s.semana.tiendas.sucesos || 0) - c; } };
    function decidir(s, id, op, tick) { const v = V(s), e = v.ev.find(q => q.id === +id); if (!e || e.dec) return mal('Ese suceso ya está decidido.'); const q = opciones(s, e).find(z => z.id === op); if (!q) return mal('Opción no válida.'); if (!q.puede) return mal('No tienes dinero suficiente.'); e.dec = op; e.pago = q.coste; paga(s, q.coste, tick); return { ok: true, res: `${q.titulo}. ${q.detalle}` }; }
    function empieza(s, e) {
      const v = V(s); if (!e.dec) { const L = opciones(s, e); decidir(s, e.id, L[L.length - 1].id, 1); e.solo = 1; } const q = opciones(s, e).find(z => z.id === e.dec), E = q.ef; e.va = 1;
      if (E.roto) { const m = P.calc(s.apt).ids.get(e.o); if (m) { m.roto = s.t + E.roto; e.hasta = m.roto; } } else if (e.o) { e.hasta = e.desde; } if (E.sucio) s.apt.limpio = Math.max(0, s.apt.limpio - E.sucio); if (E.rep) s.rep = Math.min(98, s.rep + E.rep);
      if (E.ritmo || E.h || E.ventas || E.niebla) v.ef.push({ desde: e.desde, hasta: e.hasta, ritmo: E.ritmo || 1, h: E.h || 0, ventas: E.ventas || 1, niebla: E.niebla || 0 });
    }
    function tick(s) {
      if (!s.apt.vt) V(s); const v = s.apt.vt; if (s.t % SEM === 0) semanaNueva(s); if (!v.ev.length && !v.ef.length) return;
      for (const e of v.ev) if (!e.va && s.t >= e.desde) empieza(s, e);
      if (v.ev.some(e => s.t >= e.hasta)) for (const e of v.ev.slice()) if (s.t >= e.hasta) { v.ev.splice(v.ev.indexOf(e), 1); const q = SUCESOS[e.tipo].op(e.k).find(z => z.id === e.dec); v.hechos.unshift({ t: s.t, titulo: SUCESOS[e.tipo].titulo, texto: q ? `${q.titulo}. ${q.detalle}` : '' }); v.hechos.length = Math.min(8, v.hechos.length); }
      if (v.ef.length && v.ef[0].hasta <= s.t) v.ef = v.ef.filter(e => e.hasta > s.t);
    }
    const niebla = s => { const v = s.apt.vt; if (!v) return 0; let n = 0; for (const e of v.ef) if (e.niebla && s.t >= e.desde && s.t < e.hasta) n = Math.max(n, e.niebla); return n; };

    // ---------- Retos: nadie obliga a cogerlos y no cumplirlos no cuesta nada ----------
    // crea(): datos del reto o null si no toca. mira(w): [lo conseguido, lo pedido, si basta con menos]
    const media = (s, f) => { const L = s.historial.slice(-4).map(f).filter(Number.isFinite); return L.length ? L.reduce((a, b) => a + b, 0) / L.length : 0; };
    const medio = n => n.toFixed(1).replace('.', ','), num = n => Math.round(n).toLocaleString('es-ES', { useGrouping: 'always' });
    const RETOS = {
      equipo: { titulo: 'Viaja el equipo de fútbol', sem: 2, k: 1, crea: s => ({ esp: Math.max(2.5, Math.round(media(s, espera) * .8 * 2) / 2), sat: Math.round(Math.min(80, Math.max(50, s.sat))) }), texto: r => `El equipo y su afición quieren pasar sin agobios. En una semana, que la espera en seguridad no pase de ${medio(r.esp)} minutos de media y la satisfacción llegue a ${r.sat}.`, mira: (s, w, r) => [[`Espera: ${medio(espera(w))} de ${medio(r.esp)} min`, pasan(w) > 50 && espera(w) <= r.esp], [`Satisfacción: ${Math.round(satis(w) || 0)} de ${r.sat}`, (satis(w) || 0) >= r.sat]], a: 'colas', t: 'Ver las colas' },
      puente: { titulo: 'Puente de mucho viaje', sem: 4, k: 1.3, crea: s => { const m = media(s, w => w.pax); return m > 150 ? { pax: Math.round(m * 1.12 / 10) * 10, punt: 70 } : null; }, texto: r => `Lleva en una semana a ${num(r.pax)} viajeros en tus vuelos, un 12 % más que ahora, y que salgan a su hora al menos el ${r.punt} %.`, mira: (s, w, r) => [[`Viajeros: ${num(w.pax)} de ${num(r.pax)}`, w.pax >= r.pax], [`A su hora: ${w.vuelos ? Math.round(100 - 100 * w.tarde / w.vuelos) : 0} % de ${r.punt} %`, !!w.vuelos && 100 - 100 * w.tarde / w.vuelos >= r.punt]], a: 'ir', v: 'horario', t: 'Ver horarios' },
      estrellas: { titulo: 'Tres estrellas para tu terminal', sem: 8, k: 1.8, rep: 2, segs: 2, crea: s => s.sat < 86 ? { sat: Math.min(88, Math.round(Math.max(60, s.sat + 6))) } : null, texto: r => `Una revista puntúa aeropuertos. Mantén la satisfacción en ${r.sat} o más durante dos semanas seguidas. Además sube tu reputación.`, mira: (s, w, r) => [[`Satisfacción: ${Math.round(satis(w) || 0)} de ${r.sat}`, (satis(w) || 0) >= r.sat]], a: 'pest', v: 'construir', t: 'Mejorar la terminal' },
      tiendas: { titulo: 'Escaparate local', sem: 5, k: 1, crea: s => { const m = media(s, w => w.com); return m > 400 ? { com: Math.round(m * 1.2 / 100) * 100 } : null; }, texto: r => `La cámara de comercio premia a quien mueva las tiendas. Vende ${num(r.com)} € en una semana, un 20 % más que ahora.`, mira: (s, w, r) => [[`Ventas: ${num(w.com)} de ${num(r.com)} €`, w.com >= r.com]], a: 'locales', t: 'Ajustar los locales' },
      limpieza: { titulo: 'Terminal impecable', sem: 4, k: .7, segs: 2, crea: s => ({ lim: 88 }), texto: r => `Termina dos semanas seguidas con la limpieza al ${r.lim} % o más.`, mira: (s, w, r) => [[`Limpieza: ${Math.round(s.apt.limpio)} % de ${r.lim} %`, s.apt.limpio >= r.lim]], a: 'pest', v: 'personal', t: 'Ver el personal' },
      nadie: { titulo: 'Que nadie pierda su vuelo', sem: 4, k: .9, segs: 2, crea: s => pasan(ult(s)) > 300 ? {} : null, texto: () => 'Dos semanas seguidas sin que ningún viajero pierda el vuelo por llegar tarde a la puerta.', mira: (s, w) => [[`Vuelos perdidos: ${w.noEmb || 0}`, !w.noEmb && pasan(w) > 100]], a: 'colas', t: 'Ver las colas' },
      visita: { titulo: 'Escala perfecta', sem: 5, k: 1, crea: s => { const n = Math.round(media(s, w => w.visitas)); return s.apt.contratos.length ? { n: Math.max(5, n) } : null; }, texto: r => `Atiende en una semana ${r.n} vuelos de otras compañías sin desviar ninguno y con menos de uno de cada diez tarde.`, mira: (s, w, r) => [[`Vuelos atendidos: ${w.visitas} de ${r.n}`, w.visitas >= r.n], [`Desviados: ${w.desvios}`, !w.desvios], [`Tarde: ${w.visTarde}`, w.visTarde <= w.visitas / 10]], a: 'pest', v: 'aerolineas', t: 'Ver contratos' },
      compania: { titulo: 'Una compañía busca aeropuerto', sem: 8, k: .8, contrato: 1, crea: (s, az) => {
        const d = P.calc(s.apt), L = [['pasarela', 'un puesto con pasarela', d.puestos.some(p => p.modo === 'pasarela')], ['sala', 'una sala vip', d.L('sala').length], ['puestoG', 'un puesto grande', d.puestos.some(p => p.tam >= 2)], ['especial', 'una cafetería de especialidad', d.L('cafeteria').some(m => m.loc && m.loc.e === 2)], ['restaurante', 'un restaurante', d.L('restaurante').length], ['infantil', 'una zona infantil', d.L('infantil').length]].filter(q => !q[2]);
        if (!L.length) return null; const q = L[Math.floor(az() * L.length)]; return { pide: q[0], que: q[1], aer: ['Atlantia', 'Nórdica Air', 'Solvía', 'Aeris Europa', 'Costa Azul'][Math.floor(az() * 5)] }; },
        texto: r => `${r.aer} vendría si tuvieras ${r.que}. Si lo consigues, paga un premio y te hace una oferta mejor que las normales.`, mira: (s, w, r) => { const d = P.calc(s.apt), ok = { pasarela: () => d.puestos.some(p => p.modo === 'pasarela'), puestoG: () => d.puestos.some(p => p.tam >= 2), especial: () => d.L('cafeteria').some(m => m.loc && m.loc.e === 2) }[r.pide] || (() => d.L(r.pide).some(m => !(m.listo > s.t) || m.hecho)); return [[`Tener ${r.que}`, !!ok()]]; }, a: 'pest', v: 'construir', t: 'Construir' }
    };
    const premio = (s, k) => Math.round(cl(((ult(s) || {}).ing || 0) * .05, 3000, 42000) * RETOS[k].k / 500) * 500;
    function ofrece(s) { const v = V(s), ya = new Set(v.ofr.concat(v.retos).map(r => r.tipo)), T = Object.keys(RETOS).filter(k => !ya.has(k) && k !== v.ultR); while (T.length && v.ofr.length < 3) { const k = T.splice(Math.floor(azar(v) * T.length), 1)[0], r = RETOS[k].crea(s, () => azar(v)); if (r) v.ofr.push(Object.assign(r, { id: v.nid++, tipo: k, premio: premio(s, k) })); } }
    const reto = (s, r) => { const T = RETOS[r.tipo]; return { id: r.id, tipo: r.tipo, titulo: T.titulo, texto: T.texto(r), premio: r.premio, sem: T.sem, quedan: r.hasta ? Math.max(0, Math.ceil((r.hasta - s.t) / SEM)) : T.sem, segs: T.segs || 1, van: r.van || 0, a: T.a, v: T.v, t: T.t, mira: r.hasta ? T.mira(s, s.semana.vuelos || !ult(s) ? s.semana : ult(s), r) : [] }; };
    const retos = s => { const v = s.apt.vt; return v ? { ofr: v.ofr.map(r => reto(s, r)), activos: v.retos.map(r => reto(s, r)), hechos: v.hechos } : { ofr: [], activos: [], hechos: [] }; };
    function aceptar(s, id) { const v = V(s), r = v.ofr.find(q => q.id === +id); if (!r) return mal('Ese reto ya no está.'); if (v.retos.length >= 3) return mal('Ya llevas tres retos. Termina o deja uno antes.'); v.ofr.splice(v.ofr.indexOf(r), 1); r.hasta = (Math.ceil(s.t / SEM) + RETOS[r.tipo].sem) * SEM; r.van = 0; v.retos.push(r); return { ok: true }; }
    function dejar(s, id) { const v = V(s), i = v.retos.findIndex(q => q.id === +id); if (i < 0) return mal('Ese reto ya no está.'); v.retos.splice(i, 1); return { ok: true }; }
    function otros(s) { const v = V(s); if (s.t < (v.pide || 0)) return mal('Esta semana ya has pedido otros. Prueba la que viene.'); v.pide = (Math.floor(s.t / SEM) + 1) * SEM; v.ofr = []; ofrece(s); return v.ofr.length ? { ok: true } : mal('Ahora mismo no hay más retos.'); }
    // Al cerrar la semana, antes de hacer cuentas
    function cierre(s, w) {
      const v = s.apt.vt; if (!v || !v.retos.length) return; for (const r of v.retos.slice()) {
        const T = RETOS[r.tipo], ok = T.mira(s, w, r).every(q => q[1]); r.van = ok ? (r.van || 0) + 1 : 0;
        if (r.van >= (T.segs || 1)) { v.retos.splice(v.retos.indexOf(r), 1); v.ultR = r.tipo; s.caja += r.premio; w.com += r.premio; w.tiendas.retos = (w.tiendas.retos || 0) + r.premio; if (T.rep) s.rep = Math.min(98, s.rep + T.rep);
          if (T.contrato) { const A = s.apt, d = P.calc(A), mo = d.puestos.some(p => p.tam >= 2) && D.MODELOS.A320.pista <= D.BASE.pista ? 'A320' : 'ATR', ci = D.BASE.libre && D.BASE.ciudades.length ? D.BASE.ciudades : null, q = { id: A.nid++, aer: r.aer, ciudad: ci ? ci[r.id % ci.length] : A.ofertas[0] ? A.ofertas[0].ciudad : 'Lisboa', modelo: mo, hora: 660, tarifa: mo === 'A320' ? 1250 : 640, porPax: 3.4, semanas: 12, ...(s.eco && s.eco.v === 2 ? { dias: [1, 5] } : {}) }; A.ofertas.unshift(q); }
          v.hechos.unshift({ t: s.t, titulo: `Reto cumplido: ${T.titulo}`, texto: `Premio: ${eur(r.premio)}.`, bien: 1 }); X.aviso(s, `Reto cumplido: ${T.titulo}. Ganas ${eur(r.premio)}.${T.contrato ? ` ${r.aer} te ha dejado una oferta en Aerolíneas.` : ''}`, 'bien'); }
        else if (s.t >= r.hasta) { v.retos.splice(v.retos.indexOf(r), 1); v.ultR = r.tipo; v.hechos.unshift({ t: s.t, titulo: `Reto sin terminar: ${T.titulo}`, texto: 'Se acabó el plazo. No has perdido nada.' }); X.aviso(s, `Se acabó el plazo del reto «${T.titulo}». No pierdes nada.`, 'info'); }
      } v.hechos.length = Math.min(8, v.hechos.length);
    }
    const hay = (T, k) => Object.prototype.hasOwnProperty.call(T, k), f = Number.isFinite, lista = L => Array.isArray(L), reTo = r => r && hay(RETOS, r.tipo) && f(r.id) && f(r.premio) && ['esp', 'sat', 'pax', 'punt', 'com', 'lim', 'n', 'hasta', 'van'].every(k => r[k] == null || f(r[k])) && ['que', 'aer', 'pide'].every(k => r[k] == null || typeof r[k] === 'string');
    const valido = v => v == null || !!v && f(v.rng) && f(v.nid) && f(v.desde) && [v.ev, v.ef, v.ult, v.retos, v.ofr, v.hechos].every(lista) && v.ev.every(e => e && hay(SUCESOS, e.tipo) && [e.id, e.desde, e.hasta, e.k].every(f) && [e.x, e.y, e.o].every(q => q == null || f(q)) && (e.dec == null || SUCESOS[e.tipo].op(1).some(q => q.id === e.dec))) && v.ef.every(e => e && [e.desde, e.hasta, e.ritmo, e.h, e.ventas, e.niebla].every(f)) && v.retos.every(r => reTo(r) && f(r.hasta)) && v.ofr.every(reTo) && v.hechos.every(h => h && f(h.t) && typeof h.titulo === 'string' && typeof h.texto === 'string');
    return { SUCESOS, RETOS, tick, cierre, lanza, suceso, pendientes, enMarcha, decidir, niebla, retos, aceptar, dejar, otros, ofrece: s => ofrece(s), valido };
  }
  const E = { crear }; raiz.VidaTerminal = E; if (typeof module !== 'undefined') module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);
