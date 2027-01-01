// Puntualidad: ensaya la semana con imprevistos al azar, busca dónde empiezan los retrasos y compara remedios. No conoce la pantalla.
(function (raiz) {
  // Escala rápida: con el avión tarde, la gente corre algo; con equipo de refuerzo, bastante más, y se paga por uso
  const CORRE = .15, REFUERZO = .5, PAGO = 250, MUESTRAS = 24, AIRES = [10, 15, 20, 30], CUBRE = 30;
  const INVENTOS = { taller: .88, torre: .85, hangar: .8 };
  function crear(D, P, H) {
    const DIA = 1440, mal = msg => ({ ok: false, msg }), bien = x => Object.assign({ ok: true }, x), nom = d => D.DESTINOS[d].nombre;
    // Minutos que se ahorran en una escala de g minutos cuando faltan «falta»
    function acorta(g, falta, refuerzo) { if (falta <= 0) return { n: 0, pago: 0 }; const a = Math.min(falta, g * CORRE, Math.max(0, g - 15)); if (a >= falta - 5 || !refuerzo) return { n: Math.round(a), pago: 0 }; const b = Math.min(falta, g * REFUERZO, Math.max(0, g - 15)); return { n: Math.round(b), pago: b > a + 1 ? PAGO : 0 }; }
    // Azar propio y fijo: el mismo vuelo tiene la misma suerte en todos los ensayos, así solo cambia el remedio
    const suerte = (a, b) => { let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x7f4a7c15, 0xc2b2ae35); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); return ((h ^ h >>> 15) >>> 0) / 4294967296; };
    const activos = s => s.aviones.filter(a => a.plan.length && !(a.parado > s.t));

    // ---------- Ensayo ----------
    function ensaya(s, o = {}) {
      const ref = o.refuerzo == null ? !!s.refuerzo : o.refuerzo, R = s.aviones.filter(a => a.reserva && !a.plan.length && a.entrega <= s.t).concat(o.reserva || []), V = [], culpa = new Map(), por = { averia: 0, embarque: 0, pista: 0 }, u = s.historial[s.historial.length - 1], emb = u && u.embT || {}, espera = (u && u.vuelos ? Math.min(6, (u.cola || 0) / u.vuelos) : 1) * (o.pista == null ? 1 : o.pista), corta = o.embarque == null ? 1 : o.embarque; let trayectos = 0, tarde = 0, pagos = 0, cubre = 0;
      for (const a of activos(s)) for (const p of a.plan) V.push({ a, p, em: ((x => x && x[0] ? x[1] / x[0] : 0)(emb[Math.floor(p.dep / 60)])) * corta, t: p.dia * DIA + p.dep, b: H.bloque(a.modelo, p.dest), w: H.noche(a.modelo, p.dest, p.dep) }); V.sort((x, y) => x.t - y.t);
      for (let n = 0; n < MUESTRAS; n++) {
        const E = new Map(), libreR = new Map();
        for (const { a, p, t, b, w, em } of V) {
          const prob = H.riesgo(s, a) * (o.riesgo || 1), M = D.MODELOS[a.modelo], az = k => suerte(p.id * 8 + k, n + 1), imp = k => az(k) < prob ? 10 + Math.floor(az(k + 1) ** 2 * 75) : 0;
          let q = E.get(a.id) || { libre: -1e9, de: null, causa: '' }, z = q, propio = true; const giro = H.giroBase(a.modelo, s); let listo = q.libre;
          if (listo > t) { const c = acorta(giro, listo - t, ref); listo -= c.n; pagos += c.pago ? 1 : 0; }
          if (listo - t > CUBRE) { const r = R.find(x => (libreR.get(x.id) || -1e9) <= t && H.puede(x.modelo, p.dest) && H.plazas(x) >= H.plazas(a) * .8); if (r) { cubre++; propio = false; listo = t; libreR.set(r.id, t + 2 * b + M.giro + w + giro); } }
          const a1 = imp(0), gente = t + (az(5) < em / 14 ? 14 : 0), pis = az(6) < .2 ? Math.round(espera * 5) : 0, sale = Math.max(t + a1, listo, gente) + pis, arrastra = listo > t + a1 && listo > gente; let de = arrastra && z.de ? z.de : p.id, causa = arrastra && z.causa ? z.causa : a1 && t + a1 >= gente ? 'averia' : gente > t ? 'embarque' : 'pista'; const r1 = sale - t;
          const prev2 = t + b + M.giro + w, a2 = imp(2); let e = M.giro + a2; e -= acorta(M.giro, sale + b + e - prev2, false).n; const sale2 = Math.max(prev2, sale + b + e), r2 = sale2 - prev2; if (a2 > r1) { de = p.id; causa = 'averia'; }
          for (const x of [r1, r2]) { trayectos++; if (x > 15) { tarde++; por[causa] += x; const c = culpa.get(de) || { n: 0, min: 0, otros: 0 }; c.n++; c.min += x; if (de !== p.id) c.otros++; culpa.set(de, c); } }
          if (propio) E.set(a.id, { libre: sale2 + b + espera + 4 + giro, de, causa });
        }
      }
      return { punt: trayectos ? 1 - tarde / trayectos : 1, pagos: pagos / MUESTRAS, cubre: cubre / MUESTRAS, por, culpa, V };
    }
    // Lo que vale cada semana, con el tiempo, pasar de una puntualidad a otra: más reputación, más viajeros
    function euros(s, de, a) { if (Math.abs(a - de) < .001) return 0; const rep = Math.max(5, Math.min(95, s.rep + 92 * (a - de))); return H.total(Object.assign({}, s, { rep })) - H.total(s); }

    // ---------- Horario con margen ----------
    const copia = s => Object.assign({}, s, { aviones: s.aviones.map(a => Object.assign({}, a, { plan: a.plan.map(p => Object.assign({}, p)) })) });
    const grupos = (s, a) => Array.from({ length: 7 }, (_, d) => a.plan.filter(p => p.dia === d).sort((x, y) => x.dep - y.dep)).filter(L => L.length);
    const fin = (a, p) => H.llega(a.modelo, p.dest, p.dep);
    // Separa los vuelos de un avión hasta «g» minutos, moviendo lo justo y sin acercar la última vuelta al cierre
    function airea(s, a, g) {
      const giro = H.giroBase(a.modelo, s); let n = 0;
      for (const L of grupos(s, a)) {
        if (L.length < 2) continue; let hecho = false; for (let q = g; q >= 5 && !hecho; q -= 5) {
          const N = [L[0].dep]; for (let i = 1; i < L.length; i++) { const antes = N[i - 1] + fin(a, L[i - 1]) - L[i - 1].dep; N.push(Math.max(L[i].dep, Math.ceil((antes + giro + q) / 5) * 5)); }
          const u = L[L.length - 1]; if (N.every((x, i) => x === L[i].dep)) break; if (N[N.length - 1] + fin(a, u) - u.dep > H.CIERRA - 20 && N[N.length - 1] !== u.dep) continue;
          const v = L.map(p => p.dep); L.forEach((p, i) => p.dep = N[i]); if (L.every(p => H.comprobar(s, a, p.dia, p.dep, p.dest, p.id).ok)) { hecho = true; n += L.filter((p, i) => p.dep !== v[i]).length; } else L.forEach((p, i) => p.dep = v[i]);
        }
      }
      return n;
    }
    const libres = s => s.aviones.filter(a => a.plan.length && !H.quieto(s, a));
    // Minutos libres entre dos vuelos seguidos, contando la preparación
    function justos(s, a, menos) { const giro = H.giroBase(a.modelo, s); return grupos(s, a).filter(L => L.length > 1 && L.some((p, i) => i && p.dep - fin(a, L[i - 1]) - giro < menos)); }

    // ---------- Remedios ----------
    function valora(s, base, c, o, extra = 0) { const e = ensaya(c, o), sem = H.total(c) - base.total + euros(c, base.e.punt, e.punt) + extra - PAGO * (e.pagos - base.e.pagos); return { sem, punt: e.punt, e }; }
    function prepara(s) { return { e: ensaya(s), total: H.total(s) }; }
    function mejorAire(s, base) { let b = null; for (const g of AIRES) { const c = copia(s); let n = 0; for (const a of libres(c)) n += airea(c, a, g); if (!n) continue; const x = Object.assign(valora(s, base, c), { n, c }); if (!b || x.sem > b.sem) b = x; } return b; }
    function mejorQuita(s, base) {
      const L = libres(s).map(a => ({ a, J: justos(s, a, 10).filter(G => G.length > 2) })).filter(x => x.J.length).sort((x, y) => y.J.length - x.J.length).slice(0, 4); let b = null;
      for (const { a, J } of L) { const c = copia(s), z = c.aviones.find(q => q.id === a.id), F = J.map(G => G[G.length - 1].id); z.plan = z.plan.filter(p => !F.includes(p.id)); airea(c, z, 20); const x = Object.assign(valora(s, base, c), { n: F.length, av: a.id, c }); if (!b || x.sem > b.sem) b = x; } return b;
    }
    function remedios(s) {
      const base = prepara(s), L = [], mete = x => { if (x.sem > 200 && x.punt > base.e.punt + .004) L.push(Object.assign({ coste: 0 }, x)); }, vu = (n, a, b) => `${n} ${n === 1 ? a : b}`; if (!base.e.V.length) return { base, L };
      const a = mejorAire(s, base); if (a) mete({ id: 'aire', titulo: 'Deja aire entre los vuelos', texto: `Mueve ${vu(a.n, 'vuelo', 'vuelos')} unos minutos para que un retraso no pase al siguiente. No quita ninguno.`, sem: a.sem, punt: a.punt, t: 'Separarlos' });
      const q = mejorQuita(s, base); if (q && (!a || q.sem > a.sem)) mete({ id: 'quita', v: q.av, titulo: `Descarga los días de ${H.avion(s, q.av).nombre}`, texto: `Quita ${vu(q.n, 'vuelo', 'vuelos')} de última hora y separa los demás. Hoy no le queda margen.`, sem: q.sem, punt: q.punt, t: 'Quitar y separar' });
      // Colas que retienen a la gente: lo que el aeropuerto ya sabe recomendar, con su efecto en los retrasos
      if (base.e.por.embarque > 0) { const c = H.colas(s)[0]; if (c) { const tapa = c.a === 'verobj'; const obra = c.a === 'necesito', T = obra && P.TIPOS[c.v], su = P.SUELDO * (s.apt.salario || 1), x = valora(s, base, s, { embarque: obra || tapa ? .3 : .5 }, tapa ? 0 : c.a === 'polivalente' ? -P.costeFlex(s.apt) : -su * (obra ? 2 : 1) - (obra ? T.mant : 0)); mete({ id: 'cola', titulo: tapa ? 'Despeja el control de seguridad' : /seguridad/.test(c.texto.slice(0, 14)) ? 'Acorta la cola de seguridad' : 'Acorta la cola de facturación', texto: `Hay vuelos que salen tarde porque su gente sigue en la cola. ${c.texto} La cifra cuenta solo los retrasos: también mejoran la satisfacción y las ventas.`, sem: x.sem, coste: obra ? T.coste : 0, punt: x.punt, a: c.a, v: c.v, t: c.t }); } }
      // Pista: la obra que más espera quita por lo que cuesta
      const Q = H.pista(s); if (Q.espera > 20) { let b = null; const nl = l => l === 'oeste' ? 'la cabecera oeste' : 'la cabecera este'; for (const c of Q.cab.filter(z => !z.unida && !z.obra && z.n).map(z => ({ t: `Une ${nl(z.lado)} al rodaje`, x: 'Los aviones dejan la pista antes, sin recorrerla entera.', e: z.espera, c: z.coste, m: z.mant })).concat(Q.mej.filter(z => !z.hecha && !z.obra && !z.falta).map(z => ({ t: `Pista: ${z.q.nombre.toLowerCase()}`, x: z.q.para, e: z.espera, c: z.q.coste, m: z.q.mant })))) { if (c.e > Q.espera * .95) continue; const x = valora(s, base, s, { pista: c.e / Q.espera }, -c.m); if (x.sem > 0 && (!b || c.c / x.sem < b.c / b.v.sem)) b = Object.assign(c, { v: x }); } if (b) mete({ id: 'pista', titulo: b.t, texto: `${b.x} La espera prevista baja de ${Math.round(Q.espera)} a ${Math.round(b.e)} minutos por semana.`, sem: b.v.sem, coste: b.c, punt: b.v.punt, a: 'necesito', v: 'pista', t: 'Ver la pista' }); }
      if (!s.refuerzo) { const x = valora(s, base, s, { refuerzo: true }); mete({ id: 'refuerzo', titulo: 'Contrata un equipo de refuerzo', texto: `Si un avión llega tarde, acorta su escala hasta la mitad. Pagas ${PAGO} € cada vez, unas ${vu(Math.max(1, Math.round(x.e.pagos)), 'vez', 'veces')} por semana.`, sem: x.sem, punt: x.punt, t: 'Contratarlo' }); }
      const ocio = s.aviones.find(z => !z.plan.length && !z.reserva && !z.rel && z.entrega <= s.t && !(z.parado > s.t)); if (ocio) { const x = valora(s, base, s, { reserva: [ocio] }); mete({ id: 'reserva', v: ocio.id, titulo: `Deja ${ocio.nombre} de reserva`, texto: 'No tiene vuelos. De reserva sale cuando otro avión se retrasa más de media hora o se avería.', sem: x.sem, punt: x.punt, t: 'Dejarlo de reserva' }); }
      else if (!s.aviones.some(z => z.reserva) && s.aviones.length < H.MAX) { let b = null; for (const m in D.MODELOS) { if (D.MODELOS[m].pista > D.BASE.pista || !H.cabe(s, m)) continue; const x = valora(s, base, s, { reserva: [{ id: -9, modelo: m, plan: [] }] }, -D.MODELOS[m].alquiler); if (!b || x.sem > b.sem) b = Object.assign(x, { m }); } if (b) mete({ id: 'otro', titulo: `Alquila un ${D.MODELOS[b.m].corto} de reserva`, texto: 'Sale cuando otro avión se retrasa más de media hora o se avería. La cifra ya descuenta su alquiler.', sem: b.sem, coste: H.entrada(b.m, s), punt: b.punt, a: 'ir', v: 'flota', t: 'Ver en Flota' }); }
      const C = P.calc(s.apt); for (const k in INVENTOS) { const n = C.L(k).length, T = P.TIPOS[k]; if (n >= (T.max || 2)) continue; const f = k === 'hangar' ? (1 - .2 * (n + 1)) / (1 - .2 * n) : k === 'taller' ? (1 - .12 * (n + 1)) / (1 - .12 * n) : INVENTOS[k], x = valora(s, base, s, { riesgo: f }, -T.mant); mete({ id: k, titulo: `Construye: ${T.nombre.toLowerCase()}`, texto: T.para, sem: x.sem, coste: T.coste, punt: x.punt, a: 'necesito', v: k, t: 'Ir a construir' }); }
      if (H.libreLab(s, 'averias') && s.lab.cur !== 'averias') { const x = valora(s, base, s, { riesgo: .7 }); mete({ id: 'lab', titulo: 'Investiga el mantenimiento con sensores', texto: 'Un 30 % menos de imprevistos en toda la flota, para siempre. La cifra es la de después de terminar la investigación.', sem: x.sem, coste: H.costeLab(s, 'averias'), punt: x.punt, a: 'ir', v: 'investigacion', t: 'Ver en Investigación' }); }
      // Lo que no cuesta va antes; lo demás, por lo que tarda en recuperarse
      const nota = x => x.coste ? x.coste / x.sem : -x.sem / 1e7; return { base, L: L.sort((x, y) => nota(x) - nota(y)) };
    }
    // El vuelo donde nacen más retrasos
    function origen(s, e) { let b = null; for (const [id, c] of e.culpa) if (c.otros && (!b || c.otros > b.c.otros)) b = { id, c }; if (!b) return null; const v = e.V.find(x => x.p.id === b.id); return v ? { avion: v.a, vuelo: v.p, otros: b.c.otros / MUESTRAS, veces: b.c.n / MUESTRAS } : null; }
    let memo = null;
    function estudio(s) {
      const k = JSON.stringify([Math.floor(s.t / DIA), s.historial.length, s.id, s.nombre, Math.round(s.rep), !!s.refuerzo, s.apt.rev, JSON.stringify(s.apt.pmObra || 0), s.lab && s.lab.hechos, s.lab && s.lab.cur, s.aviones.map(a => [a.id, a.modelo, a.cab, a.reserva, a.entrega, a.plan.map(p => [p.id, p.dia, p.dep])]), Object.entries(s.rutas).map(([d, r]) => [d, r.precio])]); if (memo && memo.k === k) return memo.v;
      const r = remedios(s), ideal = Math.max(.9, r.base.e.punt), v = { punt: r.base.e.punt, L: r.L, por: r.base.e.por, origen: origen(s, r.base.e), coste: Math.max(0, euros(s, r.base.e.punt, ideal)) }; memo = { k, v }; return v;
    }
    function aplicar(s, id, v) {
      if (id === 'refuerzo') { s.refuerzo = 1; return bien({ msg: 'Equipo de refuerzo contratado. Solo pagas cuando se usa.' }); } if (id === 'sinrefuerzo') { s.refuerzo = 0; return bien({ msg: 'Ya no pagas el refuerzo.' }); }
      if (id === 'reserva') { const a = H.avion(s, +v); if (!a || a.plan.length) return mal('Solo puede quedar de reserva un avión sin vuelos.'); a.reserva = a.reserva ? 0 : 1; return bien({ msg: a.reserva ? `${a.nombre} queda de reserva.` : `${a.nombre} ya no está de reserva.` }); }
      const base = prepara(s), x = id === 'aire' ? mejorAire(s, base) : id === 'quita' ? mejorQuita(s, base) : null; if (!x || x.punt < base.e.punt + .001) return mal('Los vuelos ya tienen margen: separarlos más no mejora la puntualidad.');
      for (const a of s.aviones) { const z = x.c.aviones.find(q => q.id === a.id); if (!z || H.quieto(s, a)) continue; for (const p of a.plan.slice()) { const q = z.plan.find(y => y.id === p.id); if (!q) H.quitar(s, a.id, p.id); } const M = a.plan.filter(p => z.plan.find(y => y.id === p.id).dep !== p.dep); for (const p of M.sort((i, j) => j.dep - i.dep)) H.mover(s, a.id, p.id, p.dia, z.plan.find(y => y.id === p.id).dep); }
      return bien({ msg: id === 'aire' ? `${x.n} ${x.n === 1 ? 'vuelo movido' : 'vuelos movidos'}. Puedes deshacerlo.` : `${x.n} ${x.n === 1 ? 'vuelo quitado' : 'vuelos quitados'} y los demás, separados. Puedes deshacerlo.` });
    }
    return { acorta, ensaya, euros, airea, justos, remedios, estudio, origen, aplicar, CUBRE, PAGO };
  }
  const E = { crear, PAGO, CUBRE }; raiz.Puntualidad = E; if (typeof module !== 'undefined') module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);
