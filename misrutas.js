// Pantalla de Rutas: ocupación de cada una, qué piden y cómo ayudarlas.
window.MisRutas = (() => {
  const D = DATOS, M = Motor, P = Aeropuerto, R = M.rut; let U, abierta = null, orden = 'estado';
  const pct = n => Math.round(n * 100) + ' %', sn = (n, a, b) => `${n} ${n === 1 ? a : b}`, por = n => `${U.eur(n)} por semana`, may = t => t[0].toUpperCase() + t.slice(1);
  const on = s => R.on(s) && s.eco.fase !== 'elige';
  const CHAPA = { peligro: 'En peligro', pide: 'Pide más días', prueba: 'En prueba', llena: 'Va llena', floja: 'Floja', bien: 'Va bien' }, PESO = { peligro: 0, pide: 1, floja: 2, prueba: 3, bien: 4, llena: 5 };
  const sube = c => { const H = c.H || [], a = H[H.length - 1], b = H[Math.max(0, H.length - 5)]; return H.length < 2 || Math.abs(a - b) < 2 ? '' : a > b ? ` <small class="bien">sube ${a - b}</small>` : ` <small class="mal">baja ${b - a}</small>`; };
  const barra = c => `<span class="oc" role="img" aria-label="Ocupación: ${pct(c.oc)}"><i class="${c.oc < R.FLOJA ? 'mal' : c.oc >= R.LLENA ? 'llena' : ''}" style="width:${c.oc * 100}%"></i></span><b>${pct(c.oc)}</b>${sube(c)}`;
  // Cada lunes puede cambiar lo que pide una ruta; aquí se dice con sus números y con lo que falta
  function pide(s, c) {
    const q = R.peticion(s, c); if (!q) return ''; const cab = `<strong>${U.esc(c.aer)}, a ${U.esc(c.ciudad)}</strong> <b class="chapa e-pide">Pide más días</b>`;
    if (q.no) return `<li><div>${cab}<p>Va llena (${pct(c.oc)}) y volaría más días, pero ${q.no === 'pista' ? `a las ${U.hora(c.hora)} la pista ya está ocupada los demás días` : `a las ${U.hora(c.hora)} no queda ningún puesto libre`}.</p></div><span></span>${q.no === 'pista' ? U.btn('necesito', 'pista', 'Mejorar la pista') : U.btn('necesito', ['', 'puesto', 'puestoG', 'puestoX'][D.MODELOS[c.modelo].tam], 'Construir un puesto')}</li>`;
    const d = P.txtDias({ dias: q.nuevos }); return `<li><div>${cab}<p>Va llena (${pct(c.oc)}). Añadiría ${d}: pasaría de ${P.nd(c)} a ${q.dias.length} días y llenaría un ${pct(q.oc)}.${q.ruido ? ' <span class="mal">El barrio no admite más vuelos.</span>' : ''}</p></div><span class="bien">+${por(q.mas)}</span><span class="acc">${U.btn('rutaMas', c.id, 'Aceptar', '', s.fin || q.ruido ? 'disabled' : '')}${U.btn('rutaNo', c.id, 'Ahora no', 'txt')}</span></li>`;
  }
  function ayudas(s, c) {
    if (c.ay) return `<p class="gris">${R.AYUDAS[c.ay.k].nombre} en marcha: ${c.ay.fin - Math.round(s.t / M.SEM) === 1 ? 'queda' : 'quedan'} ${sn(Math.max(1, c.ay.fin - Math.round(s.t / M.SEM)), 'semana', 'semanas')}.</p>`; const hoy = R.prevista(s, c);
    return `<div class="cols">${R.opciones(s, c).map(o => `<article class="ficha"><h4>${o.A.nombre}</h4><p>${o.A.texto}</p><dl class="datos"><dt>Ocupación</dt><dd>de ${pct(hoy)} a ${pct(o.oc)}</dd><dt>${o.k === 'dto' ? 'Dejas de cobrar, en total' : 'Cuesta ahora'}</dt><dd>${U.eur(o.coste)}</dd></dl>${c.ojo ? `<p class="${o.salva ? 'bien' : 'mal'}">${o.salva ? 'Basta para que no quite días mientras dure.' : 'No basta: no quitará días mientras dure, pero después seguirá en peligro.'}</p>` : ''}<div class="acc">${U.btn('rutaAy', c.id + '|' + o.k, 'Elegir', o.salva && c.ojo ? 'pri' : '', s.fin || o.k === 'publi' && s.caja < o.coste ? 'disabled' : '')}</div></article>`).join('')}</div>`;
  }
  function peligro(s, c) {
    const n = R.queda(s, c), ya = abierta === c.id; return `<li class="mal"><div><strong>${U.esc(c.aer)}, a ${U.esc(c.ciudad)}</strong> <b class="chapa e-peligro">En peligro</b><p>Solo llena el ${pct(c.oc)} de los asientos. ${c.ay ? 'Tiene una ayuda en marcha.' : `Si no llega al ${pct(R.FLOJA)} en ${sn(n, 'semana', 'semanas')}, ${P.nd(c) < 2 ? 'dejará de volar' : `quitará un día y los demás irán al ${pct(R.prevista(s, c, { dias: Array.from({ length: P.nd(c) - 1 }, (_, i) => i) }))}`}.`}</p></div><span>${por(M.ops.ingreso(c))}</span>${c.ay ? R.reciente(s, c) ? U.btn('rutaUn', c.id, 'Deshacer', 'txt') : '' : U.btn('rutaVer', c.id, ya ? 'Cerrar' : 'Ayudar', '', `aria-expanded="${ya}"`)}</li>${ya && !c.ay ? `<li class="ancha">${ayudas(s, c)}</li>` : ''}`;
  }
  // Propuesta para una ciudad a la que ya vuela otra compañía: qué les pasa a las dos y la salida contraria
  function duelo(s, x) {
    const c = x.C[0].c, ex = R.puedeExcl(s, c); return `<div class="duelo"><p><b>Competiría con ${x.C.map(y => U.esc(y.c.aer)).filter((n, i, L) => L.indexOf(n) === i).join(' y ')}.</b> ${x.C.map(y => `${U.esc(y.c.aer)}${x.C.length > 1 ? ` (${U.hora(y.c.hora)})` : ''} bajaría del ${pct(y.a)} al ${pct(y.b)}`).join('; ')}, y ${U.esc(x.q.aer)} llenaría un ${pct(x.oc)}. Con todo, cobrarías <span class="${x.mas >= 0 ? 'bien' : 'mal'}">${x.mas >= 0 ? por(x.mas) + ' más' : por(-x.mas) + ' menos'}</span>.</p>${ex ? `<p>O rechazarla: ${U.esc(c.aer)} te pagaría ${por(R.extraExcl(c))} más durante ${R.EXCLUSIVA} semanas por tener la ruta para ella sola. ${U.btn('rutaEx', c.id, `Exclusiva para ${U.esc(c.aer)}`, '', s.fin ? 'disabled' : '')}</p>` : ''}</div>`;
  }
  // Qué tipos de aerolínea hay y qué falta para que vengan
  function quienes(s) {
    return `<h3>Qué aerolíneas puedes atraer</h3><ul class="bandeja">${M.con.quienes(s).map(q => `<li><div><strong>${q.T.nombre}</strong><p>${q.T.lema}${q.hay.length ? ` <b>Ya vuela contigo: ${q.hay.map(U.esc).join(', ')}.</b>` : ''}</p>${q.F.length ? `<p>Hace falta: ${q.F.map(f => f.txt).join(', ').replace(/, ([^,]*)$/, ' y $1')}.</p>` : q.hay.length ? '' : '<p class="bien">Puede proponerte una ruta cualquier lunes.</p>'}</div>${q.F.filter(f => f.obra).slice(0, 1).map(f => U.btn('necesito', f.obra, f.obra === 'pista' ? 'Mejorar la pista' : 'Construir')).join('')}</li>`).join('')}</ul>`;
  }
  // Lo que necesita una decisión. Sale en la Semana y arriba de la pantalla
  function pendientes(s) {
    if (!on(s)) return ''; const L = R.lista(s).filter(c => c.mat), A = L.filter(c => c.ojo), B = L.filter(c => c.pide); return A.length || B.length ? `<h4>Rutas que esperan tu respuesta</h4><ul class="bandeja">${A.map(c => peligro(s, c)).join('')}${B.map(c => pide(s, c)).join('')}</ul>` : '';
  }
  const ORD = { estado: ['Por estado', s => (a, b) => PESO[R.estado(s, a)] - PESO[R.estado(s, b)] || a.oc - b.oc], oc: ['Por ocupación', () => (a, b) => b.oc - a.oc], dinero: ['Por ingresos', () => (a, b) => M.ops.ingreso(b) - M.ops.ingreso(a)], ciudad: ['Por ciudad', () => (a, b) => a.ciudad.localeCompare(b.ciudad, 'es')] };
  const notas = (s, c) => { const L = R.rivales(s, c), q = c.excl ? c.excl - Math.round(s.t / M.SEM) : 0; return (L.length ? `<small>Compite con ${L.map(U.esc).join(' y ')}${R.guerra(s, c) ? '; ha bajado precios' : ''}</small>` : '') + (c.excl ? `<small>En exclusiva, ${sn(Math.max(1, q), 'semana', 'semanas')} más</small>` : ''); };
  function pantalla() {
    const s = U.s(); if (!on(s)) return '<div class="ancho"><h2>Rutas</h2><p>Esta pantalla es de las partidas que empiezan con el aeropuerto y crecen poco a poco.</p></div>';
    const L = R.lista(s).filter(c => c.mat), n = P.semanales(s.apt), seats = L.reduce((t, c) => t + P.nd(c) * D.MODELOS[c.modelo].plazas, 0), med = seats ? L.reduce((t, c) => t + P.nd(c) * D.MODELOS[c.modelo].plazas * c.oc, 0) / seats : 0;
    return `<div class="ancho"><h2>Rutas</h2>${ReformaVista.aviso(s)}<p class="titular">${n ? `${sn(n, 'vuelo', 'vuelos')} por semana a ${sn(new Set(s.apt.contratos.map(c => c.ciudad)).size, 'destino', 'destinos')}${L.length ? `, llenos al ${pct(med)}` : ''}.` : 'Todavía no vuela nadie desde aquí.'}</p>
    <p class="gris" style="max-width:75ch">Cada ruta se hace conocida en unas diez semanas. Si llena más del ${pct(R.LLENA)}, la aerolínea pide más días; cuando vuela a diario, pide otra hora. Si llena menos del ${pct(R.FLOJA)}, avisa y después quita un día. Una terminal mejor, más reputación y más vuelos atraen gente a todas.</p>
    ${n ? `<div class="acc">${U.btn('ir', 'vuelos', 'Ver el mapa y los vuelos de hoy')}</div>` : ''}${pendientes(s)}<h3>Todas las rutas</h3><div class="fichas" role="group" aria-label="Ordenar">${Object.entries(ORD).map(([k, [t]]) => U.btn('rutaOrd', k, t, '', `aria-pressed="${orden === k}"`)).join('')}</div>
    ${L.length ? `<ul class="rutasL">${L.slice().sort(ORD[orden][1](s)).map(c => { const e = R.estado(s, c), ya = abierta === c.id && !c.ojo; return `<li><div class="r1"><strong>${U.esc(c.ciudad)}</strong><small>${U.esc(c.aer)}, ${D.MODELOS[c.modelo].corto}${M.con.tipo(c.aer) ? `. ${M.con.TIPOS[M.con.tipo(c.aer)].nombre}` : ''}${M.MUN.hermana(s, c.aer) ? '. De tu alianza' : ''}${c.hub ? '. Vuelo del hub: guarda un tercio del avión para quien enlaza' : ''}</small>${notas(s, c)}</div><div class="r2">${may(P.txtDias(c))} a las ${U.hora(c.hora)}</div><div class="r3">${barra(c)}</div><div class="r4"><b class="chapa e-${e}">${c.ay ? `Con ${R.AYUDAS[c.ay.k].nombre.toLowerCase()}` : CHAPA[e]}</b></div><div class="r5">${por(M.ops.ingreso(c))}</div><div class="r6">${R.reciente(s, c) ? U.btn('rutaUn', c.id, 'Deshacer', 'txt') : c.ojo || c.ay ? '' : U.btn('rutaVer', c.id, ya ? 'Cerrar' : M.ops.coordina(s).nivel > 1 ? 'Ayudar o mover' : 'Ayudar', 'txt', `aria-expanded="${ya}"`)}</div>${ya ? `<div class="r7">${ayudas(s, c)}${Escalon.horas(s, c)}</div>` : ''}</li>`; }).join('')}</ul>` : '<p class="gris">Aquí saldrán las rutas de las aerolíneas que firmes.</p>'}${quienes(s)}</div>`;
  }
  const previa = (s, q) => on(s) ? R.previa(s, q) : 0;
  const ACC = {
    rutaEx: v => { const r = R.exclusiva(U.s(), +v); U.hecho(r, r.ok ? `Exclusiva firmada: ${por(r.mas)} más. Puedes deshacerlo en Rutas.` : ''); },
    rutaUn: v => U.hecho(R.deshacer(U.s(), +v), 'Deshecho.'),
    rutaMas: v => { const r = R.ampliar(U.s(), +v); U.hecho(r, r.ok ? `Hecho: volará ${P.txtDias({ dias: r.dias })}.` : ''); }, rutaNo: v => U.hecho(R.rechazar(U.s(), +v), 'De acuerdo. Volverá a pedirlo más adelante si sigue llena.'),
    rutaVer: v => { abierta = abierta === +v ? null : +v; U.pintar(); }, rutaOrd: v => { orden = v; U.pintar(); },
    rutaAy: v => { const [id, k] = v.split('|'), r = R.ayudar(U.s(), +id, k); if (U.hecho(r, r.ok ? `${R.AYUDAS[k].nombre} en marcha.` : '')) { abierta = null; U.pintar(); } }
  };
  return { duelo, init: u => { U = u; }, on, pantalla, pendientes, previa, ACC };
})();
