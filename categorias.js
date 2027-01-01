// Categorías de aeropuerto: local, nacional, internacional y gran aeropuerto. Se sube al cumplir todo lo que pide la siguiente y nunca se baja. No sabe nada de la pantalla.
(function (raiz) {
  const TRAE = .08, N = [
    { nombre: 'Aeropuerto local', lema: 'Pocos vuelos, casi todos dentro del país.' },
    { nombre: 'Aeropuerto nacional', lema: 'Ya unes varias ciudades cada semana.', premio: 60000, pide: [['vuelos', 12], ['destinos', 4], ['sat', 55]] },
    { nombre: 'Aeropuerto internacional', lema: 'Otros países te tienen en cuenta.', premio: 150000, pide: [['vuelos', 35], ['paises', 3], ['sat', 58], ['pasaporte', 1], ['asientos', 8]] },
    { nombre: 'Gran aeropuerto', lema: 'De los que salen en los mapas.', premio: 400000, pide: [['vuelos', 80], ['destinos', 14], ['sat', 62], ['separado', 1], ['pasarela', 1], ['comer', 2]] }
  ];
  function crear(D, P, H) {
    const on = s => !!s.eco && s.eco.v === 2 && s.eco.fase !== 'elige', casa = () => D.paisDe(String(D.BASE.id || '').slice(0, 3));
    const ciudades = s => [...new Set(s.apt.contratos.map(c => c.ciudad).concat(s.aviones.flatMap(a => a.plan.map(p => D.DESTINOS[p.dest].nombre))))];
    const MIDE = {
      vuelos: { t: n => `${n} vuelos por semana`, v: s => P.semanales(s.apt) + s.aviones.reduce((n, a) => n + a.plan.length, 0), como: 'Acepta rutas nuevas y más días en las que van llenas.', ir: 'rutas', boton: 'Ver rutas' },
      destinos: { t: n => `${n} destinos`, v: s => ciudades(s).length, como: 'Cuentan las ciudades a las que se vuela desde aquí.', ir: 'rutas', boton: 'Ver rutas' },
      paises: { t: n => `Vuelos a ${n} países`, v: s => new Set(ciudades(s).map(c => D.paisDe(c)).filter(p => p && p !== casa())).size, como: 'Las aerolíneas de bandera y las de bajo coste traen vuelos a otros países.', ir: 'rutas', boton: 'Ver rutas' },
      sat: { t: n => `${n} de satisfacción`, v: s => Math.round(s.sat), como: 'Menos colas, sitios donde sentarse y una terminal limpia.', obra: 'asientos', boton: 'Mejorar' },
      pasaporte: { t: () => 'Un control de pasaportes', v: s => Math.min(1, P.calc(s.apt).L('pasaporte').length), obra: 'pasaporte' },
      asientos: { t: n => `${n} bancos de asientos`, v: s => P.calc(s.apt).L('asientos').length, obra: 'asientos' },
      separado: { t: () => 'Embarque internacional separado', v: s => H.intl().estado(s).lista ? 1 : 0, como: 'Una parte del embarque detrás de pasaportes, con sus puertas.', aqui: 1 },
      pasarela: { t: () => 'Una pasarela en algún puesto', v: s => P.calc(s.apt).puestos.some(p => (p.modo || '').includes('pas')) ? 1 : 0, como: 'Se pone tocando un puesto, en el plano del aeropuerto.', obra: 'puestoG', boton: 'Ver puestos' },
      comer: { t: n => `${n} sitios donde comer`, v: s => P.calc(s.apt).L('cafeteria').length + P.calc(s.apt).L('restaurante').length, obra: 'cafeteria' }
    };
    const falta = (s, i) => N[i].pide.map(([k, n]) => { const v = MIDE[k].v(s); return { k, n, v, ok: v >= n, t: MIDE[k].t(n), como: MIDE[k].como || '', obra: MIDE[k].obra, ir: MIDE[k].ir, boton: MIDE[k].boton, aqui: MIDE[k].aqui }; });
    function cumple(s) { let i = 0; while (i < N.length - 1 && falta(s, i + 1).every(x => x.ok)) i++; return i; }
    // Las partidas que ya existían empiezan en la categoría que les toca, sin premio atrasado
    const de = s => s.eco.cat == null ? 0 : s.eco.cat.n;
    function estado(s) { const n = s.eco.cat ? de(s) : cumple(s); return { n, N: N[n], sig: n < N.length - 1 ? N[n + 1] : null, falta: n < N.length - 1 ? falta(s, n + 1) : [], trae: n * TRAE }; }
    const atrae = s => on(s) ? 1 + TRAE * de(s) : 1;
    // Cada lunes, como mucho un escalón. Devuelve el premio, que se cobra con las ayudas de la semana
    function semana(s) {
      if (!on(s)) return 0; const e = s.eco, k = s.base || 'SDR'; if (!e.cat || e.cat.b !== k) { const p = e.cat ? e.cat.p : 0, n = cumple(s); e.cat = { b: k, n, p: Math.max(p, n) }; return 0; }
      const n = e.cat.n + 1; if (n >= N.length || !falta(s, n).every(x => x.ok)) return 0; e.cat.n = n; const paga = n > e.cat.p ? N[n].premio : 0; e.cat.p = Math.max(e.cat.p, n);
      H.aviso(s, `Ya eres un ${N[n].nombre.toLowerCase()}.${paga ? ` El gobierno te premia con ${paga.toLocaleString('es-ES', { useGrouping: 'always' })} €.` : ''} Las aerolíneas te propondrán rutas más a menudo.`, 'bien', true); return paga;
    }
    const valido = e => e.cat == null || [e.cat.n, e.cat.p].every(x => Number.isInteger(x) && x >= 0 && x < N.length) && typeof e.cat.b === 'string';
    return { N, TRAE, on, estado, cumple, atrae, semana, valido };
  }
  const E = { crear, N }; if (typeof module === 'object') module.exports = E; else raiz.Categorias = E;
})(typeof window === 'object' ? window : globalThis);
