// Juego libre: buscador, mapa del mundo y tamaño para elegir el aeropuerto donde empezar.
window.Elegir = (function () {
  const D = DATOS, L = D.LIBRE, R = Math.PI / 180, py = lat => -Math.log(Math.tan(Math.PI / 4 + lat * R / 2)), num = n => n.toLocaleString('es-ES', { useGrouping: 'always' });
  const esc = t => t.replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';');
  let cod = 'BOG', tam = 'm';
  const html = () => `<div class="libre"><label for="buscaA">Busca una ciudad, un país o un código<input id="buscaA" type="search" autocomplete="off" placeholder="Por ejemplo, Bogotá, Japón o Badajoz"></label><ul id="halladosA" class="hallados" aria-label="Aeropuertos encontrados"></ul>
    <div class="globo"><canvas id="mundoA" aria-label="Mapa del mundo. Pulsa un aeropuerto para elegirlo, o búscalo por su nombre."></canvas><div class="zoom"><button type="button" data-z="1.6" aria-label="Acercar">+</button><button type="button" data-z=".625" aria-label="Alejar">−</button><button type="button" data-z="0">Todo el mundo</button></div></div>
    <p class="gris">Acércate para ver también los aeropuertos pequeños. Hay ${num(L.todos().length)}.</p>
    <fieldset class="bases tres"><legend>Tamaño para empezar</legend>${Object.entries(L.TAMANOS).map(([k, T]) => `<label class="base"><input type="radio" name="tam" value="${k}" ${k === tam ? 'checked' : ''}><span><strong>${T.nombre}</strong><em>${T.dificultad}</em></span><span class="det">${T.lema}</span></label>`).join('')}</fieldset><div id="fichaA" class="fichaA" aria-live="polite"></div></div>`;

  function ficha() {
    const B = D.base(id()), A = D.MODELOS[B.avion], u = L.SUBE[tam], sig = u && D.base(cod + '-' + u.a), lejos = Object.keys(B.destinos).filter(d => B.km[d] > A.alcance).slice(0, 3).map(d => B.destinos[d].nombre);
    return `<h3>${esc(B.nombre)}, ${esc(B.pais)}</h3><dl class="datos"><dt>Viajeros posibles al día</dt><dd>${num(Math.round(B.total / 50) * 50)}</dd><dt>Pista</dt><dd>${num(B.pista)} m</dd><dt>Primer avión</dt><dd>${A.corto}</dd><dt>Dinero para empezar</dt><dd>${num(B.caja)} €</dd><dt>Rivales</dt><dd>En ${esc(B.vecino.nombre)}, a ${num(B.vecino.km)} km</dd></dl><p>Buenas rutas para empezar: ${esc(B.primeras.replace(' o ', ' y '))}.${lejos.length > 2 ? ` Con aviones de más alcance llegarás a ${esc(lejos[0])}, ${esc(lejos[1])} o ${esc(lejos[2])}.` : ''}${B.avion === 'ATR' ? '' : ` Aquí las distancias son grandes, así que empiezas con un ${A.corto}, que llega más lejos, y con más dinero.`}</p>
    <p class="gris">${sig ? `Crece a ${L.TAMANOS[u.a].nombre.toLowerCase()} cuando lleves ${num(u.pax)} viajeros por semana durante un mes y la pista mida ${num(sig.pista)} m. Sus viajeros posibles pasarán a ${num(Math.round(sig.total / 50) * 50)} al día.` : 'Ya es del tamaño máximo: el reto es defenderlo de los rivales.'}</p>`;
  }
  const id = () => cod + '-' + tam;

  function pon() {
    const $ = i => document.getElementById(i), c = $('mundoA'), x = c.getContext('2d'); let W = 0, H = 0, v = { x: 0, y: -.35, k: 1 }, pedido = false, arr = null; const dedos = new Map();
    const minimo = () => Math.max(W / (2 * Math.PI), H / 3.9), pant = a => [(a.lon * R - v.x) * v.k + W / 2, (py(a.lat) - v.y) * v.k + H / 2];
    const limita = () => { v.k = Math.max(minimo(), Math.min(6000, v.k)); const mx = Math.max(0, Math.PI - W / 2 / v.k), my = H / 2 / v.k; v.x = Math.max(-mx, Math.min(mx, v.x)); v.y = Math.max(Math.min(-2.5 + my, -.55), Math.min(Math.max(1.4 - my, -.55), v.y)); pide(); };
    const pide = () => { if (!pedido) { pedido = true; requestAnimationFrame(pinta); } }, zoom = (f, a = W / 2, b = H / 2) => { const X = v.x + (a - W / 2) / v.k, Y = v.y + (b - H / 2) / v.k; v.k = Math.max(minimo(), Math.min(6000, v.k * f)); v.x = X - (a - W / 2) / v.k; v.y = Y - (b - H / 2) / v.k; limita(); };
    // Con el mundo entero solo se ven los más transitados; al acercarse aparecen todos
    const visibles = () => { const z = v.k / minimo(), T = z > 9 ? L.todos() : z > 2.2 ? L.GRANDES : L.GRANDES.filter(a => a.mm >= 4 || a.cod === cod), O = []; for (const a of T) { const p = pant(a); if (p[0] > -5 && p[1] > -5 && p[0] < W + 5 && p[1] < H + 5) O.push([a, p]); } return O; };
    function pinta() {
      pedido = false; if (!c.isConnected) return; const q = c.parentElement.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; if (!q.width) return; if (W !== q.width || H !== q.height) { const antes = W; W = q.width; H = q.height; c.width = W * dpr; c.height = H * dpr; if (!antes) v.k = minimo(); return limita(); }
      x.setTransform(dpr, 0, 0, dpr, 0, 0); x.fillStyle = '#b4d2da'; x.fillRect(0, 0, W, H); x.save(); x.translate(W / 2 - v.x * v.k, H / 2 - v.y * v.k); x.scale(v.k, v.k); x.fillStyle = '#f3efdf'; x.fill(Mapa.tierra, 'evenodd'); x.lineWidth = .7 / v.k; x.strokeStyle = '#b3b9a6'; x.stroke(Mapa.tierra); x.restore();
      const V = visibles().sort((a, b) => b[0].mm - a[0].mm), z = v.k / minimo(), cajas = []; x.lineWidth = 1; for (const [a, p] of V.slice().reverse()) { if (a.cod === cod) continue; const r = a.mm ? 2.2 + Math.min(2.4, Math.sqrt(a.mm) / 4) : 2.2; x.beginPath(); x.arc(p[0], p[1], r, 0, 7); x.fillStyle = a.mm ? '#fff' : '#dfe5e2'; x.fill(); x.strokeStyle = '#1f5f8b'; x.stroke(); }
      x.font = '600 12.5px "Avenir Next",system-ui,sans-serif'; x.textBaseline = 'middle'; const escribe = (a, p, r, col, fijo) => { const w = x.measureText(a.nombre).width; let X = p[0] + r; if (X + w > W - 4) X = p[0] - r - w; const b = [X - 2, p[1] - 8, X + w + 2, p[1] + 8]; if (!fijo && (X < 2 || cajas.some(q => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1]))) return; cajas.push(b); x.lineWidth = 3.5; x.lineJoin = 'round'; x.strokeStyle = '#ffffffe0'; x.strokeText(a.nombre, X, p[1]); x.fillStyle = col; x.fillText(a.nombre, X, p[1]); };
      const S = L.lugar(cod), ps = pant(S); x.beginPath(); x.arc(ps[0], ps[1], 7, 0, 7); x.fillStyle = '#a3195b'; x.fill(); x.lineWidth = 2; x.strokeStyle = '#fff'; x.stroke(); escribe(S, ps, 11, '#85124a', true); if (z > 1.8) for (const [a, p] of V.slice(0, 160)) if (a.cod !== cod) escribe(a, p, 7, '#1c2c38');
    }
    const muestra = () => { $('fichaA').innerHTML = ficha(); pide(); }, elige = (a, ve) => { cod = a.cod; $('halladosA').innerHTML = ''; if (ve) { v.x = a.lon * R; v.y = py(a.lat); v.k = Math.max(v.k, minimo() * (a.mm ? 5 : 10)); limita(); } muestra(); };
    $('buscaA').oninput = e => { $('halladosA').innerHTML = L.busca(e.target.value, 7).map(a => `<li><button type="button" data-cod="${a.cod}"><span>${esc(a.nombre)}</span><small>${esc(L.pais(a.pais))}</small></button></li>`).join('') || (e.target.value.trim() ? '<li class="gris">Ningún aeropuerto con ese nombre.</li>' : ''); };
    $('buscaA').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); const b = $('halladosA').querySelector('button'); if (b) b.click(); } };
    $('halladosA').onclick = e => { const b = e.target.closest('[data-cod]'); if (!b) return; const a = L.lugar(b.dataset.cod); $('buscaA').value = a.nombre; elige(a, true); $('buscaA').focus(); };
    c.parentElement.querySelector('.zoom').onclick = e => { const b = e.target.closest('[data-z]'); if (!b) return; if (+b.dataset.z) zoom(+b.dataset.z); else { v = { x: 0, y: -.55, k: 0 }; limita(); } };
    document.querySelectorAll('[name=tam]').forEach(r => r.onchange = () => { tam = r.value; muestra(); });
    c.onpointerdown = e => { c.setPointerCapture(e.pointerId); dedos.set(e.pointerId, [e.offsetX, e.offsetY]); arr = { m: dedos.size > 1 ? 99 : 0 }; };
    c.onpointermove = e => { const p = dedos.get(e.pointerId); if (!p) return; const o = [...dedos].find(([i]) => i !== e.pointerId), dx = e.offsetX - p[0], dy = e.offsetY - p[1]; if (o) { const a = Math.hypot(p[0] - o[1][0], p[1] - o[1][1]), b = Math.hypot(e.offsetX - o[1][0], e.offsetY - o[1][1]); if (a > 5) zoom(b / a, (o[1][0] + e.offsetX) / 2, (o[1][1] + e.offsetY) / 2); } else { v.x -= dx / v.k; v.y -= dy / v.k; limita(); arr.m += Math.abs(dx) + Math.abs(dy); } dedos.set(e.pointerId, [e.offsetX, e.offsetY]); };
    c.onpointerup = c.onpointercancel = e => { dedos.delete(e.pointerId); if (dedos.size || !arr) return; if (e.type === 'pointerup' && arr.m < 6) { let m = 24, b = null; for (const [a, p] of visibles()) { const h = Math.hypot(p[0] - e.offsetX, p[1] - e.offsetY); if (h < m) { m = h; b = a; } } if (b) { $('buscaA').value = ''; elige(b); } } arr = null; };
    c.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-e.deltaY * .0016), e.offsetX, e.offsetY); }, { passive: false });
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(pide).observe(c.parentElement); muestra();
  }
  return { html, pon, id };
})();
