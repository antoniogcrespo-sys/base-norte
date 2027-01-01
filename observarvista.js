// Pantalla de Observar. Trabaja con un aeropuerto aparte: no lee ni escribe ninguna partida.
(() => {
  const $ = id => document.getElementById(id), M = Motor, P = Aeropuerto, D = DATOS, O = Observar, V = Viajero, DIA = 1440, quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), num = n => Math.round(n).toLocaleString('es-ES', { useGrouping: 'always' }), dec = n => (n < 9.95 ? n.toFixed(1) : n.toFixed(0)).replace('.', ','), hora = t => [Math.floor((t % DIA + DIA) % DIA / 60), Math.floor((t % DIA + DIA) % 60)].map(n => String(n).padStart(2, '0')).join(':'), va = (n, u, v) => num(n) + ' ' + (Math.round(n) === 1 ? u : v);
  const OTROS = { mar: 1 }, INICIO = 480; let s = null, cod = '', cambios = [], elegidos = [], resto = 0, ant = 0, vel = 1, pest = 'visita', parada = 0, piso = 0, turno = 0, ocupado = false, ultimo = -1, tabla = 'salidas', media = new Map(), comp = null, midiendo = false, arrastra = false, mapaC = false, tAhora = 0;
  const U = { demo: true, rotulo: '', v: () => s, s: () => null, hora, esc, eur: n => num(n) + ' €', btn: (a, v, t, c = '', x = '') => `<button data-a="${a}" data-v="${v}" class="${c}" ${x}>${t}</button>`, pintar: () => { if (pest === 'gente') hoja(); else pon('gente'); }, nota: t => { $('avisoO').textContent = t; } }, acc = V.acciones(U), boton = (o, v, t, c = '', x = '') => `<button data-o="${o}" data-v="${v}" class="${c}" ${x}>${t}</button>`;

  // ---------- Elegir ----------
  const COLOR = { pasajeros: '#2f6f9f', comodidad: '#7ba35d', negocio: '#c2683a', equipaje: '#7a5c99', ayuda: '#2c9b8a', edificio: '#59656d' };
  function mini(c) {
    const W = O.ficha(c), r = (x, y, w, h, f, o = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${o}/>`, L = []; let a = 0, b = 78, h = 48;
    const mide = (x, y, w, q) => { a = Math.min(a, x - 2); b = Math.max(b, x + w + 2); h = Math.max(h, y + q + 1); };
    for (const [z, x, y, x1, y1] of W.suelo) { mide(x, y, x1 - x + 1, y1 - y + 1); L.push(r(x, y, x1 - x + 1, y1 - y + 1.05, z === 2 ? '#dbe9f4' : '#f6f1e4')); }
    for (const [t, x, y, g] of W.obra) { const T = P.TIPOS[t]; if (!T) continue; const w = g ? T.h : T.w, q = g ? T.w : T.h; if (t === 'rodaje' || t.startsWith('puesto')) mide(x, y, w, q); if (t === 'rodaje') L.push(r(x, y, w, q, '#7c858b')); else if (t.startsWith('puesto')) L.push(r(x, y, w, q, '#c3c9cb', 'stroke="#fff" stroke-width=".4"')); else if (T.grupo !== 'plataforma') L.push(r(x + .1, y + .1, w - .2, q - .2, COLOR[T.grupo] || '#59656d')); }
    for (const [con, x, y, x1, y1] of W.enlaces || []) L.push(`<path d="M${x + 1} ${y + 1}L${x1 + 1} ${y1 + 1}" stroke="${con === 'bus' ? '#d98a1f' : '#2f6f9f'}" stroke-width=".9" stroke-dasharray="1.6 1"/>`);
    return `<svg viewBox="${a} 0 ${b - a} ${h + 4}" aria-hidden="true">${r(a, 0, b - a, h + 4, '#a9be8b')}${r(2, 4, 75, 4, '#56606a')}<path d="M6 6h68" stroke="#fff" stroke-width=".4" stroke-dasharray="3 2"/>${L.join('')}${r(a, h + 1, b - a, 2.4, '#7c858b')}</svg>`;
  }
  function elegir() {
    const L = O.lista(), ficha = f => `<button class="fichaO" data-o="abre" data-v="${f.cod}">${mini(f.cod)}<strong>${esc(f.nombre)}</strong><span>${esc(f.lema)}</span><em>${f.vuelos} vuelos al día · ${va(f.puestos, 'puesto', 'puestos')} · ${va(f.controles, 'control', 'controles')}</em></button>`;
    $('eligeO').innerHTML = `<h1>Mira cómo funciona un gran aeropuerto</h1><p>Elige uno y observa un día entero: acelera el tiempo, sigue a un viajero, lee sus vuelos o haz la visita guiada. También puedes cambiar algo y comparar.</p><h2>Aeropuertos famosos</h2><div class="rejaO">${L.filter(f => f.famoso).map(ficha).join('')}</div><h2>Los doce que se venden en el juego</h2><p class="gris">Puedes verlos por dentro aunque todavía no te alcance para comprarlos.</p><div class="rejaO">${L.filter(f => !f.famoso).map(ficha).join('')}</div><p class="gris notaO">Son versiones reducidas, con la forma y la manera de trabajar de los de verdad. No son planos exactos. Las aerolíneas son inventadas.</p>`;
  }

  // ---------- Ir a una hora, sin parar la pantalla ----------
  const espera = t => { $('esperaO').hidden = !t; $('esperaO').textContent = t || ''; };
  function irA(min, despues) {
    // «min» es la hora del día. Hacia atrás no se puede ir: se vuelve a montar el día
    const yo = ++turno, dia = () => Math.floor(s.t / DIA) * DIA; if (!s || dia() + min < s.t) { s = O.crear(cod, cambios); V.reiniciar(); } const meta = dia() + min; resto = 0; ocupado = true;
    const paso = () => { if (yo !== turno) return; const fin = performance.now() + 30; while (s.t < meta && performance.now() < fin) O.avanza(s, 1); if (s.t < meta) { espera('Adelantando el día… ' + hora(s.t)); setTimeout(paso, 4); return; } espera(''); ocupado = false; ultimo = -1; ant = performance.now(); if (despues) despues(); hoja(); }; hoja(); paso();
  }
  function abrir(c, q = [], min = INICIO, despues) {
    cod = c; cambios = q; media = new Map(); s = null; $('eligeO').hidden = true; $('verO').hidden = false; $('nombreO').textContent = O.ficha(c).base().nombre; document.title = $('nombreO').textContent + ' · Observar'; $('mundoO').hidden = !q.length; $('mundoO').textContent = q.length ? 'Con tus cambios' : '';
    irA(min, () => { todo(); if (despues) despues(); });
  }
  // Todo el aeropuerto en pantalla, sin los campos de alrededor
  const todo = () => { let a = 2, b = 77, h = 40; for (const m of s.apt.objs) { if (m.tipo === 'acceso' || m.tipo === 'parada') continue; const q = P.medidas(m); a = Math.min(a, m.x); b = Math.max(b, m.x + q.w); h = Math.max(h, m.y + q.h); } V.reiniciar(); piso = 0; pisos(); const r = $('zonaO').getBoundingClientRect(); Plano.restaurar({ x: (a + b) / 2, y: h / 2 + 1, z: Math.min(r.width / (b - a + 6), r.height / (h + 6)) }); };
  function pisos() { const L = [...new Set(s.apt.objs.map(m => m.n || 0))].sort((a, b) => a - b); if (!L.includes(0)) L.push(0); $('pisosO').hidden = L.length < 2; $('pisosO').innerHTML = L.map(n => boton('piso', n, n < 0 ? '−' + -n : n, '', `aria-pressed="${n === piso}" aria-label="Planta ${n}"`)).join(''); }
  function foco([x, y, ancho]) { V.reiniciar(); piso = 0; pisos(); const r = $('zonaO').getBoundingClientRect(); Plano.restaurar({ x, y, z: Math.min(r.width / ancho, r.height / (ancho * .5)) }); }

  // ---------- Panel ----------
  function pon(p) { pest = p; if (p !== 'ahora') mapaC = false; hoja(); $('hojaO').scrollTop = 0; $('ladoO').scrollTop = 0; }
  function visita() {
    const L = O.paradas(cod); if (parada >= L.length) parada = 0; const [t, x] = L[parada]; return `<p class="gris">Parada ${parada + 1} de ${L.length}</p><h2>${esc(t)}</h2><p>${esc(x)}</p><div class="acc">${boton('parada', parada - 1, 'Anterior', '', parada ? '' : 'disabled')}${parada < L.length - 1 ? boton('parada', parada + 1, 'Siguiente', 'pri') : boton('pest', 'probar', 'Probar cambios', 'pri')}</div><ol class="paradasO">${L.map((q, i) => `<li>${boton('parada', i, esc(q[0]), 'txt', i === parada ? 'aria-current="step"' : '')}</li>`).join('')}</ol><p class="gris">${esc(O.ficha(cod).real)}.</p>`;
  }
  function veParada(i) { const L = O.paradas(cod); parada = Math.max(0, Math.min(L.length - 1, i)); const q = L[parada], ver = () => { foco(q[2]); pon('visita'); }; if (q[3] != null && Math.abs(s.t % DIA - q[3]) > 20) irA(q[3], ver); else ver(); }
  // Qué pasa en este momento, y dónde está la cola más larga
  function foto() {
    const A = s.apt, d = P.calc(A), K = new Map(), r = { dentro: 0, control: 0, mostrador: 0, per: 0, tierra: 0, aire: 0, sat: 0, n: 0 };
    for (const p of A.gente) { if (p.e === 'fut') continue; r.dentro++; r.sat += p.h; r.n++; if (p.e === 'per') r.per++; if (p.e === 'col') { K.set(p.o, (K.get(p.o) || 0) + 1); const m = d.ids.get(p.o); if (m && m.tipo === 'control') r.control++; if (m && m.tipo === 'facturacion') r.mostrador++; } }
    for (const x of A.visitas) { if (x.fase === 'aire') { if (x.esp) r.aire++; } else if (x.fase !== 'fin') r.tierra++; } r.colas = [...K].map(([id, n]) => ({ m: d.ids.get(id), n })).filter(q => q.m).sort((a, b) => b.n - a.n).slice(0, 4); return r;
  }
  function ahora() {
    const r = foto(), w = s.semana, pts = w.satN ? Math.round(w.satS / w.satN) : 0, com = M.com.resumen(s).media, frase = r.dentro < 30 ? 'Está casi vacío. Adelanta el reloj para ver movimiento.' : r.colas.length && r.colas[0].n >= 15 ? `La cola más larga está en un punto de ${esc((P.TIPOS[r.colas[0].m.tipo] || { nombre: 'paso' }).nombre.toLowerCase())}: ${r.colas[0].n} personas.` : 'Todo fluye: no hay ninguna cola larga.';
    return `<h2>Ahora mismo</h2><p>${frase}</p><dl class="datosO"><div><dt>Personas en la terminal</dt><dd>${num(r.dentro)}</dd></div><div><dt>En la cola del control</dt><dd>${num(r.control)}</dd></div><div><dt>En los mostradores</dt><dd>${num(r.mostrador)}</dd></div><div><dt>Aviones en tierra</dt><dd>${num(r.tierra)}</dd></div><div><dt>Aviones esperando para aterrizar</dt><dd>${num(r.aire)}</dd></div><div><dt>Satisfacción de quienes ya han salido</dt><dd>${pts ? pts + ' / 100' : 'Aún no ha salido nadie'}</dd></div><div><dt>Comodidad del edificio</dt><dd>${Math.round(com)} / 100</dd></div></dl>${r.colas.length ? `<h3>Las colas más largas</h3><ul class="colasO">${r.colas.map(q => `<li><span>${esc((P.TIPOS[q.m.tipo] || { nombre: 'Punto' }).nombre)}</span><b>${q.n}</b>${boton('mira', [q.m.x, q.m.y, q.m.n || 0].join('|'), 'Ver')}</li>`).join('')}</ul>` : ''}<div class="acc">${boton('comodo', '', 'Ver la comodidad en el plano', '', `aria-pressed="${mapaC}"`)}</div>`;
  }
  function vuelos() {
    const Q = M.panelVuelos(s), L = Q[tabla].filter(q => q.t >= s.t - 25).slice(0, 14); return `<h2>Panel de vuelos</h2><div class="fichas" role="group" aria-label="Qué vuelos ver">${boton('tabla', 'salidas', 'Salidas', '', `aria-pressed="${tabla === 'salidas'}"`)}${boton('tabla', 'llegadas', 'Llegadas', '', `aria-pressed="${tabla === 'llegadas'}"`)}</div>${L.length ? `<table class="vuelosO"><thead><tr><th>Hora</th><th>${tabla === 'salidas' ? 'Destino' : 'Origen'}</th><th>${tabla === 'salidas' ? 'Puerta' : 'Puesto'}</th><th>Estado</th></tr></thead><tbody>${L.map(q => `<tr><td>${hora(q.t)}</td><td>${esc(q.ciudad)}<small>${q.cod} · ${esc(q.cia)}</small></td><td>${q.puerta || ''}</td><td class="e-${q.estado.tono || ''}">${esc(q.estado.texto)}</td></tr>`).join('')}</tbody></table>` : '<p>No quedan vuelos por hoy.</p>'}`;
  }
  function probar() {
    const R = comp && comp.cod === cod ? comp : null, fila = (t, a, b, f, menos) => `<tr><th>${t}</th><td>${f(a)}</td><td class="${Math.abs(a - b) < 1e-9 || f(a) === f(b) ? '' : (b < a) === !!menos ? 'bien' : 'mal'}">${f(b)}</td></tr>`, min = n => dec(n) + ' min';
    return `<h2>Cambia algo y compara</h2><p>Marca uno o varios cambios. Se calcula el mismo día dos veces: tal como es y con lo que has cambiado.</p><div class="cambiosO">${O.sirven(cod).map(k => `<label><input type="checkbox" data-cambio="${k}" ${elegidos.includes(k) ? 'checked' : ''} ${midiendo ? 'disabled' : ''}><span><strong>${O.CAMBIOS[k].t}</strong><small>${O.CAMBIOS[k].d}</small></span></label>`).join('')}</div><div class="acc">${boton('comparar', '', midiendo ? 'Calculando…' : 'Comparar', 'pri', midiendo || !elegidos.length ? 'disabled' : '')}</div><p id="progresoO" role="status"></p>${R ? `<h3>${R.L.length ? 'Qué ha cambiado' : 'Casi no se nota'}</h3>${R.L.length ? `<ul class="lecturaO">${R.L.map(q => `<li class="${q.bien ? 'bien' : 'mal'}">${esc(q.texto)}</li>`).join('')}</ul>` : '<p>A este aeropuerto le sobra capacidad para absorberlo. Prueba a sumar otro cambio.</p>'}<table class="compO"><thead><tr><th><span class="oculto">Dato</span></th><th>Como es</th><th>Con el cambio</th></tr></thead><tbody>${fila('Espera en el control', R.a.espera, R.b.espera, min, 1)}${fila('Cola más larga', R.a.cola, R.b.cola, num, 1)}${fila('Espera en mostradores', R.a.factura, R.b.factura, min, 1)}${fila('Vuelos a su hora', R.a.punt, R.b.punt, n => Math.round(n * 100) + ' %')}${fila('Espera por la pista, cada avión', R.a.aire / Math.max(1, R.a.vuelos), R.b.aire / Math.max(1, R.b.vuelos), min, 1)}${fila('Viajeros', R.a.pax, R.b.pax, num)}${fila('Gasto por viajero', R.a.porPax, R.b.porPax, n => n.toFixed(2).replace('.', ',') + ' €')}${fila('Satisfacción', R.a.sat, R.b.sat, n => Math.round(n) + ' / 100')}</tbody></table><p>Mira los dos en el plano, a la hora de más cola:</p><div class="acc">${boton('mundo', 'a', 'Como es', '', `aria-pressed="${!cambios.length}"`)}${boton('mundo', 'b', 'Con el cambio', '', `aria-pressed="${!!cambios.length}"`)}</div>` : ''}<p class="gris">Nada de esto se guarda ni toca tu partida.</p>`;
  }
  // Los dos días se calculan a trozos. Mientras tanto el plano se detiene, para no pelearse por el mismo procesador
  function comparar() {
    if (midiendo || !elegidos.length) return; midiendo = true; const c = cod, q = elegidos.slice(), pasos = media.has('') ? [q] : [[], q], yo = ++turno; ocupado = false; espera(''); hoja(); let i = 0, g = O.medir(c, pasos[0]), nuevo = null;
    const paso = () => { if (c !== cod) { midiendo = false; return; } const r = g.next(); if (!r.done) { const k = $('progresoO'); if (k) k.textContent = `${pasos[i].length ? 'Con el cambio' : 'Tal como es'}: ${Math.round(r.value * 100)} %`; } else { if (!pasos[i].length) media.set('', r.value); else nuevo = r.value; i++; if (i >= pasos.length) { const a = media.get(''); comp = { cod: c, q, a, b: nuevo, L: O.lectura(a, nuevo) }; midiendo = false; ant = performance.now(); hoja(); const R = $('hojaO').querySelector('.lecturaO,.compO'); if (R && pest === 'probar') $('ladoO').scrollTop += R.previousElementSibling.getBoundingClientRect().top - $('ladoO').getBoundingClientRect().top - 10; return; } g = O.medir(c, pasos[i]); } setTimeout(paso, 0); }; setTimeout(paso, 30);
  }
  function hoja() {
    if (!s) return; $('pestO').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === pest)); const act = document.activeElement, clave = act && $('hojaO').contains(act) ? [act.dataset.o, act.dataset.v, act.dataset.cambio] : null;
    $('hojaO').innerHTML = pest === 'visita' ? visita() : pest === 'ahora' ? ahora() : pest === 'vuelos' ? vuelos() : pest === 'gente' ? '<h2>Sigue a un viajero</h2><p>Pulsa a cualquier persona en el plano, o deja que elija el juego. Verás qué hace, adónde va y cómo se siente.</p>' + V.panel(U) : probar(); $('avisoO').textContent = '';
    if (clave) { const b = [...$('hojaO').querySelectorAll('button,input')].find(e => e.dataset.o === clave[0] && e.dataset.v === clave[1] && e.dataset.cambio === clave[2]); if (b) b.focus({ preventScroll: true }); }
  }
  const HACE = {
    lista: () => { turno++; s = null; midiendo = false; comp = null; elegidos = []; V.reiniciar(); $('verO').hidden = true; $('eligeO').hidden = false; document.title = 'Observar aeropuertos · Base Norte'; scrollTo(0, 0); }, abre: c => { parada = 0; pest = 'visita'; comp = null; elegidos = []; vel = quieto ? 0 : 1; velocidad(); abrir(c); },
    vel: v => { vel = +v; velocidad(); }, zoom: v => Plano.zoom(+v), todo, piso: n => { V.reiniciar(); piso = +n; pisos(); }, pest: pon, parada: i => veParada(+i), tabla: t => { tabla = t; hoja(); }, mira: q => { const [x, y, n] = q.split('|').map(Number); foco([x + 1, y + 2, 26]); piso = n; pisos(); }, comodo: () => { mapaC = !mapaC; hoja(); }, comparar,
    mundo: k => { const q = k === 'b' ? comp.q : []; abrir(cod, q, Math.max(10, Math.round((k === 'b' ? comp.b : comp.a).horaCola)), () => pon('probar')); }
  };
  const velocidad = () => $('velO').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === vel));
  document.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; if (b.dataset.o) HACE[b.dataset.o](b.dataset.v); else if (b.dataset.a && acc[b.dataset.a]) acc[b.dataset.a](b.dataset.v); });
  document.addEventListener('change', e => { const k = e.target.dataset && e.target.dataset.cambio; if (k) { elegidos = e.target.checked ? elegidos.concat(k) : elegidos.filter(q => q !== k); hoja(); } });
  $('barraO').oninput = () => { arrastra = true; $('relojO').textContent = hora(+$('barraO').value); }; $('barraO').onchange = () => { arrastra = false; irA(+$('barraO').value); };
  Plano.eventos({ toca: (_, id) => { if (id != null && !ocupado) V.elegir(U, id); }, derecho: () => { } });

  function cuadro(t) {
    requestAnimationFrame(cuadro); if (!s || $('verO').hidden) { ant = t; return; }
    if (!ocupado && !midiendo) { const v = V.velocidad() || vel; if (!V.pausa()) resto += Math.min(.1, Math.max(0, (t - ant) / 1000)) * v; const fin = performance.now() + 14; while (resto >= 1 && performance.now() < fin) { if (s.t >= 5 * DIA) { s = O.crear(cod, cambios); V.reiniciar(); } O.avanza(s, 1); resto--; } resto = Math.min(resto, .999); } ant = t;
    const pv = V.planta(); if (pv != null && pv !== piso) { piso = pv; pisos(); } Plano.pintar(s, ocupado ? 0 : resto, { ...V.vista(), piso, confort: mapaC ? ConfortVista.mapa(s) : null }); V.despues(); V.actualizar(U, s, t);
    if (!arrastra) { const m = Math.floor(s.t % DIA); if (m !== ultimo) { ultimo = m; $('relojO').textContent = hora(s.t); $('barraO').value = m; } } if (!ocupado && !midiendo && (pest === 'ahora' || pest === 'vuelos') && t - tAhora > 1500) { tAhora = t; if (!$('hojaO').matches(':hover') || !document.querySelector('#hojaO button:active')) hoja(); }
  }
  elegir(); velocidad(); requestAnimationFrame(cuadro); const q0 = new URLSearchParams(location.search).get('a'); if (q0 && O.ficha(q0)) HACE.abre(q0);
})();
