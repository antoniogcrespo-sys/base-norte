// Empezar en tierra: vivir de otras aerolíneas, subvenciones y, más adelante, crear la propia. No sabe nada de la pantalla.
(function (raiz) {
  const DIA = 1440, SEM = 7 * DIA, LIBRO = 1e11; // con más dinero que esto, la partida es un ensayo del asesor
  // Cada aerolínea tiene su carácter. paga: respecto a lo normal; aguante: cuánto perdona; mide: en qué se fija
  const CARACTER = {
    'Brisa Atlántica': { lema: 'Regional y fiel. Paga lo justo, pero aguanta una mala racha.', modelos: ['ATR', 'E190'], paga: .97, aguante: .6, mide: 'sat' },
    'Volantia': { lema: 'De bajo coste. Trae muchos viajeros, paga poco y se va a la primera.', modelos: ['A320'], paga: .86, aguante: 1.4, mide: 'punt' },
    'Celtia Air': { lema: 'De negocios. Paga bien y mira el reloj.', modelos: ['E190', 'ATR'], paga: 1.14, aguante: 1.2, mide: 'punt' },
    'Norjet': { lema: 'Cumplidora y exigente: paga bien si la terminal está a la altura.', modelos: ['A320', 'E190'], paga: 1.1, aguante: 1, mide: 'sat' },
    'Azul Express': { lema: 'Pequeña y barata. Algunos días no vuela y solo paga la reserva.', modelos: ['ATR', 'E190'], paga: .92, aguante: .7, mide: 'punt' },
    'Lusair': { lema: 'Equilibrada, con ganas de crecer si le va bien.', modelos: ['E190', 'A320'], paga: 1.02, aguante: .9, mide: 'sat' }
  };
  // Las seis de siempre bastan en las partidas antiguas. En las que crecen poco a poco vienen también las de cias.js
  const MUN = raiz.Mundiales || require('./mundiales.js'), CI = raiz.Cias || require('./cias.js'), VIEJAS = Object.keys(CARACTER); Object.assign(CARACTER, CI.CIAS);
  // Lo que cambia según con cuántas aerolíneas se empiece
  const TRATO = {
    1: { k: 1.3, obra: 160000, excl: 10, semanas: 16, bien: 'Vuela dos veces al día, paga un 30 % más y te da dinero para obras.', riesgo: 'Durante diez semanas no puede entrar ninguna otra. Si se enfada, te quedas sin ingresos.' },
    2: { k: 1.12, obra: 70000, semanas: 12, bien: 'Compiten por ti: pagan un 12 % más y ayudan con las obras. Si una se va, queda la otra.', riesgo: 'Quieren volar a horas parecidas. Necesitas más puestos pronto.' },
    3: { k: .95, obra: 0, semanas: 12, bien: 'Más viajeros en tus tiendas desde el primer día, y no dependes de nadie.', riesgo: 'Pagan un 5 % menos, no ayudan con las obras y llenan antes tus colas.' }
  };
  const TAM = { p: { k: 1.3, pax: 16000, ref: 17000 }, m: { k: 1, pax: 24000, ref: 27000 }, g: { k: .9, pax: 30000, ref: 36000 } };
  // Partidas que crecen poco a poco (eco.v 2): pocos vuelos por semana al empezar y una licencia al alcance de quien va por su primer año
  const TAM2 = { p: { k: 1.3, pax: 7000, ref: 13000 }, m: { k: 1, pax: 8500, ref: 17000 }, g: { k: .9, pax: 10000, ref: 21000 } };
  // Las tres candidatas a la primera ruta. fe: confianza con la que llega
  const PRIMERA = {
    'Brisa Atlántica': { k: 1, obra: 90000, fe: 65, semanas: 36, bien: 'Aguanta malas rachas, firma por más tiempo y pone dinero para obras.', riesgo: 'Su avión es pequeño: menos viajeros y menos ventas en tus tiendas.' },
    'Celtia Air': { k: 1.08, obra: 30000, fe: 50, semanas: 24, bien: 'Es la que mejor paga cada vuelo.', riesgo: 'Mira el reloj: con retrasos pierde la confianza el doble de rápido que Brisa Atlántica.' },
    'Lusair': { k: 1, obra: 0, fe: 75, semanas: 24, bien: 'Llega con ganas de crecer: pagará mejor las rutas nuevas que te proponga.', riesgo: 'No pone dinero para obras.' }
  };
  const SERVICIO = 7500, PAUTAS = { 1: [[5], [4], [6], [0]], 2: [[1, 5], [0, 4], [2, 6], [3, 6], [4, 6], [1, 4]], 3: [[0, 2, 4], [1, 3, 5], [2, 4, 6], [0, 3, 5]], 4: [[0, 2, 4, 6], [1, 3, 4, 6]], 5: [[0, 1, 2, 3, 4], [0, 2, 3, 4, 6]], 6: [[0, 1, 2, 3, 4, 6]] };
  const FREC = { 'Brisa Atlántica': 2, Volantia: 1, 'Celtia Air': 2, Norjet: 2, 'Azul Express': 1, Lusair: 2 };
  const CAPITAL = 420000, TASA = 120000, MINIMO = 400000, MAX_SUB = 2, ESPERA = 4, NORMAL = .78, CAD = 2;

  function crear(D, P, H) {
    const bien = x => Object.assign({ ok: true }, x), mal = msg => ({ ok: false, msg }), cl = (x, a, b) => Math.max(a, Math.min(b, x));
    const on = s => !!s.eco, tierra = s => !!s.eco && s.eco.fase !== 'aire', sem = s => Math.round(s.t / SEM), az = s => H.azar(s);
    const lento = s => !!s.eco && s.eco.v === 2, vuelos = s => P.semanales(s.apt);
    const tam = s => { const B = D.base(s.base || 'SDR'); return (lento(s) ? TAM2 : TAM)[B.libre ? B.tam : B.d === 2 ? 'p' : B.d === 1 ? 'g' : 'm']; };
    const euros = n => Math.round(n).toLocaleString('es-ES', { useGrouping: 'always' }) + ' €';

    // ---------- Dos cajas ----------
    // s.caja es la del aeropuerto. Dentro de aire(), s.caja es la de la aerolínea: así valen todas las reglas que ya había
    function aire(s, f) {
      const e = s.eco; if (!e || e.dentro || s.caja > LIBRO) return f(); const a = s.caja; s.caja = e.aire; e.dentro = 1;
      try { return f(); } finally { e.aire = s.caja; s.caja = a; delete e.dentro; }
    }
    function pasar(s, n) { // n positivo: del aeropuerto a la aerolínea
      const e = s.eco; if (!e || e.fase !== 'aire') return mal('Todavía no tienes aerolínea.'); n = Math.round(n); if (!Number.isFinite(n) || !n) return mal('Escribe una cantidad.');
      if (n > 0 ? s.caja < n : e.aire < -n) return mal(n > 0 ? 'El aeropuerto no tiene tanto dinero.' : 'La aerolínea no tiene tanto dinero.'); s.caja -= n; e.aire += n; return bien();
    }

    // ---------- Propuestas ----------
    const ingreso = c => H.ops().ingreso(c), nom = d => D.DESTINOS[d].nombre, TAR = Object.assign({}, P.TARIFA, { A321: [1500, 3.2] });
    // De qué tipo es aquí cada aerolínea: una de bandera con su casa al otro lado del océano es de largo radio
    const tipo = a => { const q = CI.CIAS[a]; return q ? q.tipo === 'bandera' && D.KM[q.hub] > CI.LARGO ? 'largo' : q.tipo : CI.SUYO[a] || ''; };
    const rutaDe = a => D.DESTINOS[CI.CIAS[a].hub] && D.KM[CI.CIAS[a].hub] > 250 ? CI.CIAS[a].hub : '';
    const llegan = m => Object.keys(D.DESTINOS).filter(d => D.KM[d] <= D.MODELOS[m].alcance * .97 && D.KM[d] > 150);
    function destino(s, m, aer, pocos, gusto = () => 1) {
      const L = llegan(m).filter(d => !s.apt.contratos.concat(s.apt.ofertas).some(c => c.ciudad === nom(d) && c.aer === aer) && (lento(s) ? !s.apt.contratos.concat(s.apt.ofertas).some(c => c.ciudad === nom(d)) : s.apt.contratos.filter(c => c.ciudad === nom(d)).length < 2)); if (!L.length) return null;
      if (pocos) return L.sort((a, b) => D.DESTINOS[a].demanda - D.DESTINOS[b].demanda)[Math.floor(az(s) * Math.min(5, L.length))];
      const T = L.reduce((n, d) => n + D.DESTINOS[d].demanda * gusto(d), 0); let x = az(s) * T; return L.find(d => (x -= D.DESTINOS[d].demanda * gusto(d)) <= 0) || L[0];
    }
    const cabe = (s, m) => P.calc(s.apt).puestos.some(p => p.tam >= D.MODELOS[m].tam);
    // La hora libre más cercana a la que piden. Con margen, solo la aceptan si no se aleja más de esos minutos
    function hora(s, m, pide, margen = 900, dias) {
      const F = H.ops().franjas(s); let L = []; for (let h = 420; h <= 1260; h += lento(s) ? 10 : 30) if (Math.abs(h - pide) <= margen) L.push(h);
      // También justo antes o después de otro avión: así se aprovecha cada minuto que se gana en la pista
      if (lento(s)) { const sep = H.ops().separa(s); for (const o of H.ops().operan(s)) for (const t of [o.t % 1440 + sep, o.t % 1440 - sep]) for (const h of [t, t - P.ESCALA]) if (h >= 420 && h <= 1260 && Math.abs(h - pide) <= margen) L.push(h); L = [...new Set(L)]; }
      return L.sort((a, b) => Math.abs(a - pide) - Math.abs(b - pide)).find(h => { const q = H.ops().hueco(s, h, m, F, dias); return q.pista && q.dias === P.nd({ dias }); }) || 0;
    }
    const PIDE = {
      puesto: { ok: s => cabe(s, 'ATR'), obra: 'puesto' }, puestoG: { ok: s => cabe(s, 'A320'), obra: 'puestoG' }, puestoX: { ok: s => cabe(s, 'A339'), obra: 'puestoX' },
      sat: { ok: s => s.sat >= 60 }, pasaporte: { ok: s => P.calc(s.apt).L('pasaporte').length > 0, obra: 'pasaporte' }, pasarela: { ok: s => P.calc(s.apt).puestos.some(p => (p.modo || '').includes('pas')) },
      cafe: { ok: s => ['cafeteria', 'restaurante'].reduce((n, k) => n + P.calc(s.apt).L(k).length, 0) > 1, obra: 'cafeteria' }, asientos: { ok: s => P.calc(s.apt).L('asientos').length > 7, obra: 'asientos' }
    };
    const HH = h => Math.floor(h / 60) + ':' + String(h % 60).padStart(2, '0');
    const falta = { puesto: () => 'un puesto', puestoG: () => 'un puesto grande', puestoX: () => 'un puesto de largo radio', sat: () => 'una satisfacción de 60', pasaporte: () => 'un control de pasaportes', pasarela: () => 'una pasarela en algún puesto', cafe: () => 'otro sitio donde comer', asientos: () => 'al menos ocho bancos de asientos', hora: q => `un puesto libre hacia las ${HH(q.pref)}`, pista: q => `sitio en la pista hacia las ${HH(q.pref)}` };
    function pega(s, q) { const margen = lento(s) && H.ops().coordina(s).nivel > 1 ? 150 : 90; // qué impide que esta compañía venga. Vacío si puede
      const t = ['', 'puesto', 'puestoG', 'puestoX'][D.MODELOS[q.modelo].tam]; if (!PIDE[t].ok(s)) return t; if (q.quiere && !PIDE[q.quiere].ok(s)) return q.quiere; if (!q.dias) { q.hora = hora(s, q.modelo, q.pref, margen); return q.hora ? '' : 'hora'; }
      for (const L of [q.dias, ...PAUTAS[q.dias.length].filter(x => String(x) !== String(q.dias))]) if (q.hora = hora(s, q.modelo, q.pref, margen, L)) { q.dias = L; return ''; }
      const F = H.ops().franjas(s); for (let h = q.pref - margen; h <= q.pref + margen; h += 30) if (H.ops().hueco(s, h, q.modelo, F, q.dias).dias === q.dias.length) return 'pista'; return 'hora';
    }
    const fe = (s, a) => s.eco.cias[a] ? s.eco.cias[a].fe : 50;
    const nacional = d => { const a = D.paisDe(String(D.BASE.id || '').slice(0, 3)); return !!a && D.paisDe(d) === a; };
    // Lo que ofrece una aerolínea cuando el aeropuerto crece poco a poco: uno o dos días a la semana, y más cuanto más movimiento hay
    function ideaLenta(s, aer) {
      if (CI.CIAS[aer]) return ideaCasa(s, aer);
      const C = CARACTER[aer], A = s.apt, n = vuelos(s), ya = A.contratos.some(c => c.aer === aer), lejos = false;
      let m = lejos ? 'A339' : C.modelos[az(s) < .65 ? 0 : 1] || C.modelos[0]; if (D.MODELOS[m].pista > D.BASE.pista) m = D.MODELOS.E190.pista <= D.BASE.pista ? 'E190' : 'ATR';
      const casa = aer === 'Brisa Atlántica' ? 6 : n < 25 ? 2.5 : 1, d = destino(s, m, aer, 0, x => (nacional(x) ? casa : 1) * (D.KM[x] > 2600 ? .25 : 1) * (tipo(aer) === 'regional' ? Math.pow(900 / Math.max(900, D.KM[x]), 2.5) : 1)); if (!d) return null;
      const f = lejos ? 2 : Math.min(6, FREC[aer] + (az(s) < .4 ? 1 : 0) + (n > 50 ? 1 : 0) + (n > 100 ? 1 : 0)), dias = PAUTAS[f][Math.floor(az(s) * PAUTAS[f].length)];
      const punta = az(s) < .6, pref = punta ? (az(s) < .5 ? 480 : 1050) + 30 * Math.floor(az(s) * 5) : 600 + 30 * Math.floor(az(s) * 14), L = [];
      if (n > 8) L.push('sat'); if (n > 14) L.push('asientos', 'cafe'); if (D.frontera(nom(d)) && n > 10) L.push('pasaporte', 'pasaporte'); if (n > 25 && m !== 'ATR') L.push('pasarela'); const Q = L.filter(k => !PIDE[k].ok(s)), quiere = Q.length && az(s) < (C.paga > 1 ? .55 : .35) + n / 90 ? Q[Math.floor(az(s) * Q.length)] : '';
      const k = C.paga * NORMAL * (.92 + az(s) * .16 + (s.sat - 55) / 250) * (punta ? 1.08 : .97) * cl(Math.pow(D.DESTINOS[d].demanda / 110, .15), .88, 1.12) * (ya ? 1 + (fe(s, aer) - 50) / 400 : 1) * estreno(n) * P.mej(A).marco * (D.BASE.paga || 1);
      return { aer, ciudad: nom(d), modelo: m, pref, quiere, k, ya: ya ? 1 : 0, dias };
    }
    // Las que tienen casa en otra ciudad vuelan solo allí
    function ideaCasa(s, aer) {
      const C = CARACTER[aer], A = s.apt, n = vuelos(s), t = tipo(aer), d = rutaDe(aer); if (!d || A.contratos.concat(A.ofertas).some(c => c.aer === aer)) return null; const otras = new Set(A.contratos.concat(A.ofertas).filter(c => c.ciudad === nom(d)).map(c => c.aer)); if (otras.size > 1 || A.contratos.some(c => c.ciudad === nom(d) && c.excl)) return null;
      const cabeA = m => D.MODELOS[m].pista <= D.BASE.pista && D.KM[d] <= D.MODELOS[m].alcance * .97, L = (t === 'largo' ? az(s) < .5 ? ['A339', 'A321'] : ['A321', 'A339'] : n < 30 && t === 'bandera' ? ['E190', 'A320'] : C.modelos.concat('E190')).filter(cabeA); if (!L.length) return null;
      const m = L[0], f = Math.min(6, (t === 'bandera' ? 3 : 2) + (az(s) < .4 ? 1 : 0) + (n > 90 && t !== 'largo' ? 1 : 0)), dias = PAUTAS[f][Math.floor(az(s) * PAUTAS[f].length)], pref = t === 'largo' ? 660 + 30 * Math.floor(az(s) * 8) : (az(s) < .5 ? 480 : 1020) + 30 * Math.floor(az(s) * 5), Q = [];
      if (D.frontera(nom(d))) Q.push('pasaporte'); if (t !== 'barato') Q.push('sat'); if (t !== 'barato' && n > 30) Q.push('pasarela'); if (t === 'largo') Q.push('cafe');
      const k = C.paga * NORMAL * (.94 + az(s) * .12 + (s.sat - 55) / 250) * cl(Math.pow(D.DESTINOS[d].demanda / 110, .12), .9, 1.12) * estreno(n) * P.mej(A).marco * (D.BASE.paga || 1);
      return { aer, ciudad: nom(d), modelo: m, pref, quiere: Q.find(x => !PIDE[x].ok(s)) || '', k, ya: 0, dias };
    }
    // ---------- Una segunda compañía en una ruta que va llena ----------
    function reto(s, T) {
      const A = s.apt, hoy = sem(s), L = A.contratos.filter(c => !c.sub && !c.rival && c.mat >= .9 && c.oc >= .84 && P.nd(c) >= 4 && !c.excl && !c.ojo && hoy >= (c.reto || 0) && A.contratos.concat(A.ofertas, s.eco.falta).every(x => x === c || x.ciudad !== c.ciudad || x.aer === c.aer)); if (!L.length) return null;
      const c = L[Math.floor(az(s) * L.length)], d = Object.keys(D.DESTINOS).find(x => nom(x) === c.ciudad), km = D.KM[d], B = T.filter(a => a !== c.aer && !CI.CIAS[a] && (tipo(a) !== 'regional' || km < 900)), G = B.filter(a => tipo(a) === 'barato'), Y = G.length && az(s) < .6 ? G : B; if (!Y.length || km > 2600) return null; c.reto = hoy + 16;
      const aer = Y[Math.floor(az(s) * Y.length)], C = CARACTER[aer], m = C.modelos.concat('E190', 'ATR').find(x => D.MODELOS[x].pista <= D.BASE.pista && km <= D.MODELOS[x].alcance * .97 && cabe(s, x)); if (!m) return null; const f = vuelos(s) > 60 ? 3 : 2;
      return { aer, ciudad: c.ciudad, modelo: m, pref: c.hora < 780 ? 1020 : 540, quiere: '', k: C.paga * NORMAL * (.96 + az(s) * .1) * estreno(vuelos(s)) * P.mej(A).marco * (D.BASE.paga || 1), ya: A.contratos.some(x => x.aer === aer) ? 1 : 0, dias: PAUTAS[f][Math.floor(az(s) * PAUTAS[f].length)] };
    }
    // Lo que hace falta para que venga cada tipo, para enseñarlo
    function quienes(s) {
      const n = vuelos(s), pas = PIDE.pasaporte.ok(s), casas = t => Object.keys(CI.CIAS).filter(a => tipo(a) === t && rutaDe(a)), fuera = t => casas(t).some(a => D.frontera(nom(rutaDe(a)))) && casas(t).every(a => D.frontera(nom(rutaDe(a)))), lejos = Object.keys(CI.CIAS).filter(a => tipo(a) === 'largo' && rutaDe(a)).map(a => D.KM[rutaDe(a)]), corto = lejos.some(k => k <= D.MODELOS.A321.alcance * .97), mod = corto ? 'A321' : 'A339';
      return Object.keys(CI.TIPOS).map(t => {
        const T = CI.TIPOS[t], F = [], hay = [...new Set(s.apt.contratos.filter(c => !c.rival && !c.sub && tipo(c.aer) === t).map(c => c.aer))]; if (n < T.desde) F.push({ txt: `${T.desde} vuelos por semana (tienes ${n})` });
        if (t === 'largo') { if (!lejos.length) return null; if (D.BASE.pista < D.MODELOS[mod].pista) F.push({ txt: `una pista de ${euros(D.MODELOS[mod].pista).replace(' €', '')} metros (mide ${euros(D.BASE.pista).replace(' €', '')})`, obra: 'pista' }); const k = corto ? 'puestoG' : 'puestoX'; if (!PIDE[k].ok(s)) F.push({ txt: falta[k](), obra: k }); }
        if (t === 'bandera' && !casas(t).length) return null; if ((t === 'bandera' || t === 'largo') && fuera(t) && !pas) F.push({ txt: falta.pasaporte(), obra: 'pasaporte' }); if ((t === 'bandera' || t === 'largo') && s.sat < 60) F.push({ txt: `una satisfacción de 60 (tienes ${Math.round(s.sat)})` }); return { t, T, hay, F };
      }).filter(Boolean);
    }
    // Con pocos vuelos cada uno paga más: a partir de cien por semana se paga lo normal
    const estreno = n => 1 + .55 * cl(1 - n / 100, 0, 1);
    function idea(s, aer) {
      if (lento(s)) return ideaLenta(s, aer);
      const C = CARACTER[aer], A = s.apt, n = A.contratos.length, ya = A.contratos.some(c => c.aer === aer), lejos = D.BASE.pista >= D.MODELOS.A339.pista && n > 7 && aer !== 'Azul Express' && aer !== 'Brisa Atlántica' && az(s) < .2;
      let m = lejos ? 'A339' : C.modelos[az(s) < .65 ? 0 : 1] || C.modelos[0]; if (D.MODELOS[m].pista > D.BASE.pista) m = D.MODELOS.E190.pista <= D.BASE.pista ? 'E190' : 'ATR'; const d = destino(s, m, aer); if (!d) return null;
      const punta = az(s) < .7, pref = punta ? (az(s) < .5 ? 450 : 1050) + 30 * Math.floor(az(s) * 5) : 600 + 30 * Math.floor(az(s) * 14), L = [];
      if (n > 3) L.push('sat'); if (n > 4) L.push('asientos', 'cafe'); if (D.frontera(d) && n > 4) L.push('pasaporte'); if (n > 6 && m !== 'ATR') L.push('pasarela'); const quiere = L.length && az(s) < (C.paga > 1 ? .55 : .3) ? L[Math.floor(az(s) * L.length)] : '';
      const k = C.paga * NORMAL * (.9 + az(s) * .2 + (s.sat - 55) / 250) * (punta ? 1.1 : .95) * cl(Math.pow(D.DESTINOS[d].demanda / 110, .15), .88, 1.12) * (ya ? 1 + (fe(s, aer) - 50) / 400 : 1) * Math.max(.7, 1 - .012 * n) * P.mej(A).marco * (D.BASE.paga || 1);
      return { aer, ciudad: nom(d), modelo: m, pref, quiere, k, ya: ya ? 1 : 0 };
    }
    const oferta = (s, q, extra) => Object.assign({ id: s.apt.nid++, aer: q.aer, ciudad: q.ciudad, modelo: q.modelo, hora: q.hora, tarifa: Math.round(TAR[q.modelo][0] * q.k / 10) * 10, porPax: +(TAR[q.modelo][1] * q.k).toFixed(2), fia: H.cumple[q.aer], semanas: 12, cad: s.t + CAD * SEM, reg: [] }, q.ya ? { ya: 1 } : {}, q.otra ? { otra: 1 } : {}, q.dias ? { dias: q.dias.slice(), semanas: 24, cad: s.t + 4 * SEM } : {}, extra);
    // Propuestas nuevas de cada lunes: primero, quien esperaba una mejora que ya has hecho
    function propuestas(s, primera) {
      const e = s.eco, A = s.apt, hoy = sem(s), excl = e.excl && hoy < e.excl.hasta ? e.excl.aer : ''; if (e.excl && !excl) { H.aviso(s, `Termina la exclusiva de ${e.excl.aer}. Ya puede venir cualquier aerolínea.`, 'bien'); delete e.excl; }
      A.ofertas = A.ofertas.filter(q => q.rival ? s.t - (q.t0 || s.t) < 2 * SEM : q.cad > s.t); const L = []; e.falta = e.falta.filter(q => { if (hoy - q.sem > (lento(s) ? 14 : 8) || excl && q.aer !== excl) return false; if (pega(s, q)) return true; L.push(oferta(s, q, { mejora: 1 })); return false; });
      if (lento(s)) return pocas(s, L, hoy, primera);
      const n = (primera ? 1 : 0) + (az(s) < cl(.28 + (s.sat - 50) / 50 + (s.rep - 50) / 100, .1, .95) ? 1 : 0) + (az(s) < cl((s.sat - 52) / 50 + (s.rep - 60) / 80, 0, .5) ? 1 : 0), dentro = [...new Set(A.contratos.map(c => c.aer))].filter(a => CARACTER[a] && fe(s, a) >= 50);
      for (let i = 0, j = 0; i < n && j < 12 && A.ofertas.length + L.length < 5; j++) {
        const T = VIEJAS.filter(a => (!e.cias[a] || !(e.cias[a].vuelve > hoy))), B = excl ? dentro.filter(a => a === excl) : dentro.length && az(s) < .5 ? dentro : T; if (!B.length) break; const q = idea(s, B[Math.floor(az(s) * B.length)]); i++; if (!q) continue;
        const p = pega(s, q); if (!p) L.push(oferta(s, q)); else if (e.falta.length < 3 && !e.falta.some(x => x.aer === q.aer)) e.falta.push(Object.assign(q, { sem: hoy, pega: p }));
      }
      for (const q of e.falta) q.pega = pega(s, q) || q.pega; A.ofertas.push(...L); return L.length;
    }
    // Una propuesta cada dos o tres semanas. Primero llegan las de bajo coste y las regionales; las demás, cuando ya hay movimiento
    function pocas(s, L, hoy, primera) {
      const e = s.eco, A = s.apt, n = vuelos(s), sola = A.contratos.filter(c => !c.sub).length < 2 && !A.ofertas.length && !L.length, p = cl(.2 + (s.sat - 55) / 80 + (s.rep - 50) / 240, .1, .32) * H.cat().atrae(s);
      let cuantas = (primera || sola && hoy >= 3 ? 1 : hoy > 1 && az(s) < p ? 1 : 0) + (n > 60 && az(s) < p * .2 ? 1 : 0); const dentro = [...new Set(A.contratos.map(c => c.aer))].filter(a => CARACTER[a] && fe(s, a) >= 50);
      const T = VIEJAS.filter(a => !(e.cias[a] && e.cias[a].vuelve > hoy) && (dentro.includes(a) || ['Volantia', 'Azul Express', 'Brisa Atlántica'].includes(a) || n >= (a === 'Lusair' ? 12 : a === 'Celtia Air' ? 18 : 24)));
      for (let j = 0; cuantas && j < 8 && A.ofertas.length + L.length < 5; j++) {
        const x0 = az(s), Z = Object.keys(CI.CIAS).filter(a => rutaDe(a) && n >= Math.max(10, CI.TIPOS[tipo(a)].desde) && !(e.cias[a] && e.cias[a].vuelve > hoy) && !A.contratos.concat(A.ofertas, L, e.falta).some(c => c.aer === a)), W = sola ? [] : Z.filter(a => (tipo(a) === 'largo') === (Z.some(b => tipo(b) === 'largo') && x0 < .09)), viejas = dentro.filter(a => VIEJAS.includes(a)), B = sola ? T.filter(a => a === 'Volantia' || a === 'Azul Express') : W.length && x0 < .34 ? (W.some(a => MUN.hermana(s, a)) ? W.filter(a => MUN.hermana(s, a)) : W) : viejas.length && x0 < .68 ? viejas : T; if (!B.length) break; const q = idea(s, B[Math.floor(az(s) * B.length)]); if (!q) continue; cuantas--;
        const x = pega(s, q); if (!x) L.push(oferta(s, q)); else if (e.falta.length < 3 && !e.falta.some(z => z.aer === q.aer)) e.falta.push(Object.assign(q, { sem: hoy, pega: x }));
      }
      // De vez en cuando, otra compañía quiere entrar en una ruta que va llena
      if (!sola && A.ofertas.length + L.length < 4 && az(s) < .09) { const q = reto(s, T); if (q && !pega(s, q)) L.push(oferta(s, q)); }
      for (const q of e.falta) q.pega = pega(s, q) || q.pega; A.ofertas.push(...L); return L.length;
    }
    // Una ruta que ya vuela a diario y va llena pide otra hora, lejos de la primera
    function segunda(s, c) {
      const e = s.eco; if (s.apt.ofertas.length > 4 || e.falta.some(x => x.aer === c.aer)) return false; const L = PAUTAS[3], q = { aer: c.aer, ciudad: c.ciudad, modelo: c.modelo, pref: c.hora < 780 ? 1050 : 510, quiere: '', k: c.tarifa / TAR[c.modelo][0], ya: 1, dias: L[Math.floor(az(s) * L.length)], otra: 1 }, x = pega(s, q);
      if (x) e.falta.push(Object.assign(q, { sem: sem(s), pega: x })); else s.apt.ofertas.push(oferta(s, q)); return true;
    }
    const pendientes = s => s.eco.falta.map(q => { const F = oferta(Object.assign({}, s, { apt: { nid: 0 } }), Object.assign({ hora: q.hora || q.pref }, q)); return { aer: q.aer, ciudad: q.ciudad, modelo: q.modelo, ya: q.ya, dias: q.dias, pista: q.pega === 'pista', falta: falta[q.pega](q), sem: ingreso(F), obra: q.pega === 'hora' ? ['', 'puesto', 'puestoG', 'puestoX'][D.MODELOS[q.modelo].tam] : (PIDE[q.pega] || {}).obra || '', pega: q.pega }; });

    // ---------- El comienzo ----------
    // El gran aeropuerto del país al que se vuela primero. Si no hay otro en el país, el más grande que quede cerca
    function hub() {
      const L = llegan('ATR').filter(d => D.MODELOS.ATR.pista <= D.BASE.pista), M = L.length ? L : llegan('E190'), mm = d => { const a = D.LIBRE.lugar(d); return a && a.mm || 0; }, orden = X => X.sort((a, b) => mm(b) - mm(a) || D.DESTINOS[b].demanda - D.DESTINOS[a].demanda)[0];
      const N = llegan('E190').filter(nacional), C = M.filter(d => D.KM[d] < 1500); return orden(N.length ? N : C.length ? C : M.slice());
    }
    function nuevaLenta(s) {
      const e = s.eco, d = hub(); e.v = 2; e.ciudad = nom(d); e.casa = nacional(d) ? 1 : 0; for (const k in s.apt.personal) s.apt.personal[k] = [1, 1];
      e.cand = Object.keys(PRIMERA).map(aer => { const C = CARACTER[aer], m = C.modelos.concat('ATR', 'E190', 'A320').find(x => D.MODELOS[x].pista <= D.BASE.pista && llegan(x).includes(d)) || 'E190'; return { aer, modelo: m, pref: 540, k: +(C.paga * NORMAL * 1.1 * estreno(7) * PRIMERA[aer].k).toFixed(3) }; });
      ofrece(s); ofrece(s); return s;
    }
    function nueva(s, diario) { // recibe una partida recién creada y la deja sin aviones
      const B = D.BASE; s.aviones = []; s.caja = CAPITAL; s.apt.ofertas = []; s.avisos = []; s.eco = { v: 1, fase: 'elige', aire: 0, cias: {}, alq: [], cand: [], subs: [], subOf: [], falta: [], hechos: [] }; if (!diario) return nuevaLenta(s);
      const pri = B.primeras.split(' o ')[0], m0 = m => D.MODELOS[m].pista <= B.pista && llegan(m).some(d => nom(d) === pri), d = Object.keys(D.DESTINOS).find(x => nom(x) === pri) || Object.keys(D.DESTINOS).sort((a, b) => D.DESTINOS[b].demanda - D.DESTINOS[a].demanda)[0];
      const T = ['Brisa Atlántica', 'Volantia', 'Celtia Air'], H0 = [510, 480, 540]; s.eco.ciudad = nom(d);
      s.eco.cand = T.map((aer, i) => { const C = CARACTER[aer], m = C.modelos.find(m0) || ['E190', 'A320', 'ATR'].find(m0) || 'E190'; return { aer, modelo: m, pref: H0[i], k: +(C.paga * NORMAL * 1.1).toFixed(3) }; });
      ofrece(s); ofrece(s); return s;
    }
    const contrato = (s, q, T, h) => oferta(s, { aer: q.aer, ciudad: s.eco.ciudad, modelo: q.modelo, hora: h, k: q.k * T.k }, { semanas: T.semanas });
    // Qué pasaría eligiendo estas aerolíneas
    function previa(s, L) {
      if (lento(s)) { const q = s.eco.cand.find(x => x.aer === L[0]), T = PRIMERA[L[0]]; if (!q || L.length !== 1) return null; const c = primera(Object.assign({}, s, { apt: { nid: 0 } }), q, q.pref); return { sem: ingreso(c), pax: 14 * c.fia * D.MODELOS[c.modelo].plazas * .82, vuelos: 1, obra: T.obra, semanas: T.semanas, bien: T.bien, riesgo: T.riesgo }; }
      const T = TRATO[L.length]; if (!T) return null; const z = Object.assign({}, s, { apt: { nid: 0 } }), C = s.eco.cand.filter(q => L.includes(q.aer)).flatMap(q => (L.length === 1 ? [q.pref, 1080] : [q.pref]).map(h => contrato(z, q, T, h)));
      return { sem: C.reduce((n, c) => n + ingreso(c), 0), pax: C.reduce((n, c) => n + 14 * c.fia * D.MODELOS[c.modelo].plazas * .82, 0), vuelos: C.length, obra: T.obra, bien: T.bien, riesgo: T.riesgo };
    }
    function firmaYa(s, q) { s.apt.ofertas.push(q); const r = P.firmar(s, q.id); if (r.ok) { alta(s, q.aer); H.rut().nace(s, q); } else s.apt.ofertas = s.apt.ofertas.filter(x => x !== q); return r; }
    const primera = (s, q, h) => oferta(s, { aer: q.aer, ciudad: s.eco.ciudad, modelo: q.modelo, hora: h, k: q.k }, { semanas: PRIMERA[q.aer].semanas });
    const alta = (s, a) => { const c = s.eco.cias; if (!c[a]) c[a] = { fe: 55 }; };
    function elegir(s, L) {
      if (lento(s)) {
        const e = s.eco, q = e.cand.find(x => x.aer === L[0]); if (e.fase !== 'elige') return mal('Ya has elegido.'); if (L.length !== 1 || !q) return mal('Elige una aerolínea.'); const r = firmaYa(s, primera(s, q, hora(s, q.modelo, q.pref) || q.pref)); if (!r.ok) return r;
        e.cias[q.aer].fe = PRIMERA[q.aer].fe; s.caja += PRIMERA[q.aer].obra; e.caja0 = s.caja; e.fase = 'tierra'; e.ini = 1; e.cand = []; H.aviso(s, `${q.aer} empieza a volar a ${e.ciudad} desde mañana, una vez al día.${PRIMERA[q.aer].obra ? ` Recibes ${euros(PRIMERA[q.aer].obra)} para obras.` : ''}`, 'bien'); return bien();
      }
      const e = s.eco, T = TRATO[L.length]; if (!e || e.fase !== 'elige') return mal('Ya has elegido.'); if (!T) return mal('Elige al menos una aerolínea.'); const C = e.cand.filter(q => L.includes(q.aer)); if (C.length !== L.length) return mal('Esa aerolínea no está.');
      for (const q of C) for (const h0 of L.length === 1 ? [q.pref, 1080] : [q.pref]) { const h = hora(s, q.modelo, h0); if (h) firmaYa(s, contrato(s, q, T, h)); }
      s.caja += T.obra; if (T.excl) e.excl = { aer: L[0], hasta: sem(s) + T.excl }; e.caja0 = s.caja; e.fase = 'tierra'; e.ini = L.length; e.cand = []; if (!T.excl) propuestas(s, 1);
      H.aviso(s, `${L.length === 1 ? L[0] + ' empieza' : L.slice(0, -1).join(', ') + ' y ' + L.at(-1) + ' empiezan'} a volar a ${e.ciudad} desde mañana.${T.obra ? ` Recibes ${euros(T.obra)} para obras.` : ''}`, 'bien'); return bien();
    }

    // ---------- Subvenciones ----------
    const gente = s => Object.values(s.apt.personal).reduce((n, q) => n + q[0] + q[1], 0);
    const PROG = {
      publi: { nombre: 'Publicidad institucional', paga: 4200, semanas: 12, texto: 'Una de tus pantallas enseña campañas del gobierno. Mientras dure, esa pantalla no te da ingresos.', pide: 'Una pantalla publicitaria', ok: s => P.calc(s.apt).L('cartel').length > 0, obra: 'cartel' },
      destino: { nombre: 'Un destino olvidado', paga: 5200, semanas: 16, texto: 'El gobierno quiere un vuelo diario a un lugar con pocos viajeros. Azul Express lo opera, paga muy poco y ocupa un puesto.', pide: 'Mantener ese vuelo', ok: (s, x) => s.apt.contratos.some(c => c.id === x.c) },
      todos: { nombre: 'Un aeropuerto para todos', paga: 3800, semanas: 16, texto: 'Ayuda para que cualquiera se mueva sin problemas por la terminal.', pide: 'Un aseo adaptado y dos carteles adaptados', ok: s => P.calc(s.apt).L('aseoada').length > 0 && P.calc(s.apt).L('senal').length > 1, obra: 'aseoada' },
      noche: { nombre: 'Noches tranquilas', paga: 3600, semanas: 12, texto: 'El vecindario quiere dormir. Pierdes las primeras y las últimas horas del día.', pide: 'Ninguna llegada antes de las 7:30 ni salida después de las 21:30', ok: s => s.apt.contratos.every(c => c.hora >= 450 && c.hora + P.ESCALA <= 1290) && s.aviones.every(a => a.plan.every(p => p.dep >= 450 && p.dep <= 1290)) },
      empleo: { nombre: 'Empleo local', paga: 4400, semanas: 16, texto: 'El gobierno paga parte de los sueldos si contratas a más gente de la zona.', pide: 'Dieciséis personas en plantilla entre los dos turnos', ok: s => gente(s) >= 16 }
    };
    // Mientras haya pocos vuelos, el Estado paga parte de tener abierto el aeropuerto. Va a menos según crece
    const servicio = s => lento(s) && s.eco.fase !== 'elige' ? Math.round(SERVICIO * cl((45 - vuelos(s)) / 35, 0, 1) / 100) * 100 : 0;
    const pagaSub = (s, k) => Math.round(PROG[k].paga * tam(s).k / 100) * 100;
    function ofrece(s) { const e = s.eco, L = Object.keys(PROG).filter(k => !e.subs.some(x => x.k === k) && !e.subOf.includes(k) && !e.hechos.includes(k)); if (L.length && e.subOf.length < 2) e.subOf.push(L[Math.floor(az(s) * L.length)]); }
    function pedirSub(s, k) {
      const e = s.eco, Q = PROG[k]; if (!e || !e.subOf.includes(k)) return mal('Esa subvención ya no está disponible.'); if (e.subs.length >= MAX_SUB) return mal('Solo puedes tener dos subvenciones a la vez.'); const x = { k, paga: pagaSub(s, k), quedan: Q.semanas, espera: ESPERA, mal: 0, total: 0 };
      if (k === 'destino') { const m = D.MODELOS.ATR.pista <= D.BASE.pista && llegan('ATR').length ? 'ATR' : 'E190', d = destino(s, m, 'Azul Express', 1), h = d && cabe(s, m) && hora(s, m, 780); if (!h) return mal('Ahora no tienes un hueco libre para ese vuelo.'); const q = oferta(s, { aer: 'Azul Express', ciudad: nom(d), modelo: m, hora: h, k: .32 }, Object.assign({ semanas: Q.semanas + 1, sub: 1, fia: .95 }, lento(s) ? { dias: [1, 4] } : {})), r = firmaYa(s, q); if (!r.ok) return r; x.c = q.id; }
      e.subOf = e.subOf.filter(z => z !== k); e.subs.push(x); if (k === 'publi') s.apt.insti = 1; return bien({ paga: x.paga, cumple: Q.ok(s, x) });
    }
    function quita(s, x) { const e = s.eco; e.subs = e.subs.filter(z => z !== x); e.hechos.push(x.k); if (x.k === 'publi') delete s.apt.insti; if (x.c) P.romper(s, x.c); }
    function dejarSub(s, k) { const x = s.eco && s.eco.subs.find(z => z.k === k); if (!x) return mal('No tienes esa subvención.'); quita(s, x); return bien(); }
    function cobraSubs(s) { // se cobra la semana en que se cumple
      const e = s.eco; let n = servicio(s); for (const x of e.subs.slice()) {
        const Q = PROG[x.k]; if (Q.ok(s, x)) { n += x.paga; x.total += x.paga; x.mal = 0; x.espera = 0; if (--x.quedan <= 0) { quita(s, x); H.aviso(s, `Termina la subvención «${Q.nombre}». Has recibido ${euros(x.total)}.`, 'bien'); } }
        else if (x.espera > 0) { if (!--x.espera) { quita(s, x); H.aviso(s, `Pierdes la subvención «${Q.nombre}»: no has llegado a cumplir lo que pedía.`, 'mal'); } }
        else if (++x.mal > 1) { quita(s, x); H.aviso(s, `Pierdes la subvención «${Q.nombre}» tras dos semanas sin cumplir. No devuelves lo cobrado.`, 'mal', true); } else H.aviso(s, `Esta semana no cobras «${Q.nombre}»: falta ${Q.pide[0].toLowerCase() + Q.pide.slice(1)}. Otra semana igual y la pierdes.`, 'mal');
      } return n;
    }

    // ---------- Competir con quien ya vuela desde aquí ----------
    // Una ruta que ya funciona arranca antes y tiene más mercado, pero hay que repartirlo con quien estaba
    const aqui = (s, d) => s.eco && D.DESTINOS[d] ? s.apt.contratos.filter(c => !c.rival && c.ciudad === nom(d)) : [];
    const conocida = (s, d) => aqui(s, d).length ? .8 : 0, cedida = (s, d) => { const r = s.rutas[d]; return r && r.cedida > s.t; };
    const mercado = (s, d) => aqui(s, d).length || cedida(s, d) ? 1.25 : 1;
    const presion = (s, d) => s.eco.solo ? 0 : aqui(s, d).reduce((n, c) => n + (c.lucha > s.t ? .36 : .18), 0);
    function entras(s, d) { for (const a of new Set(aqui(s, d).map(c => c.aer))) { const z = s.eco.cias[a]; if (z && CARACTER[a]) z.fe = cl(z.fe - 10 * CARACTER[a].aguante, 0, 100); } for (const c of aqui(s, d)) delete c.vio; }
    // Lo que pide una aerolínea por dejarte su ruta: unas semanas de lo que te paga, más si es de las que pelean
    const cesion = (s, c) => ({ coste: Math.round(ingreso(c) * 5 * CARACTER[c.aer].aguante / 1000) * 1000, sem: ingreso(c), ok: fe(s, c.aer) >= 50 });
    function ceder(s, id) {
      const c = s.apt.contratos.find(x => x.id === id), d = c && Object.keys(s.rutas).find(x => nom(x) === c.ciudad); if (!c || !CARACTER[c.aer] || c.sub) return mal('Ese vuelo ya no está.'); if (!d) return mal('Abre antes la ruta.'); const q = cesion(s, c); if (!q.ok) return mal(`${c.aer} no quiere hablar: necesita una confianza de 50.`); if (s.caja < q.coste) return mal('La aerolínea no tiene tanto dinero.');
      s.caja -= q.coste; s.semana.inv += q.coste; P.romper(s, id); s.rutas[d].cedida = s.t + 26 * SEM; H.aviso(s, `${c.aer} te deja la ruta a ${c.ciudad}. Sus viajeros la seguirán buscando durante medio año.`, 'bien'); return bien(q);
    }
    // A las dos semanas de competir, cada aerolínea decide qué hace. Solo una vez por entrada tuya
    function reaccion(s) {
      for (const d of Object.keys(s.rutas)) { if (!H.vuelos(s, d).length || s.t - s.rutas[d].desde < 2 * SEM) continue; for (const c of aqui(s, d)) {
        if (c.vio || c.sub || !CARACTER[c.aer]) continue; c.vio = 1; const C = CARACTER[c.aer], f = fe(s, c.aer), x = az(s);
        if (f < 40 || f < 60 && x < .3 * C.aguante) { P.romper(s, c.id); H.aviso(s, `${c.aer} deja de volar a ${c.ciudad} porque compites con ella. Pierdes su alquiler, pero te quedas con parte de sus viajeros.`, 'mal', true); }
        else if (C.paga < .95 || x < .35) { c.lucha = s.t + 8 * SEM; H.aviso(s, `${c.aer} baja sus precios a ${c.ciudad} para no perder viajeros. Durará ocho semanas.`, 'mal', true); } else H.aviso(s, `${c.aer} sigue volando a ${c.ciudad} como siempre, aunque compitas con ella.`, 'info');
      } }
    }

    // ---------- Cada lunes ----------
    // Confianza de cada aerolínea: con ella piden rutas nuevas y renuevan; sin ella se van con todos sus vuelos
    function animo(s) {
      const e = s.eco, A = s.apt, hoy = sem(s); for (const c of A.contratos) if (!c.rival && CARACTER[c.aer]) alta(s, c.aer); for (const a of Object.keys(e.cias)) {
        const L = A.contratos.filter(c => c.aer === a && !c.rival), z = e.cias[a], C = CARACTER[a]; if (!L.length || !C) continue; let v = 0, t = 0; for (const c of L) { v += c.vuelos - (c.v0 || 0); t += c.tarde - (c.t0 || 0); c.v0 = c.vuelos; c.t0 = c.tarde; } if (!v) continue;
        const poco = lento(s) ? cl(v / 7, .4, 1) : 1, p = t / v, d = poco * (p < .08 ? 3 : p < .2 ? 1 : p < .4 ? -4 : -9) * (C.mide === 'punt' ? 1.4 : 1) + cl((s.sat - 56) / 4, -8, 3) * (C.mide === 'sat' ? 1.4 : 1); z.p = p; z.fe = cl(z.fe + (d < 0 ? d * C.aguante : d * .45), 0, 100); z.por = p >= .2 ? `salen tarde ${Math.round(p * 100)} de cada 100 vuelos` : s.sat < 58 ? 'sus viajeros no salen contentos de la terminal' : '';
        if (z.fe >= 20) { delete z.ojo; continue; } if (!z.ojo) { z.ojo = 1; H.aviso(s, `${a} se plantea irse: ${z.por || 'no está contenta'}.`, 'mal', true); continue; }
        const X = L.filter(c => !c.sub); for (const c of X) P.romper(s, c.id); e.falta = e.falta.filter(q => q.aer !== a); A.ofertas = A.ofertas.filter(q => q.aer !== a); if (e.excl && e.excl.aer === a) delete e.excl; e.cias[a] = { fe: 45, vuelve: hoy + 12 }; if (X.length) H.aviso(s, `${a} se va con ${X.length === 1 ? 'su vuelo' : `sus ${X.length} vuelos`}: ${z.por || 'perdió la confianza'}.`, 'mal', true);
      }
    }
    function renueva(s) {
      for (const c of s.apt.contratos.slice()) {
        if (s.t <= c.desde || --c.semanas > 0) continue; if (c.sub) { P.romper(s, c.id); continue; } const f = c.rival ? (c.vuelos && c.tarde / c.vuelos < .3 ? 60 : 0) : fe(s, c.aer), txt = `${c.aer}, vuelo a ${c.ciudad}`;
        if (f < (H.par().raices(s, c.aer) ? 30 : 40)) { P.romper(s, c.id); H.aviso(s, `${txt}: no renueva su contrato porque le falta confianza.`, 'mal'); } else { const k = lento(s) ? f >= 75 ? 1.04 : 1.02 : f >= 75 ? 1.08 : 1.03; c.semanas = c.dias || lento(s) ? 24 : 12; c.tarifa = Math.round(c.tarifa * k / 10) * 10; c.porPax = +(c.porPax * k).toFixed(2); c.vuelos = c.tarde = c.v0 = c.t0 = 0; H.aviso(s, `${txt}: renueva ${c.semanas} semanas y paga un ${Math.round((k - 1) * 100)} % más.`, 'bien'); }
      }
    }
    // Reparte los gastos del cierre. Recibe lo que corresponde a la aerolínea, que el motor ya ha restado de la caja del aeropuerto
    function cierra(s, w, gasto) {
      const e = s.eco; if (e.fase === 'aire') { s.caja += gasto; e.aire -= gasto; if (e.aire < 0) { w.tapa = -e.aire; s.caja += e.aire; H.aviso(s, `El aeropuerto ha puesto ${euros(w.tapa)} para cubrir los gastos de la aerolínea.`, 'mal'); e.aire = 0; } w.aire = e.aire; }
    }
    function semana(s, w) {
      const e = s.eco; if (e.fase === 'elige') return; if (w.visitas && !w.vuelos) s.rep = cl(s.rep + (cl(92 * (1 - w.visTarde / w.visitas) - 12 + .35 * (s.sat - 55), 10, 95) - s.rep) * .12, 5, 98);
      animo(s); reaccion(s); renueva(s); H.rut().semana(s); H.hub().semana(s, w); H.ven().semana(s); H.par().limpia(s); const n = propuestas(s), k = sem(s); if (n) H.aviso(s, n === 1 ? 'Ha llegado una propuesta nueva de una aerolínea.' : `Han llegado ${n} propuestas nuevas de aerolíneas.`, 'info'); if (k % 6 === 0 && k <= 60) ofrece(s);
    }

    // ---------- La licencia y la aerolínea propia ----------
    const gentio = w => w ? (w.pax || 0) + (w.est && w.est.ajP || 0) : 0;
    function meta(s) {
      const e = s.eco, w = s.historial[s.historial.length - 1], T = tam(s), N = n => Math.round(n).toLocaleString('es-ES', { useGrouping: 'always' });
      if (e.lic) return { texto: `Ya tienes licencia: crea tu aerolínea cuando quieras. Necesitas ${euros(TASA + MINIMO)}`, estado: 'Mientras tanto, el aeropuerto sigue dando dinero igual', cumple: false };
      // Un aeropuerto comprado ya llega con viajeros: antes hay que demostrar que sabes llevarlo
      const pide = e.ven && e.ven.cero ? H.ven().MINLIC : 0, lleva = s.historial.length, pronto = pide && lleva < pide - 3;
      return { texto: `Licencia para tener aerolínea propia: ${N(T.pax)} viajeros por semana, satisfacción de 58 y un aeropuerto que gane dinero, durante cuatro semanas seguidas${pide ? `, y ${pide} semanas llevando este aeropuerto` : ''}`, estado: pronto ? `Llevas ${lleva} de ${pide} semanas aquí. Las cuatro seguidas cuentan desde la semana ${pide - 3}` : w ? `La última semana: ${N(gentio(w))} viajeros, satisfacción ${Math.round(s.sat)} y el aeropuerto ${w.netoApt + w.ayuda >= 0 ? 'ganó' : 'perdió'} ${euros(Math.abs(w.netoApt + w.ayuda))}` : 'Se comprueba cada domingo a medianoche', cumple: !!w && !pronto && gentio(w) >= T.pax && s.sat >= 58 && w.netoApt + w.ayuda > 0 };
    }
    function licencia(s) { s.eco.lic = 1; s.racha = 0; H.aviso(s, 'Tienes la licencia: ya puedes crear tu propia aerolínea, cuando te convenga. Míralo en Flota.', 'bien', true); }
    function crea(s, n) {
      const e = s.eco; n = Math.round(n); if (!e || !e.lic || e.fase === 'aire') return mal('Todavía no puedes crear la aerolínea.'); if (!(n >= MINIMO)) return mal(`La aerolínea necesita al menos ${euros(MINIMO)} para empezar.`); if (s.caja < n + TASA) return mal('El aeropuerto no tiene tanto dinero.');
      s.caja -= n + TASA; s.semana.inv += TASA; e.aire = n; e.fase = 'aire'; s.racha = 0; H.aviso(s, `Nace tu aerolínea, ${s.nombre}. Alquila un avión en Flota y abre una ruta: lo más seguro es un destino que ya funcione en tu aeropuerto.`, 'bien', true); return bien();
    }
    // Un aeropuerto con poca gente atrae a poca gente: la demanda de los vuelos propios crece con él
    function tiron(s) { const H4 = s.historial.slice(-4), n = !H4.length && s.eco.gente0 ? s.eco.gente0 : H4.length ? H4.reduce((a, w) => a + gentio(w), 0) / H4.length : 0; return cl(.35 + .42 * n / tam(s).ref, .35, .98); }

    const f = Number.isFinite;
    const valido = e => !!e && typeof e === 'object' && H.cat().valido(e) && H.hub().valido(e) && ['elige', 'tierra', 'aire'].includes(e.fase) && f(e.aire) && [e.cand, e.subs, e.subOf, e.falta, e.hechos].every(Array.isArray) && !!e.cias && Object.values(e.cias).every(z => z && f(z.fe)) && e.subs.every(x => x && PROG[x.k] && [x.paga, x.quedan, x.espera, x.total].every(f)) && e.subOf.every(k => PROG[k]) && e.falta.every(q => q && CARACTER[q.aer] && D.MODELOS[q.modelo] && falta[q.pega] && f(q.pref) && f(q.k)) && H.par().valido(e.alq) && H.ven().valido(e.ven) && e.cand.every(q => q && CARACTER[q.aer] && D.MODELOS[q.modelo] && f(q.k));
    return { tipo, TIPOS: CI.TIPOS, quienes, nace: (s, c) => H.rut().nace(s, c), segunda, horaLibre: hora, on, tierra, aire, pasar, nueva, previa, elegir, aqui, conocida, mercado, presion, entras, cesion, ceder, propuestas, pendientes, PROG, pagaSub, lento, servicio, PRIMERA, pedirSub, dejarSub, cobraSubs, cierra, semana, meta, licencia, crea, tiron, gentio, fe, alta, oferta, ofrece, paga: a => CARACTER[a].paga * NORMAL * (D.BASE.paga || 1), valido, CARACTER, TRATO, TASA, MINIMO, CAPITAL, MAX_SUB };
  }
  const E = { crear, PAGO: 1.5, SUBE: 1 }; raiz.Concesion = E; if (typeof module !== 'undefined') module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);
