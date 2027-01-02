// Convertirte en hub: una alianza te elige como base y llegan oleadas de vuelos. Aterrizan juntos, sus viajeros cambian de avión en tu terminal y salen juntos. No sabe nada de la pantalla.
(function (raiz) {
  const DIA = 1440, SEM = 7 * DIA, MUN = raiz.Mundiales || require('./mundiales.js'), CI = raiz.Cias || require('./cias.js');
  // paga: lo que cobras por viajero que enlaza; k: lo que pagan por cada vuelo, respecto a uno normal; n: vuelos de la primera oleada; sat y tarde: lo que exigen para seguir creciendo
  const TRATO = {
    meridiano: { paga: 7, k: .8, n: 3, sat: 58, tarde: .15, lema: 'Paga bien cada enlace y mira el reloj.' },
    arco: { paga: 3, k: .68, n: 4, sat: 54, tarde: .25, lema: 'Aviones llenos y precios bajos: mucha gente en tus tiendas y poco por enlace.' },
    horizonte: { paga: 10, k: .86, n: 3, sat: 64, tarde: .18, lema: 'La que mejor paga. Quiere una terminal impecable.' },
    pacifico: { paga: 8, k: .8, n: 3, sat: 60, tarde: .16, lema: 'Enlaza medio Pacífico contigo y paga bien.' },
    cruz: { paga: 6, k: .76, n: 3, sat: 56, tarde: .22, lema: 'Familias y turismo todo el año. Un punto medio en todo.' },
    vecindad: { paga: 4, k: .74, n: 4, sat: 54, tarde: .22, chica: 1, lema: 'Aviones pequeños y ciudades cercanas: cabe en cualquier puesto.' }
  };
  const OLAS = [{ t: 540, nombre: 'mañana' }, { t: 810, nombre: 'mediodía' }, { t: 1110, nombre: 'tarde' }], MAXV = 5, CADA = 4, PRIMEROS = [0, 2, 4, 6];
  // Para cambiar de avión hace falta al menos media hora; con más de dos horas y media, casi nadie espera
  const MINC = 30, MAXC = 150;

  function crear(D, P, H) {
    const bien = x => Object.assign({ ok: true }, x), mal = msg => ({ ok: false, msg }), cl = (x, a, b) => Math.max(a, Math.min(b, x)), sem = s => Math.round(s.t / SEM);
    const on = s => !!s.eco && s.eco.v === 2 && s.eco.fase !== 'elige', hay = s => on(s) && s.eco.hub && s.eco.hub.b === (s.base || 'SDR') ? s.eco.hub : null;
    const suyos = s => s.apt.contratos.filter(c => c.hub), de = (s, i) => suyos(s).filter(c => c.hub === i + 1).sort((a, b) => a.hora - b.hora), PL = c => D.MODELOS[c.modelo].plazas;

    // ---------- Lo que mira una alianza ----------
    function falta(s) {
      const d = P.calc(s.apt), g = d.puestos.filter(p => p.puerta != null).length, w = s.historial[s.historial.length - 1], tarde = w && w.visitas ? w.visTarde / w.visitas : 1, n = P.semanales(s.apt), sep = H.ops().separa(s), cat = H.cat().estado(s).n;
      return [
        { k: 'cat', t: 'Ser aeropuerto internacional', ok: cat >= 2, dice: cat >= 2 ? 'Lo eres.' : 'Es el tercer escalón de Categoría.', ir: 'categoria', boton: 'Ver categoría' },
        { k: 'vuelos', t: '45 vuelos por semana', ok: n >= 45, dice: n >= 45 ? `Tienes ${n}.` : `Tienes ${n}. Acepta rutas y más días en las que van llenas.`, ir: 'rutas', boton: 'Ver rutas' },
        { k: 'puestos', t: '5 puestos con puerta de embarque', ok: g >= 5, dice: g >= 5 ? `Tienes ${g}.` : `Tienes ${g}. Una oleada junta varios aviones a la vez.`, obra: 'puestoG', boton: 'Construir' },
        { k: 'pista', t: 'Un avión cada 9 minutos en la pista', ok: sep <= 9 || !!s.apt.p2, dice: sep <= 9 || s.apt.p2 ? 'Tu pista puede.' : `Ahora hacen falta ${sep} minutos entre avión y avión.`, obra: 'pista', boton: 'Mejorar la pista' },
        { k: 'sat', t: '58 de satisfacción', ok: s.sat >= 58, dice: s.sat >= 58 ? `Tienes ${Math.round(s.sat)}.` : `Tienes ${Math.floor(s.sat)}. Menos colas y más sitios donde esperar.`, obra: 'asientos', boton: 'Mejorar' },
        { k: 'hora', t: 'Menos de 15 vuelos tarde de cada 100', ok: tarde < .15, dice: !w || !w.visitas ? 'Se mira la última semana.' : `La última semana salieron tarde ${Math.round(tarde * 100)} de cada 100.`, ir: 'slots', boton: 'Ver la pista' }
      ];
    }

    // ---------- Quién vuela y adónde ----------
    // La socia más cercana con aviones aquí. Si todas están lejos, una compañía de la zona vuela en su nombre
    function socias(id) { return MUN.miembros(id).filter(a => CI.CIAS[a] && D.DESTINOS[CI.CIAS[a].hub] && D.KM[CI.CIAS[a].hub] > 250 && D.KM[CI.CIAS[a].hub] < 3500).sort((a, b) => D.KM[CI.CIAS[a].hub] - D.KM[CI.CIAS[b].hub]); }
    const LOCAL = { meridiano: 'Lusair', arco: 'Volantia', horizonte: 'Celtia Air', pacifico: 'Norjet', cruz: 'Lusair', vecindad: 'Brisa Atlántica' };
    const dem = d => D.DESTINOS[d].demanda, nom = d => D.DESTINOS[d].nombre;
    function avion(s, id, d) { const P1 = P.calc(s.apt).puestos.filter(p => p.puerta != null), L = TRATO[id].chica || dem(d) < 70 ? ['ATR', 'E190', 'A320'] : id === 'arco' ? ['A320', 'E190', 'ATR'] : dem(d) > 150 ? ['A320', 'E190', 'ATR'] : ['E190', 'A320', 'ATR']; return L.find(m => D.MODELOS[m].pista <= D.BASE.pista && D.KM[d] <= D.MODELOS[m].alcance * .97 && P1.some(p => p.tam >= D.MODELOS[m].tam)) || ''; }
    // Las n ciudades que más se cruzan entre sí, empezando por las casas de sus socias
    function ciudades(s, id, n, con) {
      const ya = new Set(s.apt.contratos.concat(s.apt.ofertas).map(c => c.ciudad)), S = socias(id), casa = new Map(S.map(a => [CI.CIAS[a].hub, a])), L = Object.keys(D.DESTINOS).filter(d => D.KM[d] > 250 && D.KM[d] < 3000 && !suyos(s).some(c => c.ciudad === nom(d)) && !s.apt.contratos.some(c => c.ciudad === nom(d) && (c.excl || c.aer === (casa.get(d) || LOCAL[id]))) && avion(s, id, d)), R = [], J = con.slice();
      while (R.length < n) {
        let b = null, z = -1; for (const d of L) { if (R.some(x => x.d === d)) continue; const q = (dem(d) * .25 + J.reduce((k, c) => k + H.par(nom(d), c) + H.par(c, nom(d)), 0)) * (ya.has(nom(d)) ? .5 : 1) * (casa.has(d) ? 1.8 : 1); if (q > z) { z = q; b = d; } }
        if (!b) break; R.push({ d: b, ciudad: nom(b), modelo: avion(s, id, b), aer: casa.get(b) || LOCAL[id] }); J.push(nom(b));
      } return R;
    }

    // ---------- Horas de una oleada ----------
    // Un avión detrás de otro, lo más juntos que deja la pista, alrededor de la hora de esa oleada
    function horas(s, i, V, dias, ya = []) {
      const O = H.ops(), sep = O.separa(s), F = O.franjas(s), libre = (h, X) => h >= 420 && h <= 1250 && X.every(x => [h, h + P.ESCALA].every(a => [x.hora, x.hora + P.ESCALA].every(b => Math.abs(a - b) >= sep)));
      const prueba = h0 => {
        const z = Object.assign({}, s, { apt: Object.assign({}, s.apt, { contratos: s.apt.contratos.slice() }) }), R = []; let h = h0; for (const v of V) {
          let ok = 0; for (const fin = (R.length ? h : h0) + 20; h <= fin; h += 2) { if (!libre(h, R)) continue; const q = O.hueco(z, h, v.modelo, F, dias); if (q.pista && q.dias === (dias ? dias.length : 7)) { ok = 1; break; } } if (!ok) return R;
          const c = Object.assign({}, v, { hora: h, id: -1 - R.length }, dias ? { dias } : {}); R.push(c); z.apt.contratos.push(c); h += sep;
        } return R;
      };
      // Un vuelo más se pega a los que ya hay en la oleada, por delante o por detrás
      const t = OLAS[i].t, N = ya.length ? [] : [0, 10, -10, 20, -20, 30, -30, 45, -45, 60, -60, 75, -75, 90, -90].map(x => t + x); if (ya.length) { const a = ya[0].hora, b = ya[ya.length - 1].hora; for (let k = 0; k <= 60; k += 5) N.push(b + sep + k - (k % 5), a - sep * V.length - k); }
      let b = []; for (const h of N) { const R = prueba(h); if (R.length > b.length) b = R; if (b.length === V.length) break; } return b;
    }
    // Por qué no cabe una oleada: la pista o los puestos
    function pega(s, i, V, dias) { const O = H.ops(), F = O.franjas(s); let pista = 0, n = 0; for (let h = OLAS[i].t - 60; h <= OLAS[i].t + 60; h += 10) { n++; if (O.hueco(s, h, V[0] ? V[0].modelo : 'ATR', F, dias).pista) pista++; } return pista < n / 2 ? 'pista' : 'puesto'; }

    // ---------- Enlaces ----------
    // Lo que llena un vuelo la gente de aquí; el resto de los asientos es para quien enlaza
    const libresDe = c => Math.max(0, PL(c) * (.96 - (c.oc || .6)));
    // Parejas de vuelos de un día entre los que se puede cambiar, con los viajeros que lo harían
    function parejas(s, L, mad) {
      const E = new Map(L.map(c => [c, libresDe(c)])), S = new Map(E), fam = (.6 + s.rep / 250) * cl(1 + (s.sat - 60) / 100, .75, 1.2) * mad, R = []; for (const a of L) for (const b of L) { const w = b.hora + P.ESCALA - a.hora; if (a === b || a.ciudad === b.ciudad || w < MINC || w > MAXC) continue; const q = H.par(a.ciudad, b.ciudad); if (q < .2) continue; R.push({ a, b, w, q }); }
      const V = new Map(); for (const x of R) { const k = x.a.ciudad + '>' + x.b.ciudad; V.set(k, (V.get(k) || 0) + 1); } R.sort((x, y) => y.q - x.q || x.a.hora - y.a.hora || x.b.hora - y.b.hora); const out = [];
      for (const x of R) { const n = Math.min(x.q * fam / Math.pow(V.get(x.a.ciudad + '>' + x.b.ciudad), .6) * (x.w > 110 ? .6 : 1), E.get(x.a), S.get(x.b)); if (n < .1) continue; E.set(x.a, E.get(x.a) - n); S.set(x.b, S.get(x.b) - n); out.push(Object.assign(x, { n })); } return out;
    }
    const enlazan = (s, dia, L) => L.filter(c => (!c.dias || c.dias.includes(dia)) && (c.hub || MUN.de[c.aer] === s.eco.hub.ali));
    // Los de hoy, para que el aeropuerto los mueva. Cada uno lleva la marca h
    function hoy(s, dia, az) { const h = hay(s); if (!h) return []; return parejas(s, enlazan(s, dia, s.apt.contratos.filter(c => s.t >= c.desde && c.nop !== Math.floor(s.t / DIA))), h.mad).map(x => ({ a: 'c' + x.a.id, b: 'c' + x.b.id, n: Math.floor(x.n * (.8 + az() * .4) + az()), h: 1 })).filter(x => x.n); }
    // Por semana, con las rutas dadas: viajeros que enlazan, lo que dejan y cuántos van en cada vuelo
    function cuenta(s, L, ali, mad = 1) {
      const z = Object.assign({}, s, { eco: Object.assign({}, s.eco, { hub: { ali } }) }), C = new Map(), T = TRATO[ali]; let pax = 0, pp = 0; for (let d = 0; d < 7; d++) for (const x of parejas(s, enlazan(z, d, L), mad)) { pax += x.n; pp += x.n * x.b.porPax; for (const c of [x.a, x.b]) C.set(c, (C.get(c) || 0) + x.n); } return { pax, eur: pax * T.paga + pp, C };
    }

    // ---------- Ofertas ----------
    const nuevo = (s, id, v, dias, i) => { const q = H.con().oferta(s, { aer: v.aer, ciudad: v.ciudad, modelo: v.modelo, hora: v.hora, k: H.con().paga(v.aer) * TRATO[id].k * P.mej(s.apt).marco, dias: dias || undefined }, { semanas: 24, hub: i + 1, mat: 1, fia: undefined }); q.oc = +H.rut().previa(s, q).toFixed(3); return q; };
    const fant = s => Object.assign({}, s, { apt: Object.assign({}, s.apt, { nid: 1e9, contratos: s.apt.contratos.slice() }) });
    // Lo que pasaría al añadir estos vuelos. No cambia nada
    function calcula(s, id, V, dias, i, ya) {
      const R = horas(s, i, V, dias, ya), z = fant(s), Q = R.map(v => nuevo(z, id, v, dias, i)), a = cuenta(s, s.apt.contratos, id), b = cuenta(s, s.apt.contratos.concat(Q), id); return { vuelos: Q, sem: Q.reduce((n, c) => n + H.ops().ingreso(c), 0) + b.eur - a.eur, pax: b.pax - a.pax, enlace: b.eur - a.eur };
    }
    const cache = { k: '', L: null };
    // Hasta tres alianzas distintas. La tuya sale siempre; las demás, según las socias que tengan cerca
    function ofertas(s) {
      if (!on(s) || hay(s) || falta(s).some(x => !x.ok)) return []; const k = [s.t, s.apt.rev, s.apt.nid, s.apt.contratos.length, s.base, Math.round(s.sat)].join(); if (cache.k === k) return cache.L;
      const mia = s.cia.ali && s.cia.ali.id, A = Object.keys(TRATO).filter(id => MUN.ALIANZAS[id] && (socias(id).length || id === mia)).sort((a, b) => (b === mia) - (a === mia) || socias(b).length - socias(a).length || (D.KM[CI.CIAS[socias(a)[0]].hub] - D.KM[CI.CIAS[socias(b)[0]].hub])), L = [];
      for (const id of A) { if (L.length > 2) break; const V = ciudades(s, id, TRATO[id].n, []), q = calcula(s, id, V, PRIMEROS, 0); if (q.vuelos.length < 3) { L.no = L.no || pega(s, 0, V, PRIMEROS); continue; } L.push(Object.assign({ id, T: TRATO[id], A: MUN.ALIANZAS[id], mia: id === mia }, q)); }
      cache.k = k; return cache.L = L;
    }
    function pon(s, L) { // firma cada vuelo; si uno falla, no queda ninguno
      const ids = []; for (const q of L) { q.id = s.apt.nid++; s.apt.ofertas.push(q); const r = P.firmar(s, q.id); if (!r.ok) { s.apt.ofertas = s.apt.ofertas.filter(x => x !== q); for (const i of ids) P.romper(s, i); return r; } H.con().alta(s, q.aer); q.nac = q.cam = sem(s); q.H = []; ids.push(q.id); } return bien({ ids });
    }
    const foto = s => { const h = s.eco.hub; return h ? JSON.parse(JSON.stringify(Object.assign({}, h, { un: undefined }))) : null; };
    function firmar(s, id) {
      const x = ofertas(s).find(q => q.id === id); if (!x) return mal('Esa oferta ya no está.'); if (s.fin) return mal('La partida ha terminado.'); const cias = JSON.stringify(s.eco.cias), r = pon(s, x.vuelos.map(q => Object.assign({}, q))); if (!r.ok) return r;
      s.eco.hub = { b: s.base || 'SDR', ali: id, desde: s.t, dias: PRIMEROS.slice(), mad: .7, buenas: 0, pts: 0, cal: [], total: 0 }; s.eco.hub.un = { t: s.t, ids: r.ids, antes: null, cias }; cache.k = ''; return bien({ n: r.ids.length });
    }

    // ---------- Crecer ----------
    // Tres maneras de crecer. Cada una dice lo que trae o qué la frena
    function crecer(s) {
      const h = hay(s); if (!h) return []; const k = [s.t, s.apt.rev, s.apt.nid, s.apt.contratos.length, s.base, h.ali, 'c'].join(); if (cache.k === k) return cache.L; const L = [], dias = h.dias;
      if (dias) { // todos los días
        const C = suyos(s), no = C.filter(c => c.dias).find(c => { const F = [0, 1, 2, 3, 4, 5, 6].filter(d => !c.dias.includes(d)), q = H.ops().hueco(s, c.hora, c.modelo, null, F); return !q.pista || q.dias < F.length; }), a = cuenta(s, s.apt.contratos, h.ali, h.mad), R = s.apt.contratos.map(c => c.hub ? Object.assign({}, c, { dias: undefined, oc: H.rut().prevista(s, c, { dias: [0, 1, 2, 3, 4, 5, 6] }) }) : c), b = cuenta(s, R, h.ali, h.mad), ing = X => X.filter(c => c.hub).reduce((n, c) => n + H.ops().ingreso(c), 0);
        L.push({ k: 'dias', t: 'Volar todos los días', txt: `Sus ${C.length} vuelos pasan de ${dias.length} a 7 días por semana.`, mas: C.length * (7 - dias.length), sem: ing(R) - ing(C) + b.eur - a.eur, pax: b.pax - a.pax, no: no ? H.ops().hueco(s, no.hora, no.modelo, null, [0, 1, 2, 3, 4, 5, 6].filter(d => !no.dias.includes(d))).pista ? 'puesto' : 'pista' : '' });
      }
      const O = OLAS.map((_, i) => de(s, i)), i = O.map((x, i) => i).filter(i => O[i].length && O[i].length < MAXV).sort((a, b) => O[a].length - O[b].length || a - b)[0];
      if (i != null) { const V = ciudades(s, h.ali, 1, O[i].map(c => c.ciudad)), q = V.length ? calcula(s, h.ali, V, dias, i, O[i]) : { vuelos: [] }, v = q.vuelos[0]; L.push({ k: 'vuelo', t: `Otra ciudad en la oleada de la ${OLAS[i].nombre}`.replace('de la mediodía', 'del mediodía'), txt: v ? `${v.aer} vuela a ${v.ciudad}. Enlaza con los otros ${O[i].length} vuelos.` : '', i, vuelos: q.vuelos, mas: v ? P.nd(v) : 0, sem: q.sem, pax: q.pax, no: v ? '' : V.length ? pega(s, i, V, dias) : 'ciudad' }); }
      const j = O.findIndex(x => !x.length); if (j >= 0) { const V = ciudades(s, h.ali, 3, []), q = calcula(s, h.ali, V, dias, j), ok = q.vuelos.length > 2; L.push({ k: 'ola', t: `Otra oleada, por la ${OLAS[j].nombre}`.replace('por la mediodía', 'a mediodía'), txt: ok ? `Tres vuelos más, a ${q.vuelos.map(c => c.ciudad).join(', ').replace(/, ([^,]*)$/, ' y $1')}.` : '', i: j, vuelos: q.vuelos, mas: q.vuelos.reduce((n, c) => n + P.nd(c), 0), sem: q.sem, pax: q.pax, no: ok ? '' : V.length < 3 ? 'ciudad' : pega(s, j, V, dias) }); }
      cache.k = k; return cache.L = L;
    }
    function elegir(s, k) {
      const h = hay(s), x = crecer(s).find(q => q.k === k); if (!h || !x) return mal('Esa opción ya no está.'); if (h.pts < 1) return mal('Todavía no puedes crecer.'); if (x.no) return mal('Ahora no cabe.'); const antes = foto(s), cias = JSON.stringify(s.eco.cias), un = { t: s.t, ids: [], antes, cias };
      if (k === 'dias') { un.dias = suyos(s).filter(c => c.dias).map(c => [c.id, c.dias, c.oc]); if (P.topeRuido(s.apt, { dias: Array(Math.min(7, x.mas)).fill(0) })) return mal('El barrio no admite más vuelos.'); for (const c of suyos(s)) { c.oc = +H.rut().prevista(s, c, { dias: [0, 1, 2, 3, 4, 5, 6] }).toFixed(3); delete c.dias; } h.dias = null; }
      else { const r = pon(s, x.vuelos.map(q => Object.assign({}, q))); if (!r.ok) return r; un.ids = r.ids; }
      h.pts--; h.buenas = 0; h.un = un; cache.k = ''; return bien({ mas: x.mas });
    }
    const reciente = s => { const h = hay(s); return !!h && !!h.un && h.un.t === s.t; };
    function deshacer(s) {
      if (!reciente(s)) return mal('Ya no se puede deshacer.'); const u = s.eco.hub.un; for (const i of u.ids) P.romper(s, i); for (const [id, dias, oc] of u.dias || []) { const c = s.apt.contratos.find(x => x.id === id); if (c) { c.dias = dias; c.oc = oc; } } s.eco.cias = JSON.parse(u.cias); if (u.antes) s.eco.hub = u.antes; else delete s.eco.hub; cache.k = ''; return bien();
    }
    // Dejar de ser base: los vuelos se quedan como rutas normales
    function dejar(s) { if (!hay(s)) return mal('No eres base de ninguna alianza.'); for (const c of suyos(s)) { delete c.hub; c.cam = sem(s); } delete s.eco.hub; cache.k = ''; return bien(); }

    // ---------- Cobros y calidad ----------
    // Cobras cuando el viajero encuentra su segundo vuelo y lo devuelves si al final lo pierde
    function enlaza(s, n, pierde = 0) { const h = s.eco && s.eco.hub, w = s.semana; if (!h) return; const e = (n - pierde) * TRATO[h.ali].paga, z = w.hub || (w.hub = { n: 0, mal: 0, tarde: 0, eur: 0 }); z.n += n; z.mal += pierde; z.eur += e; s.caja += e; w.contr += e; }
    const fallo = (s, n) => { const w = s.semana, z = w.hub || (w.hub = { n: 0, mal: 0, tarde: 0, eur: 0 }); z.mal += n; z.tarde += n; z.n += n; };
    const calidad = w => w && w.hub && w.hub.n > 9 ? 1 - w.hub.mal / w.hub.n : null;
    // Qué frena al hub, según la última semana. Vacío si todo va bien
    function frena(s, w = s.historial[s.historial.length - 1]) {
      const h = hay(s), T = h && TRATO[h.ali], q = calidad(w), L = []; if (!h || q == null) return L; const t = w.visitas ? w.visTarde / w.visitas : 0, aire = (w.hub.tarde || 0) * 2 >= w.hub.mal;
      if (q < .85) L.push({ k: 'enlaces', t: `Pierden el enlace ${Math.round((1 - q) * 100)} de cada 100 viajeros; el máximo es 15.`, como: aire ? 'Su primer avión llega cuando el segundo ya está embarcando. Con menos espera en la pista, llegarían a tiempo.' : 'No llegan andando a la puerta antes de que se cierre. Un pasillo rodante los lleva más deprisa.', ir: aire ? 'slots' : '', obra: aire ? '' : 'pasillo', boton: aire ? 'Ver la pista' : 'Poner un pasillo' }); if (t > T.tarde) L.push({ k: 'tarde', t: `Salen tarde ${Math.round(t * 100)} de cada 100 vuelos; el máximo es ${Math.round(T.tarde * 100)}.`, como: 'En Aerolíneas, Horas de pista, ves a qué horas se juntan demasiados aviones.', ir: 'slots', boton: 'Ver la pista' }); if (w.sat < T.sat) L.push({ k: 'sat', t: `La satisfacción es ${Math.floor(w.sat)}; ${MUN.ALIANZAS[h.ali].nombre} pide ${T.sat}.`, como: 'Menos colas, más sitios donde esperar y una terminal limpia la suben.', obra: 'asientos', boton: 'Mejorar' }); return L;
    }
    function semana(s, w) {
      if (!on(s)) return; const e = s.eco; if (e.hub && !hay(s)) delete e.hub; const h = e.hub;
      if (!h) { const ok = falta(s).every(x => x.ok); if (ok && !e.hubV) { if (ofertas(s).length) { e.hubV = 1; H.aviso(s, 'Varias alianzas quieren hacer de tu aeropuerto su base. Míralo en Hub: no hay prisa por decidir.', 'bien', true); } } else if (!ok) delete e.hubV; return; }
      delete h.un; if (!suyos(s).length) { delete e.hub; H.aviso(s, `${MUN.ALIANZAS[h.ali].nombre} se queda sin vuelos aquí y dejas de ser su base. Puedes volver a serlo.`, 'mal', true); return; }
      if (w.hub) h.total += w.hub.eur; h.mad = +Math.min(1, h.mad + .03).toFixed(3); const q = calidad(w); if (q == null) return; h.cal = h.cal.concat(Math.round(q * 100)).slice(-12);
      if (frena(s, w).length || h.pts) return; if (++h.buenas >= CADA && crecer(s).length) { h.pts = 1; h.buenas = 0; H.aviso(s, `${MUN.ALIANZAS[h.ali].nombre} está contenta y quiere crecer aquí. Elige cómo en Hub.`, 'bien', true); }
    }
    function estado(s) {
      const h = hay(s), w = s.historial[s.historial.length - 1]; if (!h) return null; const C = cuenta(s, s.apt.contratos, h.ali, h.mad), S = suyos(s);
      return { h, A: MUN.ALIANZAS[h.ali], T: TRATO[h.ali], olas: OLAS.map((o, i) => ({ nombre: o.nombre, i, L: de(s, i).map(c => ({ c, cx: (C.C.get(c) || 0) / P.nd(c) })) })).filter(o => o.L.length), otros: s.apt.contratos.filter(c => !c.hub && MUN.de[c.aer] === h.ali), pax: C.pax, eur: C.eur, vuelos: S.reduce((n, c) => n + P.nd(c), 0), ing: S.reduce((n, c) => n + H.ops().ingreso(c), 0), w: w && w.hub, cal: calidad(w), frena: frena(s), faltan: h.pts ? 0 : CADA - h.buenas, reciente: reciente(s) };
    }
    const f = Number.isFinite, valido = e => e.hub == null || !!TRATO[e.hub.ali] && typeof e.hub.b === 'string' && [e.hub.desde, e.hub.mad, e.hub.buenas, e.hub.pts, e.hub.total].every(f) && Array.isArray(e.hub.cal) && (e.hub.dias == null || Array.isArray(e.hub.dias) && e.hub.dias.every(d => d >= 0 && d < 7));
    return { on, hay, falta, ofertas, firmar, crecer, elegir, deshacer, reciente, dejar, hoy, enlaza, fallo, semana, estado, valido, calidad, frena, TRATO, OLAS, CADA };
  }
  const E = { crear, TRATO }; if (typeof module === 'object') module.exports = E; else raiz.Hub = E;
})(typeof window === 'object' ? window : globalThis);
