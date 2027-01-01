// Pantalla del Hub: qué pide una alianza, qué ofrece cada una, las oleadas del día y cómo hacerlas crecer.
window.HubVista = (() => {
  const M = Motor, H = M.hub; let U, ve = null, adios = false;
  const sn = (n, a, b) => `${U.num(Math.round(n))} ${Math.round(n) === 1 ? a : b}`, sem = n => `${U.eur(n)} por semana`, on = s => H.on(s) && MisRutas.on(s), pct = n => Math.round(n * 100) + ' %', lista = L => L.join(', ').replace(/, ([^,]*)$/, ' y $1');
  const arregla = (k, t) => k === 'pista' ? U.btn('necesito', 'pista', t || 'Mejorar la pista') : k === 'puesto' ? U.btn('necesito', 'puestoG', t || 'Construir un puesto') : '';
  const NO = { pista: 'A esas horas la pista ya está ocupada.', puesto: 'A esas horas no quedan puestos libres con puerta.', ciudad: 'Ahora no hay ninguna ciudad que encaje con esa oleada.' };
  // Una línea en la Semana, solo cuando hay algo que contar
  function linea(s) {
    if (!on(s)) return ''; const e = H.estado(s), ver = U.btn('ir', 'hub', 'Ver el hub', 'txt');
    if (!e) return H.ofertas(s).length ? `<p><strong>Puedes ser un hub.</strong> Hay alianzas que quieren poner aquí su base. ${ver}</p>` : '';
    return `<p class="${e.h.pts ? '' : 'gris'}"><strong>Base de ${e.A.nombre}.</strong> ${e.w && e.w.n ? `La semana pasada enlazaron ${sn(e.w.n - e.w.mal, 'viajero', 'viajeros')}.` : 'Sus primeros vuelos llegan esta semana.'} ${e.h.pts ? 'Quiere crecer: elige cómo.' : e.frena.length ? 'Algo frena su crecimiento.' : ''} ${ver}</p>`;
  }
  // Dibujo de una oleada: cada barra es un avión en su puesto, entre que llega y se va
  function ola(s, o, color) {
    const E = Aeropuerto.ESCALA, a = Math.min(...o.L.map(x => x.c.hora)) - 5, b = Math.max(...o.L.map(x => x.c.hora)) + E + 5, T = b - a, p = n => (n / T * 100).toFixed(2) + '%', j0 = Math.max(...o.L.map(x => x.c.hora)), j1 = Math.min(...o.L.map(x => x.c.hora)) + E;
    return `<article class="ola"><h4>Oleada ${o.nombre === 'mediodía' ? 'del mediodía' : `de la ${o.nombre}`} <small>de ${U.hora(a + 5)} a ${U.hora(b - 5)}</small></h4><ul>${o.L.map(({ c, cx }) => `<li><div><strong>${U.esc(c.ciudad)}</strong><small>${U.esc(c.aer)}, ${Aeropuerto.txtDias(c)}</small></div><div class="via">${j1 > j0 ? `<u style="left:${p(j0 - a)};width:${p(j1 - j0)}"></u>` : ''}<i style="left:${p(c.hora - a)};width:${p(E)};background:${color}"><span>${U.hora(c.hora)}</span><span>${U.hora(c.hora + E)}</span></i></div><small class="cx">${cx >= .5 ? `${sn(cx, 'enlaza', 'enlazan')} por vuelo` : 'Nadie enlaza'}</small></li>`).join('')}</ul></article>`;
  }
  function requisitos(s) {
    const F = H.falta(s), n = F.filter(x => !x.ok).length;
    return `<h3>${n ? 'Qué te falta' : 'Cumples todo lo que piden'}</h3><ul class="bandeja">${F.map(x => `<li class="${x.ok ? 'ok' : ''}"><div><strong>${x.t}</strong><p><span class="${x.ok ? 'bien' : ''}">${x.dice}</span></p></div>${x.ok ? '' : x.ir ? U.btn('ir', x.ir, x.boton) : U.btn('necesito', x.obra, x.boton)}</li>`).join('')}</ul>`;
  }
  function oferta(s, o) {
    const t = ve === o.id, V = o.vuelos.map(c => ({ c, cx: 0 }));
    return `<article class="ficha socio" style="border-top-color:${o.A.color}"><h3>${o.A.nombre}</h3><p class="gris">${U.esc(o.A.lider)} es su aerolínea más fuerte.${o.mia ? ' <b>Es tu alianza: también enlazaría con tus vuelos.</b>' : ''}</p><p>${o.T.lema}</p><dl class="datos"><dt>Empieza con</dt><dd>${sn(o.vuelos.length, 'vuelo', 'vuelos')}, 4 días por semana</dd><dt>Ciudades</dt><dd>${lista(o.vuelos.map(c => U.esc(c.ciudad)))}</dd><dt>Enlazarían</dt><dd>unos ${sn(o.pax, 'viajero', 'viajeros')} por semana</dd><dt>Por cada uno</dt><dd>${U.eur(o.T.paga)}</dd><dt>Cobrarías en total</dt><dd class="bien">${sem(o.sem)}</dd><dt>Para crecer pide</dt><dd>satisfacción de ${o.T.sat} y como mucho ${Math.round(o.T.tarde * 100)} de cada 100 vuelos tarde</dd></dl>${t ? `<ul class="bandeja">${V.map(({ c }) => `<li><div><strong>${U.esc(c.ciudad)}</strong><p>${U.esc(c.aer)}, ${DATOS.MODELOS[c.modelo].corto}. Llega a las ${U.hora(c.hora)} y sale a las ${U.hora(c.hora + Aeropuerto.ESCALA)}.</p></div></li>`).join('')}</ul>` : ''}<div class="acc">${U.btn('hubSi', o.id, 'Ser su base', 'pri', s.fin ? 'disabled' : '')}${U.btn('hubVer', o.id, t ? 'Ocultar horarios' : 'Ver horarios', 'txt', `aria-expanded="${t}"`)}</div></article>`;
  }
  function candidata(s) {
    const L = H.ofertas(s), ok = H.falta(s).every(x => x.ok);
    return `<h2>Hub</h2><p class="titular">Una alianza puede elegir tu aeropuerto como base.</p><p style="max-width:75ch">Sus aviones llegan casi a la vez, los viajeros cambian de avión en tu terminal y todos vuelven a salir. Es una oleada. Cobras por cada vuelo, por cada viajero que enlaza y por lo que gasta mientras espera. Es voluntario y puedes dejarlo cuando quieras.</p>${requisitos(s)}
    ${ok ? L.length ? `<h3>Elige una alianza</h3><p class="gris">Solo puedes ser base de una. No hay prisa: las ofertas siguen mientras cumplas los requisitos. Las cifras son para cuando la gente conozca los enlaces, a las diez semanas; al principio enlazan unos 70 de cada 100.</p><div class="cols">${L.map(o => oferta(s, o)).join('')}</div>` : `<p class="mal">${NO[L.no || 'ciudad']} Una oleada necesita al menos tres aviones seguidos.</p><div class="acc">${arregla(L.no)}</div>` : ''}`;
  }
  function crece(s, e) {
    if (!e.h.pts) return `<h3>Crecer</h3>${e.frena.length ? `<p>${e.A.nombre} no crecerá hasta que lo arregles. Lo que ya tienes se queda.</p><ul class="bandeja">${e.frena.map(f => `<li><div><strong>${f.t}</strong><p>${f.como}</p></div>${f.ir ? U.btn('ir', f.ir, f.boton) : U.btn('necesito', f.obra, f.boton)}</li>`).join('')}</ul>` : `<p>Con ${sn(Math.max(1, e.faltan), 'semana buena más', 'semanas buenas más')}, ${e.A.nombre} propondrá crecer. Una semana es buena si enlazan al menos 85 de cada 100 viajeros, la satisfacción llega a ${e.T.sat} y como mucho salen tarde ${Math.round(e.T.tarde * 100)} de cada 100 vuelos.</p>`}`;
    return `<h3>${e.A.nombre} quiere crecer: elige una</h3><div class="cols">${H.crecer(s).map(x => `<article class="ficha"><h4>${x.t}</h4>${x.no ? `<p class="mal">${NO[x.no]}</p><div class="acc">${arregla(x.no)}</div>` : `<p>${U.esc(x.txt)}</p><dl class="datos"><dt>Vuelos por semana</dt><dd>${x.mas} más</dd><dt>Enlazarían</dt><dd>${sn(Math.max(0, x.pax), 'viajero más', 'viajeros más')}</dd><dt>Cobrarías</dt><dd class="${x.sem >= 0 ? 'bien' : 'mal'}">${sem(Math.abs(x.sem))} ${x.sem >= 0 ? 'más' : 'menos'}</dd></dl><div class="acc">${U.btn('hubMas', x.k, 'Elegir', 'pri', s.fin ? 'disabled' : '')}</div>`}</article>`).join('')}</div>`;
  }
  function base(s, e) {
    const w = e.w, bien = w ? w.n - w.mal : 0;
    return `<h2>Base de ${e.A.nombre}</h2><p class="titular">${sn(e.vuelos, 'vuelo', 'vuelos')} por semana en ${sn(e.olas.length, 'oleada', 'oleadas')} al día.</p>${e.reciente ? `<div class="aviso-c" style="border-color:${e.A.color}"><p>Cambio hecho. Empieza mañana.</p><div class="acc">${U.btn('hubUn', '', 'Deshacer')}</div></div>` : ''}
    <dl class="datos" style="max-width:760px"><dt>Sus vuelos te pagan</dt><dd>${sem(e.ing)}</dd><dt>Los enlaces añaden</dt><dd>unos ${sem(e.eur)}, con ${sn(e.pax, 'viajero', 'viajeros')}</dd>${w && w.n ? `<dt>La semana pasada</dt><dd>enlazaron ${U.num(bien)} y ${w.mal ? `${U.num(w.mal)} perdieron su segundo vuelo` : 'nadie perdió su segundo vuelo'}</dd><dt>Cobraste por enlazar</dt><dd>${U.eur(w.eur)}</dd>` : ''}</dl>
    <h3>Un día de tu hub</h3><p class="gris">Cada barra es un avión en su puesto. La franja de fondo es el rato en que coinciden todos. En la terminal, quien cambia de avión lleva un círculo <i class="punto" style="background:${e.A.color}"></i> de este color.</p>${e.olas.map(o => ola(s, o, e.A.color)).join('')}${e.otros.length ? `<p class="gris">También enlazan con las oleadas, si coinciden las horas, otros vuelos de ${e.A.nombre}: ${lista(e.otros.slice(0, 6).map(c => `${U.esc(c.aer)} a ${U.esc(c.ciudad)}`))}.</p>` : ''}
    ${crece(s, e)}<h3>Dejar de ser su base</h3><p class="gris" style="max-width:75ch">No cuesta nada. Sus vuelos se quedan como rutas normales, pero dejas de cobrar los enlaces. Después puedes elegir otra alianza.</p><div class="acc">${U.btn('hubNo', '', adios ? `Confirmar: dejar ${e.A.nombre}` : 'Dejar de ser su base', adios ? '' : 'txt')}</div>`;
  }
  function pantalla() { const s = U.s(); if (!on(s)) return '<div class="ancho"><h2>Hub</h2><p>Esta pantalla es de las partidas que empiezan con el aeropuerto y crecen poco a poco.</p></div>'; const e = H.estado(s); if (!e) adios = false; return `<div class="ancho">${e ? base(s, e) : candidata(s)}</div>`; }
  const ACC = {
    hubVer: v => { ve = ve === v ? null : v; U.pintar(); },
    hubSi: v => { const r = H.firmar(U.s(), v); U.hecho(r, r.ok ? `Ya eres base de ${M.MUN.ALIANZAS[v].nombre}. Puedes deshacerlo aquí.` : ''); U.pintar(); },
    hubMas: v => { const r = H.elegir(U.s(), v); U.hecho(r, r.ok ? `Hecho: ${r.mas} vuelos más por semana. Puedes deshacerlo aquí.` : ''); U.pintar(); },
    hubUn: () => { U.hecho(H.deshacer(U.s()), 'Deshecho.'); U.pintar(); },
    hubNo: () => { if (!adios) { adios = true; U.pintar(); return; } adios = false; U.hecho(H.dejar(U.s()), 'Ya no eres su base. Sus vuelos siguen como rutas normales.'); U.pintar(); }
  };
  return { init: u => { U = u; }, on, linea, pantalla, ACC };
})();
