// La aerolínea por dentro: conexiones, alianzas, cabinas, servicio, tripulaciones y colores. No conoce la pantalla.
(function (raiz) {
  const MUN = raiz.Mundiales || require('./mundiales.js');
  const DIA = 1440, SEM = 7 * DIA, MIN = 45, MAX = 240, HORAS = 40, COMP = 60, HEX = /^#[0-9a-f]{6}$/i;
  const cl = (x, a, b) => Math.max(a, Math.min(b, x));
  // f: asientos. conf: atractivo por hora de vuelo. neg: ingreso extra en clientela de negocios
  const CABINAS = {
    normal: { nombre: 'Equilibrada', f: 1, conf: 0, lema: 'La que trae el avión.' },
    densa: { nombre: 'Densa', f: 1.07, conf: -.03, lema: 'Más asientos y menos espacio. Compensa en vuelos cortos que ya llenas.' },
    amplia: { nombre: 'Amplia', f: .9, conf: .07, lema: 'Menos asientos y más espacio. Atrae viajeros, sobre todo en vuelos largos.' },
    ligera: { nombre: 'Asientos ligeros', f: 1.07, conf: 0, lab: 'ligeros', lema: 'Más asientos sin perder espacio.' },
    dos: { nombre: 'Dos clases', f: .86, conf: .02, neg: .2, lema: 'Delante, asientos caros para negocios. Compensa donde hay viajes de trabajo.' }
  };
  const REFORMA = 900; // por asiento
  const SERVICIO = {
    venta: { nombre: 'Venta a bordo', dem: 0, neg: 0, coste: 0, rep: 0, lema: 'Quien quiere algo lo paga.' },
    cortesia: { nombre: 'Bebida y aperitivo', dem: .02, neg: .06, coste: 1.5, rep: 1.5, lema: 'Un detalle que agradece quien viaja por trabajo.' },
    comida: { nombre: 'Comida completa', dem: .05, neg: .12, coste: 8, rep: 3, lema: 'Caro en vuelos cortos y casi obligado en los muy largos.' }
  };
  const BANDAS = { c: { nombre: 'Vuelos cortos', det: 'hasta 1.200 km', hasta: 1200, k: .7, kc: .8 }, m: { nombre: 'Vuelos medios', det: 'de 1.200 a 3.500 km', hasta: 3500, k: 1, kc: 1 }, l: { nombre: 'Vuelos largos', det: 'más de 3.500 km', hasta: 1e9, k: 2.2, kc: 1.6 } };
  const ALIANZAS = {
    meridiano: { nombre: 'Meridiano', color: '#3c4f9a', cuota: .02, alta: 60000, con: 1.5, dem: .1, hubs: ['FRA', 'BRU', 'CDG', 'LIS', 'VIE', 'MUC', 'CPH', 'JFK'], pide: { rutas: 6, punt: .7, rep: 45, serv: 1 }, lema: 'Compañías tradicionales. Exige puntualidad y algo de servicio a bordo. Granvía es socia: no abrirá rutas que tú ya vueles.' },
    arco: { nombre: 'Arco Sur', color: '#1c7c74', cuota: .01, alta: 25000, con: 1.2, dem: .07, hubs: ['STN', 'BGY', 'DUB', 'BER', 'PMI', 'AGP', 'RAK'], pide: { rutas: 4, rep: 40 }, lema: 'Compañías sencillas y baratas. Pide poco y aporta menos.' },
    horizonte: { nombre: 'Horizonte', color: '#8a4b14', cuota: .025, alta: 120000, con: 1.3, dem: .12, hubs: ['DXB', 'JFK', 'BOS', 'YUL', 'IST', 'CAI', 'KEF'], pide: { rutas: 7, punt: .72, rep: 55, largo: 1 }, lema: 'Compañías de largo radio. Solo para quien ya cruza océanos: es la más cara y la que más aporta a los vuelos largos.' }
  };
  const RASGOS = { '': { nombre: 'Sin rasgo especial', det: 'Cobra algo menos.' }, puntual: { nombre: 'Puntual', det: 'Hasta un 25 % menos de retrasos por imprevistos.' }, cercana: { nombre: 'Cercana', det: 'Hasta un 3 % más de viajeros.' }, sobria: { nombre: 'Eficiente', det: 'Hasta un 3 % menos de combustible.' } };
  const APELLIDOS = ['Aguirre', 'Bárcena', 'Cobo', 'Diego', 'Echevarría', 'Fuentes', 'Gándara', 'Herrera', 'Ibáñez', 'Lastra', 'Mazo', 'Noriega', 'Ortiz', 'Pereda', 'Quintana', 'Revilla', 'Solana', 'Terán', 'Udías', 'Vega', 'Zorrilla', 'Arce', 'Bustamante', 'Cossío'];
  const DISENOS = { cola: 'Cola', banda: 'Banda', vientre: 'Vientre', entero: 'Entero' }, EMBLEMAS = { ola: 'Ola', monte: 'Monte', sol: 'Sol', estrella: 'Estrella', nada: 'Sin emblema' }, DESCUENTOS = [.1, .2, .3, .4];

  function crear(D, P, H) { // H: funciones del motor
    const mal = msg => ({ ok: false, msg }), bien = x => Object.assign({ ok: true }, x), SIN = 'No tienes dinero suficiente.';
    const paga = (s, c) => { s.caja -= c; s.semana.inv += c; };
    const nueva = () => ({ desc: .2, ali: null, vuelve: 0, serv: { c: 'venta', m: 'venta', l: 'venta' }, marca: { a: '#a3195b', b: '#1c2c38', dis: 'cola', emb: 'ola' }, trip: [], of: [], soc: [], con: { hoy: -1, L: [] } });
    const cab = v => CABINAS[v.cab] || CABINAS.normal, plazas = v => Math.round(D.MODELOS[v.modelo].plazas * cab(v).f);
    const banda = d => Object.keys(BANDAS).find(b => H.KM[d] <= BANDAS[b].hasta), servicio = (s, d) => SERVICIO[s.cia.serv[banda(d)]];
    const costeServ = (s, d) => servicio(s, d).coste * BANDAS[banda(d)].kc;
    // Cada trimestre dentro de una alianza suma un 10 % a lo que aporta, hasta un 40 %
    const antiguo = s => s.cia.ali ? 1 + .1 * Math.min(4, Math.floor((s.t - s.cia.ali.desde) / (13 * SEM))) : 1;
    const deAli = (Z, d) => (Z.hubs.includes(d) ? Z.dem : 0) + (Z.propio && Z.propio.dem && MUN.toca(Z.propio.si, D.DESTINOS[d], H.KM[d]) ? Z.propio.dem : 0);
    const socia = (s, d) => s.cia.ali ? deAli(ALIANZAS[s.cia.ali.id], d) * antiguo(s) : 0;
    const ahorroAli = s => { const Z = s.cia.ali && ALIANZAS[s.cia.ali.id]; return Z && Z.propio && Z.propio.comb ? 1 - (1 - Z.propio.comb) * antiguo(s) : 1; };
    // Conecta contigo quien ha pactado, y también las compañías de tu alianza que vuelan en tu aeropuerto
    const conecta = (s, c) => !!c.pacto || !c.rival && MUN.hermana(s, c.aer) || !!c.hub && !!s.cia.ali && !!s.eco && !!s.eco.hub && s.cia.ali.id === s.eco.hub.ali;
    // ---------- Tripulaciones ----------
    const horas = a => a.plan.reduce((n, p) => n + 2 * H.bloque(a.modelo, p.dest), 0) / 60, de = (s, id) => s.cia.trip.filter(t => t.av === id);
    function efectos(s, id) { const E = { puntual: 0, cercana: 0, sobria: 0, exp: 0 }; if (!s.cia.trip.length || !id) return E; const T = de(s, id), a = T.length && H.avion(s, id); if (!a) return E; const n = Math.max(T.length, Math.ceil(horas(a) / HORAS)); for (const t of T) { if (t.rasgo) E[t.rasgo] += 1 / n; E.exp += t.exp / 100 / n; } return E; }
    const ahorro = (s, a) => { const T = de(s, a.id); return Math.min(horas(a), HORAS * T.length) * D.MODELOS[a.modelo].trip - T.reduce((n, t) => n + t.sueldo, 0); };
    const sueldos = s => s.cia.trip.reduce((n, t) => n + t.sueldo, 0);
    function ofertas(s, az) {
      const M = [...new Set(s.aviones.map(a => a.modelo))], C = s.cia; C.of = []; if (!M.length) return;
      for (let i = 0; i < 4; i++) { const modelo = M[Math.floor(az() * M.length)], R = ['', 'puntual', 'cercana', 'sobria'], rasgo = R[Math.floor(az() * 4)], usados = C.trip.concat(C.of).map(t => t.nombre), L = APELLIDOS.filter(n => !usados.includes(n)); C.of.push({ id: s.nid++, nombre: (L.length ? L : APELLIDOS)[Math.floor(az() * (L.length || APELLIDOS.length))], modelo, rasgo, exp: Math.round(az() * 45), sueldo: Math.round(D.MODELOS[modelo].trip * HORAS * (rasgo ? .86 : .8) * (.97 + az() * .06) / 100) * 100 }); }
    }
    function contratar(s, id) {
      const C = s.cia, t = C.of.find(x => x.id === id); if (!t) return mal('Esa tripulación ya no está disponible.'); const c = t.sueldo * 2; if (s.caja < c) return mal(SIN); paga(s, c); C.of = C.of.filter(x => x !== t);
      const L = s.aviones.filter(a => a.modelo === t.modelo).map(a => ({ a, f: horas(a) - HORAS * de(s, a.id).length })).sort((x, y) => y.f - x.f); C.trip.push(Object.assign({}, t, { av: L[0] ? L[0].a.id : 0 })); return bien();
    }
    function asignar(s, id, av) { const t = s.cia.trip.find(x => x.id === id), a = av && H.avion(s, av); if (!t) return mal('Tripulación no encontrada.'); if (av && (!a || a.modelo !== t.modelo)) return mal('Esta tripulación solo tiene licencia para su modelo.'); t.av = av || 0; return bien(); }
    function despedir(s, id) { const t = s.cia.trip.find(x => x.id === id); if (!t) return mal('Tripulación no encontrada.'); const c = t.sueldo * 2; if (s.caja < c) return mal(SIN); paga(s, c); s.cia.trip = s.cia.trip.filter(x => x !== t); return bien(); }
    // Horas pagadas con tripulación propia: no se paga la externa
    function cubre(s, a, h) { const cupo = HORAS * de(s, a.id).length; if (!cupo) return 0; const n = cl(cupo - (a.hTri || 0), 0, h); a.hTri = (a.hTri || 0) + n; return n / h; }

    // ---------- Atractivo e ingreso de cada vuelo ----------
    const confort = (s, v, d, neg, E) => { const h = H.bloque(v.modelo, d) / 60, S = servicio(s, d); return Math.max(.6, 1 + cab(v).conf * (.6 + .2 * h)) * (1 + BANDAS[banda(d)].k * (S.dem + S.neg * neg)) * (1 + socia(s, d)) * H.resta(s, d) * (1 + .03 * (E ? E.cercana + E.exp : 0)); };
    const rinde = (v, d) => { const c = cab(v); return c.neg ? 1 + c.neg * D.DESTINOS[d].neg * (1 + Math.min(1, H.bloque(v.modelo, d) / 480)) : 1; };

    // En el juego libre cada alianza reúne aeropuertos grandes de esa parte del mundo
    const HUBS = {}, VIEJAS = Object.assign({}, ALIANZAS); for (const id in ALIANZAS) HUBS[id] = ALIANZAS[id].hubs;
    const ajusta = () => { for (const id in ALIANZAS) delete ALIANZAS[id]; Object.assign(ALIANZAS, D.mundial ? MUN.ALIANZAS : VIEJAS); if (D.mundial) { for (const id in ALIANZAS) ALIANZAS[id].hubs = MUN.miembros(id).map(a => D.anclas && D.anclas[MUN.clave(a)] || MUN.hubDe(a)).filter((h, i, L) => L.indexOf(h) === i && D.DESTINOS[h]); return; } Object.keys(ALIANZAS).forEach((id, i) => { const B = D.BASE; ALIANZAS[id].hubs = B.libre ? Object.keys(D.DESTINOS).filter((_, j) => j < 21 && j % 3 === i) : HUBS[id]; }); }; ajusta(); D.alSituar.push(ajusta);

    // ---------- Conexiones ----------
    const sitios = new Map(); D.alSumar.push(() => { sitios.clear(); mercados.clear(); });
    function sitio(clave) { // código de destino o nombre de ciudad
      const k = D.BASE.id + clave; if (sitios.has(k)) return sitios.get(k); const X = D.DESTINOS[clave] || Object.values(D.DESTINOS).find(z => z.nombre === clave), l = X || D.lugar(clave), r = l && { nombre: l.nombre, lat: l.lat, lon: l.lon, dem: X ? X.demanda : 60, est: X ? X.est : 'ciudad', km: D.km(D.BASE, l) }; sitios.set(k, r); return r;
    }
    const mercados = new Map();
    // Gente que quiere ir de A a C y aceptaría pasar por la base. El rodeo la desanima
    function mercado(A, C) {
      const k = D.BASE.id + A.nombre + '>' + C.nombre; let m = mercados.get(k); if (m) return m; const km = D.km(A, C), rodeo = (A.km + C.km) / Math.max(1, km), q = km < 400 ? 0 : .14 * Math.sqrt(A.dem * C.dem) * cl((1.7 - rodeo) / .55, 0, 1);
      m = { q, ref: 1.1 * (38 + km * .053), rodeo }; mercados.set(k, m); return m;
    }
    const espera = t => t < MIN || t > MAX ? 0 : t < 60 ? .7 : t <= 120 ? 1 : 1 - .7 * (t - 120) / 120;
    // Viajeros locales previstos en cada vuelo: las conexiones usan los asientos que sobran
    function locales(s) { const R = new Map(); for (const d in s.rutas) { const V = H.vuelosRuta(s, d); if (V.length) H.demanda(s, d, V).forEach((q, i) => R.set(V[i].id, q)); } return R; }
    function enlaces(s, dia, loc, desc) {
      const C = s.cia, k = 1 - (desc == null ? C.desc : desc), E = [], S = [], mes = H.mes(s.t), fama = (.75 + s.rep / 200) * (C.ali ? 1 + (ALIANZAS[C.ali.id].con - 1) * antiguo(s) : 1);
      for (const a of s.aviones) for (const p of a.plan) { if (!s.rutas[p.dest]) continue; const r = H.llega(a.modelo, p.dest, p.dep), vuelve = (p.dia + Math.floor(r / DIA)) % 7 === dia; if (p.dia !== dia && !vuelve) continue; const q = loc.get(p.id), pl0 = plazas(a), pl = (pl0 - H.quita(s, p.dest, pl0)) * .97, pr = s.rutas[p.dest].precio * k, X = sitio(p.dest), base = { k: p.id, d: p.dest, X, pr }; if (vuelve) E.push(Object.assign({ t: r % DIA, libre: Math.max(0, pl - q.vuelta) }, base)); if (p.dia === dia) S.push(Object.assign({ t: p.dep, libre: Math.max(0, pl - q.ida) }, base)); }
      for (const c of s.apt.contratos) { const X = conecta(s, c) && P.vuela(c, dia) && sitio(c.ciudad); if (!X) continue; const b = { k: 'c' + c.id, d: null, X, pr: .8 * (38 + X.km * .053), libre: 14 }; E.push(Object.assign({ t: c.hora }, b)); S.push(Object.assign({ t: c.hora + P.ESCALA }, b, { libre: 14 })); }
      const EM = H.empuja(s), G = new Map(); for (const e of E) for (const f of S) { const w = f.t - e.t; if (w < MIN || w > (f.d ? MAX : 110) || (!e.d && !f.d) || e.X.nombre === f.X.nombre) continue; const m = mercado(e.X, f.X); if (!m.q) continue; const g = e.X.nombre + '>' + f.X.nombre, z = G.get(g) || { m, L: [] }; z.L.push({ e, f, w: espera(w), min: w }); G.set(g, z); }
      const L = []; for (const { m, L: I } of G.values()) { const suma = I.reduce((n, i) => n + i.w, 0), { e, f } = I[0], T = (D.TEMPORADA[e.X.est][mes] + D.TEMPORADA[f.X.est][mes]) / 2, Q = m.q * (EM && e.d && f.d && EM.has(e.d + f.d) ? 1.5 : 1) * T * fama * Math.min(2, Math.pow((e.pr + f.pr) / m.ref, -1.7)) * (1 - Math.exp(-1.2 * suma)); for (const i of I) L.push({ e: i.e, f: i.f, min: i.min, q: Q * i.w / suma, val: (i.e.d ? i.e.pr : 0) + (i.f.d ? i.f.pr : 0) }); }
      L.sort((a, b) => b.val - a.val || (a.e.k + '>' + a.f.k < b.e.k + '>' + b.f.k ? -1 : 1)); const R = []; for (const x of L) { const n = Math.min(x.q, x.e.libre, x.f.libre); if (n < .05) continue; x.e.libre -= n; x.f.libre -= n; R.push({ a: x.e.k, b: x.f.k, da: x.e.d, db: x.f.d, A: x.e.X.nombre, C: x.f.X.nombre, ta: x.e.t, tb: x.f.t, min: x.min, n, val: x.val }); } return R;
    }
    // Lo que deja cada viajero en conexión, ya pagadas tasas y servicio
    const deja = (s, x) => { let v = x.val; for (const d of [x.da, x.db]) if (d) v += H.extra(s) - 9 - costeServ(s, d); return v; };
    function prevision(s, desc) {
      const loc = locales(s), R = { pax: 0, neto: 0, rutas: {}, pares: {}, pactos: {}, dias: [], loc };
      for (let dia = 0; dia < 7; dia++) { const L = enlaces(s, dia, loc, desc); R.dias.push(L); for (const x of L) { const v = x.n * deja(s, x), g = x.A + ' > ' + x.C, p = R.pares[g] || (R.pares[g] = { A: x.A, C: x.C, pax: 0, neto: 0 }); R.pax += x.n; R.neto += v; p.pax += x.n; p.neto += v; for (const d of [x.da, x.db]) if (d) { const r = R.rutas[d] || (R.rutas[d] = { pax: 0, neto: 0 }); r.pax += x.n; r.neto += v / (x.da && x.db ? 2 : 1); } for (const k of [x.a, x.b]) if (typeof k === 'string') { const r = R.pactos[k] || (R.pactos[k] = { pax: 0, neto: 0 }); r.pax += x.n; r.neto += v; } } }
      return R;
    }
    // Resultado semanal de rutas y conexiones, para comparar decisiones
    const total = s => { let n = 0; for (const d in s.rutas) n += H.prever(s, d, null, { mat: s.rutas[d].mat }).margen; const p = prevision(s); return n + p.neto + H.socios(s, p).neto; };
    function ensaya(s, obj, clave, valor) { const antes = obj[clave]; obj[clave] = valor; try { return total(s); } finally { if (antes === undefined) delete obj[clave]; else obj[clave] = antes; } }
    // Como total, pero con el precio más rentable en cada ruta: una cabina o un servicio distintos piden otro precio
    function optimo(s, R) { let n = 0; for (const d of R) { const V = H.vuelosRuta(s, d), ref = H.precioRef(d), o = { mat: s.rutas[d].mat }; if (!V.length) continue; let b = -1e12; for (let f = .5; f <= 2.2; f += .04) b = Math.max(b, H.prever(s, d, V, Object.assign({ precio: ref * f }, o)).margen); n += b; } return n; }
    function compara(s, obj, clave, op, R) { const antes = obj[clave], L = op.map(v => { obj[clave] = v; return { v, total: optimo(s, R) }; }); if (antes === undefined) delete obj[clave]; else obj[clave] = antes; const hoy = L.find(x => x.v === (antes || 'normal')).total; return L.map(x => Object.assign(x, { dif: x.total - hoy })); }
    // Reservas del día, con asiento guardado en los dos vuelos
    function abrirDia(s, az) { const hoy = Math.floor(s.t / DIA), C = s.cia; if (C.con.hoy === hoy) return; const loc = locales(s), E = enlaces(s, hoy % 7, loc); C.con = { hoy, L: E.map(x => ({ a: x.a, b: x.b, n: Math.floor(x.n * (.8 + az() * .4) + az()) })).filter(x => x.n) }; if (C.soc.length) C.con.K = H.abreDia(s, hoy % 7, loc, E, az); const U = H.hub().hoy(s, hoy % 7, az); if (U.length) C.con.L = C.con.L.concat(U); }
    const lista = (s, k, lado) => s.cia.con.hoy === Math.floor(s.t / DIA) ? s.cia.con.L.filter(x => x[lado] === k) : [], cuenta = L => L.reduce((n, x) => n + x.n, 0);
    // ¿Sigue en pie el segundo vuelo?
    function vigente(s, x) { const hoy = Math.floor(s.t / DIA); if (typeof x.b === 'string') return s.apt.contratos.some(c => 'c' + c.id === x.b && (x.h || conecta(s, c)) && P.vuela(c, hoy) && c.nop !== hoy); return s.aviones.some(a => a.plan.some(p => p.id === x.b && p.dia === hoy % 7 && p.ult !== hoy && !(a.parado > hoy * DIA + p.dep))); }
    // Quien acaba de llegar pasa a esperar su segundo vuelo; con el embarque abierto se reservan al menos 15 minutos para desembarcar y cambiar de puerta
    function enlaza(s, L) {
      const hoy = Math.floor(s.t / DIA), R = []; let pl; for (const x of L) { const v = s.apt.vuelos.find(q => typeof x.b === 'string' ? q.key === x.b + '-' + hoy : q.pid === x.b && q.hoy === hoy); let n = x.n; if (v && typeof x.b === 'string') { pl = s.apt.contratos.find(c => 'c' + c.id === x.b); n = Math.min(n, Math.max(0, D.MODELOS[pl.modelo].plazas - v.pax)); } if (!v || (v.abierto && Math.max(v.dep+(v.av1||0),v.ult||0)-s.t<15)) { if (x.h) H.hub().fallo(s, x.n); else s.semana.perdCon += x.n; continue; } if (n < x.n && !x.h) s.semana.perdCon += x.n - n; if (!n) continue; v.pax += n; v.q = (v.q || 0) + n; if (x.h) { H.hub().enlaza(s, n); R.push({ v: v.id, n, h: 1 }); continue; } s.semana.con += n; R.push({ v: v.id, n }); } return R;
    }
    // Asientos vacíos por semana en cada ruta, a la ida (i) y a la vuelta (v), y ocupación de toda la red
    function libres(s) { const loc = locales(s), R = {}; let n = 0, t = 0; for (const a of s.aviones) for (const p of a.plan) { const q = loc.get(p.id); if (!q) continue; const pl = plazas(a) * .97, r = R[p.dest] || (R[p.dest] = { i: 0, v: 0 }), i = Math.max(0, pl - q.ida), v = Math.max(0, pl - q.vuelta); r.i += i; r.v += v; n += i + v; t += 2 * pl; } return { R, ocup: t ? 1 - n / t : 0 }; }
    // Parejas de rutas que podrían enlazar mejor, y qué lo impide
    function perdidas(s) {
      const P1 = prevision(s), LB = libres(s).R, R = Object.keys(s.rutas).filter(d => H.vuelosRuta(s, d).length), k = 1 - s.cia.desc, out = [], fama = (.75 + s.rep / 200) * (s.cia.ali ? 1 + (ALIANZAS[s.cia.ali.id].con - 1) * antiguo(s) : 1), mes = H.mes(s.t);
      for (const a of R) for (const b of R) { if (a === b) continue; const A = sitio(a), B = sitio(b), m = mercado(A, B); if (!m.q) continue; const val = (s.rutas[a].precio + s.rutas[b].precio) * k, T = (D.TEMPORADA[A.est][mes] + D.TEMPORADA[B.est][mes]) / 2, hay = (P1.pares[A.nombre + ' > ' + B.nombre] || { pax: 0 }).pax, pot = Math.min(7 * m.q * T * fama * Math.min(2, Math.pow(val / m.ref, -1.7)) * .7, hay + .5 * Math.min((LB[a] || { v: 0 }).v, (LB[b] || { i: 0 }).i)), neto = (pot - hay) * deja(s, { val, da: a, db: b }); if (hay > pot * .4 || neto < 200) continue;
        const va = H.vuelosRuta(s, a), vb = H.vuelosRuta(s, b); let corto = -1, largo = 1e9, bien = 0, junto = 0, antes = 0; for (const x of va) for (const y of vb) { const l = H.llega(x.modelo, a, x.dep); if ((x.dia + Math.floor(l / DIA)) % 7 !== y.dia) continue; junto++; const w = y.dep - l % DIA; if (w < 0) antes++; else if (w < MIN) corto = Math.max(corto, w); else if (w > MAX) largo = Math.min(largo, w); else bien++; }
        out.push({ a, b, neto, pot, hay, por: !junto ? 'dias' : bien ? 'poco' : corto >= 0 ? 'corto' : largo < 1e9 ? 'largo' : 'antes', min: corto >= 0 && !bien ? corto : largo < 1e9 ? largo : 0, veces: bien }); }
      return out.sort((x, y) => y.neto - x.neto).slice(0, 6);
    }
    // Destinos sin abrir que más enlazarían con tus rutas, a buena hora y con sitio
    function abriria(s) {
      const R = Object.keys(s.rutas).filter(d => H.vuelosRuta(s, d).length), LB = libres(s).R, out = []; for (const d in D.DESTINOS) { if (s.rutas[d] || !s.aviones.some(a => H.puede(a.modelo, d))) continue; const X = sitio(d), L = []; for (const r of R) { const Y = sitio(r), l = LB[r] || { i: 0, v: 0 }, k = 7 * .5 * (.75 + s.rep / 200), q = Math.min(k * mercado(X, Y).q, .5 * l.i) + Math.min(k * mercado(Y, X).q, .5 * l.v); if (q > 1) L.push({ r, q }); } if (L.length) out.push({ d, pax: L.reduce((n, x) => n + x.q, 0), con: L.sort((x, y) => y.q - x.q).slice(0, 3).map(x => x.r) }); }
      return out.sort((x, y) => y.pax - x.pax).slice(0, 5);
    }
    // Ensaya adelantar o retrasar cada vuelo para enlazar mejor
    function mejoras(s) {
      const hoy = total(s), out = []; for (const a of s.aviones) { const G = {}; for (const p of a.plan) (G[p.dest + p.dep] = G[p.dest + p.dep] || []).push(p); for (const L of Object.values(G)) { let b = null; const dep = L[0].dep; for (const x of [-90, -60, -30, -15, 15, 30, 60, 90]) { if (!L.every(p => H.comprobar(s, a, p.dia, dep + x, p.dest, p.id).ok)) continue; L.forEach(p => p.dep = dep + x); const g = total(s) - hoy; L.forEach(p => p.dep = dep); if (g > 200 && (!b || g > b.g)) b = { g, x }; } if (b) out.push({ avion: a.id, dest: L[0].dest, dep, ids: L.map(p => p.id), dias: L.length, min: b.x, g: b.g }); } }
      return out.sort((x, y) => y.g - x.g).slice(0, 4);
    }
    function aplicar(s, m) { const a = H.avion(s, m.avion), L = a ? a.plan.filter(p => m.ids.includes(p.id) && p.dep === m.dep) : []; if (!L.length) return mal('Ese vuelo ya ha cambiado.'); for (const p of L) if (!H.comprobar(s, a, p.dia, p.dep + m.min, p.dest, p.id).ok) return mal('Ese cambio ya no cabe en el horario.'); for (const p of L) H.mover(s, a.id, p.id, p.dia, p.dep + m.min); return bien(); }
    function pactar(s, id) { const c = s.apt.contratos.find(x => x.id === id); if (!c || c.rival) return mal('Con esta compañía no se puede pactar.'); c.pacto = c.pacto ? 0 : 1; return bien(); }

    // ---------- Alianzas ----------
    function requisitos(s, id) {
      const p = ALIANZAS[id].pide, w = s.historial[s.historial.length - 1], n = Object.keys(s.rutas).filter(d => H.vuelosRuta(s, d).length).length, L = [{ texto: `${p.rutas} rutas con vuelos`, ok: n >= p.rutas, hay: String(n) }, { texto: `Reputación de ${p.rep}`, ok: s.rep >= p.rep, hay: String(Math.round(s.rep)) }];
      if (p.punt) L.push({ texto: `Puntualidad del ${Math.round(p.punt * 100)} %`, ok: !!w && w.punt != null && w.punt >= p.punt, hay: w && w.punt != null ? Math.round(w.punt * 100) + ' %' : '–' }); if (p.largo) { const k = Object.keys(s.rutas).filter(d => H.KM[d] > 3500 && H.vuelosRuta(s, d).length).length; L.push({ texto: 'Una ruta de más de 3.500 km con vuelos', ok: k >= p.largo, hay: String(k) }); } const con = f => Object.keys(s.rutas).filter(d => f(D.DESTINOS[d], H.KM[d]) && H.vuelosRuta(s, d).length).length;
      const llega = p.zona && Object.keys(D.DESTINOS).some(d => MUN.toca(p.zona, D.DESTINOS[d])); if (p.zona && !llega) { const k = con((x, km) => km > 3500); L.push({ texto: 'Una ruta de más de 3.500 km con vuelos', ok: k > 0, hay: String(k) }); } else if (p.zona) { const k = con(x => MUN.toca(p.zona, x)); L.push({ texto: `Una ruta con vuelos a ${MUN.ZONA[p.zona]}`, ok: k > 0, hay: String(k) }); } if (p.corta) { const k = con((x, km) => km < 1000); L.push({ texto: `${p.corta} rutas de menos de 1.000 km`, ok: k >= p.corta, hay: String(k) }); } if (p.serv) L.push({ texto: 'Al menos bebida y aperitivo en vuelos medios y largos', ok: s.cia.serv.m !== 'venta' && s.cia.serv.l !== 'venta', hay: '' }); return L;
    }
    // Lo que aportaría cada semana, antes y después de su cuota
    function valor(s, id) { const sin = ensaya(s, s.cia, 'ali', null), con = ensaya(s, s.cia, 'ali', { id, desde: s.t, faltas: 0 }), w = s.historial.slice(-4), ing = w.length ? w.reduce((n, h) => n + h.ing, 0) / w.length : 0; return { trae: con - sin, cuesta: ing * ALIANZAS[id].cuota }; }
    function entrar(s, id) { const Z = ALIANZAS[id], C = s.cia; if (!Z) return mal('Esa alianza no existe.'); if (C.ali) return mal('Sal antes de la alianza actual.'); if (s.t < C.vuelve) return mal('Las alianzas no te admitirán hasta dentro de unas semanas.'); if (!requisitos(s, id).every(r => r.ok)) return mal('Todavía no cumples sus condiciones.'); if (s.caja < Z.alta) return mal(SIN); paga(s, Z.alta); C.ali = { id, desde: s.t, faltas: 0 }; return bien(); }
    function salir(s) { if (!s.cia.ali) return mal('No estás en ninguna alianza.'); s.cia.ali = null; s.cia.vuelve = s.t + 12 * SEM; return bien(); }

    // ---------- Cabina, servicio y colores ----------
    const reforma = a => D.MODELOS[a.modelo].plazas * REFORMA;
    function cambiarCabina(s, id, c) { const a = H.avion(s, id); if (!a || !CABINAS[c]) return mal('Cabina no válida.'); if (CABINAS[c].lab && !H.abre(s)[CABINAS[c].lab]) return mal('Antes tienes que investigarla.'); if ((a.cab || 'normal') === c) return mal('Ya tiene esa cabina.'); if (a.vuelo) return mal(`Espera a que el avión vuelva a ${D.BASE.nombre}.`); if (s.apt.vuelos.some(v => v.av === id)) return mal('Ya hay viajeros facturando para este avión. Hazlo por la noche o entre vuelos.'); const k = reforma(a); if (s.caja < k) return mal(SIN); paga(s, k); if (c === 'normal') delete a.cab; else a.cab = c; return bien(); }
    const cabinas = (s, todas) => Object.keys(CABINAS).filter(c => todas || !CABINAS[c].lab || H.abre(s)[CABINAS[c].lab]), compararCabinas = (s, a, todas) => compara(s, a, 'cab', cabinas(s, todas), [...new Set(a.plan.map(p => p.dest))]).map(x => Object.assign(x, { c: x.v, plazas: plazas({ modelo: a.modelo, cab: x.v }) }));
    const compararServicio = (s, b) => compara(s, s.cia.serv, b, Object.keys(SERVICIO), Object.keys(s.rutas).filter(d => banda(d) === b));
    const compararDescuento = s => DESCUENTOS.map(d => { const p = prevision(s, d); return { d, neto: p.neto, pax: p.pax }; });
    const ponServicio = (s, b, v) => { if (!BANDAS[b] || !SERVICIO[v]) return mal('Servicio no válido.'); s.cia.serv[b] = v; return bien(); };
    const ponDescuento = (s, d) => { if (!DESCUENTOS.includes(d)) return mal('Descuento no válido.'); s.cia.desc = d; return bien(); };
    function pintar(s, k, v) { const ok = k === 'a' || k === 'b' ? HEX.test(v) : k === 'dis' ? DISENOS[v] : k === 'emb' ? EMBLEMAS[v] : 0; if (!ok) return mal('Color no válido.'); s.cia.marca[k] = v; return bien(); }

    // ---------- Cierre de semana ----------
    function costes(s) { const w = s.semana; w.ali = s.cia.ali ? w.ing * ALIANZAS[s.cia.ali.id].cuota : 0; w.tri = sueldos(s); w.acu = H.cuotas(s); w.comp = w.perdCon * COMP; }
    // Mejora de reputación por el servicio y castigo por conexiones perdidas
    const fama = s => { const R = Object.keys(s.rutas), w = s.semana; return (R.length ? R.reduce((n, d) => n + servicio(s, d).rep, 0) / R.length : 0) - (w.con + w.perdCon ? 12 * w.perdCon / (w.con + w.perdCon) : 0); };
    function repaso(s, az, par) {
      const C = s.cia; for (const t of C.trip) { const a = t.av && H.avion(s, t.av); if (!a) t.av = 0; else if (a.hTri) t.exp = Math.min(100, t.exp + 1.2); } for (const a of s.aviones) a.hTri = 0; if (par || !C.of.length) ofertas(s, az);
      if (C.ali) { const Z = ALIANZAS[C.ali.id], f = requisitos(s, C.ali.id).filter(r => !r.ok); if (!f.length) C.ali.faltas = 0; else if (++C.ali.faltas >= 5) { C.ali = null; C.vuelve = s.t + 12 * SEM; H.aviso(s, `${Z.nombre} te expulsa por no cumplir sus condiciones.`, 'mal', true); } else if (C.ali.faltas % 2) H.aviso(s, `${Z.nombre} te avisa: no cumples «${f[0].texto.toLowerCase()}». Tienes ${5 - C.ali.faltas} semanas para arreglarlo.`, 'mal'); }
    }
    function valido(C) {
      const f = Number.isFinite, T = t => t && f(t.id) && typeof t.nombre === 'string' && D.MODELOS[t.modelo] && RASGOS[t.rasgo] && f(t.exp) && f(t.sueldo);
      return !!C && DESCUENTOS.includes(C.desc) && f(C.vuelve) && !!C.serv && Object.keys(BANDAS).every(b => SERVICIO[C.serv[b]]) && !!C.marca && HEX.test(C.marca.a) && HEX.test(C.marca.b) && !!DISENOS[C.marca.dis] && !!EMBLEMAS[C.marca.emb] && Array.isArray(C.trip) && C.trip.every(t => T(t) && f(t.av)) && Array.isArray(C.of) && C.of.every(T) && !!C.con && f(C.con.hoy) && Array.isArray(C.con.L) && C.con.L.every(x => x && f(x.n)) && H.socValido(C) && (!C.ali || (!!ALIANZAS[C.ali.id] && f(C.ali.faltas) && f(C.ali.desde)));
    }
    return { par: (a, b) => mercado(sitio(a), sitio(b)).q, ahorroAli, conecta, nueva, cab, plazas, banda, costeServ, antiguo, espera, locales, deja, libres, perdidas, abriria, horas, de, efectos, ahorro, sueldos, ofertas, contratar, asignar, despedir, cubre, confort, rinde, enlaces, prevision, total, ensaya, abrirDia, lista, cuenta, vigente, enlaza, mejoras, aplicar, pactar, requisitos, valor, entrar, salir, reforma, cabinas, cambiarCabina, compararCabinas, compararServicio, compararDescuento, ponServicio, ponDescuento, pintar, costes, fama, repaso, valido };
  }
  const E = { CABINAS, SERVICIO, BANDAS, ALIANZAS, RASGOS, DISENOS, EMBLEMAS, DESCUENTOS, HORAS, COMP, MIN, MAX, crear };
  raiz.Aerolinea = E; if (typeof module !== 'undefined') module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);
