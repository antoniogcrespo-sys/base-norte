// Rutas de otras aerolíneas que crecen o se encogen: ocupación de cada una, días de vuelo, segunda hora y ayudas. No sabe nada de la pantalla.
(function (raiz) {
  const DIA = 1440, SEM = 7 * DIA;
  // Con billetes baratos viaja más gente; los de negocios llenan con menos
  const TIPOS = (raiz.Cias || require('./cias.js')).TIPOS, EXCLUSIVA = 26, GUERRA = 8;
  const LLENA = .82, FLOJA = .54, PRUEBA = 10, CALMA = 6, ESPERA = 9, MAX_PIDE = 3;
  const AYUDAS = {
    dto: { nombre: 'Descuento', semanas: 8, sube: 1.3, quita: .25, texto: 'Cobras un 25 % menos a la aerolínea durante ocho semanas y ella baja sus billetes.' },
    publi: { nombre: 'Publicidad', semanas: 6, sube: 1.4, texto: 'Pagas una campaña de seis semanas. Mientras dura viaja más gente, y después la ciudad queda más conocida.' }
  };

  function crear(D, P, H) {
    const mal = msg => ({ ok: false, msg }), bien = x => Object.assign({ ok: true }, x), cl = (x, a, b) => Math.max(a, Math.min(b, x)), sem = s => Math.round(s.t / SEM);
    const on = s => !!s.eco && s.eco.v === 2, propia = c => !c.rival && !c.sub, lista = s => on(s) ? s.apt.contratos.filter(propia) : [];
    const PL = c => D.MODELOS[c.modelo].plazas, dest = ciudad => Object.keys(D.DESTINOS).find(d => D.DESTINOS[d].nombre === ciudad), asientos = c => P.nd(c) * PL(c);
    const tp = c => TIPOS[H.tipo(c.aer)] || TIPOS.tradicional, aviso = c => tp(c).aviso, guerra = (s, c) => c.lucha > s.t;
    // En una ruta con dos compañías, cada una se lleva gente según sus asientos, su tipo y si ha bajado precios
    const tira = (s, c, n = asientos(c)) => n * Math.sqrt(tp(c).gancho) * (guerra(s, c) ? 1.35 : 1);
    const azar = t => { let h = 7; for (const x of t) h = (h * 31 + x.charCodeAt(0)) % 9973; return h / 9973; };

    // ---------- Cuánta gente quiere volar ----------
    // Un aeropuerto pequeño atrae a parte de la gente de la zona. Crece con los vuelos, la terminal y la reputación
    const tiron = s => (.29 + .33 * cl((P.semanales(s.apt) - 7) / 150, 0, 1)) * cl(1 + (s.sat - 62) / 90, .8, 1.25) * cl(1 + (s.rep - 65) / 200, .85, 1.15);
    // Cada ciudad tira más o menos desde cada base. La del comienzo nunca es un mal destino
    const gusto = (s, ciudad) => Math.max(s.eco && s.eco.ciudad === ciudad ? .95 : 0, .3 + 1.15 * azar(ciudad + (D.BASE.id || s.base || '')));
    const ayuda = (c, k) => (c.ay && c.ay.k === k ? AYUDAS[k].sube : 1);
    // Viajeros por semana y sentido que buscan esta ruta
    function buscan(s, c, o = {}) {
      const d = dest(c.ciudad), dem = d ? D.DESTINOS[d].demanda : 40, otros = o.solo ? [] : (o.con ? s.apt.contratos.concat(o.con) : s.apt.contratos).filter(x => x !== c && x.id !== c.id && x.ciudad === c.ciudad), mios = tira(s, c, P.nd({ dias: o.dias || c.dias }) * PL(c)), T = mios + otros.reduce((n, x) => n + tira(s, x), 0), ajenos = otros.some(x => x.aer !== c.aer), g = ajenos ? Math.max(tp(c).gancho, ...otros.map(x => tp(x).gancho)) : tp(c).gancho, k = o.ay ? AYUDAS[o.ay].sube : ayuda(c, 'dto') * ayuda(c, 'publi');
      const suya = H.vuelos && d && H.vuelos(s, d).length ? .8 : 1; return dem * 7 * tiron(s) * (c.g || gusto(s, c.ciudad) * g) * (o.mat || c.mat || .6) * (1 + (c.fama || 0)) * k * suya * mios / T * (otros.length ? 1.2 : 1) * (ajenos && (guerra(s, c) || otros.some(x => guerra(s, x))) ? 1.1 : 1);
    }
    const llena = x => cl(.97 * (1 - Math.exp(-1.8 * x)), .15, .96);
    // Los vuelos de una oleada guardan un tercio del avión para quien enlaza
    const prevista = (s, c, o = {}) => Math.min(c.hub ? .66 : 1, llena(buscan(s, c, o) / (P.nd({ dias: o.dias || c.dias }) * PL(c))));
    // Lo que llenaría una propuesta cuando la gente ya la conozca
    const previa = (s, q) => prevista(s, q, { mat: 1 });
    function nace(s, c) { if (!on(s) || !propia(c) || c.mat) return; const ya = s.apt.contratos.some(x => x !== c && x.ciudad === c.ciudad && x.mat > .7); c.mat = ya ? .85 : s.apt.contratos.length < 2 ? .9 : .6; c.nac = c.cam = sem(s); c.oc = +prevista(s, c).toFixed(3); c.H = []; for (const x of s.apt.contratos) if (x !== c && propia(x) && x.ciudad === c.ciudad && x.aer !== c.aer) { c.duelo = sem(s) + 2; const z = s.eco.cias[x.aer]; if (z) z.fe = Math.max(0, z.fe - 5 * H.aguante(x.aer)); } }
    // Un contrato que ya funcionaba antes de existir esto: se ajusta para que siga llenando lo mismo
    function adopta(s, c) { c.mat = 1; c.nac = c.cam = sem(s) - 4 - Math.floor(azar(c.aer + c.ciudad) * 10); c.g = 1; const x = buscan(s, c) / asientos(c); c.g = +(-Math.log(1 - (.76 + .1 * azar(c.ciudad + c.aer)) / .97) / 1.8 / Math.max(.001, x)).toFixed(4); c.oc = +prevista(s, c).toFixed(3); c.H = []; }

    // ---------- Más días ----------
    const cabe = (s, c, dias) => { const q = H.ops().hueco(s, c.hora, c.modelo, null, dias); return !q.pista ? 'pista' : q.dias < dias.length ? 'puesto' : ''; };
    const aire = L => { const q = L.slice().sort((a, b) => a - b); return q.length < 2 ? 7 : Math.min(...q.map((d, i) => ((q[(i + 1) % q.length] - d + 7) % 7) || 7)); };
    // El día que mejor reparte la semana entre los que tienen sitio. Si ninguno lo tiene, dice qué falta
    function otroDia(s, c) {
      const L = c.dias, F = [0, 1, 2, 3, 4, 5, 6].filter(d => !L.includes(d)).sort((a, b) => aire(L.concat(b)) - aire(L.concat(a)) || (b > 3) - (a > 3) || a - b); let no = '';
      for (const d of F) { const x = cabe(s, c, [d]); if (!x) return { d }; no = no || x; } return { no };
    }
    function masDias(s, c, n) { const z = Object.assign({}, c, { dias: c.dias.slice() }), M = []; for (let i = 0; i < n && z.dias.length < 7; i++) { const x = otroDia(s, z); if (x.d == null) return M.length ? { M } : { no: x.no }; M.push(x.d); z.dias = z.dias.concat(x.d).sort((a, b) => a - b); } return { M }; }
    // Lo que pide una ruta que va llena. Se mira cada vez: el sitio puede haberse ocupado
    function peticion(s, c) {
      if (!c.pide || !c.dias) return null; const r = masDias(s, c, c.pide.n); if (r.no) return { c, no: r.no, n: c.pide.n, mas: 0 };
      const dias = c.dias.concat(r.M).sort((a, b) => a - b), z = Object.assign({}, c, { dias: dias.length === 7 ? undefined : dias }), oc = prevista(s, c, { dias }); z.oc = oc;
      return { c, nuevos: r.M, n: r.M.length, dias, oc, mas: H.ops().ingreso(z) - H.ops().ingreso(c), ruido: P.topeRuido(s.apt, { dias: r.M }) };
    }
    function ampliar(s, id) {
      const c = s.apt.contratos.find(x => x.id === id), q = c && peticion(s, c); if (!q) return mal('Esa ruta ya no pide más días.'); if (q.no) return mal(q.no === 'pista' ? 'A esa hora la pista está ocupada los demás días. Mejora la pista o mueve otro vuelo.' : 'A esa hora no queda ningún puesto libre los demás días.'); if (q.ruido) return mal('El barrio no admite más vuelos.');
      c.dias = q.dias; if (c.dias.length === 7) delete c.dias; c.un = { t: s.t, dias: q.dias.filter(d => !q.nuevos.includes(d)), pide: c.pide, cam: c.cam }; delete c.pide; delete c.ojo; c.cam = sem(s); return bien(q);
    }
    function rechazar(s, id) { const c = s.apt.contratos.find(x => x.id === id); if (!c || !c.pide) return mal('Esa ruta ya no pide más días.'); delete c.pide; c.cam = sem(s); return bien(); }

    // ---------- Ayudar a una ruta ----------
    const costePubli = c => { const d = dest(c.ciudad), dem = d ? D.DESTINOS[d].demanda : 40; return Math.round((2500 + 25 * dem) * (D.BASE.caro || 1) / 500) * 500; };
    function opciones(s, c) {
      const ing = H.ops().ingreso(Object.assign({}, c, { ay: null })); return Object.keys(AYUDAS).map(k => { const A = AYUDAS[k], oc = prevista(s, Object.assign({}, c, { ay: null }), { ay: k }); return { k, A, oc, coste: k === 'publi' ? costePubli(c) : Math.round(ing * A.quita) * A.semanas, salva: oc >= FLOJA + .04, sem: Math.round(H.ops().ingreso(Object.assign({}, c, { oc, ay: { k } }))) }; });
    }
    function ayudar(s, id, k) {
      const c = s.apt.contratos.find(x => x.id === id), A = AYUDAS[k]; if (!on(s) || !c || !propia(c)) return mal('Esa ruta ya no está.'); if (!A) return mal('Esa ayuda no existe.'); if (c.ay) return mal('Esta ruta ya tiene una ayuda en marcha.');
      if (k === 'publi') { const n = costePubli(c); if (s.caja < n) return mal('No tienes dinero suficiente.'); s.caja -= n; s.semana.inv += n; } c.un = { t: s.t, ay: 1, coste: k === 'publi' ? costePubli(c) : 0 }; c.ay = { k, fin: sem(s) + A.semanas }; return bien({ oc: prevista(s, c) });
    }

    // Mientras no pase el tiempo, lo decidido se puede deshacer
    const reciente = (s, c) => !!c.un && c.un.t === s.t;
    function deshacer(s, id) { const c = s.apt.contratos.find(x => x.id === id); if (!c || !reciente(s, c)) return mal('Ya no se puede deshacer.'); const u = c.un; delete c.un; if (u.excl) { delete c.excl; s.apt.ofertas.push(...u.excl.filter(x => x.cad > s.t)); } else if (u.hora != null) { c.hora = u.hora; c.tarifa = u.tarifa; if (u.mv == null) delete c.mv; else c.mv = u.mv; } else if (u.ay) { delete c.ay; s.caja += u.coste; s.semana.inv -= u.coste; } else { c.dias = u.dias; c.pide = u.pide; c.cam = u.cam; } return bien(); }

    // ---------- Pedir otra hora ----------
    // Con la pista cargada, una aerolínea que se fía de ti acepta mover su vuelo hasta dos horas y media. Media hora sale gratis; más lejos, paga algo menos
    const LEJOS = 150, CADA = 8;
    function nomueve(s, c) {
      if (!on(s) || !c || !propia(c)) return 'Esa ruta ya no está.'; if (H.ops().coordina(s).nivel < 2) return 'Ahora cada aerolínea vuela a la hora que quiere: tu pista tiene sitio de sobra.'; if (H.fe(s, c.aer) < 40) return `${c.aer} no se fía bastante de ti: tiene ${Math.round(H.fe(s, c.aer))} de confianza y pide 40.`;
      const q = c.mv == null ? 0 : c.mv + CADA - sem(s); return q > 0 ? `Ya cambió de hora hace poco. Puedes volver a pedírselo en ${q} ${q === 1 ? 'semana' : 'semanas'}.` : '';
    }
    const rebaja = (s, c, h) => { const d = Math.abs(h - c.hora), k = d <= 30 ? 0 : Math.ceil((d - 30) / 20) * .01; return H.fe(s, c.aer) >= 70 ? k / 2 : k; };
    const sinella = (s, c) => Object.assign({}, s, { apt: Object.assign({}, s.apt, { contratos: s.apt.contratos.filter(x => x !== c) }) });
    // Las tres mejores horas: las que dejan menos cargada la pista sin alejarse mucho
    function horas(s, c) {
      const no = nomueve(s, c); if (no) return { no, L: [] }; const z = sinella(s, c), F = H.ops().franjas(z), dias = (c.dias || [0, 1, 2, 3, 4, 5, 6]), fr = H.ops().franja;
      const carga = h => Math.max(...dias.map(d => Math.max(...[h, h + P.ESCALA].map(t => { const Q = F.dias[d], i = fr(t), n = k => Q[k] ? Q[k].n : 0; return n(i) + Math.max(n(i - 1), n(i + 1)) + 1; })))), hoy = carga(c.hora), T = [];
      for (let h = Math.max(420, c.hora - LEJOS); h <= Math.min(1260, c.hora + LEJOS); h += 10) { if (h === c.hora) continue; const n = carga(h); if (n >= hoy) continue; const q = H.ops().hueco(z, h, c.modelo, F, c.dias); if (q.pista && q.dias === P.nd(c)) T.push({ h, n, nota: n + Math.abs(h - c.hora) / 35 }); }
      T.sort((a, b) => a.nota - b.nota || a.h - b.h); const L = []; for (const x of T) if (L.length < 3 && !L.some(y => Math.abs(y.h - x.h) < 30)) L.push(x);
      const e0 = H.ops().franjas(s).espera, ing = H.ops().ingreso(c); for (const x of L) { const w = Object.assign({}, c, { hora: x.h }); x.espera = Math.round(e0 - H.ops().franjas(Object.assign({}, z, { apt: Object.assign({}, z.apt, { contratos: z.apt.contratos.concat(w) }) })).espera); x.k = rebaja(s, c, x.h); x.cuesta = Math.round(ing - H.ops().ingreso(Object.assign({}, c, { tarifa: nueva(c, x.k) }))); }
      return { no: L.length ? '' : 'No hay una hora mejor cerca de la suya con pista y puesto libres.', hoy, L };
    }
    const nueva = (c, k) => Math.round(c.tarifa * (1 - k) / 10) * 10;
    function mover(s, id, h) {
      const c = s.apt.contratos.find(x => x.id === id), q = horas(s, c), x = q.L.find(y => y.h === h); if (!x) return mal(q.no || 'A esa hora ya no cabe.');
      c.un = { t: s.t, hora: c.hora, tarifa: c.tarifa, mv: c.mv }; c.hora = h; c.tarifa = nueva(c, x.k); c.mv = sem(s); return bien(x);
    }
    // Vuelos de la hora más cargada que se pueden mover, con su mejor opción
    function cargados(s) {
      const C = H.ops().coordina(s); if (!on(s) || C.nivel < 2 || !C.cuando) return []; const { dia, t } = C.cuando; return lista(s).filter(c => P.vuela(c, dia) && [c.hora, c.hora + P.ESCALA].some(x => x >= t && x < t + 60)).map(c => ({ c, q: horas(s, c) })).filter(x => x.q.L.length).sort((a, b) => a.q.L[0].cuesta - b.q.L[0].cuesta || a.q.L[0].nota - b.q.L[0].nota).slice(0, 4);
    }
    const movidos = s => lista(s).filter(c => reciente(s, c) && c.un.hora != null);

    // ---------- Dos compañías en la misma ruta ----------
    // Qué pasaría en una ciudad si entra esta propuesta: cómo llena cada una y cuánto cambia lo que cobras
    function duelo(s, q) {
      if (!on(s)) return null; const L = lista(s).filter(c => c.ciudad === q.ciudad && c.aer !== q.aer && c.mat); if (!L.length) return null; const ing = (c, oc) => H.ops().ingreso(Object.assign({}, c, { oc })), N = Object.assign({}, q, { mat: 1 }), oc = prevista(s, N, { mat: 1 });
      const C = L.map(c => ({ c, a: prevista(s, c), b: prevista(s, c, { con: [N] }) })); return { q, oc, C, mas: ing(q, oc) + C.reduce((n, x) => n + ing(x.c, x.b) - ing(x.c, x.a), 0) };
    }
    // Quien ya vuela la ruta paga más a cambio de que no dejes entrar a otra
    const puedeExcl = (s, c) => on(s) && propia(c) && !!c.mat && !c.excl && H.fe(s, c.aer) >= 40 && !s.apt.contratos.some(x => x.ciudad === c.ciudad && x.aer !== c.aer);
    const extraExcl = c => Math.round(H.ops().ingreso(Object.assign({}, c, { excl: 1 })) - H.ops().ingreso(Object.assign({}, c, { excl: undefined })));
    function exclusiva(s, id) {
      const c = s.apt.contratos.find(x => x.id === id); if (!c || !puedeExcl(s, c)) return mal('Esa aerolínea no puede pedir la exclusiva ahora.'); const fuera = s.apt.ofertas.filter(x => x.ciudad === c.ciudad && x.aer !== c.aer); if (!fuera.length) return mal('Nadie más quiere entrar en esa ruta.'); const mas = extraExcl(c);
      c.un = { t: s.t, excl: fuera }; c.excl = sem(s) + EXCLUSIVA; s.apt.ofertas = s.apt.ofertas.filter(x => !fuera.includes(x)); return bien({ mas });
    }
    // Dos semanas después de que entre la segunda, la primera decide qué hace. Solo una vez
    function responde(s, c) {
      delete c.duelo; const L = lista(s).filter(x => x.ciudad === c.ciudad && x.aer !== c.aer); for (const x of L) { const t = H.tipo(x.aer);
        if (t === 'barato' || H.azar(s) < (t === 'regional' ? .2 : .45)) { x.lucha = s.t + GUERRA * SEM; H.aviso(s, `${x.aer} baja sus precios a ${x.ciudad} para no perder viajeros frente a ${c.aer}. Durante ${GUERRA} semanas viajará más gente en esa ruta.`, 'info', true); } else H.aviso(s, `${x.aer} mantiene sus precios a ${x.ciudad} aunque ahora compita con ${c.aer}.`, 'info'); }
    }
    const rivales = (s, c) => [...new Set(s.apt.contratos.filter(x => x.ciudad === c.ciudad && x.aer !== c.aer).map(x => x.aer))];
    function seva(s, c) { const L = rivales(s, c); P.romper(s, c.id); return L.length ? ` ${L[0]} se queda sola en la ruta y recupera viajeros.` : ''; }

    // ---------- Cada lunes ----------
    const txt = c => `${c.aer}, ruta a ${c.ciudad}`;
    function semana(s) {
      if (!on(s)) return; const hoy = sem(s), e = s.eco; let piden = 0;
      for (const c of lista(s)) {
        if (!c.mat) adopta(s, c); delete c.un; if (c.excl && hoy >= c.excl) { delete c.excl; c.reto = hoy + 12; H.aviso(s, `${txt(c)}: termina la exclusiva. Ya puede entrar otra compañía.`, 'info'); } if (s.t <= c.desde) continue; if (c.duelo && hoy >= c.duelo) responde(s, c); c.mat = +Math.min(1, c.mat + .045).toFixed(3); if (c.fama) { c.fama = +Math.max(0, c.fama - .004).toFixed(3); if (!c.fama) delete c.fama; }
        if (c.ay && hoy >= c.ay.fin) { const k = c.ay.k; if (k === 'publi') c.fama = +Math.min(.3, (c.fama || 0) + .12).toFixed(3); delete c.ay; H.aviso(s, `${txt(c)}: termina ${k === 'dto' ? 'el descuento' : 'la campaña de publicidad'}.`, 'info'); }
        c.oc = +(c.oc + (prevista(s, c) - c.oc) * .4).toFixed(3); c.H = (c.H || []).concat(Math.round(c.oc * 100)).slice(-12); if (c.pide) piden++;
      }
      // Las que van vacías quitan un día, o se cierran si solo les queda uno. Antes avisan con cinco semanas
      for (const c of lista(s)) {
        if (!c.mat || c.hub || hoy - c.nac < PRUEBA || hoy - c.cam < CALMA) continue;
        if (c.oc >= FLOJA + .02) { if (c.ojo) { delete c.ojo; H.aviso(s, `${txt(c)}: ya va mejor y no quitará días.`, 'bien'); } continue; }
        if (c.ay) continue; if (!c.ojo) { if (c.oc < FLOJA) { c.ojo = hoy; delete c.pide; H.aviso(s, `${txt(c)}: solo llena el ${Math.round(c.oc * 100)} % de los asientos. Si no mejora en ${aviso(c)} semanas, ${P.nd(c) < 2 ? 'dejará de volar' : 'quitará un día'}. Puedes ayudarla en Rutas.`, 'mal', true); } continue; }
        if (hoy - c.ojo < aviso(c)) continue; delete c.ojo; c.cam = hoy;
        if (P.nd(c) < 2) { const y = seva(s, c); H.aviso(s, `${txt(c)}: se cierra por falta de viajeros.${y}`, 'mal', true); continue; }
        const L = c.dias || [0, 1, 2, 3, 4, 5, 6], q = L.slice().sort((a, b) => aire(L.filter(x => x !== b)) - aire(L.filter(x => x !== a)) || a % 6 - b % 6)[0]; c.dias = L.filter(x => x !== q); H.aviso(s, `${txt(c)}: quita un día por falta de viajeros. Ahora vuela ${P.txtDias(c)}.`, 'mal', true);
      }
      // Las que van llenas piden más días y, cuando ya vuelan a diario, una segunda hora
      const buenas = lista(s).filter(c => c.mat && !c.hub && !c.pide && !c.ay && !c.ojo && c.oc >= LLENA && hoy - c.cam >= ESPERA && H.fe(s, c.aer) >= 45).sort((a, b) => b.oc - a.oc);
      for (const c of buenas) {
        if (piden >= MAX_PIDE) break; if (H.azar(s) > .3) continue;
        if (c.dias) { const n = [2, 1].find(n => n + c.dias.length <= 7 && (n < 2 || c.dias.length < 3) && prevista(s, c, { dias: Array.from({ length: c.dias.length + n }, (_, i) => i) }) >= .68); if (!n) continue; c.pide = { n, cad: hoy + 6 }; piden++; const k = c.dias.length + n; H.aviso(s, `${txt(c)}: va llena y quiere volar ${k === 7 ? 'todos los días' : `${k} días por semana`}, en vez de ${c.dias.length}.`, 'bien'); }
        else if (s.apt.contratos.concat(s.apt.ofertas).filter(x => x.ciudad === c.ciudad && x.aer === c.aer).length < 2) { if (H.segunda(s, c)) { c.cam = hoy; piden++; H.aviso(s, `${txt(c)}: ya vuela a diario y quiere añadir otra hora.`, 'bien'); } }
      }
      for (const c of lista(s)) if (c.pide && hoy >= c.pide.cad) { delete c.pide; c.cam = hoy; }
      e.rs = hoy;
    }
    const estado = (s, c) => c.hub ? 'bien' : c.ojo ? 'peligro' : c.pide ? 'pide' : sem(s) - (c.nac || 0) < PRUEBA ? 'prueba' : c.oc >= LLENA ? 'llena' : c.oc < .6 ? 'floja' : 'bien';
    const queda = (s, c) => c.ojo ? Math.max(1, aviso(c) - (sem(s) - c.ojo)) : 0;
    return { horas, mover, cargados, movidos, duelo, exclusiva, puedeExcl, extraExcl, rivales, guerra, EXCLUSIVA, on, lista, semana, nace, previa, prevista, buscan, tiron, peticion, ampliar, rechazar, opciones, ayudar, deshacer, reciente, estado, queda, AYUDAS, LLENA, FLOJA };
  }
  const API = { crear, AYUDAS };
  if (typeof module === 'object') module.exports = API; else raiz.RutasMotor = API;
})(typeof window === 'object' ? window : globalThis);
