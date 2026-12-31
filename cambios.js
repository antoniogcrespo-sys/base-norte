// Cambios de horarios, aviones, rutas y precios: los prepara, calcula su efecto y los aplica enteros. No sabe nada de la pantalla.
(function (raiz) {
  const DIA = 1440, ORDEN = ['cerrar', 'devolver', 'avion', 'quitar', 'mover', 'llenar', 'precio'];
  function crear(D, P, M) {
    const nom = d => D.DESTINOS[d].nombre, bien = x => Object.assign({ ok: true }, x), mal = msg => ({ ok: false, msg }), orden = L => L.slice().sort((a, b) => a.dia - b.dia || a.dep - b.dep), neto = s => M.asesor.neto(s);
    const relevo = (s, id) => s.aviones.find(b => b.rel && b.rel.id === id), quieto = (s, a) => !!(a.rel || a.nuevo || relevo(s, a.id));
    // Coloca vuelos en un avión sin quitar los que tiene. Si uno no cabe a su hora, prueba hasta dos horas y media antes o después
    function encaja(s, a, vuelos, evita = []) {
      const hueco = Math.max(10, Math.ceil(P.calc(s.apt).ocup)), lejos = (dia, dep) => !evita.some(p => p.dia === dia && Math.abs(p.dep - dep) < hueco);
      return orden(vuelos).map(p => { const f = { id: p.id, dia: p.dia, dep: p.dep, dest: p.dest, hora: null, por: '' }; for (let x = 0; x <= 150 && f.hora == null; x += 5) for (const q of x ? [p.dep + x, p.dep - x] : [p.dep]) if (lejos(p.dia, q) && M.programar(s, a.id, p.dia, q, p.dest).ok) { f.hora = q; break; } if (f.hora == null) { const c = M.comprobar(s, a, p.dia, p.dep, p.dest); f.por = c.ok ? 'No hay un hueco cercano.' : c.msg; } return f; });
    }
    // copiar: los dos vuelan lo mismo. pasar: el primero se queda solo con lo que no cabe. cambiar: se intercambian
    function traspasa(s, de, a, modo, limpia) {
      const O = M.avion(s, de), T = M.avion(s, a); if (!O || !T || O === T) return mal('Elige dos aviones distintos.'); if (quieto(s, O) || quieto(s, T)) return mal('Uno de los dos está pendiente de un cambio de avión.'); if (!O.plan.length && modo !== 'cambiar') return mal(`${O.nombre} no tiene vuelos.`);
      const vO = O.plan.slice(), vT = T.plan.slice(); let filas, vuelta = []; if (limpia && modo !== 'cambiar') T.plan = [];
      if (modo === 'copiar') filas = encaja(s, T, vO, vO); else if (modo === 'pasar') { O.plan = []; filas = encaja(s, T, vO); const no = new Set(filas.filter(f => f.hora == null).map(f => f.id)); O.plan = vO.filter(p => no.has(p.id)); } else { O.plan = []; T.plan = []; filas = encaja(s, T, vO); vuelta = encaja(s, O, vT); }
      return bien({ filas, vuelta, fuera: limpia && modo !== 'cambiar' ? vT.length : 0 });
    }
    function ensaya(s, f) { const base = M.asesor.copia(s), c = M.asesor.copia(s); c.caja = 1e12; const r = f(c); return Object.assign({ sem: neto(c) - neto(base), c }, r); }
    const previa = (s, de, a, modo, limpia) => ensaya(s, c => traspasa(c, de, a, modo, limpia));

    // ---------- Cambiar un avión por otro modelo ----------
    // En una copia, el cambio es inmediato: sirve para comparar resultados ya asentados
    function enSitio(c, id, m, modo) {
      const a = M.avion(c, id), v = a.plan; a.modelo = m; a.nuevo = 1; delete a.cab; delete a.propio; a.plan = []; c.cia = Object.assign({}, c.cia, { trip: c.cia.trip.map(t => t.av === id ? Object.assign({}, t, { av: 0 }) : t) });
      const filas = modo === 'rehacer' ? [] : encaja(c, a, v); if (modo === 'rehacer') M.rellenar(c, id); return filas;
    }
    // Da por hechos los cambios que ya están pedidos
    function proyecta(c) { for (const b of c.aviones.filter(x => x.rel)) { const a = M.avion(c, b.rel.id); if (a) { const v = b.plan; enSitio(c, a.id, b.modelo, b.rel.modo); encaja(c, a, v); c.aviones = c.aviones.filter(x => x !== b); } } return c; }
    function costeSus(s, a, m) { return { entrada: M.entrada(m), fin: a.propio != null ? 0 : D.MODELOS[a.modelo].alquiler * 2, venta: a.propio != null ? M.valorAvion(s, a) : 0 }; }
    function puedeSus(s, id, m) {
      const a = M.avion(s, id); if (!a || !D.MODELOS[m] || a.modelo === m) return mal('Elige otro modelo.'); if (a.entrega > s.t) return mal('Ese avión todavía no ha llegado.'); if (quieto(s, a)) return mal('Ese avión ya tiene un cambio pendiente.');
      if (D.MODELOS[m].pista > D.BASE.pista) return mal('Necesita una pista más larga.'); if (!M.cabe(s, m, id)) return mal('Necesita un puesto más grande.'); const c = costeSus(s, a, m); return s.caja < c.entrada + c.fin ? mal('No tienes dinero suficiente.') : bien({ coste: c });
    }
    function opciones(s, id) {
      const a = M.avion(s, id), L = []; for (const m in D.MODELOS) { if (m === a.modelo) continue; const p = puedeSus(s, id, m), k = costeSus(s, a, m), h = ensaya(s, c => ({ filas: enSitio(c, id, m, 'heredar') })), r = ensaya(s, c => ({ filas: enSitio(c, id, m, 'rehacer') })); L.push({ m, ok: p.ok, msg: p.msg, coste: k.entrada + k.fin, venta: k.venta, justo: M.justo(s, m, k.entrada + k.fin) != null, heredar: { sem: h.sem, filas: h.filas, caben: h.filas.filter(f => f.hora != null).length }, rehacer: { sem: r.sem, n: M.avion(r.c, id).plan.length } }); }
      return L.sort((x, y) => y.ok - x.ok || Math.max(y.heredar.sem, y.rehacer.sem) - Math.max(x.heredar.sem, x.rehacer.sem));
    }
    function sustituir(s, id, m, modo) {
      const p = puedeSus(s, id, m); if (!p.ok) return p; const a = M.avion(s, id), n = p.coste.entrada + p.coste.fin; s.caja -= n; s.semana.inv += n; const b = M.alta(s, m, 5 * DIA); b.rel = { id, modo: modo === 'rehacer' ? 'rehacer' : 'heredar', t: s.t, entrada: p.coste.entrada, fin: p.coste.fin };
      M.aviso(s, `${b.nombre} (${D.MODELOS[m].nombre}) llegará en cinco días y sustituirá a ${a.nombre}, que sigue volando hasta entonces.`); return bien({ avion: b });
    }
    // Si se anula al momento se devuelve todo; después se pierde el pago inicial
    function anular(s, id) { const b = M.avion(s, id); if (!b || !b.rel) return mal('No hay ningún cambio pendiente.'); if (b.entrega <= s.t) return mal('El avión nuevo ya ha llegado.'); const n = b.rel.fin + (b.rel.t === s.t ? b.rel.entrada : 0); s.caja += n; s.semana.inv -= n; s.aviones = s.aviones.filter(x => x !== b); return bien({ n }); }
    // El nuevo ya está aquí: espera a que el viejo termine el día y ocupa su lugar
    function releva(s, b) {
      const a = M.avion(s, b.rel.id), modo = b.rel.modo; if (!a) { delete b.rel; return true; } if (a.vuelo || s.apt.vuelos.some(v => v.av === a.id)) return false;
      const w = s.semana, alq = M.alqAvion(a) * Math.max(0, Math.min(7, (s.t % (7 * DIA)) / DIA, (s.t - a.entrega) / DIA)) / 7, u = w.av[a.id] || {}, tot = Object.values(u).reduce((x, y) => x + y, 0); w.alq += alq; for (const d in u) if (w.rutas[d]) w.rutas[d].alq += alq * u[d] / tot;
      if (a.propio != null) { const v = M.valorAvion(s, a); s.caja += v; w.inv -= v; }
      s.aviones = s.aviones.filter(x => x !== a); delete b.rel; const q = P.calc(s.apt).puestos.find(z => z.id === a.puesto); if (q && q.tam >= D.MODELOS[b.modelo].tam) b.puesto = a.puesto; let no = 0; if (modo === 'rehacer') M.rellenar(s, b.id); else no = encaja(s, b, a.plan).filter(f => f.hora == null).length;
      M.aviso(s, `${b.nombre} ya sustituye a ${a.nombre}, con ${b.plan.length} vuelos por semana.${no ? ` ${no === 1 ? 'Un vuelo no cabía' : `${no} vuelos no cabían`} en su horario.` : ''}`, no ? 'mal' : 'bien'); return true;
    }

    // ---------- Mesa de cambios ----------
    // Aplica las claves elegidas a una copia, siempre en el mismo orden
    function haz(c, L) {
      const R = { precios: {}, quitados: [], cerradas: [] }; for (const t of ORDEN) for (const x of L.filter(q => q.tipo === t)) {
        const a = x.av != null && M.avion(c, x.av); if (x.av != null && !a) continue; if (x.d && !c.rutas[x.d]) continue;
        if (t === 'cerrar') { M.cerrarRuta(c, x.d); R.cerradas.push(x.d); if (x.llena) for (const id of x.llena) if (M.avion(c, id)) M.rellenar(c, id); } else if (t === 'devolver') c.aviones = c.aviones.filter(z => z !== a); else if (t === 'avion') enSitio(c, x.av, x.m, x.modo);
        else if (t === 'quitar') for (const v of x.vuelos) { const z = M.avion(c, v.av); if (z && z.plan.some(p => p.id === v.id)) { M.quitar(c, v.av, v.id); R.quitados.push(v); } } else if (t === 'mover') { if (!a.nuevo) M.mover(c, x.av, x.id, x.dia, x.dep); } else if (t === 'llenar') { if (!a.nuevo) M.rellenar(c, x.av); }
        else { const V = M.vuelosRuta(c, x.d); if (V.length) { const b = M.mejorPrecio(c, x.d, V, { mat: c.rutas[x.d].mat }); c.rutas[x.d].precio = b.precio; R.precios[x.d] = b.precio; } }
      } return R;
    }
    const conjunto = (s, L) => { const r = ensaya(s, c => haz(c, L)); r.coste = L.reduce((n, x) => n + (x.coste || 0), 0); return r; };
    function propuestas(s) {
      const L = [], rutas = Object.keys(s.rutas); if (s.fin || !s.aviones.some(a => a.plan.length)) return L;
      const c0 = M.asesor.copia(s), base = neto(c0), prueba = f => { const c = M.asesor.copia(s); c.caja = 1e12; f(c); return { c, sem: neto(c) - base }; }, mete = (x, min) => { if (x.sem > min) L.push(x); }, libres = s.aviones.filter(a => !quieto(s, a)), cerradas = new Set();
      for (const d of rutas) {
        const V = M.vuelosRuta(c0, d); if (!V.length) continue; const x = { tipo: 'cerrar', k: 'cerrar-' + d, d, n: V.length, sem: prueba(c => M.cerrarRuta(c, d)).sem }; if (x.sem <= 300) continue; cerradas.add(d);
        const ids = libres.filter(a => a.plan.some(p => p.dest === d)).map(a => a.id), y = prueba(c => { M.cerrarRuta(c, d); for (const id of ids) M.rellenar(c, id); }); if (y.sem > x.sem + 200) { x.sem = y.sem; x.llena = ids; const n = {}; for (const e in y.c.rutas) { const k = M.vuelosRuta(y.c, e).length - M.vuelosRuta(c0, e).length; if (k > 0) n[e] = k; } x.usos = n; } mete(x, 300);
      }
      for (const d of rutas) {
        if (cerradas.has(d)) continue; const V = M.vuelosRuta(c0, d); if (!V.length) continue; const o = { mat: c0.rutas[d].mat };
        const c = M.asesor.copia(s), q = M.asesor.podarRuta(c, d); if (q.length) mete({ tipo: 'quitar', k: 'quitar-' + d, d, vuelos: orden(q).map(v => ({ av: v.avion, id: v.id, dia: v.dia, dep: v.dep })), sem: neto(c) - base }, 300);
        else for (const y of M.consejos(c0, d)) if (y.accion && y.accion.tipo === 'mover' && libres.some(a => a.id === y.accion.avion)) { const t = y.accion, p = M.avion(c0, t.avion).plan.find(z => z.id === t.id); mete({ tipo: 'mover', k: 'mover-' + t.id, d, av: t.avion, id: t.id, dia: t.dia, dep: t.dep, antes: { dia: p.dia, dep: p.dep }, sem: prueba(z => M.mover(z, t.avion, t.id, t.dia, t.dep)).sem }, 300); }
        const b = M.mejorPrecio(c0, d, V, o); if (b.precio !== s.rutas[d].precio) mete({ tipo: 'precio', k: 'precio-' + d, d, antes: s.rutas[d].precio, despues: b.precio, sem: prueba(z => { z.rutas[d].precio = b.precio; }).sem }, 50);
      }
      for (const a of libres.filter(z => !z.reserva)) {
        const v = prueba(c => M.rellenar(c, a.id)), n = M.avion(v.c, a.id).plan.length - a.plan.length; if (n > 0) mete({ tipo: 'llenar', k: 'llenar-' + a.id, av: a.id, n, sem: v.sem }, 300); if (a.entrega > s.t) continue;
        let b = null; for (const m in D.MODELOS) { if (!puedeSus(s, a.id, m).ok) continue; for (const modo of ['heredar', 'rehacer']) { const y = prueba(c => enSitio(c, a.id, m, modo)); if (!b || y.sem > b.sem) b = { m, modo, sem: y.sem, n: M.avion(y.c, a.id).plan.length }; } }
        if (b && b.sem > (v.sem > 0 ? v.sem : 0) + 1500) { const k = costeSus(s, a, b.m); L.push({ tipo: 'avion', k: 'avion-' + a.id, av: a.id, m: b.m, modo: b.modo, n: b.n, sem: b.sem, coste: k.entrada + k.fin, venta: k.venta }); }
        if (s.aviones.length > 1 && a.propio == null) mete({ tipo: 'devolver', k: 'devolver-' + a.id, av: a.id, n: a.plan.length, sem: prueba(c => { c.aviones = c.aviones.filter(z => z.id !== a.id); }).sem, coste: D.MODELOS[a.modelo].alquiler * 2 }, 2000);
      }
      return L.sort((x, y) => y.sem - x.sem);
    }
    // Las que no cuestan dinero y suman al juntarlas: es lo que sale marcado de entrada
    function recomendadas(s, L) { let si = [], mejor = 0; for (const x of L.filter(q => !q.coste)) { const y = conjunto(s, si.concat(x)).sem; if (y > mejor + 50) { si = si.concat(x); mejor = y; } } return si.map(x => x.k); }
    function aplicar(s, L) {
      if (!L.length) return mal('Marca al menos un cambio.'); const r = conjunto(s, L), fuera = L.filter(x => x.tipo === 'devolver').map(x => x.av), sus = L.filter(x => x.tipo === 'avion' && !fuera.includes(x.av)); if (r.coste && s.caja < r.coste) return mal('No tienes dinero para todo lo marcado.');
      for (const id of fuera) if (M.avion(s, id) && M.enVuelo(M.avion(s, id))) return mal(`Espera a que ${M.avion(s, id).nombre} vuelva para devolverlo.`); for (const x of sus) { const p = puedeSus(s, x.av, x.m); if (!p.ok) return p; }
      for (const id of fuera) { const z = M.devolver(s, id); if (!z.ok) return z; } for (const x of sus) { const z = sustituir(s, x.av, x.m, x.modo); if (!z.ok) return z; }
      for (const d of r.cerradas) M.cerrarRuta(s, d); for (const v of r.quitados) if (M.avion(s, v.av)) M.quitar(s, v.av, v.id);
      for (const a of s.aviones) { const z = M.avion(r.c, a.id); if (z && !quieto(s, a) && !z.nuevo) a.plan = z.plan; } s.nid = Math.max(s.nid, r.c.nid); for (const d in r.precios) if (s.rutas[d]) s.rutas[d].precio = r.precios[d]; return bien({ n: L.length, sem: r.sem });
    }

    // ---------- Deshacer ----------
    const foto = s => ({ t: s.t, rutas: JSON.parse(JSON.stringify(s.rutas)), planes: Object.fromEntries(s.aviones.map(a => [a.id, a.plan.map(p => Object.assign({}, p))])) });
    const huella = L => orden(L).map(p => [p.dia, p.dep, p.dest].join()).join(';');
    // Qué cambió de la foto a la partida. No cuenta lo nuevo, que tiene su propio coste
    function difiere(f, s) { return { rutas: Object.keys(f.rutas).filter(d => !s.rutas[d] || s.rutas[d].precio !== f.rutas[d].precio), aviones: s.aviones.filter(a => f.planes[a.id] && huella(f.planes[a.id]) !== huella(a.plan)).map(a => a.id) }; }
    function restaura(s, f) {
      if (f.t !== s.t) return mal('Ya ha pasado el tiempo: no se puede deshacer.'); const q = difiere(f, s), T = []; for (const d of q.rutas) { if (s.rutas[d]) s.rutas[d].precio = f.rutas[d].precio; else s.rutas[d] = f.rutas[d]; T.push(nom(d)); }
      for (const a of s.aviones) if (q.aviones.includes(a.id)) { a.plan = f.planes[a.id].filter(p => s.rutas[p.dest]); T.push(a.nombre); } return bien({ que: T });
    }
    return { traspasa, previa, encaja, opciones, puedeSus, costeSus, sustituir, anular, releva, relevo, quieto, proyecta, propuestas, conjunto, recomendadas, aplicar, foto, difiere, restaura };
  }
  const E = { crear }; raiz.Cambios = E; if (typeof module !== 'undefined') module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);
