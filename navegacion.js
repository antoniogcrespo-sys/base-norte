// El menú: seis áreas, cada una responde a una pregunta. Cada hoja está en un solo sitio; otras pantallas solo la resumen y enlazan.
// Las hojas de Aeropuerto son apartados del plano; las demás, pantallas.
window.Navegacion = (() => {
  // s: secciones del área. Una sección con varias hojas las enseña en una segunda fila
  const AREAS = [
    { k: 'Semana', i: 'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4', s: [['semana']] },
    { k: 'Aeropuerto', i: 'M2 19h20M6 19V9h12v10M4 9l8-6 8 6M10 19v-5h4v5', s: [['operacion'], ['vuelos'], ['construir', 'terreno'], ['colas', 'personal', 'maletas', 'comodidad', 'locales']] },
    { k: 'Aerolíneas', i: 'M4 4h10l6 6v10H4zM14 4v6h6M8 13h8M8 17h5', s: [['contratos'], ['rutas'], ['alquileres'], ['slots']] },
    { k: 'Mi aerolínea', i: 'M12 2l2 7 8 5-8-1v5l3 3-5-1-5 1 3-3v-5l-8 1 8-5z', s: [['mapa'], ['horarios'], ['cambios'], ['flota', 'abordo'], ['conexiones', 'alianzas'], ['rivales']] },
    { k: 'Progreso', i: 'M5 21V4h13l-3 4 3 4H5', s: [['objetivos'], ['investigacion'], ['categoria', 'hub'], ['venta']] },
    { k: 'Dinero', i: 'M3 20h18M5 16v-5h3v5M11 16V4h3v12M17 16V8h3v8', s: [['compania'], ['estadisticas'], ['credito', 'acciones']] }
  ];
  const NOMBRES = { semana: 'Esta semana', operacion: 'Ver', construir: 'Construir', terreno: 'Pista y terreno', colas: 'Colas', personal: 'Personal', maletas: 'Maletas', comodidad: 'Comodidad', locales: 'Locales', contratos: 'Contratos', rutas: 'Rutas', alquileres: 'Alquileres', slots: 'Horas de pista', vuelos: 'Mapa y vuelos', mapa: 'Mapa', horarios: 'Horarios', cambios: 'Cambios', flota: 'Flota', abordo: 'A bordo', conexiones: 'Conexiones', alianzas: 'Alianzas', rivales: 'Rivales', objetivos: 'Objetivos', investigacion: 'Investigación', categoria: 'Categoría', hub: 'Hub', venta: 'En venta', compania: 'Cuentas', estadisticas: 'Estadísticas', credito: 'Crédito', acciones: 'Acciones' };
  // Nombre de la sección cuando junta varias hojas, y de la primera hoja dentro de ella
  const JUNTAS = { construir: ['Construir', 'Objetos y zonas'], colas: ['Gestionar', 'Colas'], flota: ['Flota', 'Aviones'], conexiones: ['Conexiones y alianzas', 'Conexiones'], categoria: ['Categoría y hub', 'Categoría'], credito: ['Crédito y acciones', 'Crédito'] };
  // Otras palabras con las que se busca cada sitio, incluidos los nombres que tenía antes
  const TAMBIEN = { semana: 'informe propuestas sucesos crisis avisos jugar', operacion: 'terminal operación pasajeros viajeros plano', construir: 'obras edificio modernizar mover vender reforma integral vender todo empezar de cero solar vacío cerrar', terreno: 'parcelas cabeceras satélite rodaje segunda pista camiones carreteras', colas: 'gestionar filas esperas', personal: 'gestionar plantilla sueldos turnos', maletas: 'gestionar equipaje', comodidad: 'gestionar asientos ánimo', locales: 'gestionar tiendas negocios cafetería', contratos: 'aerolíneas ofertas propuestas subvenciones confianza', rutas: 'ocupación destinos aerolíneas', alquileres: 'alquilar por partes mostradores oficinas sala vip', slots: 'uso de la pista slots franjas atascos', vuelos: 'vuelos de hoy salidas llegadas panel mapa de rutas destinos del aeropuerto', mapa: 'red rutas propias destinos precios', horarios: 'red programación', cambios: 'mesa aplicar', flota: 'aviones alquilar comprar', abordo: 'cabinas servicio tripulación colores', conexiones: 'red enlaces escalas', alianzas: 'socios código compartido pactos', rivales: 'competencia chispa granvía', objetivos: 'licencia retos misiones diario tamaño etapa', investigacion: 'laboratorio proyectos', categoria: 'internacional zona internacional', hub: 'base oleadas alianza', venta: 'comprar otro aeropuerto', compania: 'compañía resultado ingresos gastos', estadisticas: 'gráficos datos evolución', credito: 'préstamo deuda cajas pasar dinero', acciones: 'bolsa inversores absorber' };
  const PLANO = ['operacion', 'construir', 'terreno', 'colas', 'personal', 'maletas', 'comodidad', 'locales'], AIRE = ['horarios', 'cambios', 'flota', 'abordo', 'conexiones', 'alianzas', 'acciones', 'rivales'];
  const area = document.getElementById('areas'), nav = document.getElementById('nav'), sub2 = document.getElementById('sub2'), sitio = new Map(), recuerda = {};
  for (const A of AREAS) for (const H of A.s) for (const h of H) sitio.set(h, { A, H });
  const viejo = { aeropuerto: 'operacion' }, limpia = k => viejo[k] || k;
  let fav = new Set(), situa = '';
  try { fav = new Set(JSON.parse(localStorage.getItem('bn-favoritos') || '[]').map(limpia)); } catch { }
  const b = (a, v, t, x = '') => `<button data-a="${a}" data-v="${v}" ${x}>${t}</button>`;
  area.innerHTML = AREAS.map(A => b('area', A.k, `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${A.i}"/></svg><span>${A.k}</span>`)).join('') + '<button data-a="buscarBN" class="buscarBN">Buscar y favoritos &nbsp; /</button><button data-a="audioBN" id="audioBN">Sonido</button>';
  nav.innerHTML = AREAS.flatMap(A => A.s.map(H => b('secc', H[0], ''))).join('');
  sub2.innerHTML = AREAS.flatMap(A => A.s.filter(H => H.length > 1).flatMap(H => H.map(h => b('ir', h, '')))).join('');

  const sinAire = s => Gestion.tierra(s);
  // Lo que se enseña en el menú. Lo demás sigue existiendo y se puede buscar
  const ve = (k, s) => k === 'semana' ? !!s.ron : ['rutas', 'categoria', 'hub'].includes(k) ? MisRutas.on(s) : k === 'alquileres' ? Gestion.on(s) && !Gestion.elige(s) : AIRE.includes(k) ? !sinAire(s) : true;
  const nombre = (k, s) => k === 'slots' && Motor.ops.slots(s) ? 'Slots' : k === 'mapa' && sinAire(s) ? s.eco.lic ? 'Crear tu aerolínea' : 'Tu licencia' : NOMBRES[k];
  const hojas = (H, s) => H.filter(h => ve(h, s)), seccion = (H, s) => { const L = hojas(H, s); return L.length > 1 || H[0] === 'colas' ? JUNTAS[H[0]][0] : nombre(L[0] || H[0], s); };
  const cuantas = (k, s) => k === 'contratos' && s.apt.ofertas.length ? ` (${s.apt.ofertas.length})` : '';
  const pon = (e, t) => { if (e.textContent !== t) e.textContent = t; }, hoja = (v, pest) => v === 'aeropuerto' ? pest : v;
  function pintar(v, s, pest) {
    let k = hoja(v, pest), { A, H } = sitio.get(k); if (AIRE.includes(k) && !ve(k, s) && A.k === 'Mi aerolínea') { k = 'mapa'; H = sitio.get(k).H; }
    recuerda[A.k] = k; recuerda[H[0]] = k;
    for (const e of area.querySelectorAll('[data-a=area]')) { const q = AREAS.find(x => x.k === e.dataset.v); e.setAttribute('aria-pressed', q === A); e.hidden = !q.s.some(L => hojas(L, s).length); }
    area.classList.toggle('vuela', !s.eco); // con el primer avión, tu aerolínea va antes
    let n = 0; for (const e of nav.children) { const q = sitio.get(e.dataset.v), si = q.A === A && hojas(q.H, s).length > 0; e.hidden = !si; if (!si) { e.removeAttribute('aria-current'); continue; } n++; pon(e, seccion(q.H, s) + cuantas(e.dataset.v, s)); q.H === H ? e.setAttribute('aria-current', 'page') : e.removeAttribute('aria-current'); }
    nav.classList.toggle('sola', n < 2); const L = hojas(H, s); sub2.hidden = L.length < 2;
    for (const e of sub2.children) { const q = e.dataset.v; e.hidden = L.length < 2 || !L.includes(q); if (e.hidden) { e.removeAttribute('aria-pressed'); continue; } pon(e, q === H[0] && JUNTAS[q] ? JUNTAS[q][1] : nombre(q, s)); e.setAttribute('aria-pressed', q === k); }
    if (situa !== k) { situa = k; for (const [f, e] of [[nav, nav.querySelector('[aria-current]')], [sub2, sub2.querySelector('[aria-pressed=true]')]]) if (e && !f.hidden) f.scrollLeft = e.offsetLeft - f.offsetLeft - (f.clientWidth - e.offsetWidth) / 2; }
    const F = [...fav].filter(q => NOMBRES[q] && sitio.get(q).A !== A && ve(q, s)), h = b('buscarBN', '', '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6"/><path d="M15 15l6 6"/></svg>', 'class="lupaBN" aria-label="Buscar"') + `<button data-a="fijarBN" data-v="${k}" aria-label="Fijar ${nombre(k, s)} en favoritos" aria-pressed="${fav.has(k)}">${fav.has(k) ? '★' : '☆'}</button>` + F.map(q => b('ir', q, nombre(q, s))).join(''), p = document.getElementById('prefBN');
    if (p.dataset.h !== h) { p.innerHTML = h; p.dataset.h = h; }
  }
  // A dónde lleva pulsar un área o una sección: a lo último que se miró allí
  const primera = (L, s) => L.find(k => ve(k, s)) || L[0];
  function ir(g, s) { const A = AREAS.find(q => q.k === g), r = recuerda[g]; return r && ve(r, s) ? r : primera(A.s.flat(), s); }
  function secc(k, s) { const r = recuerda[k]; return r && ve(r, s) ? r : primera(sitio.get(k).H, s); }
  const donde = (k, s) => { const { A, H } = sitio.get(k); return A.k + (H.length > 1 ? ' · ' + JUNTAS[H[0]][0] : ''); };
  function toggle(k) {
    k = limpia(k); if (fav.has(k)) fav.delete(k); else fav.add(k);
    try { localStorage.setItem('bn-favoritos', JSON.stringify([...fav])); } catch { }
  }
  const norm = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  // Primero lo que se llama así; después, lo que se llamaba o trata de eso
  function encuentra(t, s, solo) {
    const q = norm(t.trim()), empieza = x => (' ' + norm(x).replace(/[«»·]/g, ' ')).includes(' ' + q), L = []; if (!solo) for (const k of sitio.keys()) { if (k === 'semana' && !s.ron || ['rutas', 'categoria', 'hub'].includes(k) && !MisRutas.on(s) || k === 'alquileres' && !Gestion.on(s)) continue; const n = nombre(k, s), p = empieza(n) ? 3 : empieza(NOMBRES[k] + ' ' + TAMBIEN[k] + ' ' + donde(k, s)) ? 2 : norm(n).includes(q) ? 1 : 0; if (p) L.push({ k, n, p, d: donde(k, s) + (ve(k, s) || k === 'rivales' ? '' : ' · necesita aerolínea propia') }); }
    if (empieza('zona internacional embarque internacional frontera')) L.push({ k: '+intl', n: 'Zona internacional', p: 3.5, d: 'Construir · Zona internacional' });
    for (const [k, T] of Object.entries(Aeropuerto.TIPOS)) if (T.grupo !== 'oculto' && (!T.si || DATOS.BASE[T.si]) && norm(T.nombre).includes(q)) L.push({ k: '+' + k, n: T.nombre, p: empieza(T.nombre) ? 1.5 : .5, d: 'Construir · ' + Secciones.nombre(Secciones.de(k)) });
    return L.sort((a, c) => fav.has(c.k) - fav.has(a.k) || (q ? c.p - a.p : 0));
  }
  function buscar(U, solo = false) {
    U.dialogo('<h2>' + (solo ? 'Construir' : 'Buscar y fijar favoritos') + '</h2><input id="busBN" type="search" placeholder="Ej. seguridad, pista, horarios…" aria-label="Buscar"><div id="resultBN"></div><form method="dialog"><button>Cerrar</button></form>');
    const input = document.getElementById('busBN'), lista = document.getElementById('resultBN');
    function mostrar() { lista.innerHTML = encuentra(input.value, U.s(), solo).map(q => `<div><button data-bnf="${q.k}" aria-label="Favorito ${q.n}" aria-pressed="${fav.has(q.k)}">${fav.has(q.k) ? '★' : '☆'}</button><button data-bngo="${q.k}">${q.n} <small>${q.d}</small></button></div>`).join('') || '<p>Sin coincidencias.</p>'; }
    input.oninput = mostrar; input.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); lista.querySelector('[data-bngo]')?.click(); } };
    lista.onclick = e => {
      const q = e.target.closest('button'); if (!q) return;
      if (q.dataset.bnf) { toggle(q.dataset.bnf); mostrar(); U.pintar(); return; }
      const k = q.dataset.bngo; document.getElementById('dlg').close(); if (k[0] !== '+') return U.ir(k);
      if (k === '+intl') { return Escalon.ACC.interVer(); } const tipo = k.slice(1), T = Aeropuerto.TIPOS[tipo]; if (T.lab && !Aeropuerto.mej(U.s().apt)[T.lab]) return Taller.ACC.porlab(tipo);
      U.ir('construir'); Taller.construye(tipo); U.pintar(); document.getElementById('paero').scrollTop = 0;
    };
    mostrar(); input.focus();
  }
  document.addEventListener('keydown', e => {
    if (e.target.dataset.a !== 'celda' || !e.key.startsWith('Arrow')) return;
    const [d, i] = e.target.dataset.v.split('-').map(Number), a = d + (e.key === 'ArrowDown') - (e.key === 'ArrowUp'), c = i + (e.key === 'ArrowRight') - (e.key === 'ArrowLeft');
    e.preventDefault(); const n = document.querySelector('[data-a=celda][data-v="' + a + '-' + c + '"]');
    if (n) { n.click(); document.querySelector('[data-a=celda][aria-pressed=true]')?.focus(); }
  });
  return { pintar, ir, secc, buscar, encuentra, toggle, plano: k => PLANO.includes(k), hoja, hojas: () => [...sitio.keys()], nombre, donde };
})();
