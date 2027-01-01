// Alquilar el aeropuerto por partes a las aerolíneas que ya trabajan en él. No sabe nada de la pantalla.
(function (raiz) {
  // base: euros por semana a precio normal para una aerolínea con una ruta. obj: lo que se reserva. quien: a quién le interesa
  const PARTES = {
    mostrador: { nombre: 'Mostradores propios', uno: 'un mostrador', obj: 'facturacion', base: 620, guarda: 2, bien: 'La aerolínea pone a su personal, así que ese mostrador abre siempre sin gastar tu plantilla.', pega: 'Solo atiende a sus viajeros. Los demás se reparten el resto.' },
    pasarela: { nombre: 'Puertas con pasarela', uno: 'una pasarela', obj: 'puesto', base: 1500, guarda: 1, bien: 'Sus aviones van primero a esa puerta.', pega: 'Los demás solo la usan si no queda otra.' },
    oficina: { nombre: 'Oficinas', uno: 'una oficina', obj: 'oficina', base: 2650, guarda: 0, bien: 'Paga más que el alquiler suelto de la oficina y la aerolínea echa raíces.', pega: 'Ninguna, mientras siga contigo.' },
    sala: { nombre: 'Sala vip', uno: 'una sala vip', obj: 'sala', base: 2600, guarda: 0, bien: 'Alquiler fijo, llueva o truene.', pega: 'Sus viajeros entran gratis y ocupan sitio. Los demás siguen pagando.' },
    rampa: { nombre: 'Servicio de rampa', uno: 'el servicio de rampa', porVuelo: 75, bien: 'Cobras por cada avión suyo que prepara tu equipo.', pega: 'Sus aviones pasan delante: si faltan equipos, los demás esperan.' },
    maletas: { nombre: 'Manejo de maletas', uno: 'el manejo de maletas', porMaleta: 1.1, bien: 'Cobras por cada maleta suya.', pega: 'Si llegan tarde o se pierden más de 12 de cada 100, paga la mitad y pierde confianza.' }
  };
  const NIVEL = [{ nombre: 'Barato', k: .75, fe: .6, pide: 0 }, { nombre: 'Normal', k: 1, fe: .15, pide: 45 }, { nombre: 'Caro', k: 1.35, fe: -.7, pide: 70 }], MALETAS = .58, FALLO = .12, CASTIGO = 8;
  function crear(D, P, H) {
    const bien = x => Object.assign({ ok: true }, x), mal = msg => ({ ok: false, msg });
    const lista = s => s.eco && s.eco.alq || [], rutas = (s, a) => s.apt.contratos.filter(c => c.aer === a && !c.rival && !c.sub), car = a => H.con().CARACTER[a], fe = (s, a) => H.con().fe(s, a), diarios = (s, a) => rutas(s, a).reduce((n, c) => n + P.nd(c), 0) / 7;
    const objetos = (s, k) => { const d = P.calc(s.apt), T = PARTES[k].obj; return k === 'pasarela' ? d.puestos.filter(p => p.modo === 'pasarela').map(p => d.ids.get(p.id)) : d.L(T); };
    // Deja anotado en el plano qué está reservado y olvida lo que ya no existe
    function limpia(s) {
      const e = s.eco; if (!e || !e.alq) return; const hay = {}; e.alq = e.alq.filter(q => { if (!rutas(s, q.aer).length) return false; if (!PARTES[q.k].obj) return true; const L = hay[q.k] || (hay[q.k] = new Set(objetos(s, q.k).map(m => m.id))); return L.has(q.obj); });
      const r = {}, v = {}; for (const q of e.alq) q.obj ? r[q.obj] = q.aer : q.k === 'rampa' && (v[q.aer] = 1); if (Object.keys(r).length) s.apt.res = r; else delete s.apt.res; if (Object.keys(v).length) s.apt.ramp = v; else delete s.apt.ramp;
    }
    // Cuántas unidades querría en total
    function quiere(s, a, k) {
      const n = diarios(s, a), C = car(a); if (!n || !C) return 0; const barata = C.paga < .95;
      return k === 'mostrador' ? Math.min(3, Math.ceil(n / 2)) : k === 'oficina' ? (n > 1 ? 1 : 0) : k === 'pasarela' ? (barata || !rutas(s, a).some(c => c.modelo !== 'ATR') ? 0 : n > 3 ? 2 : 1) : k === 'sala' ? (C.paga > 1 && n > 1 ? 1 : 0) : 1;
    }
    const tiene = (s, a, k) => lista(s).filter(q => q.aer === a && q.k === k).length, ult = s => s.historial[s.historial.length - 1];
    const maletas = (s, a) => { const u = ult(s), y = u && u.est && u.est.cia && u.est.cia[a]; return Math.round((y ? y.p : rutas(s, a).reduce((n, c) => n + 2 * P.nd(c) * D.MODELOS[c.modelo].plazas * .82, 0)) * MALETAS); };
    function precio(s, a, k, niv) { const T = PARTES[k], n = diarios(s, a), g = NIVEL[niv].k * (car(a) ? car(a).paga : 1); return Math.round((T.base ? T.base * Math.min(1.9, .85 + .15 * n) * Math.min(1, Math.max(.35, n)) : T.porVuelo ? T.porVuelo * 7 * n : T.porMaleta * maletas(s, a)) * g / 10) * 10; }
    const acepta = (s, a, niv) => fe(s, a) >= NIVEL[niv].pide;
    const libres = (s, k) => { if (!PARTES[k].obj) return k === 'maletas' && !(s.apt.mal && s.apt.mal.on) ? 0 : 9; const r = s.apt.res || {}; return Math.max(0, objetos(s, k).filter(m => !r[m.id]).length - PARTES[k].guarda); };
    const interesadas = (s, k) => [...new Set(s.apt.contratos.map(c => c.aer))].filter(a => car(a) && quiere(s, a, k) > tiene(s, a, k));
    // Todo lo que se puede alquilar, con quién lo quiere y cuánto paga
    const mercado = s => Object.keys(PARTES).map(k => ({ k, total: PARTES[k].obj ? objetos(s, k).length : 0, libres: libres(s, k), L: lista(s).filter(q => q.k === k).map(q => ({ id: q.id, aer: q.aer, niv: q.niv, sem: precio(s, q.aer, k, q.niv) })), C: interesadas(s, k).map(a => ({ aer: a, P: NIVEL.map((_, i) => precio(s, a, k, i)), ok: NIVEL.map((_, i) => acepta(s, a, i)) })) }));
    function alquilar(s, k, a, niv) {
      const e = s.eco, T = PARTES[k]; if (!e || !T || !NIVEL[niv]) return mal('Eso no se puede alquilar.'); limpia(s); if (!interesadas(s, k).includes(a)) return mal('A esa aerolínea no le interesa ahora.'); if (!acepta(s, a, niv)) return mal(`${a} no acepta ese precio: necesita más confianza en tu aeropuerto.`);
      if (!libres(s, k)) return mal(k === 'maletas' ? 'Antes tienes que gestionar tú las maletas.' : T.guarda ? `No queda ninguna libre: hay que dejar ${T.guarda === 1 ? 'al menos una' : 'al menos dos'} para todos.` : 'No queda ninguna libre.');
      const r = s.apt.res || {}, L = T.obj ? objetos(s, k).filter(m => !r[m.id]) : [], m = k === 'pasarela' ? L.slice().sort((x, y) => (P.calc(s.apt).puestos.find(p => p.id === x.id) || {}).tam - (P.calc(s.apt).puestos.find(p => p.id === y.id) || {}).tam).find(x => { const p = P.calc(s.apt).puestos.find(q => q.id === x.id); return p && rutas(s, a).some(c => p.tam >= D.MODELOS[c.modelo].tam); }) : L[L.length - 1];
      if (T.obj && !m) return mal('Sus aviones no caben en las que quedan libres.'); e.alq = lista(s); const q = { id: (e.nq = (e.nq || 0) + 1), k, aer: a, niv }; if (m) q.obj = m.id; e.alq.push(q); limpia(s); return bien({ sem: precio(s, a, k, niv) });
    }
    function terminar(s, id) { const q = lista(s).find(x => x.id === id); if (!q) return mal('Ese alquiler ya no existe.'); s.eco.alq = lista(s).filter(x => x !== q); const z = s.eco.cias[q.aer]; if (z) z.fe = Math.max(0, z.fe - CASTIGO); limpia(s); return bien(); }
    // Se cobra al cerrar la semana. Cuenta como ingreso de otras aerolíneas
    function cobra(s, w) {
      limpia(s); let n = 0; const Z = w.mal, falla = Z && Z.s + Z.l > 60 && (Z.tar + Z.per) / (Z.s + Z.l) > FALLO; for (const q of lista(s)) {
        const y = w.est && w.est.cia && w.est.cia[q.aer], T = PARTES[q.k], z = s.eco.cias[q.aer], g = NIVEL[q.niv].k * (car(q.aer) ? car(q.aer).paga : 1); let x = T.base ? precio(s, q.aer, q.k, q.niv) : T.porVuelo ? T.porVuelo * (y ? y.v : 0) * g : T.porMaleta * MALETAS * (y ? y.p : 0) * g;
        if (q.k === 'maletas') { if (!(s.apt.mal && s.apt.mal.on)) x = 0; else if (falla) { x /= 2; if (z) z.fe = Math.max(0, z.fe - 2); } } n += x; if (z) z.fe = Math.max(0, Math.min(100, z.fe + NIVEL[q.niv].fe));
      }
      n = Math.round(n); if (n) { s.caja += n; w.contr += n; w.partes = n; } return n;
    }
    const raices = (s, a) => lista(s).filter(q => q.aer === a).length > 1;
    // Lo que se puede ganar hoy alquilando a precio normal lo que está libre
    function queda(s) { let n = 0, sem = 0; for (const q of mercado(s)) { const C = q.C.filter(c => c.ok[1]).sort((a, b) => b.P[1] - a.P[1]).slice(0, q.libres); n += C.length; sem += C.reduce((t, c) => t + c.P[1], 0); } return { n, sem }; }
    const valido = L => L == null || Array.isArray(L) && L.every(q => q && PARTES[q.k] && NIVEL[q.niv] && Number.isFinite(q.id) && typeof q.aer === 'string');
    return { PARTES, NIVEL, mercado, alquilar, terminar, cobra, limpia, raices, queda, lista, quiere, precio, valido };
  }
  const E = { crear, PARTES }; raiz.Partes = E; if (typeof module !== 'undefined') module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);
