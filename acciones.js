// Acciones: valor de las compañías, compra y venta, dividendos, control, absorciones y fusiones.
// No conoce la pantalla y no usa el azar: si no compras ni vendes, la partida no cambia.
(function (raiz) {
  const SEM = 7 * 1440, cl = (x, a, b) => Math.max(a, Math.min(b, x));
  // El valor sale de cien semanas de beneficio. Los dueños cobran cada semana una parte de ese beneficio
  const MULT = 100, DIV = .4, MANDA = .6, TODA = .7;
  const NIVEL = { asiento: 25, control: 51 }, COM = .02, PRIMA = { desde: 30, k: 1.25 }, RECOMPRA = { inversores: 1.05, rival: 1.25 }, INTEGRA = { fusionar: .1, absorber: .03 }, LIQUIDA = .9;
  const MIN_TUYO = 10, MIN_SEM = 8, JUNTA = 13, OPA = 8, ESPERA = 52;
  // Lo que suele ganar por semana cada rival cuando ya está asentado. El precio lo tiene en cuenta desde el principio
  const SUELO = { chispa: 85000, granvia: 50000 };
  // Beneficio semanal medio de las compañías socias. Sube y baja despacio
  const SOCIAS = { meseta: 110000, tejo: 80000, sequana: 190000, rhenia: 200000, polder: 130000, eirwing: 90000, anglia: 70000, lombarda: 45000, hudson: 240000, perla: 220000 };

  function crear(D, P, H) { // H: funciones del motor
    const mal = msg => ({ ok: false, msg }), bien = x => Object.assign({ ok: true }, x), SIN = 'No tienes dinero suficiente.', eur = n => Math.round(n).toLocaleString('es-ES', { useGrouping: 'always' }) + ' €';
    const esRival = k => Object.prototype.hasOwnProperty.call(SUELO, k), esSocia = k => Object.prototype.hasOwnProperty.call(SOCIAS, k), existe = k => esRival(k) || esSocia(k);
    const tipico = k => SUELO[k] * (1 + (D.BASE.tope > 0 ? 1.6 : .6) * (D.BASE.tope || 0)), nuevo = s => ({ tuyo: 100, en: {}, acc: {}, coste: {}, med: { chispa: s && s.mundo ? s.mundo.rivales.chispa.res : 0, granvia: s && s.mundo ? s.mundo.rivales.granvia.res : 0 }, fus: {}, renta: {}, hist: { yo: [], chispa: [], granvia: [] }, junta: null, opa: null });
    const nombre = k => esRival(k) ? H.RIVALES[k].nombre : H.SOCIOS[k].nombre, color = k => esRival(k) ? H.RIVALES[k].color : H.SOCIOS[k].color;
    const parte = (s, k) => s.bol ? s.bol.fus[k] ? 100 : s.bol.acc[k] || 0 : 0, manda = (s, k) => parte(s, k) >= NIVEL.control;

    // ---------- Valor ----------
    const onda = (k, sem) => { const i = Object.keys(SOCIAS).indexOf(k); return 1 + .2 * Math.sin(sem / 6.5 + i * 2.1) + .1 * Math.sin(sem / 2.7 + i * 1.3); };
    const resultado = (s, k) => esRival(k) ? s.mundo.rivales[k].res : SOCIAS[k] * onda(k, Math.floor(s.t / SEM));
    const medio = (s, k) => { if (esRival(k)) return s.bol.med[k]; const n = Math.floor(s.t / SEM); let t = 0; for (let i = 0; i < 8; i++) t += onda(k, n - i); return SOCIAS[k] * t / 8; };
    const valor = (s, k) => Math.round((1e6 + MULT * (esRival(k) ? Math.max(.9 * tipico(k), .5 * tipico(k) + .5 * medio(s, k)) : medio(s, k))) / 1e4) * 1e4;
    // Lo que gana tu compañía volando, sin ayudas ni dividendos
    const limpio = w => w.result - (w.div || 0) + (w.divp || 0) - (w.ayuda || 0);
    function propia(s) {
      const L = s.historial.slice(-13), m = L.length ? L.reduce((n, w) => n + limpio(w), 0) / L.length : 0, fama = .7 + .6 * s.rep / 100;
      const o = { medio: m, caja: s.caja - s.prestamo, aviones: s.aviones.reduce((n, a) => n + (a.propio != null ? H.valorAvion(s, a) : 0), 0), cartera: Object.keys(s.bol.acc).reduce((n, k) => n + valor(s, k) * s.bol.acc[k] / 100, 0) + Object.keys(s.bol.fus).reduce((n, k) => n + (esSocia(k) ? valor(s, k) : MULT * (s.bol.renta[k] || 0)), 0), negocio: MULT * Math.max(0, m) * fama };
      o.total = Math.round(Math.max(5e5, o.caja + o.aviones + o.cartera + o.negocio) / 1e4) * 1e4; o.semanas = s.historial.filter(w => w.vuelos).length; return o;
    }

    // ---------- Comprar y vender acciones de otras ----------
    // A partir del 30 % los dueños piden un 25 % más, porque buscas mandar
    const precio = (s, k, n) => { const v = valor(s, k) / 100, a = s.bol.acc[k] || 0, caro = Math.max(0, a + n - Math.max(a, PRIMA.desde)); return Math.round(v * ((n - caro) + caro * PRIMA.k) * (1 + COM)); };
    const puede = (s, k) => s.fin ? 'La partida ha terminado.' : !existe(k) ? 'Esa compañía no existe.' : s.bol.fus[k] ? `${nombre(k)} ya forma parte de tu compañía.` : null;
    function comprar(s, k, n) {
      const e = puede(s, k); if (e) return mal(e); const a = s.bol.acc[k] || 0; if (!Number.isInteger(n) || n < 1 || a + n > 100) return mal('No quedan tantas acciones a la venta.');
      const c = precio(s, k, n); if (s.caja < c) return mal(SIN); s.caja -= c; s.semana.inv += c; s.bol.acc[k] = a + n; s.bol.coste[k] = (s.bol.coste[k] || 0) + c; return bien({ coste: c, control: a < NIVEL.control && a + n >= NIVEL.control });
    }
    const cobro = (s, k, n) => Math.round(valor(s, k) / 100 * n * (1 - COM));
    function vender(s, k, n) {
      const e = puede(s, k); if (e) return mal(e); const a = s.bol.acc[k] || 0; if (!Number.isInteger(n) || n < 1 || n > a) return mal('No tienes tantas acciones.');
      const c = cobro(s, k, n); s.caja += c; s.semana.inv -= c; s.bol.coste[k] *= (a - n) / a; if (a === n) { delete s.bol.acc[k]; delete s.bol.coste[k]; } else s.bol.acc[k] = a - n; return bien({ cobro: c });
    }
    // Lo que cobras cada semana de una compañía con n acciones: el 40 % de su beneficio que te toca, el 60 % si mandas
    const reparte = (s, k, n, r) => { const x = r == null ? resultado(s, k) : r; return s.bol.fus[k] ? esSocia(k) ? x * TODA : s.bol.renta[k] || 0 : n >= NIVEL.control ? x * n / 100 * MANDA : Math.max(0, x) * n / 100 * DIV; };
    const dividendo = (s, k, n) => reparte(s, k, n == null ? s.bol.acc[k] || 0 : n, medio(s, k));

    // ---------- Tu propia compañía ----------
    const enRivales = s => Object.values(s.bol.en).reduce((a, b) => a + b, 0), inversores = s => 100 - s.bol.tuyo - enRivales(s);
    const ingreso = (s, n) => Math.round(propia(s).total / 100 * n * (1 - COM)), cobras = s => Object.keys(s.bol.acc).concat(Object.keys(s.bol.fus)).reduce((n, k) => n + dividendo(s, k), 0), pagaras = (s, n) => Math.max(0, propia(s).medio + cobras(s)) * DIV * n / 100;
    const maximo = s => s.bol.tuyo - MIN_TUYO;
    function emitir(s, n) {
      if (s.fin) return mal('La partida ha terminado.'); const v = propia(s); if (v.semanas < MIN_SEM) return mal(`Los inversores quieren ver antes ${MIN_SEM} semanas de vuelos.`); if (!Number.isInteger(n) || n < 1 || n > maximo(s)) return mal(`Tienes que quedarte al menos con el ${MIN_TUYO} %.`);
      const c = ingreso(s, n), antes = s.bol.tuyo; s.caja += c; s.semana.inv -= c; s.bol.tuyo -= n; vigila(s); return bien({ cobro: c, pierde: antes > 50 && s.bol.tuyo <= 50 });
    }
    // Primero se compran las de inversores sueltos; las de un rival cuestan más
    const coste = (s, n) => { const v = propia(s).total / 100, i = Math.min(n, inversores(s)); return Math.round(v * (i * RECOMPRA.inversores + (n - i) * RECOMPRA.rival)); };
    function recomprar(s, n) {
      if (s.fin) return mal('La partida ha terminado.'); if (!Number.isInteger(n) || n < 1 || n > 100 - s.bol.tuyo) return mal('No hay tantas acciones fuera.'); const c = coste(s, n); if (s.caja < c) return mal(SIN);
      let q = n - Math.min(n, inversores(s)); s.caja -= c; s.semana.inv += c; s.bol.tuyo += n; for (const k of Object.keys(s.bol.en).sort((a, b) => s.bol.en[b] - s.bol.en[a])) { const x = Math.min(q, s.bol.en[k]); s.bol.en[k] -= x; q -= x; if (!s.bol.en[k]) delete s.bol.en[k]; } vigila(s); return bien({ coste: c });
    }
    // Con la mitad o menos, la junta te examina; si un rival tiene más que tú, puede quedarse la compañía
    function vigila(s) {
      const B = s.bol; if (B.tuyo > 50) { B.junta = null; B.opa = null; return; } if (!B.junta) B.junta = { t: s.t + JUNTA * SEM, faltas: 0 };
      const k = Object.keys(B.en).find(q => B.en[q] > B.tuyo); if (!k) B.opa = null; else if (!B.opa || B.opa.k !== k) { B.opa = { k, t: s.t + OPA * SEM }; H.aviso(s, `${nombre(k)} tiene el ${B.en[k]} % de tu compañía, más que tú. Si en ${OPA} semanas no recuperas la mayoría o la superas, se quedará con ella. Míralo en Acciones.`, 'mal', true); }
    }

    // ---------- Absorber y fusionar ----------
    const flota = (s, k) => { const m = H.RIVALES[k].modelo, R = s.mundo.rivales[k].rutas; let h = 0; for (const d in R) h += R[d].frec * H.rotacion(m, d); return Math.max(1, Math.round(h / 5400)); };
    // Cuántos de sus aviones caben en tus puestos
    function caben(s, k) { const m = H.RIVALES[k].modelo, n = flota(s, k); if (D.MODELOS[m].pista > D.BASE.pista) return 0; let i = 0; const L = s.aviones.slice(); while (i < n && L.length < H.MAX_AVIONES && H.alojan(s, L.concat({ modelo: m }))) { L.push({ modelo: m }); i++; } return i; }
    const vuelosDe = (r, m) => { const L = []; for (let i = 0; i < r.frec; i++) L.push({ dia: Math.floor(i * 7 / r.frec) % 7, dep: r.frec > 7 && i % 2 ? 900 : 480, modelo: m }); return L; };
    // Al fusionar vendes su base y sus oficinas, y solo te quedas lo que usas. Puede salir negativo: te sobra dinero
    const costeUnion = (s, k, modo) => Math.round(valor(s, k) * ((100 - parte(s, k)) / 100 * PRIMA.k * (1 + COM) + INTEGRA[modo] - (modo === 'fusionar' ? LIQUIDA : 0)));
    // Con cuántos de sus aviones y en qué rutas nuevas ganarías más. Se calcula ya sin su competencia
    function plan(s, k, R, tope) {
      const m = H.RIVALES[k].modelo, L = Object.keys(R).filter(d => !s.rutas[d] && H.puede(m, d)).sort((a, b) => R[b].margen - R[a].margen); let b = { n: 0, rutas: [], sem: 0 };
      for (let n = 1; n <= tope; n++) { let h = n * 5400, sem = -n * (D.MODELOS[m].alquiler + 5000); const rutas = []; for (const d of L) { const f = Math.min(R[d].frec, Math.floor(h / H.rotacion(m, d))); if (f < 1) continue; const x = H.mejorPrecio(s, d, vuelosDe({ frec: f }, m), { mat: .8 }).margen - 2000; if (x <= 0) continue; h -= f * H.rotacion(m, d); sem += x; rutas.push(d); } if (sem > b.sem) b = { n, rutas, sem }; } return b;
    }
    // Qué cambiaría por semana, sin tocar la partida
    function ensayo(s, k) {
      const o = { pierdes: dividendo(s, k) }; if (esSocia(k)) { o.deja = medio(s, k) * TODA; o.neto = o.deja - o.pierdes; o.coste = costeUnion(s, k, 'absorber'); return o; }
      const v = s.mundo.rivales[k], R = v.rutas, antes = H.total(s), tope = caben(s, k); v.rutas = {};
      try { o.sube = H.total(s) - antes; o.plan = plan(s, k, R, tope); } finally { v.rutas = R; } o.renta = Math.max(0, medio(s, k)) * TODA;
      o.fusionar = { coste: costeUnion(s, k, 'fusionar'), neto: o.sube + o.plan.sem - o.pierdes }; o.absorber = { coste: costeUnion(s, k, 'absorber'), neto: o.sube + o.renta - o.pierdes }; return o;
    }
    function unir(s, k, modo) {
      const e = puede(s, k); if (e) return mal(e); if (!INTEGRA[modo] || (esSocia(k) && modo !== 'absorber')) return mal('Esa operación no existe.'); if (!manda(s, k)) return mal(`Necesitas antes el ${NIVEL.control} % de ${nombre(k)}.`);
      const otra = Math.max(0, ...Object.keys(s.bol.fus).filter(esRival).map(q => s.bol.fus[q] + ESPERA * SEM - s.t)); if (esRival(k) && otra > 0) return mal(`Competencia no permite otra unión con un rival hasta dentro de ${Math.ceil(otra / SEM)} semanas.`);
      if (esRival(k) && s.mundo.crisis) return mal('Resuelve antes la crisis en marcha.'); const c = costeUnion(s, k, modo); if (c > 0 && s.caja < c) return mal(SIN); const tope = esRival(k) && modo === 'fusionar' ? caben(s, k) : 0;
      s.caja -= c; s.semana.inv += c; delete s.bol.acc[k]; delete s.bol.coste[k]; s.bol.fus[k] = s.t; if (esSocia(k)) return bien({ coste: c });
      const v = s.mundo.rivales[k], R = Object.assign({}, v.rutas), m = H.RIVALES[k].modelo, renta = Math.max(0, medio(s, k)) * TODA; H.retira(s, k); if (modo === 'absorber') s.bol.renta[k] = renta; s.bol.tuyo += s.bol.en[k] || 0; delete s.bol.en[k]; vigila(s);
      const Q = tope ? plan(s, k, R, tope) : { n: 0, rutas: [] }, n = Q.n, nuevas = Q.rutas; for (const d in R) if (s.rutas[d]) s.rutas[d].mat = 1; for (const d of nuevas) s.rutas[d] = { precio: H.precioRef(d), mat: .8, desde: s.t }; s.rep = cl(s.rep + (v.rep - s.rep) * .15, 5, 98);
      const av = []; for (let i = 0; i < n; i++) av.push(H.alta(s, m, 5 * 1440)); let vuelos = 0;
      // Sus aviones siguen haciendo sus rutas mientras no los cambies
      if (av.length) for (const d of nuevas) { let q = R[d].frec; for (const x of vuelosDe(R[d], m)) { if (!q) break; let ok = false; for (const a of av) { for (let j = 0; j < 40 && !ok; j++) { const dep = 390 + (x.dep - 390 + j * 30) % 960; ok = H.programar(s, a.id, x.dia, dep, d).ok; } if (ok) break; } if (ok) { vuelos++; q--; } } const V = H.vuelosRuta(s, d); if (V.length) s.rutas[d].precio = H.mejorPrecio(s, d, V, { mat: s.rutas[d].mat }).precio; }
      return bien({ coste: c, aviones: av.length, nuevas, vuelos });
    }

    // ---------- Cierre de semana ----------
    // Antes de calcular el resultado: lo que cobras de otras
    function cobra(s) { if (!s.bol) return 0; let n = 0; for (const k of Object.keys(s.bol.acc).concat(Object.keys(s.bol.fus))) n += reparte(s, k, s.bol.acc[k] || 0); if (n) s.semana.div = n; return n; }
    // Con el resultado ya hecho: lo que pagas a quienes tienen acciones tuyas
    function pagan(s, r) { if (!s.bol || s.bol.tuyo === 100 || r <= 0) return 0; for (const k in s.bol.en) s.mundo.rivales[k].caja += r * DIV * s.bol.en[k] / 100; return s.semana.divp = r * DIV * (100 - s.bol.tuyo) / 100; }
    function repaso(s) {
      const B = s.bol; if (!B) return; for (const k in SUELO) if (!B.fus[k]) B.med[k] = B.med[k] * .9 + s.mundo.rivales[k].res * .1;
      const guarda = (k, v) => { B.hist[k].push(Math.round(v / 1e4)); if (B.hist[k].length > 53) B.hist[k].shift(); }; guarda('yo', propia(s).total); for (const k in SUELO) if (!B.fus[k]) guarda(k, valor(s, k));
      if (B.tuyo === 100 || s.fin) return; const sem = Math.round(s.t / SEM);
      // Cada cuatro semanas el rival con más dinero puede comprar acciones tuyas que estén fuera de tus manos
      if (sem % 4 === 0 && B.tuyo <= 75 && inversores(s) >= 5) { const c = propia(s).total * .05, k = Object.keys(SUELO).filter(q => !B.fus[q] && !manda(s, q) && s.mundo.rivales[q].caja > c + 2e6 && (B.en[q] || 0) < (B.tuyo > 50 ? 20 : 45)).sort((a, b) => s.mundo.rivales[b].caja - s.mundo.rivales[a].caja)[0]; if (k) { const antes = B.en[k] || 0; s.mundo.rivales[k].caja -= c; B.en[k] = antes + 5; H.aviso(s, `${nombre(k)} compra un 5 % de tu compañía a otros inversores y ya tiene el ${B.en[k]} %.${B.tuyo > 50 ? ' Mientras tengas más de la mitad, sigues mandando.' : ''}`, 'mal', !antes); } }
      vigila(s); if (B.opa && s.t >= B.opa.t) { s.fin = true; s.finPor = 'opa'; H.aviso(s, `${nombre(B.opa.k)} se queda con tu compañía: tenía más acciones que tú.`, 'mal', true); return; }
      if (B.junta && s.t >= B.junta.t) { const g = s.historial.slice(-JUNTA).reduce((n, w) => n + w.result, 0); B.junta.t = s.t + JUNTA * SEM; if (g > 0) { B.junta.faltas = 0; H.aviso(s, `La junta de accionistas aprueba tu gestión: ${eur(g)} de beneficio en ${JUNTA} semanas.`, 'bien'); } else if (++B.junta.faltas > 1) { s.fin = true; s.finPor = 'junta'; H.aviso(s, 'La junta de accionistas te sustituye: dos trimestres seguidos con pérdidas.', 'mal', true); } else H.aviso(s, `La junta de accionistas está descontenta: has perdido ${eur(-g)} en ${JUNTA} semanas. Si el próximo trimestre también pierdes, te sustituirá. Recuperar más de la mitad de las acciones lo evita.`, 'mal', true); }
    }
    const num = o => !!o && typeof o === 'object' && Object.values(o).every(Number.isFinite), claves = (o, f) => Object.keys(o).every(f);
    const valido = B => !!B && Number.isInteger(B.tuyo) && B.tuyo >= 0 && B.tuyo <= 100 && [B.en, B.acc, B.coste, B.med, B.fus, B.renta].every(num) && claves(B.en, esRival) && claves(B.acc, existe) && claves(B.fus, existe) && Object.keys(SUELO).every(k => Number.isFinite(B.med[k])) && Object.values(B.acc).every(n => n > 0 && n <= 100) && claves(B.acc, k => Number.isFinite(B.coste[k])) && Object.values(B.en).every(n => n > 0) && B.tuyo + Object.values(B.en).reduce((a, b) => a + b, 0) <= 100 && !!B.hist && ['yo', 'chispa', 'granvia'].every(k => Array.isArray(B.hist[k]) && B.hist[k].every(Number.isFinite)) && (!B.junta || num(B.junta)) && (!B.opa || (esRival(B.opa.k) && Number.isFinite(B.opa.t)));
    return { nuevo, nombre, color, parte, manda, resultado, medio, valor, propia, precio, comprar, cobro, vender, dividendo, cobras, inversores, enRivales, ingreso, pagaras, maximo, emitir, coste, recomprar, flota, caben, costeUnion, ensayo, unir, cobra, pagan, repaso, valido, esRival, esSocia };
  }
  const E = { MULT, DIV, MANDA, TODA, NIVEL, PRIMA, MIN_TUYO, MIN_SEM, JUNTA, OPA, ESPERA, SOCIAS, RIVALES: Object.keys(SUELO), crear }; raiz.Acciones = E; if (typeof module !== 'undefined') module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);
