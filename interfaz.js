(function () {
  const D = DATOS, M = Motor, P = Aeropuerto, $ = i => document.getElementById(i), CLAVE = 'base-norte-v1';
  const VEL = [0, 1, 6, 24, 144], DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'], SPAN = M.CIERRA - M.ABRE;
  const esc = t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const eur = n => { n = Math.round(n) || 0; return (n < 0 ? '−' : '') + Math.abs(n).toLocaleString('es-ES', { useGrouping: 'always' }) + ' €'; };
  const pct = n => Math.round(n * 100) + ' %', num = n => Math.round(n).toLocaleString('es-ES', { useGrouping: 'always' }), hora = m => String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(Math.round(m) % 60).padStart(2, '0');
  const dur = m => `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min`, col = n => n >= 0 ? 'bien' : 'mal';
  const btn = (a, v, t, c = '', x = '') => `<button class="${c}" data-a="${a}" data-v="${v}" data-k="${a}-${v}" ${x}>${t}</button>`;
  let s, vista = 'mapa', dest = null, av = null, ficha = null, vsel = null, vel = 0, previa = 2, resto = 0, arrastre = null, firma = '', confirma = null, precioTmp = null, ideas = [], zonaD = '', textoD = '', masD = 0, claveV = null, soloV = null, todoV = false;

  // ---------- Guardado ----------
  let ajena = false; const GP = Partidas.crear(localStorage, 'base-norte-partida-');
  let ultimoGuardado = '';
  function guardar(estado=s) {
    const e = $('guardado');
    if (ajena || !estado || estado.v!==1 || Terminal.activo() || ($('dlg').open && $('alta'))) return false;
    try {
      localStorage.setItem(CLAVE, JSON.stringify(estado)); Estrellas.apunta(estado);
      ultimoGuardado = new Date().toLocaleTimeString('es-ES');
      e.textContent = 'Guardado · ' + ultimoGuardado;
      e.className = ''; return true;
    } catch {
      e.textContent = '⚠ Sin guardar · ' + (ultimoGuardado || 'Descarga una copia');
      e.className = 'error'; return false;
    }
  }
  // Si otra pestaña guarda, esta deja de hacerlo: así no se pisan
  addEventListener('storage', e => { if (e.key !== CLAVE || !e.newValue || ajena) return; ajena = true; ponVel(0); dialogo('<h2>El juego está abierto en otra pestaña</h2><p>Para no mezclar partidas, esta pestaña ha dejado de guardar. Sigue en la otra, o continúa aquí con lo último que se guardó.</p><form method="dialog" class="acc"><button class="pri">Continuar aquí</button></form>', () => location.reload()); });
  // Pone en juego una partida ya comprobada
  function entra(o) { volverBN.length=0; Terminal.reset();s = o; Taller.reset(); Abordo.reset(); Control.reset(); Progreso.reset(); Semana.reset(); Mesa.reset(); Puntual.reset(); pila = []; ultima = null; esc_.reset(); ritmo(); av = s.aviones[0] && s.aviones[0].id; dest = ficha0(); zonaD = ''; textoD = ''; masD = 0; resto = 0; vista = inicio(); ponVel(0); const ok = guardar(); pintar(); for (const e of [document.scrollingElement, document.querySelector('main'), $('vista')]) if (e) e.scrollTop = 0; if (s.mundo.crisis && !s.fin && !s.ron) dialogoCrisis(); return ok; }
  // Por rondas si no se ha elegido otra cosa
  function ritmo() { if (s.ritmo !== 'tiempo' && !s.ron) M.ron.pon(s, true); }
  const inicio = () => s.ron && !s.ron.vivo && (s.eco || s.historial.length || M.des().activo(s)) ? 'semana' : 'mapa';
  // Abre un texto guardado sin perder la partida actual: devuelve un mensaje si algo falla
  function abre(t, intercambio = null) {
    let o = null; try { o = JSON.parse(t); if (!valida(o)) o = null; else o = M.migrar(o); } catch { o = null; } if (!o) { M.situar(s); return { ok: false, msg: 'Esa partida no se puede abrir: está dañada o no es del juego.' }; }
    if (ajena) { M.situar(s); return {ok:false,msg:'Sigue en la pestaña que guarda la partida.'}; } const r = GP.guarda(s, 'pausa', Date.now(), intercambio); if (!r.ok) { M.situar(s); return r; } const anterior = s;
    if (!guardar(o)) {
      GP.borra(r.id); M.situar(anterior);
      return {ok:false,msg:'Sin espacio. Se conserva la partida actual. Descarga una copia antes de seguir.'};
    }
    if (intercambio) GP.borra(intercambio);
    $('dlg').close(); entra(o); return {ok:true,guardada:true};
  }
  // Vender el aeropuerto y mudarse a otro. La partida anterior queda guardada en Partidas
  function muda(c) {
    if (ajena) return { ok: false, msg: 'Sigue en la pestaña que guarda la partida.' }; const g = GP.guarda(s, 'pausa'); if (!g.ok) return g; const r = M.ven.mudar(s, c); if (!r.ok) { GP.borra(g.id); M.situar(s); return r; }
    if (!guardar(r.s)) { GP.borra(g.id); M.situar(s); return { ok: false, msg: 'El navegador no tiene sitio para guardar. Borra alguna partida antes.' }; }
    $('dlg').close(); entra(r.s); nota(`Ya estás en ${D.BASE.nombre}.${r.sorpresas ? ` Hay ${r.sorpresas === 1 ? 'una sorpresa' : r.sorpresas + ' sorpresas'}: mira los avisos.` : ''} La partida anterior está en Partidas.`); return r;
  }
  // ---------- Partidas ----------
  let borrar = null; const cuandoJ = t => new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(M.fecha(t));
  function partidas(msg, mal) {
    const L = GP.lista(), lugar = b => D.nombreBase(b), fila = (x, extra) => `<div><strong>${esc(x.nombre)}</strong><span class="det">${esc(lugar(x.base))}, ${cuandoJ(x.t)}. ${eur(x.caja)} en caja${x.fin ? '. Quebró' : ''}</span>${extra}</div>`;
    dialogo(`<h2>Partidas</h2>${msg ? `<p class="${mal ? 'mal' : 'bien'}" role="status">${msg}</p>` : ''}<h3>Estás jugando</h3><div class="guardadas">${fila({ nombre: s.nombre, base: s.base || 'SDR', t: s.t, caja: s.caja, fin: s.fin }, `<div class="acc">${btn('punto', '', 'Guardar un punto al que volver')}</div>`)}</div>
    <h3>Guardadas · ${L.length} de ${Partidas.TOPE}</h3>${L.length>=Partidas.TOPE?'<p>Sin huecos. Puedes intercambiar una partida en pausa o elegir qué sustituir al recuperar un punto.</p>':''}${L.length ? `<div class="guardadas">${L.map(x => fila(x, `<span class="det">${x.tipo === 'punto' ? 'Punto guardado' : 'En pausa'} el ${new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(x.cuando)}</span><div class="acc">${btn('abrirp', x.id, x.tipo === 'punto' ? 'Volver a este punto' : 'Continuar')}${btn('descargaP', x.id, 'Descargar')}${btn('borrarp', x.id, borrar === x.id ? 'Confirmar: se borrará para siempre' : 'Borrar', 'txt')}</div>`)).join('')}</div><p class="gris">Al abrir una, la actual se queda aquí guardada.</p>` : '<p class="gris">Todavía ninguna. Si empiezas otra, la actual se guardará aquí.</p>'}
    <div class="acc pie">${btn('nueva', '', 'Nueva partida', 'pri')}${btn('luego', '', 'Seguir jugando')}${btn('observar', '', 'Observar aeropuertos')}${btn('audioBN', '', 'Sonido')}${s.ron ? '' : btn('ritmo', 'rondas', 'Jugar por semanas')}</div><h3>En un archivo</h3><p class="gris">Para llevarla a otro ordenador o tener una copia fuera del navegador.</p><div class="acc">${btn('exportar', '', 'Descargar la actual')}<input type="file" id="archivo" accept="application/json" hidden>${btn('importar', '', 'Abrir un archivo')}</div>`, () => { borrar = null; }); $('dlg').classList.add('ancha');
  }
  function valida(o) { if (!o || !D.base(o.base || 'SDR') || (o.salida != null && !D.base(o.salida)) || (o.crece != null && !Number.isFinite(o.crece)) || (o.destinos != null && !Array.isArray(o.destinos)) || (o.apt && o.apt.pistaMas != null && !Number.isFinite(o.apt.pistaMas))) return false; M.situar(o); return o.v === 1 && ['t', 'caja', 'rng', 'rep', 'prestamo', 'nid', 'etapa'].every(k => Number.isFinite(o[k])) && [o.aviones, o.historial, o.avisos].every(Array.isArray) && !!o.rutas && !!o.semana && !!o.semana.rutas && Object.keys(o.rutas).every(d => D.DESTINOS[d] && Number.isFinite(o.rutas[d].precio) && Number.isFinite(o.rutas[d].mat)) && o.aviones.every(a => Number.isFinite(a.id) && D.MODELOS[a.modelo] && Array.isArray(a.plan) && a.plan.every(p => D.DESTINOS[p.dest] && [p.id, p.dia, p.dep].every(Number.isFinite)) && (!a.vuelo || D.DESTINOS[a.vuelo.dest])) && (!o.eco || M.con.valido(o.eco)) && (!o.cia || M.cia.valido(o.cia)) && (!o.ops || (M.ops.valido(o.ops) && !!o.semana.est && Array.isArray(o.semana.est.movH))) && (!o.lab || (M.lab.valido(o.lab) && (!o.semana.est || Number.isFinite(o.semana.lab)))) && o.aviones.every(a => !a.cab || M.AL.CABINAS[a.cab]) && (!o.mundo || M.mundo.valido(o.mundo)) && (!o.bol || M.bol.valido(o.bol)) && (!o.ron || M.ron.valido(o.ron)) && (!o.desafio || M.des().valido(o.desafio)) && (!o.apt || !o.apt.vt || M.vid().valido(o.apt.vt)) && (!o.apt || !o.apt.mal || M.mal().valido(o.apt.mal)) && (!o.apt || P.valido(o.apt) || (o.apt.v !== 3 && Array.isArray(o.apt.mods))); }
  function cargar() {
    const t = localStorage.getItem(CLAVE); if (!t) return null; const copia = () => { try { localStorage.setItem(CLAVE + '-copia', t); } catch { } };
    try { const o = JSON.parse(t); if (!valida(o)) { copia(); return null; } if (!o.apt || o.apt.v !== 3) copia(); return M.migrar(o); } catch { copia(); return null; } // nunca se pisa una partida sin dejar copia
  }

  // ---------- Mensajes ----------
  let tn; function nota(t) { $('nota').textContent = t; $('nota').classList.add('ver'); clearTimeout(tn); tn = setTimeout(() => $('nota').classList.remove('ver'), 3800); }
  // Guarda cómo estaban horarios, rutas y precios antes de cada cambio, mientras no pase el tiempo
  let pila = [], ultima = null;
  function fotografia(cambio) { if (pila.length && (pila[0].t !== s.t || !ultima || ultima.s !== s)) pila = []; const igual = ultima && ultima.s === s && ultima.f.t === s.t; if (igual && !cambio) return; if (igual) { const q = M.cam.difiere(ultima.f, s); if (q.rutas.length || q.aviones.length) { pila.push(ultima.f); if (pila.length > 30) pila.shift(); } } ultima = { s, f: M.cam.foto(s) }; }
  function deshacer() { const f = pila.pop(); if (!f) return; const r = M.cam.restaura(s, f); ultima = { s, f: M.cam.foto(s) }; esc_.ensucia(); if (r.ok) { guardar(); nota(`Deshecho: ${r.que.length > 3 ? r.que.slice(0, 3).join(', ') + ` y ${r.que.length - 3} más` : r.que.join(', ')}.`); } else nota(r.msg); pintar(); }
  function hecho(r, t) { if(r.ok&&ultima?.s===s&&ultima.f.t===s.t){
      const previo=new Map(Object.values(ultima.f.planes).flat().map(p=>[p.id,p]));
      const nuevo=s.aviones.flatMap(a=>a.plan).find(p=>{
        const q=previo.get(p.id);
        return !q||q.dep!==p.dep||q.dia!==p.dia;
      });
      if(nuevo)s.ultimoPlanBN=nuevo.id;
    }
    if(!Terminal.activo())fotografia(true); esc_.ensucia(); if (!r.ok) nota(r.msg); else { if (t) nota(t); guardar(); } pintar(); return r.ok; }
  function dialogo(html, alCerrar) { const d = $('dlg'); d.classList.remove('ancha', 'muyancha'); d.innerHTML = html; d.onclose = () => alCerrar && alCerrar(); if (!d.open) d.showModal(); }
  function ponVel(v) { if (s.fin || Terminal.activo()) v = 0; if (v && Gestion.elige(s)) { v = 0; nota('Antes, elige con qué aerolíneas abre tu aeropuerto.'); } if (v && s.mundo.crisis && !(Semana.on() && !Semana.vivo())) { v = 0; dialogoCrisis(); } if (Semana.on() && !Semana.vivo()) v = 0; if (v) previa = v; vel = v; Semana.cabecera(vel); pista(); }
  const salidas = c => `<div class="salidas">${c.opciones.map(o => `<button data-a="decide" data-v="${o.id}" ${o.puede ? '' : 'disabled'}><strong>${esc(o.titulo)}</strong><span class="coste">${o.coste ? eur(o.coste) : 'Nada ahora'}</span><span class="det">${esc(o.detalle)}${o.puede ? '' : ' No tienes dinero suficiente.'}</span></button>`).join('')}</div>`;
  function dialogoCrisis() {
    const c = M.mundo.crisis(s); if (!c) return;
    dialogo(`<h2>${c.titulo}</h2><p>${esc(c.texto)}</p>${salidas(c)}<div class="acc pie"><span class="gris">En caja: ${eur(s.caja)}</span>${btn('luego', '', 'Mirar antes de decidir', 'txt')}</div>`); $('dlg').classList.add('ancha');
  }
  // Elegir base. Con una partida en curso no se toca nada hasta pulsar «Empezar»
  let modoN = 'campana';
  function bienvenida(volver) {
    const B = Object.entries(D.BASES), inicial = volver ? B.map(x => x[0]).find(k => k !== (s.base || 'SDR')) : 'SDR', libre = modoN === 'libre', des = modoN === 'desafios', ficha = ([k, b]) => { const X = D.AEROPUERTOS[k], n = Object.values(D.AEROPUERTOS).reduce((t, a) => t + a.dem[b.d], 0); return `<label class="base"><input type="radio" name="base" value="${k}" ${k === inicial ? 'checked' : ''}><span><strong>${X.nombre}</strong><em>${b.dificultad}</em></span><span class="det">${b.lema}</span><span class="det">Pista de ${num(b.pista)} m. ${num(Math.round(n / 100) * 100)} viajeros posibles al día. Rivales en ${b.vecino.nombre}.</span></label>`; };
    const modo = (k, t) => `<button type="button" data-modo="${k}" aria-pressed="${modoN === k}">${t}</button>`, nomV = $('nom') ? $('nom').value : 'Alas del Norte';
    dialogo(`<h2>${volver ? 'Nueva partida' : 'Elige dónde empieza tu aerolínea'}</h2><div class="fichas pest" role="group" aria-label="Modo de juego">${modo('campana', 'Campaña')}${modo('libre', 'Juego libre')}${modo('desafios', 'Desafíos')}</div><p>${des ? 'Partidas cortas que empiezan con un problema. Cada una tiene tres metas y da hasta tres estrellas.' : libre ? 'Empieza en cualquier aeropuerto del mundo, con el tamaño que quieras, y hazlo crecer.' : 'Tres aeropuertos preparados a medida.'}</p><form id="alta">${des ? '' : Gestion.modo()}${des ? Estrellas.elegir() : libre ? Elegir.html() : `<fieldset class="bases"><legend>Tu base</legend>${B.map(ficha).join('')}</fieldset>`}${des ? '' : '<label class="bn-guia"><input id="guiaBN" type="checkbox" checked> Inicio guiado · primeras tres semanas</label>'}<label>Nombre de la compañía<input id="nom" maxlength="28" value="${esc(nomV)}"></label>${volver && s.desafio ? `<label class="bn-guia"><input id="guardaN" type="checkbox" checked> Guardar antes la partida de ${esc(s.nombre)}, para poder continuarla</label><p id="avisoN"></p>` : volver ? `<p id="avisoN">La partida de ${esc(s.nombre)} se guardará y podrás continuarla desde Partidas.</p>` : ''}<div class="acc"><button class="pri">Empezar</button>${volver ? btn('luego', '', 'Seguir con la mía', '', 'type="button"') : ''}${btn('observar', '', 'Observar aeropuertos famosos', '', 'type="button"')}</div></form>`); $('dlg').classList.add('ancha'); $('dlg').classList.toggle('muyancha', libre); if (libre) Elegir.pon(); $('dlg').scrollTop = 0;
    $('dlg').querySelectorAll('[data-modo]').forEach(b => b.onclick = () => { modoN = b.dataset.modo; bienvenida(volver); $('dlg').querySelector(`[data-modo=${modoN}]`).focus(); });
    $('alta').onsubmit = e => { e.preventDefault(); const nom = ($('nom').value.trim() || 'Alas del Norte').slice(0, 28), b = des ? Estrellas.valor() : libre ? Elegir.id() : document.querySelector('[name=base]:checked').value, guardala = !$('guardaN') || $('guardaN').checked; if (volver && guardala) { const r = GP.guarda(s, 'pausa'); if (!r.ok) { $('avisoN').className = 'mal'; $('avisoN').textContent = r.msg; return; } } const sN = des ? M.des().empezar(b, nom) : Object.assign(Gestion.crea(nom, b), { guiada: $('guiaBN').checked }); $('dlg').close(); entra(sN); if (volver) nota(guardala ? 'Partida nueva. La anterior está en Partidas.' : 'Partida nueva.'); };
  }
  const ficha0 = () => ficha = vsel = precioTmp = claveV = soloV = null;

  // ---------- Cabecera y ayuda ----------
  const fDia = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  function cabecera() { $('nombre').textContent = s.nombre; $('reloj').textContent = fDia.format(M.fecha(s.t)) + ', ' + hora(s.t % M.DIA); $('caja').textContent = eur(s.caja); $('caja').className = s.caja < 0 ? 'mal' : ''; const dos = !!s.eco && s.eco.fase === 'aire'; $('cajaA').hidden = !dos; $('cajaT').textContent = dos ? 'Caja del aeropuerto' : 'Caja'; if (dos) $('caja2').textContent = eur(s.eco.aire); $('rep').textContent = Math.round(s.rep) + ' / 100'; }
  let pTxt = null;
  function pista() {
    if(Semana.jugando()){pTxt=null;$('pista').replaceChildren();return}
    let h = ''; const n = Object.keys(s.rutas).length, p = s.aviones.reduce((k, a) => k + a.plan.length, 0);
    if (Gestion.tierra(s)) { if (s.guiada !== false && !s.fin) h = Gestion.guia(s); }
    else if (s.guiada!==false && !s.fin && s.etapa === 1 && s.historial.length < 3) {
      if (!n) h = '<strong>Paso 1.</strong> Elige un destino en el mapa y abre tu primera ruta. ' + D.BASE.primeras + ' son buenas candidatas.';
      else if (!p) h = '<strong>Paso 2.</strong> Coloca vuelos en la semana de tu avión.' + (vista === 'horarios' ? '' : ' ' + btn('ir', 'horarios', 'Ir a Horarios'));
      else if (!vel && !s.historial.length && !s.semana.vuelos) h = s.ron ? '<strong>Paso 3.</strong> Prueba otras frecuencias o sigue el primer despegue. La meta exige 3 rutas con beneficio tras alquiler y 4 trayectos por ruta.' + btn('compararBN','','Comparar') : '<strong>Paso 3.</strong> Pon el tiempo en marcha para ver volar tu avión. ' + btn('vel', 3, 'Empezar a volar');
      else if (n < 3) h = '<strong>Objetivo.</strong> Necesitas tres rutas rentables. Reparte la semana de tu avión entre varios destinos.';
    }
    const u = s.historial[s.historial.length - 1];
    if (!h && u && !ReformaVista.activa(s) && !(u.fin && s.t - u.fin >= 2 * M.DIA) && (u.vuelos || s.eco) && s.t % M.SEM < 2 * M.DIA && !s.fin && vista !== 'compania' && vista !== 'semana') { const x = M.informe(s, u, s.historial[s.historial.length - 2]), c = x.cambios[0]; h = `<strong>${u.result >= 0 ? 'La semana pasada ganaste' : 'La semana pasada perdiste'} ${eur(Math.abs(u.result))}.</strong> ${c ? `Lo que más cambió: ${c.d ? D.DESTINOS[c.d].nombre : c.nombre}, ${c.por} (${mas(c.dif, eur)}).` : ''} ${btn('ir', 'compania', 'Ver por qué')}`; }
    const E = [], hasta = t => new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(M.fecha(t)); if (s.mundo.crisis && vista !== 'semana') E.push(`<b class="chapa grave">Crisis por resolver</b> ${btn('crisis', '', 'Decidir')}`);
    if (vista !== 'semana' && vista !== 'aeropuerto') for (const q of M.vid().pendientes(s)) E.push(`<b class="chapa">${q.titulo}</b> ${btn('vida', '', 'Decidir')}`); for (const e of M.vid().enMarcha(s)) E.push(`<b class="chapa">${M.vid().SUCESOS[e.tipo].corto}</b>`);
    for (const e of s.mundo.efectos) { if (s.t >= e.hasta) continue; const q = e.tipo === 'temporal' ? (e.cierra ? 'Vuelos cancelados por el temporal' : 'Temporal') + (s.t < e.desde ? ' mañana' : ' hoy') : e.tipo === 'huelga' ? (s.t < e.desde ? 'Paros desde mañana hasta el ' : 'Paros hasta el ') + hasta(e.hasta) : e.k > 1 ? 'Combustible un 35 % más caro' : 'Combustible a precio fijo'; E.push(`<b class="chapa">${q}</b>`); }
    if (E.length) h += (h ? ' ' : '') + `<span class="efectos">${E.join(' ')}</span>`;
    if (s.guiada!==false && !s.historial.length && !s.fin && !Semana.jugando() && h) h+=btn('guiaFin','','Ocultar guía','txt'); if (h !== pTxt) { $('pista').innerHTML = h && `<div>${h}</div>`; pTxt = h; }
  }

  // ---------- Mapa ----------
  function mejorEnLista(d) { const v = M.vuelosRuta(s, d), o = { mat: s.rutas[d].mat }, b = M.mejorPrecio(s, d, v, o); return b.margen - M.prever(s, d, v, o).margen >= 50 && b.precio !== s.rutas[d].precio ? `<small>Mejor: ${eur(b.precio)}</small>` : '<small class="bien">Precio adecuado</small>'; }
  const corto = m => D.MODELOS[m].corto, ZONAS = () => { const Z = D.BASE.zonas || { '': 'Todos', esp: 'España', eur: 'Europa', lej: 'Más lejos' }, hay = new Set(Object.values(D.DESTINOS).map(a => a.zona)); return Object.entries(Z).filter(([k]) => !k || hay.has(k)); }, tiron = n => n >= 180 ? 'Muchísimos viajeros' : n >= 100 ? 'Muchos viajeros' : n >= 55 ? 'Bastantes viajeros' : 'Pocos viajeros', llegan = d => s.aviones.some(a => M.puede(a.modelo, d));
  // Fila de un destino. En el juego libre también las hay de aeropuertos que no están en la lista inicial
  function filaD(d, conPais) {
    const X = D.DESTINOS[d], r = s.rutas[d], v = r && M.vuelosRuta(s, d).length, no = !r && !Object.values(D.MODELOS).some(m => M.KM[d] <= m.alcance);
    return `<li><button data-a="dest" data-v="${d}" data-k="dest-${d}"><span>${esc(X.nombre)}</span><span>${r ? eur(r.precio) : num(M.KM[d]) + ' km'}</span><small>${conPais ? esc(D.LIBRE.pais(X.pais)) + '. ' : ''}${r ? (v ? `Abierta, ${v} por semana` : 'Abierta, sin vuelos') : no ? 'Ningún avión llega tan lejos' : tiron(X.demanda)}</small>${v ? mejorEnLista(d) : !r && !no && !llegan(d) ? '<small>Necesitas otro avión</small>' : ''}</button></li>`;
  }
  function listaD() {
    if (D.BASE.libre && textoD.trim()) { const L = D.LIBRE.busca(textoD, 40).filter(a => a.cod !== D.BASE.cod); return L.length ? `<ul class="lista">${L.map(a => filaD(a.cod, true)).join('')}</ul>` : '<p class="gris">Ningún aeropuerto con ese nombre.</p>'; }
    let h = `<div class="fichas pest" role="group" aria-label="Zona">${ZONAS().map(([k, t]) => btn('zonad', k, t, '', `aria-pressed="${zonaD === k}"`)).join('')}</div><ul class="lista">${Object.keys(D.DESTINOS).filter(d => !zonaD || D.DESTINOS[d].zona === zonaD).sort((a, b) => !!s.rutas[b] - !!s.rutas[a] || M.KM[a] - M.KM[b]).map(d => filaD(d)).join('')}</ul>`;
    if (D.BASE.libre) { const L = D.LIBRE.GRANDES.map(a => a.cod).filter(c => c !== D.BASE.cod && !D.enLista(c) && (!zonaD || D.DESTINOS[c].zona === zonaD)).sort((a, b) => D.DESTINOS[b].demanda - D.DESTINOS[a].demanda || M.KM[a] - M.KM[b]); if (L.length) h += `<h3>Más aeropuertos</h3><p class="gris">De más a menos viajeros desde ${esc(D.BASE.nombre)}. Los más pequeños están en el buscador.</p>${masD ? `<ul class="lista">${L.slice(0, masD).map(d => filaD(d, true)).join('')}</ul>` : ''}${masD < L.length ? `<div class="acc">${btn('masd', '', masD ? 'Ver más' : `Ver los otros ${num(L.length)}`)}</div>` : ''}`; }
    return h;
  }
  function panel() {
    if (!dest) {
      return `<h2>Destinos</h2><p class="gris">Rutas desde ${D.BASE.nombre}</p>${D.BASE.libre ? `<label class="buscad" for="buscaD">Busca una ciudad, un país o un código<input id="buscaD" data-k="buscaD" type="search" autocomplete="off" placeholder="Vuela a cualquier aeropuerto" value="${esc(textoD)}"></label>` : ''}<div id="listaD">${listaD()}</div>`;
    }
    const X = D.DESTINOS[dest], r = s.rutas[dest], ref = M.precioRef(dest), T = D.TEMPORADA[X.est], alta = T.indexOf(Math.max(...T)), MES = i => new Intl.DateTimeFormat('es-ES', { month: 'long', timeZone: 'UTC' }).format(Date.UTC(2027, i, 1));
    const RV = M.mundo.reparto(s, dest).filter(q => q.id !== 'tu'); let h = `${btn('dest', '', 'Volver a destinos', 'txt')}<h2>${X.nombre}</h2><dl class="datos"><dt>Distancia</dt><dd>${num(M.KM[dest])} km</dd><dt>Viajeros</dt><dd>${tiron(X.demanda).replace(' viajeros', '')}, ${X.neg >= .5 ? 'sobre todo negocios' : X.neg >= .3 ? 'negocios y ocio' : 'sobre todo ocio'}</dd><dt>Mejor mes</dt><dd>${MES(alta)}</dd><dt>Precio habitual</dt><dd>${eur(ref)}</dd></dl>`;
    if (!r) {
      const LL = Object.keys(D.MODELOS).filter(m => M.puede(m, dest)), nadie = !Object.values(D.MODELOS).some(m => M.KM[dest] <= m.alcance), cortos = Object.keys(D.MODELOS).filter(m => M.KM[dest] > D.MODELOS[m].alcance).map(corto), sinPista = Object.keys(D.MODELOS).filter(m => D.MODELOS[m].pista > D.BASE.pista).map(corto);
      if (nadie) return h + `<p class="mal">Ningún avión llega tan lejos: el de más alcance hace ${num(Math.max(...Object.values(D.MODELOS).map(m => m.alcance)))} km.</p>`;
      if (M.soc.sabe(s, dest)) h += `<p class="bien">Aquí ya te conocen, porque vendes esta ciudad con tu código: empezarías con el ${Math.round(M.mat0(s, dest) * 100)} % de los viajeros.</p>`;
      h += `<h3>${LL.some(m => M.largo(m, dest)) ? 'Previsión con cada avión' : 'Previsión con un vuelo diario'}</h3><div class="tabla estrecha justa"><table style="min-width:0"><thead><tr><th>Avión</th>${LL.some(m => M.largo(m, dest)) ? '<th>Vuelos</th>' : ''}<th>Precio</th><th>Ocupación</th><th>Margen</th></tr></thead><tbody>${LL.map(m => { const p = M.mejorSemana(s, dest, m, M.mat0(s, dest)); return `<tr><td>${s.aviones.some(a => a.modelo === m) ? `<strong>${corto(m)}</strong>` : corto(m)}</td>${LL.some(z => M.largo(z, dest)) ? `<td>${p.n === 7 ? 'A diario' : p.n + ' días'}</td>` : ''}<td>${eur(p.precio)}</td><td>${pct(p.ocup)}</td><td class="${col(p.margen)}">${eur(p.margen)}</td></tr>`; }).join('')}</tbody></table></div><p class="gris">Margen inicial con la ruta nueva y antes de pagar el alquiler del avión${RV.length ? ', contando con los rivales' : ''}. En negrita, los que ya tienes.${cortos.length ? ` No llegan: ${cortos.join(', ')}.` : ''}${sinPista.length ? ` Necesitan más pista: ${sinPista.join(', ')}.` : ''}</p>${RV.length ? `<p><strong>${RV.map(q => `${M.RIVALES[q.id].nombre} ya vuela a ${X.nombre}`).join(' y ')}</strong>: ${RV.map(q => `${q.frec} veces por semana por ${eur(q.precio)}`).join('; ')}.</p>` : ''}${Gestion.competencia(s, dest)}<div class="acc">${btn('abrir', dest, 'Abrir ruta por ' + eur(X.apertura), 'pri', s.caja < X.apertura || s.fin ? 'disabled' : '')}</div>`;
    } else {
      const n = M.vuelosRuta(s, dest).length, ult = s.historial.length && s.historial[s.historial.length - 1].rutas[dest];
      h += `<h3><label for="precio">Precio del billete</label></h3><div class="precio"><input id="precio" data-k="precio" type="range" min="${Math.round(ref * .4)}" max="${Math.round(ref * 2.5)}" value="${r.precio}"><strong id="pval">${eur(r.precio)}</strong></div><div id="prev">${prevision()}</div>${asesor()}${Gestion.competencia(s, dest)}${competencia()}<h3>Por qué</h3><ul class="motivos">${M.explicar(s, dest).map(t => `<li>${t}</li>`).join('')}</ul>`;
      if (ult && ult.vuelos) h += `<h3>La semana pasada</h3><dl class="datos"><dt>Viajeros</dt><dd>${num(ult.pax)} (${pct(ult.pax / ult.plazas)})</dd><dt>Trayectos con retraso</dt><dd>${ult.tarde} de ${ult.vuelos}</dd><dt>Resultado con alquiler</dt><dd class="${col(ult.neto)}">${eur(ult.neto)}</dd></dl>`;
      h += `<div class="acc">${btn('irruta', dest, n ? 'Cambiar horarios' : 'Programar vuelos', 'pri')}${btn('cerrar', dest, confirma === 'cerrar-' + dest ? 'Confirmar cierre' : 'Cerrar ruta')}</div>`;
    } return h;
  }
  const mas = (n, f) => (n > 0 ? '+' : '') + f(n), puntos = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(Math.round(n * 100)) + (Math.abs(Math.round(n * 100)) === 1 ? ' punto' : ' puntos');
  function asesor() {
    ideas = []; const v = M.vuelosRuta(s, dest), r = s.rutas[dest]; if (!v.length) return '';
    const o = { mat: r.mat }, b = M.mejorPrecio(s, dest, v, o), hoy = M.prever(s, dest, v, o), g = b.margen - hoy.margen; ideas = M.consejos(s, dest);
    return `<div class="mejor"><p>Precio más rentable ahora</p><strong>${eur(b.precio)}</strong>${b.precio === r.precio || g < 50 ? '<p class="bien">Tu precio ya es el adecuado.</p>' : `<p>Ganarías <b class="bien">${eur(g)}</b> más por semana, con una ocupación del ${pct(b.ocup)}.</p>${btn('mejorprecio', b.precio, 'Usar este precio', 'pri')}`}${r.mat < .85 ? '<p class="gris">Revísalo cada semana: podrás subirlo a medida que la ruta se conozca.</p>' : ''}</div>
    <h3>Consejos para mejorar</h3>${ideas.length ? `<ul class="ideas">${ideas.map((c, i) => `<li><p>${esc(c.texto)}</p><p class="gris">Ocupación ${pct(c.ocup)} (${puntos(c.dOcup)}). <span class="${col(c.dMargen)}">${mas(c.dMargen, eur)} por semana</span></p>${c.accion ? btn('consejo', i, 'Aplicar') : btn('sustituir', M.vuelosRuta(s, dest).map(x => x.avion).sort((a, b) => D.MODELOS[M.avion(s, b).modelo].plazas - D.MODELOS[M.avion(s, a).modelo].plazas)[0], 'Ver el cambio de avión')}</li>`).join('')}</ul>` : '<p class="gris">No hay cambios de precio ni de horario que mejoren claramente esta ruta.</p>'}`;
  }
  const COL = id => id === 'tu' ? '#a3195b' : M.RIVALES[id].color, quien = id => id === 'tu' ? 'Tú' : M.RIVALES[id].nombre;
  const barra = L => `<div class="cuota" role="img" aria-label="${L.map(q => `${quien(q.id)} ${pct(q.cuota)}`).join(', ')}">${L.filter(q => q.cuota > 0).map(q => `<i style="flex:${q.cuota};background:${COL(q.id)}" title="${quien(q.id)}: ${pct(q.cuota)}"></i>`).join('')}</div>`;
  function competencia() {
    const L = M.mundo.reparto(s, dest), r = s.rutas[dest], hay = L.length > 1, pub = r.promo > s.t;
    return `<h3>Competencia</h3>${hay ? `${barra(L)}<div class="tabla estrecha"><table style="min-width:0"><thead><tr><th>Compañía</th><th>Precio</th><th>Vuelos</th><th>Viajeros</th></tr></thead><tbody>${L.map(q => `<tr><td><i class="punto" style="background:${COL(q.id)}"></i>${quien(q.id)}</td><td>${eur(q.precio)}</td><td>${q.frec}</td><td>${pct(q.cuota)}</td></tr>`).join('')}</tbody></table></div><p class="gris">Reparto de quienes salen de ${D.BASE.nombre}.${L.some(q => q.id !== 'tu' && !q.casa) ? ` Un rival que vuela desde ${D.BASE.vecino.nombre} atrae a menos gente que uno en tu aeropuerto.` : ''}</p>` : '<p class="gris">Ningún rival vuela a este destino por ahora.</p>'}<div class="acc">${pub ? `<p class="bien">Campaña en marcha: quedan ${Math.ceil((r.promo - s.t) / M.DIA)} días.</p>` : btn('promo', dest, 'Campaña de 4 semanas por ' + eur(M.CAMPANA), '', s.caja < M.CAMPANA || s.fin ? 'disabled' : '')}</div>${pub ? '' : '<p class="gris">Atrae un 15 % más de viajeros y te refuerza frente a los rivales.</p>'}`;
  }
  function rivales() {
    const W = s.mundo, MIAS = Object.keys(s.rutas).filter(d => M.vuelosRuta(s, d).length), comp = MIAS.map(d => ({ d, L: M.mundo.reparto(s, d) })).filter(q => q.L.length > 1).sort((a, b) => a.L[0].cuota - b.L[0].cuota), f = t => new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(M.fecha(t));
    return `<div class="ancho"><h2>Rivales</h2><p class="titular">${!MIAS.length ? 'Cuando programes vuelos verás aquí cómo te afecta cada rival.' : comp.length ? `En tus rutas te quedas con el ${pct(M.mundo.cuota(s))} de los viajeros de ${D.BASE.nombre}. Compites en ${comp.length} de ${MIAS.length}.` : 'Nadie compite todavía en tus rutas.'}</p>
    ${comp.length ? `<section><h3>Dónde os disputáis viajeros</h3><div class="duelos">${comp.map(({ d, L }) => `<div><button class="txt" data-a="verruta" data-v="${d}">${D.DESTINOS[d].nombre}</button>${barra(L)}<span>${L.map(q => `<i class="punto" style="background:${COL(q.id)}"></i>${quien(q.id)} ${pct(q.cuota)}, ${eur(q.precio)}`).join('<br>')}</span></div>`).join('')}</div></section>` : ''}
    <div class="cols" style="margin-top:22px">${Object.entries(M.RIVALES).map(([k, R]) => { const v = W.rivales[k], rs = Object.entries(v.rutas), mio = M.bol.parte(s, k); if (v.fus) return `<article class="ficha" style="border-top:5px solid ${R.color}"><h3>${R.nombre}</h3><p style="margin-top:8px">Ahora forma parte de tu compañía y ya no compite contigo.</p><div class="acc">${btn('ir', 'acciones', 'Ver en Acciones')}</div></article>`; return `<article class="ficha" style="border-top:5px solid ${R.color}"><h3>${R.nombre}</h3><p class="gris">${R.tipo}, con ${D.MODELOS[R.modelo].nombre}</p><p style="margin-top:8px">${R.lema}</p><dl class="datos"><dt>Reputación</dt><dd>${Math.round(v.rep)} / 100</dd><dt>Última semana</dt><dd class="${col(v.res)}">${v.res ? eur(v.res) : '–'}</dd><dt>Acciones tuyas</dt><dd>${mio} %</dd></dl>${rs.length ? `<div class="tabla estrecha" style="margin-top:12px"><table style="min-width:0"><thead><tr><th>Ruta</th><th>Precio</th><th>Vuelos</th><th>Resultado</th></tr></thead><tbody>${rs.map(([d, r]) => `<tr><td>${D.DESTINOS[d].nombre}${r.guerra > s.t ? '<br><small class="mal">Guerra de precios</small>' : ''}${M.mundo.enCasa(s, k, d) ? '<br><small>Desde tu aeropuerto</small>' : ''}</td><td>${eur(r.precio)}</td><td>${r.frec}</td><td class="${col(r.margen)}">${r.margen ? eur(r.margen) : '–'}</td></tr>`).join('')}</tbody></table></div>` : '<p style="margin-top:12px">Todavía no vuela cerca de ti.</p>'}</article>`; }).join('')}
    <article class="ficha"><h3>Crisis vividas</h3>${W.hechos.length ? `<ul class="cambios">${W.hechos.slice(0, 6).map(h => `<li><span>${M.titulo(h.tipo)}<br><small>${f(h.t)}. ${esc(h.opcion)}</small></span><span>${h.coste ? eur(-h.coste) : 'Sin pago'}</span></li>`).join('')}</ul>` : '<p class="gris" style="margin-top:8px">Ninguna por ahora. Un avión libre, un hangar, dinero en caja y margen en los horarios ayudan cuando llegan.</p>'}</article></div></div>`;
  }
  function prevision() { const v = M.vuelosRuta(s, dest); if (!v.length) return '<p class="gris">Programa vuelos para ver la previsión.</p>'; const p = M.prever(s, dest, v, { precio: precioTmp || s.rutas[dest].precio, mat: s.rutas[dest].mat }), u = M.umbralPrevisto(s, dest, precioTmp), cx = M.cia.prevision(s).rutas[dest] || { pax: 0, neto: 0 }, so = M.soc.prevision(s).rutas[dest] || { pax: 0, neto: 0 }; return `<dl class="datos"><dt>Idas y vueltas</dt><dd>${v.length} · ${v.length*2} trayectos</dd><dt>Ocupación esta semana</dt><dd>${pct(p.ocup)}</dd><dt>Con la ruta consolidada</dt><dd>${pct(M.prever(s,dest,v,{precio:precioTmp || s.rutas[dest].precio,mat:1}).ocup)}</dd><dt>Dejan los vuelos</dt><dd>${eur(p.margen)}</dd><dt>Parte del alquiler del avión</dt><dd>${eur(-u.alq)}</dd>${cx.pax >= 1 ? `<dt>Viajeros en conexión (${num(cx.pax)})</dt><dd>${eur(cx.neto)}</dd>` : ''}${so.pax >= 1 ? `<dt>Viajeros de socios (${num(so.pax)})</dt><dd>${eur(so.neto)}</dd>` : ''}<dt><strong>Ruta tras alquiler · ahora</strong></dt><dd class="${col(u.neto + cx.neto + so.neto)}"><strong>${eur(u.neto + cx.neto + so.neto)}</strong></dd></dl>${necesita(u)}`; }
  function necesita(u) { const l = Math.floor(u.lleva), n = Math.ceil(u.necesita), t = n > u.plazas ? `Con este precio, ni el avión lleno (${Math.round(u.plazas)} plazas) cubriría los gastos.` : `Llevas ${l} viajeros por vuelo y necesitas ${n} para no perder.`; return `<div style="margin-top:12px"><p>${t}</p><div class="medidor ${u.lleva < u.necesita ? 'lleno' : ''}"><i style="width:${Math.min(100, u.lleva / u.plazas * 100)}%"></i>${n > u.plazas ? '' : `<b style="left:${u.necesita / u.plazas * 100}%"></b>`}</div><p class="gris">La barra es la ocupación; la marca, lo que necesitas.</p></div>`; }

  // ---------- Vuelos: panel de salidas y llegadas ----------
  function tablero() {
    const Q = M.panelVuelos(s), hoy = fDia.format(M.fecha(s.t + (Q.manana ? M.DIA : 0))), nomD = soloV && D.DESTINOS[soloV].nombre, hh = t => hora(((t % M.DIA) + M.DIA) % M.DIA);
    const tabla = (tit, L, col, vacio) => {
      L = L.filter(q => !soloV || q.ciudad === nomD); const V = todoV ? L : L.filter(q => !q.fin || q.fin > s.t - 45);
      return `<section class="tablero"><h3>${tit}<span>${hh(s.t)}</span></h3><table><thead><tr><th>Hora</th><th>${col === 'Puerta' ? 'Destino' : 'Origen'}</th><th>Vuelo</th><th>${col}</th><th>Estado</th></tr></thead><tbody>${V.map(q => `<tr class="${q.estado.tono && 'v-' + q.estado.tono}${claveV === q.clave ? ' sel' : ''}" data-fila="${q.clave}"><td>${hh(q.t)}</td><td><button data-a="vuelo" data-v="${q.clave}" data-k="${tit}-${q.clave}" aria-pressed="${claveV === q.clave}">${esc(q.ciudad)}</button><small><i class="punto" style="background:${q.propio ? '#e0498f' : q.rival ? M.RIVALES[q.rival].color : '#4fb09b'}"></i>${esc(q.cia)}, ${corto(q.modelo)}</small></td><td>${esc(q.cod)}</td><td>${q.puerta || '–'}</td><td class="es">${q.estado.texto}${q.estado.hora ? ' ' + hh(q.estado.hora) : ''}</td></tr>`).join('') || `<tr><td colspan="5" class="nada">${L.length ? 'No quedan más por hoy.' : vacio}</td></tr>`}</tbody></table></section>`;
    };
    return `<h2>Vuelos de ${Q.manana ? 'mañana' : 'hoy'} en ${D.BASE.nombre}</h2>${ReformaVista.aviso(s)}<p class="gris">${hoy[0].toUpperCase() + hoy.slice(1)}. Pulsa un vuelo para seguirlo en el mapa.</p>${claveV&&Q.salidas.some(q=>q.propio&&q.clave===claveV)?btn('seguirBN',claveV,'Seguir en la terminal','pri'):''}<div class="acc">${btn('todov', '', todoV ? 'Solo los próximos' : 'Ver todo el día', '', `aria-pressed="${todoV}"`)}${soloV ? btn('solov', '', `Quitar filtro: ${nomD}`) : ''}</div>${tabla('Salidas', Q.salidas, 'Puerta', 'Ningún vuelo programado.')}${tabla('Llegadas', Q.llegadas, 'Puesto', 'Ningún vuelo programado.')}`;
  }
  let tabTxt = '', tabT = 0;
  function ponTablero() { const real = s; let h; s = vista_(); try { h = tablero(); } finally { s = real; } if (h === tabTxt && $('panel').childElementCount) return; const act = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.k : null, t = $('panel').scrollTop; tabTxt = h; $('panel').innerHTML = h; $('panel').scrollTop = t; if (act) { const e = $('panel').querySelector(`[data-k="${CSS.escape(act)}"]`); if (e) e.focus({ preventScroll: true }); } }

  // ---------- Horarios ----------
  const izq = m => (m - M.ABRE) / SPAN * 100, codAvion = () => M.avion(s, av) || (av = s.aviones[0] && s.aviones[0].id, s.aviones[0]);
  // Hora de llegada; +1 si es al día siguiente
  const horaL = (a, d, dep) => { const r = M.llega(a.modelo, d, dep), n = Math.floor(r / M.DIA); return hora(r % M.DIA) + (n ? ` +${n}` : ''); };
  function cuandoLlega(a, p) { const r = M.llega(a.modelo, p.dest, p.dep), n = Math.floor(r / M.DIA), w = M.noche(a.modelo, p.dest, p.dep); return n ? `Llega a ${D.BASE.nombre} el ${DIAS[(p.dia + n) % 7].toLowerCase()} a las ${hora(r % M.DIA)}. ${w ? `Espera ${dur(w)} en destino para no aterrizar con el aeropuerto cerrado. ` : ''}` : ''; }
  // Trozos de un vuelo en la parrilla: el del día de salida y, si vuelve otro día, su continuación en los siguientes
  function tramos(a, d, dep) {
    const r = M.llega(a.modelo, d, dep), fin = r + M.giroBase(a.modelo, s), L = [], css = (x, y) => `left:${izq(x)}%;width:${(y - x) / SPAN * 100}%`; if (r <= M.CIERRA) return [{ mas: 0, css: css(dep, fin) + `;--fin:${(r - dep) / (fin - dep) * 100}%` }];
    for (let n = 0; n * M.DIA + M.ABRE < fin; n++) { const x = n ? M.ABRE : dep, y = Math.min(M.CIERRA, fin - n * M.DIA); L.push({ mas: n, css: css(x, y) + `;--fin:${Math.max(0, Math.min(100, (r - n * M.DIA - x) / (y - x) * 100))}%`, sigue: fin - n * M.DIA > M.CIERRA }); } return L;
  }
  // Ratos en que la pista ya está cogida, al pie de cada día
  let opsP = null, opsD = {}, opsK = '';
  function pistaDia(dia) {
    const k = JSON.stringify([s.aviones.map(a => a.plan.map(p => [p.dia, p.dep, p.dest])), s.apt.contratos.map(c => [c.id, c.hora]), s.apt.rev]); if (k !== opsK) { opsK = k; opsD = {}; opsP = M.ops.operan(s); }
    return (opsD[dia] = opsD[dia] || M.ops.ocupadas(s, dia, opsP)).map(r => { const q = r.ops.map(o => `${hora(o.t % M.DIA)} ${o.sale ? 'despega' : 'aterriza'} ${o.aer || D.DESTINOS[o.dest].nombre}`).join(', '); return `<i class="pocup" style="left:${izq(Math.max(M.ABRE, r.a))}%;width:${(Math.min(M.CIERRA, r.b) - Math.max(M.ABRE, r.a)) / SPAN * 100}%" title="Pista ocupada: ${esc(q)}"></i>`; }).join('');
  }
  function bloqueHTML(a, p, dia) {
    const X = D.DESTINOS[p.dest], h = horaL(a, p.dest, p.dep), n = Math.floor(M.llega(a.modelo, p.dest, p.dep) / M.DIA), voz = `${X.nombre}, ${DIAS[p.dia]}, de ${hora(p.dep)} a ${h.split(' ')[0]}${n ? ' del ' + DIAS[(p.dia + n) % 7].toLowerCase() : ''}`;
    return tramos(a, p.dest, p.dep).filter(t => (p.dia + t.mas) % 7 === dia).map(t => `<button class="vuelo${t.mas ? ' sigue' : ''}${t.sigue ? ' parte' : ''}" data-pid="${p.id}" data-k="v-${p.id}-${t.mas}" aria-pressed="${vsel === p.id}" aria-label="${voz}${t.mas ? ', continuación' : ''}" title="${voz}" style="${t.css}">${X.nombre}<small>${t.mas ? t.sigue ? 'Sigue fuera' : `Vuelve ${h.split(' ')[0]}` : `${hora(p.dep)}–${h}`}</small></button>`).join('');
  }
  function horarios() {
    const a = codAvion(); if (!a) return '<div class="ancho"><h2>Horarios</h2><p>No tienes aviones. Alquila uno en Flota.</p></div>';
    const rutas = Object.keys(s.rutas), hoy = Math.floor(s.t / M.DIA) % 7, p = a.plan.find(x => x.id === vsel), usadas = [...new Set(a.plan.map(x => x.dest))];
    const total = rutas.reduce((n, d) => n + M.prever(s, d,null,{mat:s.rutas[d].mat}).margen, 0), alq = M.alquilerSemanal(s), est = M.estructura(s), A = M.apt(s), ult = s.historial[s.historial.length - 1], aer = ult && ult.netoApt != null ? ult.netoApt : -A.mant - P.sueldos(s.apt), cx = M.cia.prevision(s).neto, ac = M.soc.prevision(s).neto - M.soc.cuotas(s) + s.apt.contratos.reduce((n, c) => n + (c.cod ? P.nd(c) * (c.fia || 1) * M.soc.marca(s, c).com : 0), 0), tri = s.aviones.reduce((n, a) => n + M.cia.ahorro(s, a), 0) - s.cia.trip.filter(t => !t.av).reduce((n, t) => n + t.sueldo, 0), cuo = s.cia.ali && ult ? -ult.ing * M.AL.ALIANZAS[s.cia.ali.id].cuota : 0, res = total - alq - est + aer + cx + ac + tri + cuo, an = M.analizar(s);
    const escenario=k=>res-total+rutas.reduce((n,d)=>n+M.prever(s,d,null,{mat:k==null?1:s.rutas[d].mat*k}).margen,0);
    let info = '<p class="gris">Arrastra una ruta hasta el día y la hora que quieras. También puedes pulsar la ruta y después el hueco.</p>';
    if (ficha) info = `<p><strong>${D.DESTINOS[ficha].nombre}</strong> seleccionado: pulsa en la parrilla para colocarlo. El avión estará ocupado ${dur(M.rotacion(a.modelo, ficha, s))}.${M.largo(a.modelo, ficha) ? ' Al ser un vuelo largo, puede salir por la tarde y volver otro día.' : ''}</p>`;
    if (p) { const V = M.vuelosRuta(s, p.dest), i = V.findIndex(v => v.id === p.id), q = M.demanda(s, p.dest, V, { mat: s.rutas[p.dest].mat })[i], pl = M.plazas(a), oc = x => pct(Math.min(.97, x / pl)); info = `<strong>${D.DESTINOS[p.dest].nombre}, ${DIAS[p.dia].toLowerCase()} a las ${hora(p.dep)}</strong><p class="gris">Vuelta desde ${D.DESTINOS[p.dest].nombre} a las ${hora((p.dep + M.bloque(a.modelo, p.dest) + D.MODELOS[a.modelo].giro + M.noche(a.modelo, p.dest, p.dep)) % M.DIA)}, hora de ${D.BASE.nombre}. ${cuandoLlega(a, p)}Ocupación prevista: ida ${oc(q.ida)}, vuelta ${oc(q.vuelta)}.</p><div class="acc">${btn('mueve', -15, '15 min antes')}${btn('mueve', 15, '15 min después')}${btn('quitar', p.id, 'Quitar vuelo')}</div>`; }
    return `<div class="ancho"><h2>Horarios</h2><div class="bn-line"><b>Semana estimada <span class="${col(res)}">${eur(res)}</span></b><span>${a.plan.length} idas y vueltas · ${a.plan.length*2} trayectos</span><span>${usadas.map(d=>d+' '+pct(M.prever(s,d,null,{mat:s.rutas[d].mat}).ocup)+' ahora / '+pct(M.prever(s,d).ocup)+' consolidada').join(' · ')}</span></div><div class="fichas" role="group" aria-label="Avión">${s.aviones.map(x => btn('avion', x.id, esc(x.nombre) + ' · ' + D.MODELOS[x.modelo].nombre, '', `aria-pressed="${x.id === a.id}"`)).join('')}</div>
    ${rutas.length ? `<div class="fichas" role="group" aria-label="Rutas para programar">${rutas.map(d => { const ok = M.puede(a.modelo, d); return `<button class="chip" data-chip="${d}" data-k="chip-${d}" aria-pressed="${ficha === d}" ${ok ? '' : 'disabled'}>${D.DESTINOS[d].nombre}${ok ? '' : ' (no llega)'}</button>`; }).join('')}</div>` : `<p>Aún no tienes rutas. ${btn('ir', 'mapa', 'Abrir una en el mapa', 'txt')}</p>`}
    <div class="sel">${info}</div>
    <div class="desliza"><div class="rejilla"><div class="horas"><div></div><div>${[7, 9, 11, 13, 15, 17, 19, 21, 23].map(h => `<span style="left:${izq(h * 60)}%">${h}:00</span>`).join('')}</div></div>${DIAS.map((d, i) => `<div class="dia ${i === hoy ? 'hoy' : ''}"><div>${d}${a.plan.some(x => x.dia === i) ? btn('repetir', i, 'Copiar', 'rep', `aria-label="Copiar ${d.toLowerCase()} a toda la semana" title="Copiar a toda la semana"`) : ''}</div><div class="fila" data-dia="${i}">${a.plan.slice().sort((x, y) => x.dep - y.dep).map(x => bloqueHTML(a, x, i)).join('')}${pistaDia(i)}</div></div>`).join('')}</div></div><p class="gris leyp"><i class="lp"></i>${M.ops.lento(s) ? 'Pista ocupada: a esas horas no puede despegar ni aterrizar nadie más.' : 'Pista ocupada: si despegas a esas horas, tendrás que esperar.'} Pasa por encima para ver quién la usa.</p>
    <div class="acc">${btn('compararBN','','Comparar planes')}${btn('rellenar', a.id, 'Rellenar huecos', 'pri', rutas.length ? '' : 'disabled')}${btn('rehacer', a.id, 'Rehacer la semana', '', rutas.length && a.plan.length ? '' : 'disabled')}${btn('traspaso', a.id, 'Pasar o copiar a otro avión', '', a.plan.length ? '' : 'disabled')}${s.aviones.some(q => q.plan.length) ? btn('pun', 'aire:', 'Separar los vuelos') : ''}${a.plan.length || a.rel ? '' : btn('pun', 'reserva:' + a.id, a.reserva ? 'Quitar de reserva' : 'Dejar de reserva')}${btn('vaciar', a.id, confirma === 'vaciar-' + a.id ? 'Confirmar vaciado' : 'Vaciar semana', '', a.plan.length ? '' : 'disabled')}<span class="gris">«Rellenar huecos» pone un vuelo al día en cada ruta, a la misma hora si puede. Añade el segundo solo si los demás van llenos. Si hay pocos viajeros, vuela en días alternos. Deja un cuarto de hora libre entre vuelos. «Separar los vuelos» da más aire a toda la flota sin quitar ninguno.${a.plan.length ? '' : ' Un avión de reserva sale cuando otro se retrasa mucho o se avería.'}</span></div>
    ${an.pico.uso > 1 || an.peor.min >= 5 ? `<p class="mal" style="margin-top:12px">${an.pico.uso > 1 ? `El ${DIAS[an.pico.dia].toLowerCase()} hacia las ${hora(an.pico.t)} coinciden ${num(an.pico.pax)} viajeros y ${an.pico.freno} atiende a unos ${num(an.pico.cap)} por hora.` : ''} ${an.peor.min >= 5 ? `El ${DIAS[an.peor.dia].toLowerCase()} a las ${hora(an.peor.t)} varios aviones se disputan la pista.` : ''} Separa esos vuelos, o añade puestos de atención y personal en el aeropuerto.</p>` : ''}
    <div class="cols" style="margin-top:22px"><div><h3 style="margin-top:0">Rutas de este avión</h3><p class="gris">Idas y vueltas del avión y del conjunto de la red. Margen y ocupación de toda la ruta.</p>${usadas.length ? `<div class="tabla"><table style="min-width:0"><thead><tr><th>Ruta</th><th>Avión / red</th><th>Ahora / consolidada</th><th>Margen actual</th></tr></thead><tbody>${usadas.map(d => { const q = M.prever(s, d,null,{mat:s.rutas[d].mat}); return `<tr><td>${D.DESTINOS[d].nombre}</td><td>${a.plan.filter(p=>p.dest===d).length} / ${M.vuelosRuta(s,d).length}</td><td>${pct(q.ocup)} / ${pct(M.prever(s,d).ocup)}</td><td class="${col(q.margen)}">${eur(q.margen)}</td></tr>`; }).join('')}</tbody></table></div>` : '<p class="gris">Sin vuelos todavía.</p>'}</div>
    <div><h3 style="margin-top:0">Previsión semanal de la compañía</h3><dl class="datos"><dt>Margen de las rutas</dt><dd>${eur(total)}</dd><dt>Conexiones</dt><dd>${eur(cx)}</dd>${ac ? `<dt>Acuerdos con otras compañías</dt><dd>${eur(ac)}</dd>` : ''}${s.cia.trip.length ? `<dt>${tri >= 0 ? 'Ahorro' : 'Coste extra'} por tripulación propia</dt><dd>${eur(tri)}</dd>` : ''}${cuo ? `<dt>Cuota de la alianza</dt><dd>${eur(cuo)}</dd>` : ''}<dt>Alquiler de aviones</dt><dd>${eur(-alq)}</dd><dt>Estructura</dt><dd>${eur(-est)}</dd><dt>Aeropuerto</dt><dd>${eur(aer)}</dd><dt><strong>Resultado actual</strong></dt><dd class="${col(res)}"><strong>${eur(res)}</strong></dd><dt>Con rutas consolidadas</dt><dd>${eur(escenario(null))}</dd><dt>Inversión neta ya pagada esta semana</dt><dd>${eur(-s.semana.inv)}</dd></dl>
    <p class="bn-line">Si la demanda varía un 10 % en cada sentido, el resultado iría de ${eur(escenario(.9))} a ${eur(escenario(1.1))}. Solo cambia el margen de los vuelos.</p><p class="gris">Con la demanda de hoy en ${new Intl.DateTimeFormat('es-ES', { month: 'long', timeZone: 'UTC' }).format(M.fecha(s.t))} y sin intereses. Aeropuerto según ${ult ? 'el último cierre' : 'gastos fijos, sin ventas todavía'}. Caja tras las inversiones ya pagadas · ${eur(s.caja)}. Las aperturas no se restan dos veces.</p></div></div></div>`;
  }

  // ---------- Flota ----------
  function estado(a) { const f = a.vuelo; if (s.t < a.entrega) return `Llega en ${Math.ceil((a.entrega - s.t) / M.DIA)} días`; if (a.parado > s.t && !f) { const n = Math.ceil((a.parado - s.t) / M.DIA); return `En reparación: ${n === 1 ? 'queda un día' : `quedan ${n} días`}`; } if (!f) return !a.puesto ? 'Esperando un puesto' : a.serv && !a.serv.t1 ? `En ${D.BASE.nombre}, esperando equipo de rampa` : a.serv && a.libre > s.t ? `En ${D.BASE.nombre}, preparándose` : s.apt.vuelos.some(v => v.av === a.id && v.abierto) ? `Embarcando en ${D.BASE.nombre}` : `En ${D.BASE.nombre}`; const n = D.DESTINOS[f.dest].nombre; return { rodOut: `Saliendo hacia ${n} con ${f.pax} viajeros`, rodIn: 'Llegando a su puesto', ida: `Volando a ${n} con ${f.pax} viajeros`, escala: `En ${n}`, vuelta: `Volviendo de ${n} con ${f.pax} viajeros`, circuito: 'Esperando pista o puesto para aterrizar' }[f.fase]; }
  function flota() {
    return `<div class="ancho"><h2>Flota</h2><p class="gris">Comprar un avión que ya usas baja su coste semanal un 55 %. Pierde valor cada año, así que compensa si te sobra dinero y piensas quedártelo.</p><div class="cols" style="margin-top:14px">${s.aviones.map(a => { const h = a.plan.reduce((n, p) => n + 2 * M.bloque(a.modelo, p.dest), 0) / 60; return `<article class="ficha"><h3>${esc(a.nombre)}</h3><p class="gris">${D.MODELOS[a.modelo].nombre}${a.propio != null ? ', en propiedad' : ''}</p><p style="margin-top:8px" data-estado="${a.id}">${estado(a)}</p><dl class="datos"><dt>Cabina ${M.AL.CABINAS[a.cab || 'normal'].nombre.toLowerCase()}</dt><dd>${M.plazas(a)} asientos</dd><dt>Horas de vuelo por semana</dt><dd>${Math.round(h)}</dd><dt>${a.propio != null ? 'Seguro y revisiones, por semana' : 'Alquiler semanal'}</dt><dd>${eur(M.alqAvion(a))}</dd>${a.propio != null ? `<dt>Vale ahora</dt><dd>${eur(M.valorAvion(s, a))}</dd>` : `<dt>Precio de compra</dt><dd>${eur(D.MODELOS[a.modelo].precio)}</dd>`}</dl>${M.cam.quieto(s, a) ? Mesa.pendiente(a) + '</article>' : `<div class="acc">${btn('horario', a.id, 'Ver horario')}${s.t >= a.entrega ? btn('sustituir', a.id, 'Cambiar de modelo', '', s.fin ? 'disabled' : '') : ''}${a.propio != null ? btn('devolver', a.id, confirma === 'devolver-' + a.id ? 'Confirmar venta' : 'Vender') : btn('comprar', a.id, confirma === 'comprar-' + a.id ? 'Confirmar compra' : 'Comprar', '', s.t < a.entrega || s.caja < D.MODELOS[a.modelo].precio || s.fin ? 'disabled' : '') + btn('devolver', a.id, confirma === 'devolver-' + a.id ? 'Confirmar por ' + eur(D.MODELOS[a.modelo].alquiler * 2) : 'Devolver')}</div></article>`}`; }).join('') || '<p>No tienes aviones.</p>'}</div>
    <h2 style="margin-top:36px">Alquilar un avión</h2><p class="gris">El pago inicial cubre la entrega y la formación. Tarda cinco días en llegar y necesita un puesto de su tamaño libre: usas ${s.aviones.length} de ${M.apt(s).total}.${s.eco ? ' Cada avión que añades pide una entrada mayor que el anterior, hasta el noveno.' : ''}</p><div class="cols" style="margin-top:14px">${Object.entries(D.MODELOS).map(([k, m]) => `<article class="ficha"><h3>${m.nombre}</h3><p class="gris">${m.lema}</p><dl class="datos"><dt>Asientos</dt><dd>${m.plazas}</dd><dt>Alcance</dt><dd>${num(m.alcance)} km</dd><dt>Destinos a los que llega</dt><dd>${Object.keys(D.DESTINOS).filter(d => M.KM[d] <= m.alcance).length} de ${Object.keys(D.DESTINOS).length}</dd><dt>Combustible por asiento y 100 km</dt><dd>${(m.fuel / m.vel / m.plazas * 125).toFixed(1).replace('.', ',')} l</dd><dt>Pista necesaria</dt><dd class="${m.pista > D.BASE.pista ? 'mal' : ''}">${num(m.pista)} m</dd><dt>Puesto</dt><dd>${['', 'Pequeño', 'Grande', 'Largo radio'][m.tam]}</dd><dt>Alquiler semanal</dt><dd>${eur(m.alquiler)}</dd><dt>Pago inicial</dt><dd>${eur(M.entrada(k, s))}</dd></dl>${s.caja >= M.entrada(k, s) && M.justo(s, k) != null ? `<p class="mal">Te quedarían ${eur(M.justo(s, k))}: no cubre cuatro semanas de alquileres y gastos. Las rutas nuevas tardan en llenarse.</p>` : ''}<div class="acc">${m.pista > D.BASE.pista ? btn('necesito', 'pista', 'Alargar la pista') : M.cabe(s, k) ? btn('alquilar', k, 'Alquilar', 'pri', s.caja < M.entrada(k, s) || s.aviones.length >= M.MAX_AVIONES || s.fin ? 'disabled' : '') : btn('necesito', ['', 'puesto', 'puestoG', 'puestoX'][m.tam], 'Construir un puesto')}</div></article>`).join('')}</div></div>`;
  }

  // ---------- Informe semanal ----------
  function informe(u, ant) {
    const I = M.informe(s, u, ant), max = Math.max(1, ...I.partidas.map(p => p.valor), u.result), min = Math.min(0, ...I.partidas.map(p => p.valor), u.result), R = max - min, cero = -min / R * 100, C = u.causas, tot = C ? Object.values(C).reduce((a, b) => a + b, 0) : 0;
    const fila = (n, v, d, c = '') => `<div class="${c}"><span>${n}${d ? `<small>${d}</small>` : ''}</span><span class="pista-b" style="--cero:${cero}%" title="${eur(v)}"><i class="${v < 0 ? 'neg' : ''}" style="left:${v < 0 ? (v - min) / R * 100 : cero}%;width:${Math.abs(v) / R * 100}%"></i></span><span class="val">${mas(v, eur)}</span></div>`;
    const tit = !Object.keys(u.rutas).length ? `Aún no tienes rutas propias: ${I.fijos < 0 ? 'los gastos pudieron más que lo que dejaron el aeropuerto y las ayudas' : 'es lo que dejan el aeropuerto y las ayudas, ya pagados los gastos'}.` : I.margen >= 0 ? `Tus rutas dejaron ${eur(I.margen)} después de pagar los aviones, y los gastos generales ${I.fijos < 0 ? `restaron ${eur(-I.fijos)}` : `sumaron ${eur(I.fijos)}`}.` : `Tus rutas perdieron ${eur(-I.margen)} después de pagar los aviones, y los gastos generales ${I.fijos < 0 ? `restaron otros ${eur(-I.fijos)}` : `sumaron ${eur(I.fijos)}`}.`;
    const nomb = { averia: ['Averías e imprevistos', 'Un hangar las reduce.'], arrastre: ['Retraso del vuelo anterior', 'Deja más hueco entre vuelos.'], terminal: ['Embarque lento', 'Acorta las colas y los paseos en la terminal.'], rampa: ['Sin equipo de rampa', 'Contrata más equipos.'], pista: ['Espera por la pista', 'Mira Construir, Pista y terreno.'], puesto: ['Sin puesto libre', 'Construye otro puesto.'] };
    return `<section><h3>${u.result >= 0 ? 'Por qué ganaste' : 'Por qué perdiste'} ${eur(Math.abs(u.result))} la semana pasada</h3><p class="titular">${tit}</p><div class="balance">${I.partidas.map(p => { const r = p.d && I.rutas.find(x => x.d === p.d); return fila(p.d ? D.DESTINOS[p.d].nombre : p.nombre, p.valor, r ? r.causa : p.tipo === 'apt' && u.netoApt != null ? `Ingresa ${eur(u.com + u.coches + u.contr)} y cuesta ${eur(u.apt + u.suel)}.` : ''); }).join('')}${fila('Resultado', u.result, '', 'total')}</div><div class="cols" style="margin-top:18px">${I.dif != null ? `<div><h3>Qué cambió respecto a la semana anterior</h3><p>${I.dif >= 0 ? 'Mejoraste' : 'Empeoraste'} ${eur(Math.abs(I.dif))}.</p>${I.cambios.length ? `<ul class="cambios">${I.cambios.map(c => `<li><span>${c.d ? D.DESTINOS[c.d].nombre : c.nombre}<br><small>${c.por[0].toUpperCase() + c.por.slice(1)}</small></span><span class="${col(c.dif)}">${mas(c.dif, eur)}</span></li>`).join('')}</ul>` : '<p class="gris">Ningún cambio importante.</p>'}</div>` : ''}${tot ? `<div><h3>De dónde vienen los retrasos</h3><p>Puntualidad: ${pct(u.punt)}.</p><ul class="cambios">${Object.entries(C).filter(x => x[1]).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<li><span>${nomb[k][0]}<br><small>${nomb[k][1]}</small></span><span>${pct(v / tot)}</span></li>`).join('')}</ul></div>` : ''}</div></section>`;
  }

  // ---------- Compañía ----------
  // Juego libre: qué falta para que el aeropuerto pase al tamaño siguiente
  function crecimiento() {
    const c = M.tamano(s), g = c && c.sig; if (!c) return ''; if (!g) return `<h3>Tamaño: ${c.nombre.toLowerCase()}</h3><p class="gris">Es el máximo. Hay unos ${num(c.total)} viajeros posibles al día.</p>`; const z = M.ampliacion(s), okPax = g.tienes >= g.pax;
    return `<h3>Tamaño: ${c.nombre.toLowerCase()}</h3><p>Si llega a ${g.nombre.toLowerCase()}, los viajeros posibles pasarán de ${num(c.total)} a ${num(g.total)} al día, un ${Math.round((g.total / c.total - 1) * 100)} % más en todas tus rutas. También vendrán más rivales.</p><ul class="pide"><li class="${okPax ? 'bien' : 'mal'}">${okPax ? 'Cumples' : 'Falta'}: ${num(g.pax)} viajeros por semana durante cuatro semanas seguidas (la última, ${num(g.tienes)}; llevas ${g.semanas} de 4)</li><li class="${g.okPista ? 'bien' : 'mal'}">${g.okPista ? 'Cumples' : 'Falta'}: una pista de ${num(g.pista)} m (mide ${num(D.BASE.pista)})</li></ul>${!g.okPista && z ? `<p class="gris">${z.obra ? 'La pista ya se está alargando.' : `Alárgala en Construir, Pista y terreno: ${z.m} metros más cuestan ${eur(z.coste)}. ${okPax ? 'Ya tienes los viajeros: es lo que falta para crecer.' : 'Espera a tener los viajeros: antes no hace falta.'}`}</p>` : ''}`;
  }
  function compania() {
    const H = s.historial.slice(-8).reverse(), u = H[0];
    const cuentas = u && [['Ingresos', u.ing], ['Combustible', -u.comb], ['Tripulación', -u.trip], ['Mantenimiento', -u.mant], ['Tasas y cancelaciones', -u.tasas], ...(u.serv ? [['Servicio a bordo', -u.serv]] : []), ...(u.tri ? [['Tripulaciones propias', -u.tri]] : []), ...(u.ali ? [['Cuota de la alianza', -u.ali]] : []), ...(u.acu ? [['Cuotas de socios', -u.acu]] : []), ...(u.cms ? [['Comisiones por vender vuelos', u.cms]] : []), ...(u.comp ? [['Conexiones perdidas', -u.comp]] : []), ['Alquiler de aviones', -u.alq], ['Estructura', -u.estr], ['Intereses', -u.int], ...(u.div ? [['Dividendos de otras compañías', u.div]] : []), ...(u.divp ? [['Dividendos a tus accionistas', -u.divp]] : []), ['Tiendas y aparcamiento', (u.com || 0) + (u.coches || 0)], ['Otras aerolíneas', u.contr || 0], ['Mantenimiento del aeropuerto', -(u.apt || 0)], ['Personal del aeropuerto', -(u.suel || 0)], ...(u.ayuda ? [['Ayuda de la región', u.ayuda]] : []), ...(u.mkt ? [['Publicidad', -u.mkt]] : []), ...(u.lab ? [['Investigación', -u.lab]] : []), ...(u.cris ? [['Crisis', -u.cris]] : [])];
    const suma = u && cuentas.filter(([, v]) => Math.round(v)), avisos = L => `<ul class="avisos">${L.map(a => `<li class="${a.tipo === 'info' ? '' : a.tipo}">${esc(a.texto)}</li>`).join('')}</ul>`;
    return `<div class="ancho"><h2>Cuentas</h2>${Progreso.ganar()}${u && (u.vuelos || s.eco) ? informe(u, H[1]) : ''}${Semana.on() ? '' : Puntual.html()}<div class="cols" style="margin-top:14px">
    <section><h3 style="margin-top:0">${s.aviones.length || !s.eco ? 'Todo junto, la última semana' : 'La última semana'}</h3>${u ? `<dl class="datos">${suma.map(([n, v]) => `<dt>${n}</dt><dd>${eur(v)}</dd>`).join('')}<dt><strong>Resultado</strong></dt><dd class="${col(u.result)}"><strong>${eur(u.result)}</strong></dd>${u.inv ? `<dt>Inversiones aparte</dt><dd>${eur(-u.inv)}</dd>` : ''}</dl>` : '<p class="gris">Aparecerán al terminar la primera semana.</p>'}</section>
    ${Taller.cuentas()}${Semana.on() ? '' : `<section><h3 style="margin-top:0">Avisos</h3>${avisos(s.avisos.slice(0, 7))}</section>`}</div>
    ${u && Object.keys(u.rutas).length ? `<h3>${s.eco ? 'Tus rutas, la última semana' : 'Rutas de la última semana'}</h3><div class="tabla"><table><thead><tr><th>Ruta</th><th>Trayectos</th><th>Ocupación</th><th>Sin plaza</th><th>Cancelados</th><th>Resultado con alquiler</th></tr></thead><tbody>${Object.entries(u.rutas).map(([d, r]) => `<tr><td>${D.DESTINOS[d].nombre}</td><td>${r.vuelos}</td><td>${r.plazas ? pct(r.pax / r.plazas) : '–'}</td><td>${num(r.perdidos)}</td><td>${r.canc}</td><td class="${col(r.neto)}">${eur(r.neto)}</td></tr>`).join('') || '<tr><td colspan="6">Sin vuelos.</td></tr>'}</tbody></table></div>` : ''}${u ? `
    <h3>Últimas semanas</h3><div class="tabla"><table><thead><tr><th>Semana hasta</th><th>Viajeros</th><th>Puntualidad</th><th>Resultado</th><th>Caja</th></tr></thead><tbody>${H.map(h => `<tr><td>${new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(M.fecha(h.fin - 1))}</td><td>${num(h.pax)}</td><td>${h.punt == null ? '–' : pct(h.punt)}</td><td class="${col(h.result)}">${eur(h.result)}</td><td>${eur(h.caja)}</td></tr>`).join('')}</tbody></table></div>` : ''}
    </div>`;
  }
  // ---------- Objetivos ----------
  // Todo lo que se puede perseguir, en una pantalla
  function objetivos() {
    const obj = M.objetivo(s), des = M.des().activo(s), cat = Escalon.linea(s), hub = HubVista.linea(s), tam = des ? '' : crecimiento(), mision = Campana.portada(navUI);
    return `<div class="ancho"><h2>Objetivos</h2><p class="intro">Aquí está todo lo que puedes perseguir. Nada tiene prisa y los retos son opcionales.</p>${s.desafio ? Estrellas.panel(s) : ''}<div class="cols">
    ${des ? '' : `<section class="trato"><h3 style="margin-top:0">${Gestion.tierra(s) ? s.eco.lic ? 'Ya tienes la licencia' : 'Tu licencia para volar' : obj ? `Objetivo ${s.etapa} de 5` : 'Objetivos superados'}</h3>${obj ? `<p><strong>${obj.texto}</strong></p><p class="gris">${obj.estado}</p>${s.eco && s.eco.lic && Gestion.tierra(s) ? `<div class="acc">${btn('ir', 'mapa', 'Crear tu aerolínea', 'pri')}</div>` : `<progress max="4" value="${s.racha}" aria-label="Semanas conseguidas"></progress><p class="gris">${s.racha} de 4 semanas</p>`}` : '<p>Has completado los cinco. Sigue jugando sin límites o empieza en otra base.</p>'}</section>`}
    ${cat || hub ? `<section class="trato"><h3 style="margin-top:0">Categoría del aeropuerto</h3>${cat}${hub || btn('ir', 'hub', 'Qué pide ser un hub', 'txt')}</section>` : ''}${tam ? `<section class="trato">${tam.replace('<h3>', '<h3 style="margin-top:0">')}</section>` : ''}${mision ? `<section class="trato"><h3 style="margin-top:0">Diario y misiones</h3><p class="gris">La historia de tu red, semana a semana, y un reto más difícil para quien lo quiera.</p>${mision}</section>` : ''}</div>${Negocios.retos()}</div>`;
  }
  // ---------- Crédito y cajas ----------
  const credito = () => `<div class="ancho"><h2>Crédito</h2>${Gestion.cajas(s)}<section class="trato"><h3 style="margin-top:0">Préstamo</h3><p>Debes ${eur(s.prestamo)} de un máximo de ${eur(M.MAX_PRESTAMO)}, al 9 % anual.${s.prestamo ? ` Te cuesta unos ${eur(s.prestamo * .09 / 52)} por semana.` : ''}</p><div class="acc">${btn('pedir', '', 'Pedir ' + eur(M.CUOTA), '', s.fin || s.prestamo >= M.MAX_PRESTAMO ? 'disabled' : '')}${btn('pagar', '', 'Devolver ' + eur(Math.min(M.CUOTA, s.prestamo || M.CUOTA)), '', s.fin || !s.prestamo ? 'disabled' : '')}</div></section></div>`;

  // ---------- Pintado ----------
  function pintar() {
    if (arrastre || Taller.arrastrando()) return; const cur = document.activeElement && document.activeElement.id === 'buscaD' ? document.activeElement.selectionStart : null, act = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.k : null, sc = $('vista').scrollTop, dz = document.querySelector('.desliza'), sx = dz ? dz.scrollLeft : 0;
    $('obraBN').innerHTML=Terminal.barra(navUI); if(!Terminal.activo())fotografia(false); cabecera(); Semana.cabecera(vel); pista(); Navegacion.pintar(vista,s,Taller.posicion().pest); $('volverBN').hidden=!volverBN.length; const ju = Semana.escena(); document.querySelector('main').classList.toggle('escena', ju); $('vmapa').hidden = !ju && vista !== 'mapa' && vista !== 'vuelos'; $('vmapa').classList.toggle('convuelos', vista === 'vuelos'); $('leyenda').innerHTML = leyenda(); $('vaero').hidden = !ju && vista !== 'aeropuerto'; $('vista').hidden = vista === 'mapa' || vista === 'vuelos' || vista === 'aeropuerto';
    if (vista === 'vuelos') { $('vista').innerHTML = ''; tabTxt = ''; ponTablero(); } else if (vista === 'mapa') { const t = $('panel').scrollTop; $('panel').innerHTML = Gestion.tapa(s, 'mapa') || M.con.aire(s, panel); $('panel').scrollTop = t; $('vista').innerHTML = ''; } else if (vista === 'aeropuerto') { const t = $('paero').scrollTop; $('vista').innerHTML = ''; $('paero').innerHTML = Taller.panel(); $('paero').scrollTop = t; } else { $('panel').innerHTML = ''; const tapa = Gestion.tapa(s, vista), pone = { semana: Semana.pantalla, cambios: Mesa.pantalla, horarios, flota, rivales, compania, conexiones: Abordo.conexiones, alianzas: Alianzas.pantalla, acciones: Bolsa.pantalla, abordo: Abordo.abordo, slots: Control.slots, estadisticas: Control.estadisticas, contratos: Taller.contratos, alquileres: Gestion.alquileres, objetivos, credito, venta: Mercado.pantalla, rutas: MisRutas.pantalla, categoria: Escalon.pantalla, hub: HubVista.pantalla, investigacion: Progreso.investigacion }[vista]; $('vista').innerHTML = tapa ? `<div class="ancho tapa">${tapa}</div>` : ['horarios', 'flota', 'abordo', 'conexiones', 'alianzas', 'cambios'].includes(vista) ? (vista === 'flota' ? Gestion.dinero(s) : '') + M.con.aire(s, pone) : pone(); $('vista').scrollTop = sc; const z = document.querySelector('.desliza'); if (z) z.scrollLeft = sx; }
    if (act) { const e = document.querySelector(`[data-k="${CSS.escape(act)}"]`); if (e) { e.focus({ preventScroll: true }); if (cur != null && e.id === 'buscaD') e.setSelectionRange(cur, cur); } } firma = sello(); ahora();
  }
  const sello = () => Math.floor(s.t / M.DIA) + '|' + (s.avisos[0] ? s.avisos[0].id : 0);
  function ahora() { if (vista === 'horarios') { const m = s.t % M.DIA, f = document.querySelector('.hoy .fila'); if (!f) return; let l = f.querySelector('.ahora'); if (m < M.ABRE || m > M.CIERRA) { if (l) l.remove(); return; } if (!l) { l = document.createElement('i'); l.className = 'ahora'; f.append(l); } l.style.left = izq(m) + '%'; } else if (vista === 'flota') document.querySelectorAll('[data-estado]').forEach(e => { const a = M.avion(s, +e.dataset.estado); if (a) { const t = estado(a); if (e.textContent !== t) e.textContent = t; } }); }

  // ---------- Acciones ----------
  const dosPasos = (k, f) => { if (confirma === k) { confirma = null; f(); } else { confirma = k; pintar(); setTimeout(() => { if (confirma === k) { confirma = null; pintar(); } }, 5000); } };
  const leyenda = () => { const otras = s.apt.contratos.some(c => !c.rival), R = Object.entries(M.RIVALES).filter(([k]) => !s.mundo.rivales[k].fus && (vista !== 'vuelos' || s.apt.contratos.some(c => c.rival === k))); return `${Gestion.tierra(s) ? '' : '<li><i style="background:#a3195b"></i>Tú</li>'}${R.map(([, r]) => `<li><i style="background:${r.color}"></i>${r.nombre}</li>`).join('')}${otras ? '<li><i style="background:#2f7d6b"></i>Otras en tu aeropuerto</li>' : ''}`; };
  const volverBN=[];
  let previaBN=null;
  const lugar=()=>({av,dest,ficha,vsel,claveV,soloV,plano:Taller.posicion(),mapa:Mapa.posicion()});
  const navUI={guardar,editar:o=>{s=o;esc_.reset();copia_=null;ultima=null},eur,esc,hora,hecho,nota,btn,dialogo,pintar,s:()=>s,ir:v=>ACC.ir(v)};
  document.addEventListener('keydown',e=>{if(e.key==='/'&&!e.metaKey&&!e.ctrlKey&&!$('dlg').open&&!Semana.jugando()&&!/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)){e.preventDefault();Navegacion.buscar(navUI,Terminal.activo())}});
  const ACC = {
    diarioBN:()=>{ponVel(0);Campana.diario(navUI)}, retoBN:()=>{$('dlg').close();Campana.activar(navUI)},
    renunciaBN:()=>{if(confirm('¿Abandonar el reto?')){delete s.misionBN;$('dlg').close();hecho({ok:true},'Reto cancelado.')}},
    negociarBN:id=>{ponVel(0);Campana.negociar(navUI,+id)},
    regionalBN:()=>{if(confirm('¿Cambiar de objetivo y reiniciar la racha de esta etapa?')){s.regionalBN=!s.regionalBN;s.racha=0;hecho({ok:true},'Objetivo cambiado.')}},saltoBN:()=>{ponVel(0);Campana.salto(navUI)}, lejanoBN:d=>{$('dlg').close();ACC.verruta(d)},
    ensayoBN:()=>{Viajero.reiniciar();s.ron.ensayo=!verEnsayo();copia_=null;esc_.reset();guardar();pintar()},
    puertaBN:id=>{ACC.ir('aeropuerto');Taller.ACC.verobj(id)},
    audioBN:()=>Ambiente.panel(navUI), incidenciaBN:v=>{const [id,p]=v.split(':').map(Number);av=id;vsel=p;ficha=null;ACC.ir('horarios');document.querySelector('[data-pid="'+p+'"]')?.scrollIntoView({block:'center'})},
    proyectoBN:()=>{if(s.fin)return;ponVel(0);guardar();Terminal.proyecto(navUI)}, revisarBN:()=>Terminal.revisar(navUI),cancelarBN:()=>Terminal.terminar(navUI,false),
    focoBN:()=>Terminal.enfocar(vista_()), capaBN:k=>{Terminal.modo(k);pintar()}, alMapaBN:id=>{claveV=id;ACC.ir('vuelos')},
    seguirBN:id=>{Terminal.seguir(id);ACC.ir('operacion')},
    compararBN:()=>{ponVel(0);Comparador.abrir(navUI,av)}, area:g=>ACC.ir(Navegacion.ir(g,s)), secc:k=>ACC.ir(Navegacion.secc(k,s)), buscarBN:v=>Navegacion.buscar(navUI,v==='obras'), fijarBN:v=>{Navegacion.toggle(v);pintar()},
    volverBN:()=>{const q=volverBN.pop();if(!q)return; av=M.avion(s,q.av)?q.av:s.aviones[0]?.id; dest=q.dest; ficha=q.ficha&&s.rutas[q.ficha]?q.ficha:null; vsel=q.vsel;
      claveV=q.claveV;soloV=q.soloV;
      if(q.vista==='aeropuerto')Taller.restaurar(q.plano);
      ACC.ir(q.vista==='semana'&&!s.ron?'compania':q.vista,true);$(q.id).scrollTop=q.y;
      if(['mapa','vuelos'].includes(q.vista))requestAnimationFrame(()=>Mapa.restaurar(q.mapa));},

    guiaFin:()=>{s.guiada=false;guardar();pintar()}, vuelo: v => { claveV = claveV === v ? null : v; pintar(); }, todov: () => { todoV = !todoV; pintar(); }, solov: () => { soloV = null; pintar(); },
    decide: v => { const r = M.mundo.decidir(s, v); pila = []; ultima = null; $('dlg').close(); hecho(r, r.res); }, luego: () => $('dlg').close(), crisis: () => dialogoCrisis(), promo: v => hecho(M.mundo.promocionar(s, v), 'Campaña en marcha.'), verruta: v => { dest = v; precioTmp = null; ACC.ir('mapa'); },
    vel: v => {if(+v)Viajero.normal();ponVel(+v)}, ir: (v,atras=false) => { const antes = vista, hoja = Navegacion.plano(v) ? v : null, previa = Taller.posicion().pest; if (hoja) v = 'aeropuerto'; if(Terminal.activo()&&v!=='aeropuerto')return nota('Confirma o descarta primero el proyecto.');
      if (!atras && (antes!==v || hoja && hoja !== previa) && !Semana.jugando()) {
        const id=antes==='aeropuerto'?'paero':['mapa','vuelos'].includes(antes)?'panel':'vista';
        volverBN.push({vista:antes,...(previaBN||lugar()),id,y:$(id).scrollTop}); if(volverBN.length>20)volverBN.shift();
      }
      if (hoja) { Taller.entra(hoja); $('paero').scrollTop = 0; }
      vista = v; if (v === 'vuelos' && antes !== v) requestAnimationFrame(() => Mapa.encaja(s)); else if (v === 'mapa' && antes === 'vuelos') requestAnimationFrame(() => Mapa.encuadre()); $('vista').scrollTop = 0; pintar(); $('vista').scrollTop = 0; const p = document.querySelector('#nav [aria-current]'); if (p) p.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }, zoom: v => Mapa.zoom(+v), encuadre: () => vista === 'vuelos' ? Mapa.encaja(s) : Mapa.encuadre(true),
    dest: v => { dest = v || null; precioTmp = null; $('panel').scrollTop = 0; pintar(); $('panel').scrollTop = 0; },
    abrir: v => hecho(M.abrirRuta(s, v), 'Ruta abierta. Ahora prográmale vuelos.'), cerrar: v => dosPasos('cerrar-' + v, () => hecho(M.cerrarRuta(s, v), 'Ruta cerrada.')),
    mejorprecio: v => hecho(M.fijarPrecio(s, dest, v), 'Precio cambiado.'), consejo: v => { const c = ideas[+v]; if (c) hecho(M.aplicar(s, dest, c.accion), 'Consejo aplicado.'); },
    irruta: v => { ficha = null; const a = s.aviones.find(x => x.plan.some(p => p.dest === v)) || s.aviones.find(x => M.puede(x.modelo, v)); if (a) { av = a.id; ficha = v; } else nota('Ninguno de tus aviones llega a ese destino.'); vsel = null; ACC.ir('horarios'); },
    avion: v => { av = +v; vsel = null; if (ficha && !M.puede(M.avion(s, av).modelo, ficha)) ficha = null; pintar(); }, horario: v => { av = +v; vsel = ficha = null; ACC.ir('horarios'); },
    mueve: v => { const p = M.avion(s, av).plan.find(x => x.id === vsel); if (p) hecho(M.mover(s, av, vsel, p.dia, p.dep + +v)); }, quitar: v => { M.quitar(s, av, +v); vsel = null; hecho({ ok: true }); },
    repetir: v => { const r = M.repetirDia(s, av, +v); hecho(r, `${DIAS[v]} copiado a toda la semana.${r.no ? ` ${r.no === 1 ? 'Un vuelo no cabía' : `${r.no} vuelos no cabían`} porque el avión sigue fuera.` : ''}`); }, vaciar: v => dosPasos('vaciar-' + v, () => { M.vaciar(s, +v); vsel = null; hecho({ ok: true }); }),
    rehacer: v => { const n0 = M.asesor.neto(M.asesor.copia(s)), p = M.avion(s, +v).plan; M.vaciar(s, +v); const r = M.rellenar(s, +v); if (!r.ok) M.avion(s, +v).plan = p; const g = Math.round(M.asesor.neto(M.asesor.copia(s)) - n0); hecho(r, r.ok ? `Semana rehecha con ${r.n} ${r.n === 1 ? 'vuelo' : 'vuelos'}: ${g ? `${g > 0 ? '+' : ''}${eur(g)} por semana` : 'el resultado no cambia'}. Puedes deshacerlo arriba.` : ''); },
    rellenar: v => { const r = M.rellenar(s, +v); hecho(r, r.ok ? (r.n === 1 ? 'Añadida una ida y vuelta.' : `${r.n} idas y vueltas añadidas.`) : ''); },
    necesito: v => { if (v === 'pista') { Taller.reset(); ACC.ir('terreno'); return; } Taller.construye(v); ACC.ir('aeropuerto'); },
    alquilar: v => hecho(M.alquilar(s, v), 'Avión contratado. Llegará en cinco días.'), devolver: v => dosPasos('devolver-' + v, () => hecho(M.devolver(s, +v), 'Hecho.')),
    observar: () => { location.href = 'observar.html'; }, pedir: () => hecho(M.pedir(s)), pagar: () => hecho(M.pagar(s)), nueva: () => { ponVel(0); bienvenida(true); }, partidas: () => { ponVel(0); guardar(); partidas(); },
    punto: () => { const r = GP.guarda(s, 'punto'); partidas(r.ok ? 'Punto guardado.' : r.msg, !r.ok); }, borrarp: v => { if (borrar === v) { GP.borra(v); borrar = null; partidas('Partida borrada.'); } else { borrar = v; partidas(); } },
    abrirp: (v, sustituir) => {
      const L=GP.lista(), x=L.find(q=>q.id===v);
      if (!x) return partidas('Ese punto ya no está disponible.', true);
      if (L.length>=Partidas.TOPE && x.tipo==='punto' && !sustituir) {
        dialogo(`<h2>¿Dónde guardamos la partida actual?</h2><p>El punto que vas a abrir se conservará. Elige otra entrada que quieras sustituir o descarga primero una copia.</p>
        <div class="acc">${btn('exportar','','Descargar la actual')}${btn('partidas','','Cancelar')}</div>
        ${L.filter(q=>q.id!==v).map(q=>`<article class="ficha"><b>${esc(q.nombre)}</b> · ${cuandoJ(q.t)} · ${eur(q.caja)} · ${q.tipo}
        <div class="acc">${btn('descargaP',q.id,'Descargar')}${btn('sustP',v+':'+q.id,'Sustituir…')}</div></article>`).join('')}`);
        return;
      }
      const r=abre(GP.texto(v), x.tipo==='pausa'?v:sustituir);
      if (!r.ok) return partidas(r.msg,true);
      nota('Sigues con '+x.nombre+'.');
    },
    sustP: v => { const [id,q]=v.split(':'); const a=GP.lista().find(p=>p.id===q);
      if (a && confirm('¿Sustituir el guardado de '+a.nombre+' del '+cuandoJ(a.t)+' por la partida actual?')) ACC.abrirp(id,q);
    },
    reinicia: () => bienvenida(true), zonad: v => { zonaD = v; masD = 0; pintar(); }, masd: () => { masD += 40; pintar(); }, comprar: v => dosPasos('comprar-' + v, () => hecho(M.comprar(s, +v), 'Avión comprado.')),
    exportar: () => ACC.descargaP(), descargaP: id => { const u = URL.createObjectURL(new Blob([id ? GP.texto(id) : JSON.stringify(s)], { type: 'application/json' })), a = document.createElement('a'); a.href = u; a.download = 'base-norte-partida.json'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1000); }, importar: () => $('archivo').click()
  };
  Object.assign(ACC, Taller.ACC, Abordo.ACC, Alianzas.ACC, Bolsa.ACC, Control.ACC, Progreso.ACC, Semana.ACC, Mesa.ACC, Puntual.ACC, Estrellas.ACC, Gestion.ACC, Mercado.ACC, MisRutas.ACC, Escalon.ACC, HubVista.ACC, ReformaVista.ACC, { deshacer: () => vista === 'aeropuerto' ? Taller.ACC.deshacer() : deshacer() }); Puntual.init({ s: () => s, btn, eur, num, hora, esc, hecho, pintar, ir: v => ACC.ir(v), acc: (k, v) => ACC[k](v) }); Mesa.init({ s: () => s, btn, eur, num, hora, esc, hecho, pintar, dialogo, dosPasos, confirma: () => confirma, ocupado: () => Semana.jugando() || !!vel || $('dlg').open || vista !== 'semana' }); Estrellas.init({ s: () => s, btn, guardar, dialogo, nueva: m => { modoN = m; ponVel(0); bienvenida(true); } }, localStorage); Semana.init({ s: () => s, hora, reloj:cabecera, deshace: () => pila.length > 0 && pila[0].t === s.t, btn, eur, num, esc, col, nota, pintar, guardar, salidas, final, triunfo:()=>Campana.diario(navUI), ir: v => ACC.ir(v), para: () => ponVel(0), anda: v => ponVel(v) }); Progreso.init({ s: () => s, btn, eur, num, esc, hecho, pintar, ir: v => ACC.ir(v) }); Control.init({ s: () => s, btn, eur, num, hora, esc, col, hecho, pintar, dosPasos, ir: v => ACC.ir(v), confirma: () => confirma }); Bolsa.init({ s: () => s, btn, eur, num, esc, col, hecho, pintar, dosPasos, confirma: () => confirma }); Alianzas.init({ s: () => s, btn, eur, num, hora, esc, col, hecho, pintar, dosPasos, confirma: () => confirma }); Abordo.init({ s: () => s, btn, eur, eur2: n => n.toFixed(2).replace('.', ',') + ' €', num, hora, esc, col, hecho, pintar, dosPasos, confirma: () => confirma }); Taller.init({ dialogo, s: () => s, v: () => vista_(), adelantar:()=>{
    if(!copia_||Semana.jugando()||!observa25()||Taller.posicion().piso!==0)return false;
    const fin=(1+Math.floor(copia_.t/M.DIA))*M.DIA-60;
    // Buscar en la copia de ensayo, sin avanzar el reloj del jugador.
    if(!copia_.apt.vuelos.length&&!copia_.aviones.some(a=>a.plan.length||a.vuelo)&&!copia_.apt.contratos.length)return false;
    while(copia_.t+1<fin&&!copia_.fin){
      const t=copia_.t;M.avanzar(copia_,1);
      if(t===copia_.t)break;
      if(copia_.apt.gente.some(p=>p.e!=='fut'&&p.e!=='baj'&&p.e!=='bor'&&!(p.n||0)))return true;
    }
    return false;
  }, ir: v => ACC.ir(v), btn, eur, num, hora, esc, col, hecho, nota, pintar, dosPasos, confirma: () => confirma });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (Semana.jugando() && (!b || !['saltar','pausaBN'].includes(b.dataset.a))) return; if(Terminal.activo()&&b&&(!b.closest('#vaero,#obraBN,#dlg')||['porlab','aTerreno','aModernos','ir','horario','alMapaBN','vuelo','punto','nueva','decide'].includes(b.dataset.a)))return nota('Confirma o descarta el proyecto primero.');
    if (b && !b.disabled) { previaBN=lugar();try{ACC[b.dataset.a](b.dataset.v)}finally{previaBN=null} return; }
    const c = e.target.closest('[data-chip]'); if (c && !c.disabled) { ficha = ficha === c.dataset.chip ? null : c.dataset.chip; vsel = null; pintar(); return; }
    const p = e.target.closest('[data-pid]'); if (p) { vsel = vsel === +p.dataset.pid ? null : +p.dataset.pid; ficha = null; pintar(); return; }
    const f = e.target.closest('.fila'); if (f && ficha) { const q = f.getBoundingClientRect(); hecho(M.programar(s, av, +f.dataset.dia, encaja(codAvion(), +f.dataset.dia, redon(M.ABRE + (e.clientX - q.left) / q.width * SPAN), ficha), ficha)); }
  });
  const redon = m => Math.round(m / 15) * 15;
  // Si la pista está cogida a esa hora, el vuelo se coloca solo en el minuto libre más cercano, sin alejarse más de veinte
  const encaja = (a, dia, dep, d, pid) => { const c = M.comprobar(s, a, dia, dep, d, pid), o = !c.ok && c.otra; return o && Math.abs(o - dep) <= 20 ? o : dep; };
  document.addEventListener('keydown', e => { if (e.target.id !== 'buscaD' || e.key !== 'Enter' || !textoD.trim()) return; e.preventDefault(); const b = $('listaD').querySelector('[data-a=dest]'); if (b) b.click(); });
  document.addEventListener('input', e => { if (e.target.id === 'buscaD') { textoD = e.target.value; $('listaD').innerHTML = listaD(); } if (e.target.id === 'precio') { precioTmp = +e.target.value; $('pval').textContent = eur(precioTmp); $('prev').innerHTML = prevision(); } });
  document.addEventListener('change', e => { if (e.target.id === 'precio') { M.fijarPrecio(s, dest, e.target.value); precioTmp = null; hecho({ ok: true }); } if (e.target.id === 'archivo') { const f = e.target.files[0]; if (f) f.text().then(t => { const r = abre(t); if (!r.ok) return partidas(r.msg, true); nota('Partida abierta. La anterior está en Partidas.'); }); } });

  document.addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key === 'z' && vista !== 'aeropuerto' && !$('dlg').open && !Semana.jugando() && pila.length && pila[0].t === s.t && !(e.target.tagName === 'INPUT' && e.target.type === 'text')) { e.preventDefault(); deshacer(); } });
  document.addEventListener('keydown', e => { if (vista === 'aeropuerto' && !$('dlg').open && e.target.tagName !== 'INPUT' && Taller.tecla(e)) e.preventDefault(); });

  // Arrastrar rutas y vuelos por la parrilla
  document.addEventListener('pointerdown', e => {
    const c = e.target.closest('[data-chip]:not(:disabled)'), p = e.target.closest('.vuelo[data-pid]:not(.sigue)'); if (e.button || (!c && !p)) return; const a = codAvion(), x = p && a.plan.find(q => q.id === +p.dataset.pid);
    arrastre = { x: e.clientX, y: e.clientY, a, d: c ? c.dataset.chip : x.dest, pid: x ? x.id : null, agarre: p ? e.clientX - p.getBoundingClientRect().left : 20, el: null, ok: null, ptr: e.pointerId };
  });
  document.addEventListener('pointermove', e => {
    const g = arrastre; if (!g || e.pointerId !== g.ptr) return; if (!g.el) { if (Math.hypot(e.clientX - g.x, e.clientY - g.y) < 5) return; g.el = document.createElement('div'); g.el.className = 'vuelo fantasma'; }
    const f = [...document.querySelectorAll('.fila')].find(r => { const q = r.getBoundingClientRect(); return e.clientY >= q.top && e.clientY < q.bottom && e.clientX > q.left - 40 && e.clientX < q.right + 20; }); g.ok = null; if (!f) { g.el.remove(); return; }
    const q = f.getBoundingClientRect(), dia = +f.dataset.dia, dep = encaja(g.a, dia, Math.max(M.ABRE, Math.min(M.largo(g.a.modelo, g.d) ? M.ULTIMA : M.CIERRA - M.vueltaAcasa(g.a.modelo, g.d), redon(M.ABRE + (e.clientX - g.agarre - q.left) / q.width * SPAN))), g.d, g.pid), c = M.comprobar(s, g.a, dia, dep, g.d, g.pid);
    document.querySelectorAll('.bn-next').forEach(e=>e.classList.remove('bn-next'));
    const t0=dia*M.DIA+dep, prox=g.a.plan.filter(p=>p.id!==g.pid).map(p=>({p,dt:(p.dia*M.DIA+p.dep-t0+M.SEM)%M.SEM})).sort((a,b)=>a.dt-b.dt)[0];
    const margen=prox?prox.dt-(M.llega(g.a.modelo,g.d,dep)-dep)-M.giroBase(g.a.modelo,s):null;
    if(prox)document.querySelectorAll('[data-pid="'+prox.p.id+'"]').forEach(e=>e.classList.add('bn-next'));
    const B = tramos(g.a, g.d, dep)[0]; g.el.style.cssText = B.css; g.el.classList.toggle('no', !c.ok); g.el.innerHTML = `${D.DESTINOS[g.d].nombre}<small>${hora(dep)} · ${margen==null?horaL(g.a,g.d,dep):margen+' min libres'}</small>`; f.append(g.el); g.ok = { dia, dep };
  });
  const fin = e => { const g = arrastre; if (!g || e.pointerId !== g.ptr) return; arrastre = null; document.querySelectorAll('.bn-next').forEach(e=>e.classList.remove('bn-next')); if (!g.el) return; g.el.remove(); addEventListener('click', x => { x.stopPropagation(); x.preventDefault(); }, { capture: true, once: true }); setTimeout(() => dispatchEvent(new Event('click')), 0); if (e.type === 'pointerup' && g.ok) hecho(g.pid ? M.mover(s, g.a.id, g.pid, g.ok.dia, g.ok.dep) : M.programar(s, g.a.id, g.ok.dia, g.ok.dep, g.d)); else pintar(); };
  document.addEventListener('pointerup', fin); document.addEventListener('pointercancel', fin);
  document.addEventListener('keydown', e => {
    if ($('dlg').open || Semana.jugando() || e.metaKey || e.ctrlKey || e.altKey) return; const t = e.target, v = t.closest && t.closest('.vuelo[data-pid]');
    if (v && /^(Arrow|Delete|Backspace)/.test(e.key)) { e.preventDefault(); const p = M.avion(s, av).plan.find(x => x.id === +v.dataset.pid); if (!p) return; vsel = p.id; if (!e.key.startsWith('Arrow')) return ACC.quitar(p.id); const dx = { ArrowLeft: -5, ArrowRight: 5 }[e.key] || 0, dy = { ArrowUp: -1, ArrowDown: 1 }[e.key] || 0; hecho(M.mover(s, av, p.id, p.dia + dy, p.dep + dx)); return; }
    if (/INPUT|BUTTON/.test(t.tagName) && e.key === ' ') return; if (/INPUT|SELECT|TEXTAREA/.test(t.tagName)) return;
    if (e.key === ' ') { e.preventDefault(); ponVel(vel ? 0 : previa); } else if ('1234'.includes(e.key)) ponVel(+e.key);
  });

  // ---------- Animación ----------
  // Por semanas el tiempo está quieto casi siempre: se dibuja una copia de la partida que sí se mueve
  const esc_ = Escena.crear(M); let copia_ = null, encajar = false, lugarE = false;
  const vista_ = () => copia_ || s, sello_ = q => `Ensayo sin efecto en caja · ${new Intl.DateTimeFormat('es-ES', { weekday: 'long', timeZone: 'UTC' }).format(M.fecha(q.t))} · ${hora(q.t % M.DIA)}`;
  const verEnsayo=()=>s.ron?.ensayo??Semana.anima();
  const observa25=()=>vista==='aeropuerto'&&Taller.posicion().pest==='operacion'&&!Terminal.activo();
  function anima(dt) {
    const juega = Semana.escena(), disponible = !Semana.jugando() && !ReformaVista.activa(s) && !Terminal.activo() && Semana.on() && !Semana.vivo() && !vel && !s.fin && ['mapa','vuelos','aeropuerto'].includes(vista);
    const ve=disponible&&verEnsayo();
    for(const b of document.querySelectorAll('[data-a=ensayoBN]')){
      if(b.hidden===disponible)b.hidden=!disponible;
      const label=ve?'Parar ensayo':'Ensayar';
      if(b.textContent!==label){b.textContent=label;b.setAttribute('aria-pressed',String(ve))}
    } if (juega !== lugarE) { lugarE = juega; encajar = true; if (juega) esc_.reset(); }
    if (!ve) { copia_ = null; } else copia_ = esc_.mueve(s, $('dlg').open || arrastre ? 0 : dt * (observa25()?(Viajero.pausa()?0:Viajero.velocidad()||6):6), juega);
    const h = copia_ && !juega ? sello_(copia_) : ''; document.querySelectorAll('.hora-e').forEach(e => { e.hidden = !h; if (e.textContent !== h) e.textContent = h; }); return juega;
  }
  // ---------- Bucle ----------
  function final(){
    const L=[...(s.gastosBN||[]),...s.historial.slice(-4).filter(w=>w.result<0).map(w=>({texto:'Pérdida operativa · semana '+Math.floor(w.fin/M.SEM),valor:-w.result,t:w.fin}))].sort((a,b)=>b.valor-a.valor).slice(0,3);
    dialogo(`<h2>${s.finPor?'Has perdido el control':'La compañía ha quebrado'}</h2><p>${s.finPor?esc(s.avisos[0]?.texto||'Revisa tu participación.'): 'Cuatro cierres con la caja en negativo.'}</p>${s.desafio?Estrellas.panel(s):''}
      <h3>Mayores salidas registradas</h3>${L.map(q=>`<p>${esc(q.texto)} · ${eur(-q.valor)}</p>`).join('')}
      <p class="gris">Las pérdidas pueden incluir pagos de crisis. Estas cifras no se suman.</p>
      <div class="acc">${btn('partidas','','Recuperar un punto','pri')}${btn('diarioBN','','Ver trayectoria')}${btn('reinicia','','Nueva partida')}</div>`);
  }
  let ant = 0, gt = 0;
  function cuadro(t) {
    const dt = Math.min(.25, (t - ant) / 1000); ant = t;
    if (vel && !$('dlg').open && !arrastre) {
      resto += dt * (observa25()&&Viajero.velocidad()||VEL[vel]); const n = Math.floor(resto); resto -= n;
      const imp = n && (Semana.on() ? M.ron.paso(s, n) : M.avanzar(s, n)); if (Semana.trasVivo()) resto = 0; else if (imp && !s.fin && Estrellas.celebra()) { resto = 0; ponVel(0); pintar(); } else if (imp) { resto = 0; const a = s.avisos.find(x => x.imp); ponVel(0); guardar(); pintar(); if (s.mundo.crisis && !s.fin) dialogoCrisis(); else s.fin ? final() : s.etapa>5&&a?.texto?.startsWith('Lo has conseguido')?Campana.diario(navUI):dialogo(`<h2>Aviso</h2><p>${esc(a.texto)}</p><form method="dialog" class="acc"><button class="pri">Entendido</button></form>`); }
      cabecera(); ahora(); if (firma !== sello() && !(document.activeElement && document.activeElement.id === 'precio')) pintar();
    }
    if (t - gt > 10000 && !Semana.jugando()) { gt = t; guardar(); } const juega = anima(dt), z = vista_(), r = copia_ ? esc_.resto() : resto;
    Ambiente.actualiza(s,juega?'aeropuerto':vista,!$('dlg').open&&(!!vel||juega&&!Semana.pausado()));
    if (juega) { if (encajar) { encajar = false; Mapa.encaja(z); } const id=Semana.foco(),v=z.apt.vuelos.find(q=>String(q.pid)===id);Mapa.pintar(z,null,r,{aeropuerto:true,clave:id});Plano.pintar(z,0,{piso:0,seguir:v?{v:v.id,puerta:v.puerta,puesto:v.puesto}:null}); } else if (vista === 'mapa') { if (encajar) { encajar = false; Mapa.encuadre(); } Mapa.pintar(z, dest, r); } else if (vista === 'vuelos') { Mapa.pintar(z, soloV, r, { aeropuerto: true, clave: claveV }); if ((vel || copia_) && t - tabT > 400) { tabT = t; ponTablero(); } } else if (vista === 'aeropuerto') Taller.dibuja(r, t); requestAnimationFrame(cuadro);
  }
  Mapa.tocar(d => { if (vista === 'vuelos') { soloV = d === soloV ? null : d; pintar(); } else ACC.dest(d); }); addEventListener('pagehide', () => { if (!Semana.jugando()) guardar(); });
  Escalon.init({ s: () => s, btn, eur, num, hora, esc, hecho, pintar }); HubVista.init({ s: () => s, btn, eur, num, hora, esc, hecho, pintar });
  MisRutas.init({ s: () => s, btn, eur, num, hora, esc, hecho, pintar });
  ReformaVista.init({ s: () => s, btn, eur, num, esc, hecho, nota, pintar, dosPasos, confirma: () => confirma, ir: v => ACC.ir(v), punto: () => GP.guarda(s, 'punto') });
  Mercado.init({ s: () => s, btn, eur, num, esc, hecho, dialogo, dosPasos, confirma: () => confirma, muda });
  Gestion.init({ s: () => s, btn, eur, num, hora, esc, hecho, pintar, dosPasos, confirma: () => confirma, ir: v => ACC.ir(v) });
  s = cargar(); if(s)$('guardado').textContent='Partida recuperada'; const nuevaP = !s; if (nuevaP) s = M.nueva(); ritmo(); vista = inicio(); av = s.aviones[0] && s.aviones[0].id; ponVel(0); pintar(); if (nuevaP) bienvenida(); else if(s.fin) final(); else if (s.mundo.crisis && !s.ron) dialogoCrisis();
  requestAnimationFrame(cuadro);
  window.__juego = { estado: () => s };
})();
