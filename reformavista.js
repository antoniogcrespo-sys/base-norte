// Pantalla de la reforma integral: qué se vende y qué se conserva, qué falta para abrir y quién espera
window.ReformaVista = (() => {
  const M = Motor, R = M.ref; let U, sinCopia = false;
  const sn = (n, a, b) => `${U.num(n)} ${n === 1 ? a : b}`, activa = s => !Terminal.activo() && R.cerrado(s), fila = (t, v, c = '') => `<dt>${t}</dt><dd class="${c}">${v}</dd>`;
  const nombres = L => L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' y ' + L[L.length - 1];

  // ---------- Antes de decidir ----------
  function propuesta(s) {
    if (Terminal.activo()) return '<p class="gris">En un ensayo no se puede. Sal del ensayo para hacer la reforma.</p>';
    const v = R.previa(s), C = s.eco ? 'confianza ni reputación' : 'reputación', listo = U.confirma() === 'reforma';
    return `<div class="trato"><h3 style="margin-top:0">Lo que recibes</h3><dl class="datos">${fila(sn(v.objetos, 'objeto', 'objetos'), U.eur(v.obj))}${fila(`Edificio, ${sn(v.celdas, 'casilla', 'casillas')}`, U.eur(v.edif))}${v.filas ? fila('Filas', U.eur(v.filas)) : ''}${fila('<strong>Total de la venta</strong>', `<strong>${U.eur(v.venta)}</strong>`, 'bien')}${fila('Tendrás para construir', U.eur(v.caja))}</dl><p class="gris">Es la mitad de lo que costó, como en cualquier venta. ${v.int ? 'La zona internacional también se vende: tendrás que pintarla otra vez en la terminal nueva. ' : ''}De referencia, una terminal pequeña con sus puestos cuesta unos ${U.eur(v.minimo)}.</p></div>
    <h3>Lo que conservas</h3><ul><li>El terreno${v.parcelas ? `, con ${v.parcelas === 1 ? 'la parcela que compraste' : `las ${v.parcelas} parcelas que compraste`}` : ''}, y la pista con sus mejoras.</li><li>Lo investigado, la categoría, los planos que hayas guardado y la plantilla.</li>${v.rutas ? `<li>${v.rutas === 1 ? 'La ruta' : `Las ${v.rutas} rutas`} de ${U.esc(nombres(v.cias))}, con sus horas, su precio y su confianza.</li>` : ''}${v.aviones ? `<li>${v.aviones === 1 ? 'Tu avión y sus vuelos' : `Tus ${v.aviones} aviones y sus vuelos`}.</li>` : ''}</ul>
    <h3>Mientras está cerrado</h3><ul><li>No hay vuelos ni ingresos. Tampoco pagas sueldos ni mantenimiento${v.interes ? `: solo ${U.eur(v.interes)} de intereses por semana` : ''}.</li>${v.aviones ? '<li>Otras compañías usan tus aviones, y eso paga su alquiler y sus tripulaciones.</li>' : ''}<li>No pierdes ${C}, y esas semanas no cuentan para retos ni objetivos.</li><li>El edificio se levanta al momento. Los puestos, el rodaje y otras obras de fuera tardan sus días, como siempre.</li></ul>
    ${v.rutas ? `<h3>El plazo: ${R.semanas(v.plazo)}</h3><p>Puedes abrir antes, en cuanto tengas lo mínimo. Si llegas al final sin estar listo, te dan ${R.PRORROGA} semanas más${s.eco ? `, pero cada aerolínea pierde ${R.ENFADO} puntos de confianza` : ''}. Si tampoco llegas, se van. Tú puedes seguir la obra sin prisa.</p>` : '<p>Como no tienes aerolíneas esperando, no hay plazo que cumplir.</p>'}
    ${v.alquileres ? '<p class="gris">Lo que tienes alquilado a las aerolíneas vuelve solo al abrir, si has puesto sitio para ello.</p>' : ''}
    ${v.no ? `<p class="mal">${v.no}</p>` : sinCopia ? '<p class="mal">No se ha podido guardar una copia en Partidas: borra alguna y vuelve a probar. Si sigues sin copia, no podrás volver atrás.</p>' : '<p>Antes de cerrar se guarda un punto en Partidas. Si te arrepientes, puedes volver a él.</p>'}
    <div class="acc">${U.btn('refCierra', '', v.no || !listo ? `Cerrar y vender todo por ${U.eur(v.venta)}` : sinCopia ? 'Sí, sin copia' : 'Sí, cerrar y vender todo', 'pri', v.no ? 'disabled' : '')}</div>`;
  }

  // ---------- Durante la obra ----------
  // Calcularlo lleva su tiempo: solo cuando cambia algo del plano, de los contratos o de la fecha
  let clave = '', memo = null; function estado(s) { const k = [s.t, s.apt.rev, s.nid, s.apt.contratos.length, s.aviones.length, s.salida, s.nombre].join('|'); if (k !== clave || memo.A !== s.apt) { clave = k; memo = { A: s.apt, F: R.falta(s), E: R.encajan(s, true) }; } return memo; }
  const plazo = s => { const q = R.quedan(s); return q ? `${q === 1 ? 'Queda una semana' : `Quedan ${q} semanas`} de plazo${s.apt.ref.pro ? ', y es la última prórroga' : ''}.` : 'No hay ninguna aerolínea esperando: no tienes prisa.'; };
  // plano: 1 en Construir, 2 con algo cogido para construir (se queda en una línea); sin él, en Semana
  function obra(s, plano) {
    const { F, E } = estado(s), L = F.filter(x => !x.ok), pide = L.filter(x => !x.op), n = E.si.length + E.no.length, abre = !pide.length;
    const li = x => `<li class="${x.ok ? 'ok' : ''}"><div><strong>${x.t}</strong><p><span class="${x.ok ? 'bien' : ''}">${x.ok ? 'Hecho.' : x.obras ? 'En obras: avanza la semana.' : (x.op && !x.ayuda ? 'No hace falta para abrir, pero la gente lo echará de menos.' : x.ayuda || '')}</span></p></div>${x.ok || x.obras || !plano ? '' : x.k === 'edificio' ? U.btn('refDibuja', '', 'Dibujar') : x.k === 'intl' ? U.btn('refZona', '', 'Pintarla') + U.btn('necesito', 'pasaporte', 'Pasaportes') : x.obra ? U.btn('necesito', x.obra, 'Construir') : ''}</li>`;
    return `<section class="reforma"><h3>Aeropuerto en obras</h3><p>${plazo(s)} ${abre ? 'Ya puedes abrir cuando quieras.' : pide.every(x => x.obras) ? 'Todo lo necesario está en obras: avanza la semana.' : `Para abrir ${pide.length === 1 ? 'te falta una cosa' : `te faltan ${pide.length} cosas`}.`}</p>${plano > 1 ? '</section>' : `
    ${plano && L.length ? `<ul class="bandeja">${L.map(li).join('')}</ul>` : ''}
    ${n && !F.some(x => x.k === 'puesto' && !x.ok && !x.obras) ? `<p>${E.no.length ? `Con ${abre ? 'lo que tienes' : 'lo que estás construyendo'}, ${E.si.length === 1 ? 'una ruta tendría' : `${E.si.length} de las ${n} rutas tendrían`} puesto a su hora. ${E.no.length === 1 ? `La de ${U.esc(E.no[0].aer)} a ${U.esc(E.no[0].ciudad)} necesita otro puesto o uno más grande.` : 'Las demás necesitan más puestos, o más grandes.'} Si abres sin ellos, esperarán al menos ${R.PRORROGA} semanas más.` : `<span class="bien">${n === 1 ? 'La ruta que espera tiene' : `Las ${n} rutas que esperan tienen`} puesto a su hora.</span>`}</p>` : ''}
    <div class="acc">${U.btn('refAbre', '', 'Abrir el aeropuerto', abre ? 'pri' : '', abre ? '' : 'disabled')}${plano ? '' : U.btn('refVer', '', 'Ir a la obra', abre ? '' : 'pri')}</div></section>`}`;
  }
  // Una línea para las pantallas de aerolíneas
  function aviso(s) {
    if (activa(s)) return `<p class="aviso-c">El aeropuerto está cerrado por reforma y todas las rutas esperan. ${plazo(s)} ${U.btn('refVer', '', 'Ir a la obra', 'txt')}</p>`;
    const n = R.espera(s).length; return n ? `<p class="aviso-c">${n === 1 ? 'Una ruta espera' : `${n} rutas esperan`} a tener puesto libre a su hora. ${plazo(s)} ${U.btn('necesito', 'puestoG', 'Construir un puesto', 'txt')}</p>` : '';
  }
  const panel = s => activa(s) ? '<p>Construye lo que quieras en cualquier sección. Arriba tienes lo que falta para abrir.</p>' : propuesta(s);

  const ACC = {
    refVer: () => { Taller.reforma(); U.ir('construir'); }, refZona: () => { Taller.reset(); Taller.ACC.grupo('edificio'); Taller.ACC.zona('intl'); }, refDibuja: () => { Taller.reset(); Taller.ACC.grupo('edificio'); Taller.ACC.zona('edificio'); },
    refCierra: () => {
      const s = U.s(), v = R.previa(s); if (!v.puede || Terminal.activo()) { U.nota(v.no || 'En un ensayo no se puede.'); return; } if (U.confirma() !== 'reforma') { U.dosPasos('reforma', () => { }); return; }
      U.dosPasos('reforma', () => { if (!sinCopia) { const c = U.punto(); if (!c.ok) { sinCopia = true; U.nota(c.msg); U.pintar(); return; } } sinCopia = false; const r = R.cerrar(s); if (r.ok) Taller.vacia(); U.hecho(r, `Todo vendido por ${U.eur(v.venta)}. El solar es tuyo.`); document.getElementById('paero').scrollTop = 0; });
    },
    refAbre: () => { const r = R.abrir(U.s()); U.hecho(r, r.ok ? r.no ? `Abierto. ${r.si === 1 ? 'Una ruta vuelve' : r.si + ' rutas vuelven'} y ${r.no === 1 ? 'otra espera' : r.no + ' esperan'} puesto.` : 'El aeropuerto vuelve a abrir.' : ''); }
  };
  return { init: u => { U = u; }, panel, obra, aviso, activa, ACC };
})();
