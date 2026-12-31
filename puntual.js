// Pantalla de puntualidad: dónde nacen los retrasos y qué hacer, con un botón para cada remedio.
window.Puntual = (function () {
  const M = Motor, D = DATOS, DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'], CAUSA = { averia: 'Averías e imprevistos', embarque: 'Gente en las colas', pista: 'Esperas por la pista' }; let U, todo = 0;
  const pct = n => Math.round(n * 100) + ' %', veces = n => n === 1 ? 'una vez' : `${U.num(n)} veces`;
  function boton(x) { const { btn } = U; return x.a === 'verobj' ? btn('punver', x.v, x.t) : x.a ? btn(x.a, x.v == null ? '' : x.v, x.t) : btn('pun', x.id + ':' + (x.v == null ? '' : x.v), x.t); }
  function html() {
    const s = U.s(), { btn, eur, esc, hora } = U; if (s.fin || !Object.keys(s.rutas).length || !s.aviones.some(a => a.plan.length)) return '';
    const e = M.pun().estudio(s), u = s.historial[s.historial.length - 1], o = e.origen, tot = Object.values(e.por).reduce((a, b) => a + b, 0), L = todo ? e.L : e.L.slice(0, 3), R = s.aviones.filter(a => a.reserva), hay = u && u.vuelos;
    const estado = (s.refuerzo ? `<li><div><strong>Tienes equipo de refuerzo</strong><p>${u && u.refu ? `La semana pasada trabajó ${veces(u.refu)} y costó ${eur(u.refu * M.PUN.PAGO)}.` : `Pagas ${M.PUN.PAGO} € solo cuando un avión llega tarde y se usa.`}</p></div>${btn('pun', 'sinrefuerzo:', 'Dejar de usarlo')}</li>` : '') + R.map(a => `<li><div><strong>${esc(a.nombre)} está de reserva</strong><p>${u && u.cub ? `La semana pasada ${u.cub === 1 ? 'se cubrió un vuelo' : `se cubrieron ${u.cub} vuelos`} con aviones de reserva.` : 'Saldrá si otro avión se retrasa mucho o se avería.'} Su alquiler se paga igual.</p></div>${btn('pun', 'reserva:' + a.id, 'Quitar de reserva')}</li>`).join('');
    return `<section class="puntual"><h3>Puntualidad</h3><p class="titular">${hay ? `El ${pct(u.punt)} de tus vuelos fue puntual la semana pasada.` : `Con este horario será puntual un ${pct(e.punt)} de tus vuelos.`}</p>
    <p>${hay ? `Con el horario de ahora espero un ${pct(e.punt)}. ` : ''}${e.coste > 500 ? `Llegar al 90 % te daría unos ${eur(e.coste)} más por semana cuando suba tu reputación.` : 'Mejorarla apenas cambiaría tus ingresos ahora mismo.'}</p>
    ${o ? `<p>Donde más se contagian los retrasos: <strong>${esc(o.avion.nombre)}, ${DIAS[o.vuelo.dia]} a las ${hora(o.vuelo.dep)}, a ${D.DESTINOS[o.vuelo.dest].nombre}</strong>. Lo que le pasa a ese vuelo lo arrastran los siguientes. ${btn('horario', o.avion.id, 'Ver su horario', 'txt')}</p>` : ''}
    ${tot ? `<ul class="origenes" aria-label="Dónde nacen los retrasos">${Object.entries(e.por).filter(x => x[1] / tot >= .005).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<li><span>${CAUSA[k]}</span><i><b style="width:${v / tot * 100}%"></b></i><span>${pct(v / tot)}</span></li>`).join('')}</ul>` : ''}
    ${estado || L.length ? `<ul class="bandeja">${estado}${L.map(x => `<li><div><strong>${esc(x.titulo)}</strong><p>${esc(x.texto)}${x.coste ? ` <span class="gris">Cuesta ${eur(x.coste)}.</span>` : ''}</p></div><span class="bien">${pct(e.punt)} → ${pct(x.punt)}<br><small>+${eur(x.sem)} por semana</small></span>${boton(x)}</li>`).join('')}</ul>` : '<p class="gris">No encuentro ningún cambio que mejore la puntualidad y salga a cuenta.</p>'}
    ${e.L.length > 3 ? `<div class="acc">${btn('puntodo', '', todo ? 'Ver menos' : `Ver ${e.L.length - 3 === 1 ? 'otra opción' : `otras ${e.L.length - 3} opciones`}`)}</div>` : ''}<p class="gris">Son previsiones: el dinero llega poco a poco, según sube la reputación.</p></section>`;
  }
  const ACC = {
    pun: v => { const [id, x] = v.split(':'), r = M.pun().aplicar(U.s(), id, x); U.hecho(r, r.msg); }, puntodo: () => { todo = todo ? 0 : 1; U.pintar(); },
    punver: v => { U.acc('verobj', v); U.ir('aeropuerto'); }
  };
  return { init: u => { U = u; }, html, ACC, reset: () => { todo = 0; } };
})();
