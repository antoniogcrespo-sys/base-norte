// Observar un aeropuerto: se monta aparte, con su día de vuelos, y nunca se guarda. No sabe nada de la pantalla.
(function (raiz) {
  const DIA = 1440, M = raiz.Motor || require('./motor.js'), P = raiz.Aeropuerto || require('./aeropuerto.js'), D = raiz.DATOS || require('./datos.js'), F = raiz.Famosos || require('./famosos.js'), copia = x => JSON.parse(JSON.stringify(x));
  F.instala(D); const ficha = c => F.LISTA[c] || D.VENTA[c], famoso = c => !!F.LISTA[c], id = c => `${c}-${ficha(c).tam}${famoso(c) ? 'f' : 'v'}`;
  const lista = () => Object.keys(F.LISTA).concat(Object.keys(D.VENTA).sort((a, b) => D.VENTA[b].orden - D.VENTA[a].orden)).map(c => { const V = ficha(c); return { cod: c, famoso: famoso(c), nombre: V.base().nombre, real: V.real, lema: V.lema, pais: V.pais || V.real.split(', ').pop(), puestos: V.obra.filter(o => o[0].startsWith('puesto')).length, puertas: V.obra.filter(o => o[0] === 'puerta').length, controles: V.obra.filter(o => o[0] === 'control').length, vuelos: vuelos(c, {}).length }; });
  const ciudad = c => { const a = D.LIBRE.lugar(c); return a ? a.nombre : c; };
  // ---------- Cambios que se pueden probar ----------
  const quita = (A, L) => { const x = new Set(L); A.objs = A.objs.filter(m => !x.has(m.id)); A.rev++; }, tipo = (A, ...T) => A.objs.filter(m => T.includes(m.tipo));
  const CAMBIOS = {
    mitad: { t: 'Cerrar la mitad de los controles', d: 'Queda abierto uno de cada dos.', si: A => tipo(A, 'control').length > 1, pon: A => quita(A, tipo(A, 'control').filter((m, i) => i % 2).map(m => m.id)) },
    pista: { t: 'Cerrar una pista', d: 'Todo despega y aterriza por la misma.', si: A => !!A.p2, pon: A => { delete A.p2; delete A.pista2; A.rev++; } },
    vuelos: { t: 'Un 50 % más de vuelos', d: 'Los mismos edificios, con más aviones a las mismas horas.', vuelos: 1.5 },
    tormenta: { t: 'Todos los vuelos a la vez', d: 'Los vuelos del día se juntan en dos oleadas.', olas: 1 },
    incomodo: { t: 'Quitar asientos, plantas y arte', d: 'Se queda solo lo imprescindible.', si: A => tipo(A, 'asientos', 'planta').length > 0, pon: A => quita(A, tipo(A, 'asientos', 'mesas', 'planta', 'escultura', 'patio', 'calma', 'infantil').map(m => m.id)) },
    sintiendas: { t: 'Quitar las tiendas y la comida', d: 'Ni tiendas, ni cafeterías, ni restaurantes.', si: A => tipo(A, 'tienda', 'cafeteria', 'restaurante', 'libre', 'maquina').length > 0, pon: A => quita(A, tipo(A, 'tienda', 'libre', 'prensa', 'farmacia', 'cafeteria', 'restaurante', 'maquina', 'sala', 'capsulas').map(m => m.id)) },
    mostradores: { t: 'Cerrar la mitad de los mostradores', d: 'Menos sitios para entregar la maleta.', si: A => tipo(A, 'facturacion').length > 1, pon: A => quita(A, tipo(A, 'facturacion').filter((m, i) => i % 2).map(m => m.id)) },
    tren: { t: 'Parar el tren', d: 'Al otro edificio se va en autobús.', si: A => A.objs.some(m => m.con === 'tren'), pon: A => { for (const m of A.objs) if (m.con === 'tren') m.con = 'bus'; A.rev++; } }
  };
  function vuelos(c, q) {
    let L = ficha(c).vuelos.map(v => v.slice()); if (q.vuelos) { const n = L.length, mas = Math.round(n * .5); for (let i = 0; i < mas; i++) { const v = L[Math.floor(i * n / mas)].slice(); v[3] = Math.min(1410, v[3] + 9); L.push(v); } }
    if (q.olas) L = L.sort((a, b) => a[3] - b[3]).map((v, i, T) => { const k = i < T.length / 2 ? 0 : 1, j = k ? i - Math.ceil(T.length / 2) : i; return [v[0], v[1], v[2], (k ? 1020 : 480) + Math.round(j * 150 / Math.ceil(T.length / 2)), v[4]]; }); return L;
  }
  // Monta el aeropuerto un lunes a medianoche, con la plantilla y los vuelos de un día normal
  function crear(c, cambios = [], semilla = 41) {
    const V = ficha(c), Q = {}; for (const k of cambios) if (CAMBIOS[k]) for (const z of ['vuelos', 'olas']) if (CAMBIOS[k][z]) Q[z] = CAMBIOS[k][z];
    const s = M.nueva('Observador', semilla, id(c), DIA), A = s.apt = M.ven.plano(V); s.observa = c; s.mundo.prox = 1e12; s.mundo.crisis = null; s.caja = 1e9; s.aviones = []; s.apt.ofertas = []; s.sat = V.sat; s.rep = V.rep; A.limpio = 92; if (V.noche) A.noche = 1; if (V.p2) { A.p2 = 1; A.pista2 = 0; }
    if (V.famoso) { const n = V.mozos || Math.ceil(vuelos(c, {}).length / 2); M.mal().ahora(s); A.mal.moz = [n, n]; A.mal.car = n; }
    if (V.famoso) for (const m of A.objs) if (/^puesto/.test(m.tipo)) m.pas = 1; for (const k of cambios) if (CAMBIOS[k] && CAMBIOS[k].pon) CAMBIOS[k].pon(A);
    for (const [aer, d, modelo, hora] of vuelos(c, Q)) { const T = P.TARIFA[modelo]; A.contratos.push({ id: A.nid++, aer, ciudad: ciudad(d), modelo, hora: Math.max(72, hora), tarifa: T[0], porPax: T[1], semanas: 99, desde: 0, vuelos: 0, tarde: 0, gana: 0, oc: V.famoso ? .84 : undefined }); }
    M.situar(s); return s;
  }
  const avanza = (s, n) => { s.mundo.crisis = null; M.avanzar(s, n); };
  // Un día entero, resumido. Se llama a trozos para que la pantalla no se pare
  function* medir(c, cambios, semilla) {
    const s = crear(c, cambios, semilla), hora = Array(24).fill(0); let cola = 0, horaCola = 0, dentro = 0, perdidos = 0;
    for (let t = 0; t < DIA; t += 10) {
      avanza(s, 10); const A = s.apt; let n = 0; const K = new Map(), d = P.calc(A); for (const p of A.gente) { if (p.e === 'fut') continue; n++; if (p.e === 'col') { const m = d.ids.get(p.o); if (m && m.tipo === 'control') K.set(1, (K.get(1) || 0) + 1); } if (p.e === 'per') perdidos++; } const q = K.get(1) || 0; if (q > cola) { cola = q; horaCola = s.t; } dentro = Math.max(dentro, n); hora[Math.min(23, Math.floor(t / 60))] = Math.max(hora[Math.min(23, Math.floor(t / 60))], n);
      if (t % 60 === 50) yield (t + 10) / DIA;
    }
    for (let k = 0; k < 18 && s.apt.visitas.length; k++) { const t0 = s.t; avanza(s, Math.min(10, 7 * DIA)); if (s.t === t0) break; }
    const w = s.semana, k = w.colas.control, fa = w.colas.facturacion, e = w.est, pax = e.sal + e.lle; return { vuelos: w.visitas, desvios: w.desvios, tarde: w.visTarde, punt: w.visitas ? 1 - w.visTarde / w.visitas : 0, pax, embarcan: e.sal, noEmb: w.noEmb, espera: k[0] ? k[1] / k[0] : 0, factura: fa[0] ? fa[1] / fa[0] : 0, cola, horaCola: horaCola % DIA, dentro, sat: w.satN ? w.satS / w.satN : 0, gasto: w.com, porPax: w.com / Math.max(1, e.sal), hora, perdidos, aire: e.espH.reduce((a, b) => a + b, 0) };
  }
  const mideYa = (...q) => { const g = medir(...q); for (;;) { const r = g.next(); if (r.done) return r.value; } };
  // Qué ha cambiado, contado con palabras
  function lectura(a, b) {
    const L = [], pct = x => Math.round(100 * x), min = x => x.toFixed(x < 9.95 ? 1 : 0).replace('.', ','), N = n => Math.round(n).toLocaleString('es-ES', { useGrouping: 'always' }), va = (x, y, k) => Math.abs(y - x) >= k;
    if (va(a.espera, b.espera, .5)) L.push([b.espera < a.espera, `En el control se esperan ${min(b.espera)} minutos en vez de ${min(a.espera)}.`]);
    if (va(a.factura, b.factura, .5)) L.push([b.factura < a.factura, `En los mostradores se esperan ${min(b.factura)} minutos en vez de ${min(a.factura)}.`]);
    { const x = a.aire / Math.max(1, a.vuelos), y = b.aire / Math.max(1, b.vuelos); if (va(x, y, .5)) L.push([y < x, `Cada avión espera ${min(y)} minutos a que la pista quede libre, en vez de ${min(x)}.`]); }
    if (va(a.punt, b.punt, .03)) L.push([b.punt > a.punt, `Salen a su hora ${pct(b.punt)} de cada 100 vuelos; antes eran ${pct(a.punt)}.`]);
    if (b.desvios > a.desvios) L.push([false, `${b.desvios} ${b.desvios === 1 ? 'avión no encuentra' : 'aviones no encuentran'} sitio y se ${b.desvios === 1 ? 'va' : 'van'} a otro aeropuerto.`]);
    if (va(a.noEmb, b.noEmb, 15)) L.push([b.noEmb < a.noEmb, `${N(b.noEmb)} viajeros pierden su avión; antes eran ${N(a.noEmb)}.`]);
    if (va(a.sat, b.sat, 1.5)) L.push([b.sat > a.sat, `La satisfacción pasa de ${Math.round(a.sat)} a ${Math.round(b.sat)} sobre 100.`]);
    if (va(a.porPax, b.porPax, .15)) L.push([b.porPax > a.porPax, `Cada viajero gasta ${b.porPax.toFixed(2).replace('.', ',')} € en vez de ${a.porPax.toFixed(2).replace('.', ',')} €.`]);
    if (va(a.pax, b.pax, a.pax * .03)) L.push([b.pax > a.pax, `Pasan ${N(b.pax)} viajeros en vez de ${N(a.pax)}.`]); return L.map(([bien, texto]) => ({ bien, texto }));
  }
  // Los doce que se venden no traen visita escrita: se monta con sus problemas y lo que hacen bien
  function paradas(c) {
    const V = ficha(c); if (V.paradas) return V.paradas; const o = (...T) => { const L = V.obra.filter(q => T.includes(q[0])); return L.length ? [L.reduce((n, q) => n + q[1], 0) / L.length + 1, L.reduce((n, q) => n + q[2], 0) / L.length + 1, 40] : [38, 30, 70]; }, donde = t => /control|seguridad|cola/i.test(t) ? o('control') : /comer|aseo|cafeter|tienda|gasta/i.test(t) ? o('cafeteria', 'tienda', 'aseos') : /puesto|rodaje|plataforma/i.test(t) ? o('puestoG', 'puesto', 'puestoX') : /pista|ruido|vecino|nieve|viento/i.test(t) ? [38, 8, 84] : /factur|mostrador/i.test(t) ? o('facturacion') : /tren|autob|satélite|brazo|terminal/i.test(t) ? o('puerta') : [38, 30, 80];
    return [[V.base().nombre, V.lema, [38, 32, 90]], ...V.problemas.map(([t, x]) => [t, x, donde(t + ' ' + x)]), ['Lo que hace bien', V.bien.join('. ') + '.', [38, 30, 90]]];
  }
  const sirven = c => { const A = M.ven.plano(ficha(c)); if (ficha(c).p2) A.p2 = 1; return Object.keys(CAMBIOS).filter(k => !CAMBIOS[k].si || CAMBIOS[k].si(A)); };
  const E = { lista, ficha, famoso, id, crear, avanza, medir, mideYa, lectura, paradas, CAMBIOS, sirven, copia }; raiz.Observar = E; if (typeof module !== 'undefined') module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);
