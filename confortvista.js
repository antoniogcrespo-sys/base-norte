// Pestaña Comodidad del aeropuerto: la nota de cada sitio de espera, qué le falta y cómo mejorarlo.
window.ConfortVista = (function () {
  const M = Motor, P = Aeropuerto; let U, apunta = () => {}, hay = () => 0, abierto = null, rev = null;
  const num1 = n => (Math.abs(n) < .05 ? 0 : n).toFixed(1).replace('.', ','), signo = n => (n >= .05 ? '+' : '') + num1(n), tono = n => n < 34 ? 'mal' : n < 60 ? 'reg' : 'bien', dice = n => n < 34 ? 'Incómodo' : n < 60 ? 'Normal' : n < 80 ? 'Cómodo' : 'Excelente';
  const nombre = z => z.clase === 'hall' ? 'Vestíbulo de entrada' : z.clase === 'cinta' ? 'Recogida de equipaje' : `Puerta ${z.num}`;
  const lista = q => Object.entries(q).map(([k, n]) => `${n} ${({ asientos: n === 1 ? 'fila de asientos' : 'filas de asientos', planta: n === 1 ? 'planta' : 'plantas', panel: 'panel de vuelos', escultura: 'escultura', aseos: 'aseos', maquina: 'máquina de bebidas', prensa: 'puesto de prensa', cambio: 'cajero', mesas: 'mesas con enchufes', infantil: 'zona infantil' })[k] || P.TIPOS[k].nombre.toLowerCase()}`).join(', ').replace(/, ([^,]*)$/, ' y $1').replace('1 aseos', '1 módulo de aseos').replace('1 mesas', '1 grupo de mesas');
  function sitio(s, z) {
    const { btn, eur } = U, C = M.com, W = C.PESOS[z.clase], ve = abierto === z.id, falta = z.falta.slice(0, 2).map(k => C.FALTA[k]);
    let h = `<article class="sitioC"><div class="cabC"><b>${nombre(z)}</b><span class="notaC ${tono(z.nota)}">${z.nota}<small> de 100 · ${dice(z.nota)}</small></span></div><p class="barraC ${tono(z.nota)}"><i style="width:${z.nota}%"></i></p>
      <p>${Math.abs(z.pts) < .5 ? 'No cambia el ánimo de quien pasa por aquí.' : z.pts > 0 ? `Quien pasa por aquí sale hasta ${num1(z.pts)} puntos más contento.` : `Quien pasa por aquí sale hasta ${num1(-z.pts)} puntos más enfadado.`}${falta.length ? ` ${falta.join(' y ').replace(/^./, c => c.toUpperCase())}.` : ''}</p>`;
    if (ve) {
      h += `<dl class="partesC">${Object.keys(W).filter(k => W[k]).map(k => `<dt>${C.PARTES[k]}${k === 'sentarse' ? ` <small>${Math.round(z.sillas)} de ${z.nec}</small>` : k === 'servicios' ? ` <small>${z.serv.length} de 4</small>` : ''}</dt><dd><meter min="0" max="${W[k]}" value="${W[k] * z.p[k]}"></meter> ${Math.round(W[k] * z.p[k])} de ${W[k]}</dd>`).join('')}</dl>`;
      const q = Terminal.activo() ? null : C.plan(s, z.id);
      h += !q ? '' : q.L.length ? `<div class="uso"><p><b>Propuesta:</b> ${lista(q.cuenta)}. La nota pasaría de ${q.de} a ${q.a}.</p><p>${q.eur == null ? 'Cuando cierres una semana verás aquí cuánto dinero supone.' : `La satisfacción media subiría ${num1(q.pts)} puntos. Con las ventas de hoy son unos ${eur(q.eur)} más por semana, y mantenerlo cuesta ${eur(q.mant)}.`}</p><div class="acc">${btn('mejoraC', z.id, `Ponerlo por ${eur(q.coste)}`, 'pri', s.caja < q.coste ? 'disabled' : '')}</div></div>` : `<p class="gris">${q.sin ? 'No queda hueco cerca sin estorbar el paso. Amplía el edificio o mueve algo.' : 'Ya tiene lo importante. Más plantas, arte o servicios todavía suman un poco.'}</p>`;
    }
    return h + `<div class="acc">${btn('abreC', z.id, ve ? 'Cerrar' : 'Ver qué tiene y mejorarlo', '', `aria-expanded="${ve}"`)}${btn('verC', z.id, 'Verlo en el plano', 'txt')}</div></article>`;
  }
  function panel() {
    const s = U.s(), C = M.com; if (!C.on(s)) return '<p class="gris">En los desafíos la comodidad no cambia las reglas.</p>'; const R = C.resumen(s), g = C.gente(s), A = s.apt, W = U.eur;
    if (!R.L.length) return '<p class="gris">Cuando tengas puertas de embarque verás aquí lo cómodo que es cada sitio.</p>';
    return `<h3>Comodidad de la terminal</h3><p class="titular">${R.media} de 100 · ${dice(R.media)}</p><p>Los sitios donde se espera cambian la satisfacción media ${signo(R.pts)} puntos. Podrían darte hasta ${signo(R.tope)}.</p>
      <p class="gris">Cuenta lo que hay <b>cerca</b> de cada sitio: asientos a menos de 12 casillas; aseos, comida y servicios a menos de 18. Un viajero contento gasta hasta un 22 % más en las tiendas y mejora tu reputación. Uno enfadado gasta hasta un 20 % menos.</p>
      ${A.limpio < 75 ? `<p class="mal">La limpieza está al ${Math.round(A.limpio)} %: un sitio sucio pierde parte de su nota.</p>` : ''}${g && g.satN ? `<p>${g === s.semana ? 'Esta semana, hasta ahora,' : 'La semana pasada'} salieron con ${Math.round(g.satS / g.satN)} de satisfacción.</p>` : ''}
      ${hay() && !Terminal.activo() ? `<div class="acc">${U.btn('deshacer', '', 'Deshacer lo último')}</div>` : ''}<h3>De peor a mejor</h3>${R.L.map(z => sitio(s, z)).join('')}`;
  }
  // Lo que se pinta en el plano
  function mapa(s) { return M.com.on(s) ? M.com.resumen(s).L.map(z => ({ n: z.n, ed: z.ed, zona: z.zona, C: z.C, x: z.x, y: z.y, nota: z.nota, r: M.com.RADIO.cerca, clase: z.clase, num: z.num })) : null; }
  const CUENTA = { asientos: 1, mesas: 1, aseos: 1, aseoada: 1, cafeteria: 1, restaurante: 1, maquina: 1, planta: 1, escultura: 1, patio: 1, panel: 1, info: 1, tienda: 1, libre: 1, prensa: 1, farmacia: 1, cambio: 1, infantil: 1, calma: 1, sala: 1, capsulas: 1 };
  const aviso = k => CUENTA[k] && M.com.on(U.s()) ? `<p class="gris">Cuenta para la comodidad de lo que tenga cerca. En el plano ves la nota de cada sitio: ponlo donde sea más baja.</p>` : '';
  // Una línea para el informe del lunes
  function semana(s, u, antes) { if (!M.com.on(s) || !u || !u.satN) return ''; const R = M.com.resumen(s); if (!R.L.length) return ''; const a = u.satS / u.satN, b = antes && antes.satN ? a - antes.satS / antes.satN : 0, p = R.L[0]; return `<p class="bn-line">Ánimo de los viajeros · ${Math.round(a)} de 100${Math.abs(b) >= 1 ? ` (${b > 0 ? '+' : '−'}${Math.round(Math.abs(b))})` : ''} · comodidad ${R.media} de 100${p.nota < 50 ? `. Lo más flojo: ${nombre(p).replace(/^./, c => c.toLowerCase())}` : ''} ${U.btn('comodidad', '', 'Ver la comodidad', 'txt')}</p>`; }
  const ACC = {
    abreC: v => { abierto = abierto === +v ? null : +v; U.pintar(); },
    verC: v => { const z = M.com.resumen(U.s()).L.find(q => q.id === +v); if (z) { Taller.ACC.piso(z.n); Plano.mirar(z.x - 13, z.y - 11, 26, 22); } },
    mejoraC: v => { const r = M.com.mejorar(U.s(), +v); if (r.ok) apunta({ ids: r.ids }); U.hecho(r, r.ok ? `Listo: ${r.ids.length} ${r.ids.length === 1 ? 'objeto nuevo' : 'objetos nuevos'} por ${U.eur(r.coste)}. Puedes deshacerlo.` : ''); }
  };
  return { init: (o, f, n) => { U = o; apunta = f; hay = n; }, panel, mapa, aviso, semana, ACC, cuenta: k => !!CUENTA[k], reset: () => { abierto = null; } };
})();
