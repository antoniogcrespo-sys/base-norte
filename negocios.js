// Paneles de Aeropuerto: locales ajustables, retos y sucesos.
window.Negocios = (() => {
  const P = Aeropuerto, M = Motor; let U, piso = () => 0, abre = () => {};
  const S = () => U.s(), O = () => M.obr(), V = () => M.vid(), signo = n => (n >= 0 ? '+' : '−') + U.eur(Math.abs(Math.round(n / 10) * 10));
  const estilos = m => [{ nombre: 'Normal', para: P.TIPOS[m.tipo].para }].concat(P.ESTILOS[m.tipo]);
  const nombre = m => { const L = m.loc || {}; return P.TIPOS[m.tipo].nombre + (L.e ? ': ' + P.ESTILOS[m.tipo][L.e - 1].nombre.toLowerCase() : ''); };
  // Lo que cambia respecto a hoy, en palabras
  function cambios(m, q) { const L = m.loc || {}, R = []; if (q.e !== (L.e || 0)) R.push(`estilo «${estilos(m)[q.e].nombre}»`); if (q.p !== (L.p || 0)) R.push(`precios ${P.PRECIOS[q.p][0].toLowerCase()}`); if (q.a !== (L.a || 0)) R.push(q.a ? 'alquilarlo a una marca' : 'llevarlo tú'); if (q.o !== (L.o || 0)) R.push(q.o ? 'abrir solo en horas punta' : 'abrir todo el día'); return R.length < 2 ? R.join('') : R.slice(0, -1).join(', ') + ' y ' + R[R.length - 1]; }
  function consejo(m, c) {
    if (!c) return '<p class="gris">Tras la primera semana con viajeros verás aquí qué te conviene y cuánto ganarías.</p>'; const b = c.mejor;
    return c.vale ? `<div class="aviso-c"><p><strong>Te conviene:</strong> ${cambios(m, b.L)}. Pasarías de ${U.eur(Math.round(c.hoy.neto))} a ${U.eur(Math.round(b.neto))} por semana.${b.reforma ? ` La reforma cuesta ${U.eur(b.reforma)}.` : ''}</p>${U.btn('locmejor', m.id, `Hacerlo: ${signo(c.gana)} por semana`, 'pri')}</div>` : `<p class="bien">Está bien como está: deja unos ${U.eur(Math.round(c.hoy.neto))} por semana.</p>`;
  }
  // Ajustes de un local, dentro de su ficha
  function ficha(m) {
    if (m.listo > S().t && !m.hecho) return ''; const { btn, eur } = U, L = m.loc || {}, c = O().consejo(S(), m.id), v = q => { if (!c) return ''; const d = c.uno(q).neto - c.hoy.neto; return Math.abs(d) < 10 ? '' : ` <small class="${d > 0 ? 'bien' : 'mal'}">${signo(d)}</small>`; };
    const fila = (t, k, ops) => `<h4>${t}</h4><div class="fichas" role="group" aria-label="${t}">${ops.map(([i, n]) => btn('local', `${m.id}|${k}|${i}`, n + ((L[k] || 0) === i ? '' : v({ [k]: i })), '', `aria-pressed="${(L[k] || 0) === i}"`)).join('')}</div>`, E = estilos(m), ref = O().COSTE_ESTILO(m);
    return `${consejo(m, c)}${fila('Tipo de negocio', 'e', E.map((e, i) => [i, e.nombre]))}<p class="gris">${L.e ? E[L.e].para + ' ' : ''}Cambiar de tipo cuesta ${eur(ref)}.</p>${fila('Precios', 'p', [[-1, 'Bajos'], [0, 'Normales'], [1, 'Altos']])}${fila('Quién lo lleva', 'a', [[0, 'Tú'], [1, 'Una marca']])}<p class="gris">${L.a ? 'La marca paga un fijo y una parte de lo que vende. Tú no pagas mantenimiento.' : 'Te quedas todo lo que vende y pagas el mantenimiento.'}</p>${fila('Horario', 'o', [[0, 'Todo el día'], [1, 'Solo horas punta']])}<p class="gris">${L.o ? 'Abre de 05:00 a 11:00 y de 16:00 a 21:00.' : 'Abre siempre que haya viajeros.'}</p>${c ? '<p class="gris">Las cifras son previsiones por semana, según la gente que pasó la semana pasada.</p>' : ''}
    <h4>Color</h4><div class="fichas colores" role="group" aria-label="Color">${P.COLORES.map((n, i) => btn('local', `${m.id}|c|${i}`, `<i style="background:${Plano.COLOR[i] || '#fff'}"></i>${n}`, '', `aria-pressed="${(L.c || 0) === i}"`)).join('')}</div>`;
  }
  function tamano(m) { const T = P.TIPOS[m.tipo], w = m.tw || T.w, h = m.th || T.h, { btn } = U, b = (v, t, a, no) => btn('tamano', `${m.id}|${v}`, t, '', `aria-label="${a}" ${no ? 'disabled' : ''}`); return `<h4>Tamaño</h4><div class="turno"><span>Ancho</span>${b('-1|0', '−', 'Más estrecho', w <= T.w)}<b>${w}</b>${b('1|0', '+', 'Más ancho', w >= 2 * T.w)}</div><div class="turno"><span>Fondo</span>${b('0|-1', '−', 'Menos fondo', h <= T.h)}<b>${h}</b>${b('0|1', '+', 'Más fondo', h >= 2 * T.h)}</div><p class="gris">Cada casilla de más cuesta ${U.eur(Math.round(T.coste / (T.w * T.h)))} y cabe más gente.</p>`; }
  function panel() {
    const s = S(), A = s.apt, L = A.objs.filter(P.ajustable), { btn, eur } = U; if (!L.length) return `<h3>Tus locales</h3><p>Aún no tienes ninguno. Una cafetería cerca de las puertas suele ser el mejor comienzo.</p>${btn('grupo', 'negocio', 'Elegir un local', 'pri')}`;
    const Q = L.map(m => ({ m, c: O().consejo(s, m.id) })), W = Q.filter(q => q.c && q.c.vale), g = W.reduce((n, q) => n + q.c.gana, 0), r = W.reduce((n, q) => n + q.c.mejor.reforma, 0), neg = Math.round(P.negocios(A) * 100);
    return `<h3>Tus locales</h3><p class="gris">Viajan por trabajo ${neg} de cada 100 personas. A ellas les va lo tranquilo y caro; a quien va de vacaciones, lo rápido y barato.</p>${W.length ? `<div class="aviso-c"><p><strong>${W.length === 1 ? 'Un local puede' : `${W.length} locales pueden`} dar más.</strong> Con lo recomendado ganarías unos ${eur(Math.round(g / 10) * 10)} más por semana.${r ? ` Las reformas cuestan ${eur(r)}.` : ''}</p>${btn('locmejor', 'todos', r ? `Ajustarlos por ${eur(r)}` : 'Ajustarlos', 'pri', s.caja < r ? 'disabled' : '')}</div>` : ''}
    ${Q.map(({ m, c }) => `<article class="ficha"><h3>${nombre(m)}</h3><p class="gris">${(m.n || 0) < 0 ? 'Sótano' : 'Planta ' + (m.n || 0)}. ${m.loc && m.loc.a ? 'Alquilado a una marca.' : 'Lo llevas tú.'}${m.antes != null ? ` La semana pasada ${m.loc && m.loc.a ? 'te pagó' : 'vendió'} ${eur(m.antes)}.` : ''}</p>${c ? `<p>Deja unos ${eur(Math.round(c.hoy.neto))} por semana.${c.vale ? ` <span class="bien">Puede dar ${signo(c.gana)}.</span>` : ''}</p>` : ''}<div class="acc">${btn('verobj', m.id, 'Ajustar')}</div></article>`).join('')}`;
  }
  // ---------- Sucesos ----------
  function suceso(q) {
    const { btn, eur, esc } = U; return `<article class="ficha suceso"><h3>${q.titulo}</h3><p>${esc(q.texto)}</p>${q.elegida ? `<p><strong>Has decidido:</strong> ${q.elegida.titulo}. ${q.elegida.detalle}</p>` : `<div class="salidas">${q.opciones.map(o => `<button data-a="suceso" data-v="${q.id}|${o.id}" ${o.puede ? '' : 'disabled'}><strong>${o.titulo}</strong><span class="coste ${o.coste < 0 ? 'bien' : ''}">${o.coste > 0 ? eur(o.coste) : o.coste < 0 ? 'Cobras ' + eur(-o.coste) : 'Gratis'}</span><span class="det">${o.detalle}${o.mejor ? ' <b class="bien">Recomendada.</b>' : ''}${o.puede ? '' : ' No tienes dinero suficiente.'}</span></button>`).join('')}</div><p class="gris">Si no decides antes d${q.cuando.startsWith('el ') ? '' : 'e '}${q.cuando}, se hará «${q.opciones[q.opciones.length - 1].titulo.toLowerCase()}».</p>`}${q.e.o || q.e.x != null ? `<div class="acc">${btn('versuceso', q.id, 'Ver en el plano', 'txt')}</div>` : ''}</article>`;
  }
  const todos = s => (s.apt.vt ? s.apt.vt.ev : []).map(e => V().suceso(s, e)).sort((a, b) => !!a.dec - !!b.dec || a.e.desde - b.e.desde);
  function retos() {
    const s = S(), { btn, eur, esc } = U, R = V().retos(s), sem = n => n === 1 ? '1 semana' : n + ' semanas';
    const reto = (r, mio) => `<article class="ficha"><h3>${r.titulo}</h3><p>${esc(r.texto)}</p>${mio ? `<ul class="metas">${r.mira.map(([t, ok]) => `<li class="${ok ? 'bien' : ''}">${ok ? '✓' : '○'} ${esc(t)}</li>`).join('')}</ul><p class="gris">${r.segs > 1 ? `Llevas ${r.van} de ${r.segs} semanas seguidas. ` : ''}${r.quedan === 1 ? 'Queda' : 'Quedan'} ${sem(r.quedan)}.</p>` : `<p class="gris">Tienes ${sem(r.sem)}.</p>`}<p><strong>Premio: ${eur(r.premio)}</strong></p><div class="acc">${mio ? `${btn(r.a, r.v || '', r.t)}${btn('retodejar', r.id, U.confirma() === 'retodejar-' + r.id ? 'Confirmar' : 'Dejarlo', 'txt')}` : btn('reto', r.id, 'Aceptar', 'pri')}</div></article>`;
    return `<h3>Tus retos</h3>${R.activos.length ? `<div class="cols">${R.activos.map(r => reto(r, 1)).join('')}</div>` : '<p class="gris">No llevas ninguno. Son opcionales: si no los cumples, no pierdes nada.</p>'}
    ${R.ofr.length ? `<h3>Puedes aceptar</h3><div class="cols">${R.ofr.map(r => reto(r)).join('')}</div>` : ''}<div class="acc">${btn('retootros', '', R.ofr.length ? 'Pedir otros retos' : 'Buscar retos')}</div>
    ${R.hechos.length ? `<h3>Últimas noticias</h3>${R.hechos.map(h => `<p><strong class="${h.bien ? 'bien' : ''}">${h.titulo}.</strong> ${h.texto}</p>`).join('')}` : ''}`;
  }
  // Lo que pasa esta semana en la terminal: se decide en Semana, y también junto al plano
  const sucesos = () => { const L = todos(S()); return L.length ? `<h3>Qué pasa esta semana</h3>${L.map(suceso).join('')}` : ''; };
  const aviso = s => { const L = V().pendientes(s); return L.length ? `<div class="aviso-c"><p><strong>${L.length === 1 ? L[0].titulo + '.' : `Hay ${L.length} sucesos por decidir.`}</strong></p>${U.btn('vida', '', 'Decidir')}</div>` : ''; };
  const ACC = {
    vida: () => U.ir(S().ron ? 'semana' : 'operacion'), locales: () => abre('locales'), colas: () => abre('colas'),
    local: v => { const [id, k, i] = v.split('|'), r = O().ajustar(S(), +id, { [k]: +i }); U.hecho(r, r.ok && r.coste ? `Reforma hecha por ${U.eur(r.coste)}.` : ''); },
    locmejor: v => { const s = S(), ids = v === 'todos' ? s.apt.objs.filter(P.ajustable).map(m => m.id) : [+v]; let n = 0, r = { ok: true }, g = 0; const L = ids.map(id => [id, O().consejo(s, id)]).filter(q => q[1] && q[1].vale); for (const [id, c] of L) { r = O().ajustar(s, id, c.mejor.L); if (!r.ok) break; n++; g += c.gana; } U.hecho(n ? { ok: true } : r, `${n === 1 ? 'Local ajustado' : `${n} locales ajustados`}. Se nota desde ahora: unos ${U.eur(Math.round(g / 10) * 10)} más por semana.`); },
    tamano: v => { const [id, a, b] = v.split('|').map(Number); U.hecho(O().agrandar(S(), id, a, b), ''); },
    cambiapuesto: v => { const [id, t] = v.split('|'), r = O().cambiarPuesto(S(), +id, t); U.hecho(r, r.ok ? 'Puesto reformado.' : ''); },
    suceso: v => { const [id, o] = v.split('|'), r = V().decidir(S(), +id, o); U.hecho(r, r.res); }, reto: v => U.hecho(V().aceptar(S(), +v), 'Reto aceptado. Cuenta desde esta semana.'), retodejar: v => U.dosPasos('retodejar-' + v, () => U.hecho(V().dejar(S(), +v), 'Reto dejado.')), retootros: () => U.hecho(V().otros(S()), 'Aquí tienes otros.'),
    versuceso: v => { const s = S(), e = s.apt.vt.ev.find(q => q.id === +v); if (!e) return; if (e.o) ACCver(e.o); else { abre('operacion', 0); Plano.mirar(e.x - 7, e.y - 6, 15, 13); } }
  };
  const ACCver = id => { const m = P.calc(S().apt).ids.get(id); if (!m) return; abre('operacion', m.n || 0); Plano.ver(id); };
  return { init: (u, f) => { U = u; abre = f; }, ficha, tamano, panel, retos, sucesos, aviso, ACC, nombre };
})();
