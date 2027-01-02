// Desafíos: partidas cortas que empiezan con una situación especial y tienen tres metas. No sabe nada de la pantalla.
(function (raiz) {
  const DIA = 1440, SEM = 7 * DIA, num = n => Math.round(n).toLocaleString('es-ES', { useGrouping: 'always' });
  function crear(D, P, M) {
    const ult = s => s.historial[s.historial.length - 1] || null, eur = n => num(n) + '\u00a0€', pct = n => Math.round(n * 100) + '\u00a0%', cien = n => num(n) + ' de 100';
    // Lo que se mide. Las de «semana» miran la última semana cerrada; «suma» cuenta desde que empezó el desafío
    const MIDE = {
      sat: { n: 'Satisfacción', v: s => s.sat, f: cien }, rep: { n: 'Reputación', v: s => s.rep, f: cien },
      punt: { n: 'Puntualidad de las tres últimas semanas', v: s => { const L = s.historial.slice(-3), n = L.reduce((k, w) => k + w.vuelos, 0); return L.length > 2 && n ? 1 - L.reduce((k, w) => k + w.tarde, 0) / n : 0; }, f: pct },
      result: { n: 'Resultado de la semana', v: s => { const w = ult(s); return w ? w.result : 0; }, f: eur },
      apt: { n: 'Lo que gana el aeropuerto en la semana', v: s => { const w = ult(s); return w && w.netoApt || 0; }, f: eur },
      con: { n: 'Viajeros en conexión en la semana', v: s => { const w = ult(s); return w ? w.con || 0 : 0; }, f: num },
      vuelos: { n: 'Trayectos en la semana', v: s => { const w = ult(s); return w ? w.vuelos : 0; }, f: num },
      pax: { n: 'Viajeros desde el principio', v: s => s.desafio.pax, f: num }, gana: { n: 'Beneficio desde el principio', v: s => s.desafio.gana, f: eur },
      deuda: { n: 'Deuda', v: s => s.prestamo, f: eur, menos: 1 }, caja: { n: 'Dinero en caja', v: s => s.caja, f: eur }
    };

    // ---------- Preparar la situación ----------
    const vuelaYa = (s, m) => { const a = M.alta(s, m, 0); a.entrega = s.t - 1; return a; };
    // La flota de partida, con un aeropuerto en el que cabe
    function flota(s, L) {
      const of = s.apt.ofertas; s.aviones = []; for (const m of L) vuelaYa(s, m); s.apt = P.paraFlota(s.aviones); s.apt.ofertas = of; s.apt.nid = Math.max(s.apt.nid, ...of.map(q => q.id + 1)); M.lab.sincroniza(s);
      s.aviones.sort((a, b) => D.MODELOS[b.modelo].tam - D.MODELOS[a.modelo].tam); for (const a of s.aviones) { const p = P.elegirPuesto(s, a.modelo); a.puesto = p ? p.id : 0; }
    }
    function rutas(s, L, mat = .85) { for (const d of L) { s.caja = 1e8; M.abrirRuta(s, d); s.rutas[d].mat = mat; } }
    const llena = s => { for (const a of s.aviones) M.rellenar(s, a.id); M.asesor.precios(s); };
    const quitaObj = (s, tipo, deja) => { const L = s.apt.objs.filter(m => m.tipo === tipo).slice(deja).map(m => m.id); s.apt.objs = s.apt.objs.filter(m => !L.includes(m.id)); s.apt.rev++; };

    const LISTA = {
      ruinas: {
        nombre: 'El aeropuerto en ruinas', base: 'LEN', semilla: 11, desde: 0, semanas: 12, dificultad: 'Fácil', caja: 420000,
        lema: 'León lleva años abandonado: faltan mostradores, asientos y aseos, y está sucio.', reto: 'Arregla la terminal sin quedarte sin dinero.',
        pista: 'Mira Aeropuerto, Construir y Personal. Lo que más molesta a los viajeros son la suciedad y no poder sentarse.',
        monta(s) { flota(s, ['ATR']); rutas(s, ['BCN', 'PMI', 'MAD']); llena(s); for (const [k, n] of [['facturacion', 1], ['asientos', 1], ['aseos', 0], ['planta', 0], ['panel', 0], ['cafeteria', 0]]) quitaObj(s, k, n); s.apt.limpio = 8; s.apt.personal.limpieza = [0, 0]; s.apt.personal.facturacion = [1, 1]; s.sat = 20; s.rep = 25; },
        metas: [{ sat: 57 }, { sat: 62, rep: 45 }, { sat: 66, rep: 50, result: 0 }]
      },
      puntual: {
        nombre: 'Siempre tarde', base: 'SDR', semilla: 5, desde: 0, semanas: 10, dificultad: 'Media', caja: 500000,
        lema: 'Heredas tres aviones en Santander con los vuelos tan juntos que cualquier retraso se arrastra todo el día.', reto: 'Haz que tus aviones salgan a su hora sin dejar de volar.',
        pista: 'En Dinero, Cuentas, verás de dónde salen los retrasos. Separar vuelos es gratis; más equipos de rampa cuestan poco.',
        monta(s) {
          flota(s, ['ATR', 'ATR', 'E190']); rutas(s, ['BCN', 'MAD', 'SVQ', 'STN', 'PMI', 'AGP']); const G = [['BCN', 'MAD'], ['PMI', 'SVQ'], ['STN', 'AGP']];
          s.aviones.sort((a, b) => a.id - b.id).forEach((a, i) => { const L = a.modelo === 'E190' ? G[2] : G[i]; for (let dia = 0; dia < 7; dia++) { let t = M.ABRE + 30; for (let k = 0; k < 8; k++) { const d = L[k % 2]; if (!M.comprobar(s, a, dia, t, d).ok) break; M.programar(s, a.id, dia, t, d); t = Math.ceil((t + M.rotacion(a.modelo, d, s)) / 5) * 5; } } });
          M.asesor.precios(s); s.apt.personal.rampa = [1, 1]; s.apt.personal.facturacion = [1, 1]; s.rep = 32; s.sat = 45;
        },
        metas: [{ punt: .7, vuelos: 100 }, { punt: .8, vuelos: 100 }, { punt: .86, vuelos: 100, result: 0 }]
      },
      verano: {
        nombre: 'Verano a tope', base: 'IBZ-m', semilla: 7, desde: 14, semanas: 12, dificultad: 'Media', caja: 900000,
        lema: 'Es junio en Ibiza y todo el mundo quiere venir. Tienes doce semanas de temporada alta.', reto: 'Mueve a tantos viajeros como puedas antes de septiembre.',
        pista: 'La demanda no va a faltar: faltarán asientos, puestos y sitio en la terminal.',
        monta(s) { flota(s, ['A320']); rutas(s, D.BASE.primeras.split(' o ').map(n => Object.keys(D.DESTINOS).find(d => D.DESTINOS[d].nombre === n)).filter(Boolean)); llena(s); s.rep = 55; },
        metas: [{ pax: 85000 }, { pax: 120000 }, { pax: 160000, gana: 0 }]
      },
      tierra: {
        nombre: 'Un negocio en tierra', base: 'VLC', semilla: 3, desde: 0, semanas: 16, dificultad: 'Media', caja: 1100000,
        lema: 'En Valencia quieren que el aeropuerto se pague solo, con tiendas, aparcamiento y otras compañías.', reto: 'Haz que el aeropuerto gane dinero por sí mismo.',
        pista: 'Firma contratos en Aerolíneas y pon negocios donde pase gente. Los beneficios de tus vuelos aquí no cuentan.',
        monta(s) { flota(s, ['ATR']); rutas(s, ['PMI', 'MAD', 'SVQ']); llena(s); },
        metas: [{ apt: 15000 }, { apt: 45000 }, { apt: 80000, sat: 60 }]
      },
      deuda: {
        nombre: 'Salvar la compañía', base: 'SDR', semilla: 9, desde: 26, semanas: 20, dificultad: 'Difícil', caja: 450000,
        lema: 'Una compañía de Santander debe dos millones, vuela medio vacía y empieza el otoño.', reto: 'Evita la quiebra y devuelve la deuda.',
        pista: 'Sobra algún avión y faltan rutas que llenen. Mira Cambios antes de pedir más dinero.',
        monta(s) { flota(s, ['A320', 'E190', 'ATR']); rutas(s, ['EDI', 'OPO', 'VCE', 'KEF', 'MAD', 'BCN'], .8); for (const a of s.aviones) { const L = { A320: ['EDI', 'VCE'], E190: ['KEF', 'OPO'], ATR: ['MAD', 'BCN'] }[a.modelo]; for (let dia = 0; dia < 7; dia++) { let t = 480; for (const d of L) { if (M.comprobar(s, a, dia, t, d).ok) M.programar(s, a.id, dia, t, d); t = Math.ceil((t + M.rotacion(a.modelo, d, s)) / 5) * 5 + 40; } } } for (const d in s.rutas) M.fijarPrecio(s, d, M.precioRef(d) * 1.35); s.prestamo = 2000000; s.rep = 38; },
        metas: [{ result: 20000 }, { deuda: 1500000, caja: 100000 }, { deuda: 750000, caja: 100000 }]
      },
      enlaces: {
        nombre: 'Puente en el Atlántico', base: 'PDL-m', semilla: 13, desde: 5, semanas: 16, dificultad: 'Difícil', caja: 1500000,
        lema: 'Las Azores están en medio del océano. Poca gente se queda, pero mucha puede pasar por aquí.', reto: 'Convierte tu aeropuerto en un lugar donde cambiar de avión.',
        pista: 'Junta las llegadas de un lado con las salidas del otro. En Conexiones verás los enlaces que se escapan.',
        monta(s) { flota(s, ['E190', 'E190', 'E190']); rutas(s, D.BASE.primeras.split(' o ').map(n => Object.keys(D.DESTINOS).find(d => D.DESTINOS[d].nombre === n)).filter(Boolean)); llena(s); },
        metas: [{ con: 80 }, { con: 180 }, { con: 230, result: 0 }]
      }
    };

    // ---------- Reglas ----------
    const activo = s => !!(s.desafio && !s.desafio.fin), ficha = s => s.desafio && LISTA[s.desafio.id];
    function empezar(id, nombre) {
      const T = LISTA[id]; if (!T) return null; const s = M.nueva(nombre, T.semilla, T.base, T.desde * SEM + 345); s.desafio = { id, ini: T.desde, n: 0, pax: 0, gana: 0 }; s.guiada = false;
      T.monta(s); s.caja = T.caja; s.semana.inv = 0; delete s.gastosBN; delete s.obraBN; s.avisos = []; M.aviso(s, `Desafío «${T.nombre}». ${T.lema} ${T.reto}`, 'info'); return s;
    }
    // Cada condición de una meta, con lo que llevas
    function condiciones(s, i) { return Object.entries(ficha(s).metas[i]).map(([k, pide]) => { const q = MIDE[k], v = q.v(s); return { k, nombre: q.n, v, pide, ok: q.menos ? v <= pide : k === 'result' || k === 'gana' ? v > pide : v >= pide, menos: !!q.menos, texto: q.f(v), falta: escribe(k, pide) }; }); }
    const escribe = (k, n) => MIDE[k].menos ? 'como mucho ' + MIDE[k].f(n) : !n ? 'más de 0\u00a0€' : MIDE[k].f(n);
    const metaTexto = m => Object.entries(m).map(([k, n], i) => { const t = `${MIDE[k].n}: ${escribe(k, n)}`; return i ? t[0].toLowerCase() + t.slice(1) : t; }).join(', y ');
    const quedan = s => Math.max(0, ficha(s).semanas - (Math.floor(s.t / SEM) - s.desafio.ini));
    // Al cerrar cada semana: se cuenta, se dan estrellas y, al acabar el plazo, se termina. La partida sigue
    function cierre(s, w) {
      const d = s.desafio; if (!activo(s)) return; const T = LISTA[d.id]; d.pax += w.pax; d.gana += w.result; let n = d.n; const lleno = i => condiciones(s, i).every(c => c.ok);
      for (let i = 2; i >= d.n; i--) if (lleno(i)) { n = i + 1; break; }
      if (n > d.n) { d.n = n; M.aviso(s, n === 3 ? `Desafío superado con las tres estrellas: ${T.nombre}.` : `Has conseguido ${n === 1 ? 'la primera estrella' : 'la segunda estrella'} en «${T.nombre}».`, 'bien', true); }
      if (d.n === 3 || quedan(s) === 0 || s.fin) { d.fin = 1; d.sem = Math.floor(s.t / SEM) - d.ini; if (d.n < 3 && !s.fin) M.aviso(s, d.n ? `Termina el desafío «${T.nombre}» con ${d.n === 1 ? 'una estrella' : 'dos estrellas'}. Puedes seguir jugando.` : `Termina el plazo de «${T.nombre}» sin estrellas. Puedes seguir jugando o repetirlo.`, 'info', true); }
    }
    const f = Number.isFinite, valido = d => !!d && Object.prototype.hasOwnProperty.call(LISTA, d.id) && [d.ini, d.n, d.pax, d.gana].every(f) && d.n >= 0 && d.n <= 3;
    return { LISTA, MIDE, activo, ficha, empezar, condiciones, metaTexto, quedan, cierre, valido };
  }
  // Estrellas conseguidas en este navegador, aparte de las partidas: borrar una partida no las quita
  function marcas(alm, clave) {
    const lee = () => { try { const o = JSON.parse(alm.getItem(clave)); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch { return {}; } }, de = id => { const n = lee()[id]; return Number.isInteger(n) ? Math.max(0, Math.min(3, n)) : 0; };
    return { de, apunta(id, n) { if (n <= de(id)) return false; const o = lee(); o[id] = n; try { alm.setItem(clave, JSON.stringify(o)); return true; } catch { return false; } } };
  }
  const E = { crear, marcas }; raiz.Desafios = E; if (typeof module !== 'undefined') module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);
