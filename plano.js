// Dibujo del aeropuerto en vivo. Lo que no cambia se guarda en una capa y solo se repinta al mover la cámara o construir.
window.Plano = (function () {
  const c = document.getElementById('plano'), lienzo = c.getContext('2d'), P = Aeropuerto, { X0, X1, Y0, Y1 } = P, W = X1 - X0, H = Y1 - Y0, QUIETO = matchMedia('(prefers-reduced-motion:reduce)');
  let piso = 0, dv = 0; // planta que se mira y lo que se ha alejado la carretera
  let x = lienzo; // contexto en uso: la pantalla, la capa fija o un icono
  let an = 0, al = 0, dpr = 1, v = { x: 40, y: 25, z: 14 }, tocado = false, ev = {}, dedos = new Map(), ges = null, S = null, dd = null, luces = [];
  const nuevoLienzo = (w, h) => { const q = document.createElement('canvas'); q.width = w; q.height = h; return q; };
  const capa = nuevoLienzo(1, 1), sombraN = nuevoLienzo(1, 1); let claveCapa = '', claveLuz = '';
  const rutas = new Map(), sitios = new Map(); let revRutas = '';
  const cl = (n, a, b) => Math.max(a, Math.min(b, n)), rnd = (id, k) => { const n = Math.sin(id * 12.9898 + k * 78.233) * 43758.5453; return n - Math.floor(n); };
  const ROPA = ['#2f5f96', '#7a4a8c', '#2c7a6a', '#96702f', '#4d5b66', '#a84f70', '#c2683a', '#557a3c'], PIEL = ['#f1cba6', '#dba57b', '#a86f49', '#f6d7bb'], PELO = ['#3a2a20', '#6b4526', '#c79a52', '#1d1a1a', '#8b8b8b'], COCHES = ['#5c6f7b', '#a03a35', '#355d8c', '#e4e8e9', '#2b343a', '#b7a06a'];
  const TONOS = new Map(); // aclara (k>0) u oscurece un color
  function tono(h, k) { const q = h + k; let r = TONOS.get(q); if (!r) { r = '#' + [1, 3, 5].map(i => { const n = parseInt(h.slice(i, i + 2), 16); return Math.round(k > 0 ? n + (255 - n) * k : n * (1 + k)).toString(16).padStart(2, '0'); }).join(''); TONOS.set(q, r); } return r; }

  // ---------- Cámara ----------
  function medir() { const r = c.parentElement.getBoundingClientRect(), d = window.devicePixelRatio || 1; if (!r.width || (an === r.width && al === r.height && d === dpr)) return; an = r.width; al = r.height; dpr = d; for (const q of [c, capa]) { q.width = an * d; q.height = al * d; } sombraN.width = Math.ceil(an / 4); sombraN.height = Math.ceil(al / 4); claveCapa = claveLuz = ''; if (!tocado) encuadre(); }
  function limitar() { v.z = cl(v.z, Math.min(an / W, al / H) * .9, 108); v.x = cl(v.x, X0, X1); v.y = cl(v.y, Y0, Math.max(Y1, S && S.apt.tierra ? P.via(S.apt) + 26 : 0)); }
  function encuadre() { const A = an / al > 1.5 ? [20, 60, 2, 46] : [22, 58, 2, 46]; if (S && S.apt.tierra) { const F = P.finca(S.apt); if (F.x0 < 0) A[0] = F.x0 + (F.x0 < -30 ? 2 : 16); if (F.x1 > 78) A[1] = F.x1 - (F.x1 > 110 ? 2 : 16); A[3] = P.via(S.apt); } v = { x: (A[0] + A[1]) / 2, y: (A[2] + A[3]) / 2, z: Math.min(an / (A[1] - A[0]), al / (A[3] - A[2])) }; tocado = false; limitar(); }
  function zoom(f, mx = an / 2, my = al / 2) { tocado = true; const a = aMundo(mx, my); v.z *= f; limitar(); const b = aMundo(mx, my); v.x += a[0] - b[0]; v.y += a[1] - b[1]; limitar(); }
  const aMundo = (mx, my) => [v.x + (mx - an / 2) / v.z, v.y + (my - al / 2) / v.z], aPant = (a, b) => [(a - v.x) * v.z + an / 2, (b - v.y) * v.z + al / 2];
  const camara = q => { const z = v.z * dpr; q.setTransform(z, 0, 0, z, (an / 2 - v.x * v.z) * dpr, (al / 2 - v.y * v.z) * dpr); };
  const vis = (a, b, r) => Math.abs(a - v.x) < an / v.z / 2 + r && Math.abs(b - v.y) < al / v.z / 2 + r;

  // ---------- Trazos básicos ----------
  const R = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); }, RR = (a, b, w, h, r, col) => { x.fillStyle = col; x.beginPath(); x.roundRect(a, b, w, h, r); x.fill(); };
  const C = (a, b, r, col) => { x.fillStyle = col; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); };
  const linea = (col, w, ...p) => { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); p.forEach((q, i) => i ? x.lineTo(...q) : x.moveTo(...q)); x.stroke(); };
  const marco = (a, b, w, h, col, g) => { x.strokeStyle = col; x.lineWidth = g; x.strokeRect(a, b, w, h); };
  // Mueble con sombra, canto y brillo: da volumen visto desde arriba
  function caja(a, b, w, h, r, col, alto = .13) { RR(a + .07, b + .12, w, h, r, '#10202c33'); RR(a, b, w, h, r, tono(col, -.32)); RR(a, b, w, h - alto, r, col); RR(a + .04, b + .03, w - .08, Math.min(.06, h / 4), r, '#ffffff4d'); }
  function texto(t, a, b, col, tam = 12, halo) { const [p, q] = aPant(a, b); x.save(); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.font = `600 ${tam}px "Avenir Next",system-ui,sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; if (halo) { x.lineWidth = 4; x.lineJoin = 'round'; x.strokeStyle = halo; x.strokeText(t, p, q); } x.fillStyle = col; x.fillText(t, p, q); x.restore(); }
  function pintado(t, a, b, tam, col, ang = 0) { x.save(); x.translate(a, b); x.rotate(ang); x.scale(tam / 100, tam / 100); x.font = '700 100px "Avenir Next Condensed","Avenir Next",system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = col; x.fillText(t, 0, 0); x.restore(); }

  // ---------- Texturas y dibujos reutilizables ----------
  function textura(n, base, f) { const q = nuevoLienzo(n, n), g = q.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, n, n); let i = 0; f(g, n, () => rnd(++i, n)); const p = lienzo.createPattern(q, 'repeat'); p.setTransform(new DOMMatrix().scale(1 / 32)); return p; }
  const motas = (cols, k, t) => (g, n, a) => { for (let i = 0; i < k; i++) { g.fillStyle = cols[i % cols.length]; const z = t * (.5 + a()); g.fillRect(a() * n, a() * n, z, z); } };
  const T = {
    hierba: textura(512, '#8fb26c', (g, n, a) => { for (let i = 0; i < 9; i++) { const q = g.createRadialGradient(0, 0, 0, 0, 0, 110), X = 110 + a() * (n - 220), Y = 110 + a() * (n - 220); q.addColorStop(0, i % 2 ? '#7fa55d55' : '#a3c07c55'); q.addColorStop(1, '#8fb26c00'); g.save(); g.translate(X, Y); g.fillStyle = q; g.fillRect(-110, -110, 220, 220); g.restore(); } for (let i = 0; i < 5200; i++) { g.strokeStyle = ['#7ca257', '#a2c17c', '#86aa62', '#96b873'][i % 4]; g.lineWidth = 1; g.beginPath(); const X = a() * n, Y = a() * n; g.moveTo(X, Y); g.lineTo(X + a() * 3 - 1.5, Y - 2 - a() * 3); g.stroke(); } }),
    agua: textura(512, '#3d86a0', (g, n, a) => { for (let i = 0; i < 240; i++) { g.strokeStyle = i % 3 ? '#ffffff14' : '#1f5f7a30'; g.lineWidth = 1.5; const X = a() * n, Y = a() * n, w = 12 + a() * 26; g.beginPath(); g.moveTo(X, Y); g.quadraticCurveTo(X + w / 2, Y - 5, X + w, Y); g.stroke(); } }),
    asfalto: textura(256, '#4a545c', motas(['#434d55', '#525d65', '#48525a', '#59646c'], 3800, 2)),
    rodadura: textura(256, '#6d777e', motas(['#667077', '#757f86', '#6a747b'], 2600, 2)),
    hormigon: textura(256, '#b4bab9', motas(['#adb3b2', '#bcc2c0', '#b0b6b5', '#a8afae'], 2600, 2.4)),
    acera: textura(256, '#d3cdbf', (g, n, a) => { motas(['#cbc5b6', '#dad5c8'], 1600, 2)(g, n, a); g.strokeStyle = '#b9b3a4'; for (let i = 0; i < n; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, n); g.moveTo(0, i); g.lineTo(n, i); g.lineWidth = .7; g.stroke(); } }),
    publico: textura(256, '#efe7d6', (g, n, a) => { motas(['#e6dcc8', '#f7f1e4', '#dfd4bf', '#eadfcb'], 1500, 2.2)(g, n, a); g.strokeStyle = '#d9cdb6'; g.lineWidth = 1.2; for (let i = 0; i <= n; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, n); g.moveTo(0, i); g.lineTo(n, i); g.stroke(); } }),
    embarque: textura(128, '#a9bfce', (g, n, a) => { motas(['#a1b8c8', '#b2c7d5', '#9db4c4'], 1400, 1.6)(g, n, a); g.strokeStyle = '#94adbf66'; g.lineWidth = 2; for (let j = 0; j < n; j += 32) { g.beginPath(); for (let i = 0; i <= n; i += 16) g[i ? 'lineTo' : 'moveTo'](i, j + 8 + (i / 16 % 2) * 12); g.stroke(); } }),
    tierra: textura(256, '#c3a67c', motas(['#b8996e', '#cfb48c', '#ad8e63'], 2200, 3)),
    azotea: textura(256, '#9aa3a6', motas(['#929b9e', '#a3acaf', '#8d9699', '#a9b1b3'], 3000, 2.2)), roca: textura(256, '#4b3d32', motas(['#43362c', '#54453a', '#3c3027', '#5d4d40'], 2600, 4)),
    acab: [null,
      textura(256, '#b98a58', (g, n, a) => { for (let i = 0; i < n; i += 8) { g.fillStyle = ['#b38352', '#c09262', '#ad7d4c', '#bb8d5d'][Math.floor(a() * 4)]; g.fillRect(0, i, n, 8); g.fillStyle = '#7d572f55'; g.fillRect(0, i, n, .8); g.fillRect(a() * n, i, 1, 8); g.fillRect(a() * n, i, 1, 8); } }),
      textura(256, '#eceae6', (g, n, a) => { for (let i = 0; i < 26; i++) { g.strokeStyle = i % 2 ? '#c9c5bd66' : '#b4b0aa55'; g.lineWidth = .6 + a(); g.beginPath(); const X = a() * n, Y = a() * n; g.moveTo(X, Y); g.bezierCurveTo(X + 20, Y + a() * 30, X + 40, Y - a() * 30, X + 70, Y + a() * 40 - 20); g.stroke(); } g.strokeStyle = '#d3cfc7'; for (let i = 0; i <= n; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, n); g.moveTo(0, i); g.lineTo(n, i); g.stroke(); } }),
      textura(128, '#8f3f55', motas(['#87394e', '#99475e', '#7f3448'], 2200, 1.6)), textura(256, '#a9afb1', motas(['#a3a9ab', '#b0b6b8', '#9fa5a7'], 1400, 5)), textura(256, '#7fae5e', motas(['#76a555', '#8aba69', '#6e9c4e'], 4200, 2))]
  };
  const arboles = [0, 1, 2].map(k => { const q = nuevoLienzo(96, 96), g = q.getContext('2d'), tonos = [['#2f6338', '#3f7d47', '#5a9a5c'], ['#48702f', '#5f8b3d', '#82aa57'], ['#2a5a48', '#377259', '#4f9073']][k]; g.fillStyle = '#10202c40'; g.beginPath(); g.ellipse(54, 60, 32, 28, 0, 0, 7); g.fill(); for (let i = 0; i < 26; i++) { const a = rnd(i, k) * 7, d = 25 * (1 - i / 30) * Math.sqrt(rnd(i, k + 9)); g.fillStyle = tonos[Math.min(2, Math.floor(i / 9))]; g.beginPath(); g.arc(45 + Math.cos(a) * d - i * .25, 45 + Math.sin(a) * d - i * .3, 13 - i * .3, 0, 7); g.fill(); } return q; });
  const arbol = (a, b, r, k) => x.drawImage(arboles[k % 3], a - r, b - r, 2 * r, 2 * r);
  const nube = (() => { const q = nuevoLienzo(256, 256), g = q.getContext('2d'); for (let i = 0; i < 16; i++) { const X = 70 + rnd(i, 3) * 116, Y = 85 + rnd(i, 4) * 86, r = 34 + rnd(i, 5) * 34, z = g.createRadialGradient(X, Y, 0, X, Y, r); z.addColorStop(0, '#0f202c0c'); z.addColorStop(1, '#0f202c00'); g.fillStyle = z; g.fillRect(X - r, Y - r, 2 * r, 2 * r); } return q; })();
  // Personas vistas desde arriba: hombros, brazos, cabeza y pelo, mirando a la derecha
  const FIG = new Map();
  function figura(ropa, piel, pelo) { const k = ropa + piel + pelo; let q = FIG.get(k); if (q) return q; q = nuevoLienzo(64, 64); const g = q.getContext('2d'), e = (a, b, r1, r2, col) => { g.fillStyle = col; g.beginPath(); g.ellipse(a, b, r1, r2, 0, 0, 7); g.fill(); }; e(38, 20, 8, 4, tono(ropa, -.2)); e(38, 44, 8, 4, tono(ropa, -.2)); e(43, 20, 3.2, 3, piel); e(43, 44, 3.2, 3, piel); e(31, 32, 9.5, 17, tono(ropa, -.3)); e(31.6, 32, 8.4, 15.6, ropa); e(34, 32, 9.4, 9.2, tono(piel, -.18)); e(34.4, 32, 8.6, 8.4, piel); g.fillStyle = pelo; g.beginPath(); g.arc(32.4, 32, 9, 1.05, 5.23); g.fill(); FIG.set(k, q); return q; }
  function persona(a, b, ang, ropa, piel, pelo, paso = 0, tam = 1) {
    x.fillStyle = '#10202c40'; x.beginPath(); x.ellipse(a + .05, b + .08, .2 * tam, .2 * tam, 0, 0, 7); x.fill();
    x.save(); x.translate(a, b); x.rotate(ang); x.scale(tam, tam); if (paso) { const z = Math.sin(paso) * .16; x.fillStyle = '#26323a'; x.beginPath(); x.ellipse(z, -.09, .11, .06, 0, 0, 7); x.ellipse(-z, .09, .11, .06, 0, 0, 7); x.fill(); } x.drawImage(figura(ropa, piel, pelo), -.5, -.5, 1, 1); x.restore();
  }
  // Estante de la zona duty free, dibujado mirando hacia abajo y girado hacia su pasillo
  const GENERO = [['#7d2f5a', ['#f2b8cf', '#d9a7e0', '#f7e3b0', '#b8d8f0']], ['#5a3a22', ['#8a1f2b', '#2f6b3c', '#c98a2b', '#3a2418']], ['#33506b', ['#e6b93c', '#c2412f', '#7a4a2a', '#efe3c8']], ['#2f4a45', ['#d9e6ea', '#1f2b33', '#b9a06a', '#7fb3a0']]];
  function estante(e) {
    const k = Math.floor((e.x + e.y * 3) / 3), [col, G] = GENERO[((k % 4) + 4) % 4], r = (i, z) => G[Math.floor(rnd(e.i * 7 + i, z) * 4)]; x.save(); x.translate(e.x + .5, e.y + .5); x.rotate(Math.atan2(e.dy, e.dx) - Math.PI / 2);
    if (e.fina) { R(-.5, -.5, 1, .34, '#10202c22'); R(-.5, -.5, 1, .27, col); R(-.5, -.5, 1, .06, '#e6c878'); for (let i = 0; i < 7; i++) RR(-.46 + i * .13, -.41, .1, .15, .02, r(i, 11)); }
    else if (e.caja) { R(-.46, .12, .96, .5, '#10202c2b'); empleado(0, -.2, Math.PI / 2, '#6b2442', e.i); RR(-.48, .08, .96, .4, .06, '#6b2442'); RR(-.48, .08, .96, .32, .06, '#8d3659'); RR(-.36, .13, .26, .2, .03, '#1c2c38'); R(-.32, .16, .18, .1, '#a9dcef'); RR(.08, .14, .18, .2, .03, '#f1dcae'); R(.13, .11, .08, .05, '#c9a24e'); }
    else if (e.isla) { R(-.46, -.3, .98, .78, '#10202c2b'); RR(-.48, -.4, .96, .76, .06, tono(col, -.25)); RR(-.48, -.4, .96, .7, .06, col); for (const y of [-.34, .02]) { R(-.43, y, .86, .24, '#ffffff30'); for (let i = 0; i < 6; i++) { RR(-.42 + i * .143, y + .03, .11, .18, .03, r(i, y > 0 ? 3 : 5)); R(-.4 + i * .143, y + .05, .03, .1, '#ffffff80'); } } }
    else { R(-.5, -.42, 1.02, .66, '#10202c2b'); R(-.5, -.5, 1, .62, tono(col, -.25)); R(-.5, -.5, 1, .54, col); R(-.5, -.5, 1, .1, '#e6c878'); for (const y of [-.37, -.15]) { R(-.47, y, .94, .17, '#ffffff33'); for (let i = 0; i < 7; i++) { RR(-.45 + i * .13, y + .02, .1, .13, .02, r(i, y > -.2 ? 11 : 13)); R(-.435 + i * .13, y + .03, .025, .07, '#ffffff80'); } } }
    x.restore();
  }
  const empleado = (a, b, ang, ropa, id = 1) => persona(a, b, ang, ropa, PIEL[id % 4], PELO[id % 5]);

  // ---------- Terreno ----------
  const costa = Array.from({ length: 98 }, (_, k) => k - 38).map(i => [-60 + i * 138 / 59, 2.55 + .3 * Math.sin(i * .43) + .16 * Math.sin(i * 1.13) + .1 * Math.sin(i * 2.9)]), costaE = Array.from({ length: 40 }, (_, i) => [78.2 + .4 * Math.sin(i * 1.3) + .3 * Math.sin(i * .5), 3 + i * 140 / 39]);
  const verdes = [], casas = [];
  for (let i = 0; i < 520; i++) { const a = -58 + rnd(i, 21) * 134, b = 8 + rnd(i, 22) * 80; if (b > 45.4 && b < 50.8) continue; if (b < 36 && a > 1 && a < 77) continue; verdes.push([a, b, .55 + rnd(i, 23) * .7, i]); }
  for (let i = 0; i < 26; i++) verdes.push([1.5 + i * 3.1, 45.1, .62, i, 1], [.5 + i * 3.1, 51.2, .7, i + 1, 1]);
  for (let i = 0; i < 420; i++) { const a = i < 260 ? -148 + rnd(i, 24) * 90 : -58 + rnd(i, 24) * 134, b = i < 260 ? 8 + rnd(i, 25) * 130 : 88 + rnd(i, 25) * 50; if (b < 45.4 || b > 50.8) verdes.push([a, b, .55 + rnd(i, 26) * .7, i + 700]); }
  for (let f = 0; f < 11; f++) for (let i = 0; i < 22; i++) { const k = f * 31 + i; if (rnd(k, 31) < .22) continue; casas.push([-58 + i * 6.1 + rnd(k, 32), 53 + f * 7.4 + rnd(k, 33), 3 + rnd(k, 34) * 1.6, 2.6 + rnd(k, 35), k]); }
  for (let f = 0; f < 5; f++) for (let i = 0; i < 9; i++) { const k = 400 + f * 31 + i, a = -54 + i * 6.6 + rnd(k, 32); if (rnd(k, 31) > .15 && a < 3.2) casas.push([a, 12 + f * 6.8 + rnd(k, 33), 3 + rnd(k, 34), 2.7 + rnd(k, 35) * .6, k]); }
  for (let f = 0; f < 16; f++) for (let i = 0; i < 14; i++) { const k = 1000 + f * 31 + i, b = 12 + f * 7.6 + rnd(k, 33); if (rnd(k, 31) > .3 && (b < 42 || b > 52)) casas.push([-146 + i * 6.2 + rnd(k, 32), b, 3 + rnd(k, 34) * 1.6, 2.6 + rnd(k, 35), k]); }
  for (let i = 0; i < 6; i++) casas.push([.5 + (i % 2) * 3.3, 36.5 + Math.floor(i / 2) * 3, 2.5, 2.2, 600 + i]);
  function casa([a, b, w, h, k]) { if (!vis(a, b, 6)) return; const col = ['#b9583c', '#a94c36', '#c26d4b', '#8f5a4a', '#7d8a91'][k % 5]; R(a + .25, b + .35, w, h, '#10202c38'); R(a, b, w, h, col); R(a, b, w, h / 2, tono(col, .14)); linea(tono(col, -.3), .08, [a, b + h / 2], [a + w, b + h / 2]); x.strokeStyle = '#00000012'; x.lineWidth = .05; x.beginPath(); for (let i = .3; i < h; i += .3) { x.moveTo(a, b + i); x.lineTo(a + w, b + i); } x.stroke(); R(a + w * .7, b + h * .2, .35, .4, '#e4ddd2'); if (k % 4 === 0) { R(a + .3, b + h * .58, 1.1, .7, '#2d4a68'); linea('#6f93b5', .04, [a + .85, b + h * .58], [a + .85, b + h * .58 + .7]); } }
  function bahia() {
    x.fillStyle = T.agua; x.beginPath(); x.moveTo(-151, -60); costa.forEach(q => x.lineTo(...q)); costaE.forEach(q => x.lineTo(...q)); x.lineTo(80, 200); x.lineTo(240, 200); x.lineTo(240, -60); x.fill();
    x.lineJoin = 'round'; const orilla = costa.concat(costaE); linea('#8fc4cf55', 2.6, ...orilla.map(q => [q[0] + .6, q[1] - .8])); linea('#d9c99a', .9, ...orilla); linea('#ffffffb0', .16, ...orilla.map(q => [q[0] + .35, q[1] - .5]));
    for (let i = 0; i < 150; i++) { const q = orilla[i * 7 % orilla.length], b = rnd(i, 41); C(q[0] + b * 1.3, q[1] + (rnd(i, 42) - .3) * .5, .1 + b * .16, ['#8b8f8c', '#a5a8a2', '#767c7b'][i % 3]); }
  }
  // Tierra adentro: naranjos y acequias en Valencia; cereal y chopos en León
  const parcelas = []; for (let f = 0; f < 6; f++) for (let i = -5; i < 24; i++) { parcelas.push([-88 + i * 13.5 + rnd(f, 51) * 6, -58 + f * 10.2, i * 7 + f * 13]); } for (let f = 0; f < 18; f++) for (let i = 0; i < 11; i++) parcelas.push([79.5 + i * 14, 3.4 + f * 10.2, 500 + i * 7 + f * 13]);
  function campos(huerta) {
    const G = huerta ? ['#7f9c52', '#8aa65b', '#76934b', '#93a866'] : ['#d3b667', '#c9a95a', '#dcc47c', '#a9ad62', '#b98f5a']; R(-150, -60, 390, 62.6, huerta ? '#9a8a63' : '#b7a873'); R(78.4, -60, 162, 260, huerta ? '#9a8a63' : '#b7a873');
    for (const [a, b, k] of parcelas) {
      const w = 13, h = 9.6; if (!vis(a + w / 2, b + h / 2, 9)) continue; const col = G[Math.floor(rnd(k, 52) * G.length)]; R(a, b, w, h, col);
      if (huerta) { if (rnd(k, 53) < .75) for (let i = 0; i < 9; i++) for (let j = 0; j < 6; j++) { const X = a + .9 + i * 1.4, Y = b + 1 + j * 1.5; C(X + .12, Y + .16, .5, '#10202c30'); C(X, Y, .5, '#3f7a3c'); C(X - .1, Y - .12, .3, '#5b9a4d'); for (let q = 0; q < 3; q++) C(X + (rnd(k + i * 9 + j, 60 + q) - .5) * .7, Y + (rnd(k + i * 9 + j, 70 + q) - .5) * .7, .08, '#f08a24'); } else for (let j = 0; j < 12; j++) R(a + .3, b + .4 + j * .77, w - .6, .32, tono(col, -.2)); }
      else { x.strokeStyle = tono(col, -.12); x.lineWidth = .1; x.beginPath(); for (let i = .5; i < w; i += .6) { x.moveTo(a + i, b); x.lineTo(a + i, b + h); } x.stroke(); }
    }
    if (huerta) { linea('#c8bfa6', .9, [-150, 2.5], [78.4, 2.5], [78.4, 200]); linea('#5b9db3', .5, [-150, 2.5], [78.4, 2.5], [78.4, 200]); } else for (let i = -30; i < 90; i++) { const s = i < 46 ? [-60 + i * 3 + rnd(i, 54), 1.9] : [79.2, 4 + (i - 46) * 3.2]; if (vis(s[0], s[1], 2)) arbol(s[0], s[1], .8 + rnd(i, 55) * .35, 1); }
  }
  // Aeropuertos comprados: cada uno trae su paisaje
  const costera = () => DATOS.BASE.id === 'SDR' || DATOS.BASE.paisaje === 'costa', muelle = () => DATOS.BASE.paisaje === 'muelle', colinas = () => DATOS.BASE.paisaje === 'colinas', alpes = () => DATOS.BASE.paisaje === 'alpes';
  const cerrado = (a, b, m = 0) => (DATOS.BASE.cerrado || []).some(([, x0, y0, x1, y1]) => a > x0 - m && a < x1 + 1 + m && b > y0 - m && b < y1 + 1 + m) || muelle() && b < 46;
  // Un monte visto desde arriba: laderas con luz por un lado, sombra por el otro y, si es alto, nieve en la cima
  function monte(a, b, r, k, nevado) {
    if (!vis(a, b, r)) return; const n = 9, P0 = Array.from({ length: n }, (_, i) => { const g = i / n * 2 * Math.PI, d = r * (.72 + .4 * rnd(k * 17 + i, 91)); return [a + Math.cos(g) * d, b + Math.sin(g) * d * .8]; }), cima = [a + (rnd(k, 92) - .5) * r * .3, b + (rnd(k, 93) - .5) * r * .3], G = nevado === 2 ? ['#55803f', '#618d48', '#6e9a52', '#7ba65d'] : nevado ? ['#5f7a5a', '#6d8763', '#8a8f86', '#9aa098'] : ['#6f6a5c', '#7d7767', '#8d8674', '#9c9580'];
    for (let i = 0; i < n; i++) { const p = P0[i], q = P0[(i + 1) % n], luz = Math.cos(Math.atan2((p[1] + q[1]) / 2 - b, (p[0] + q[0]) / 2 - a) - 3.9); for (const [f, j] of nevado === true ? [[1, 0], [.62, 2]] : [[1, 0]]) { x.fillStyle = tono(G[j + i % 2], luz * .22); x.beginPath(); x.moveTo(...cima); x.lineTo(cima[0] + (p[0] - cima[0]) * f, cima[1] + (p[1] - cima[1]) * f); x.lineTo(cima[0] + (q[0] - cima[0]) * f, cima[1] + (q[1] - cima[1]) * f); x.fill(); } if (nevado === true) { const f = .3 + .14 * rnd(k * 5 + i, 94), f2 = .3 + .14 * rnd(k * 5 + (i + 1) % n, 94); x.fillStyle = tono('#eaf1f6', luz * .12 - .02); x.beginPath(); x.moveTo(...cima); x.lineTo(cima[0] + (p[0] - cima[0]) * f, cima[1] + (p[1] - cima[1]) * f); x.lineTo(cima[0] + (q[0] - cima[0]) * f2, cima[1] + (q[1] - cima[1]) * f2); x.fill(); } }
  }
  function valle() {
    R(-150, -60, 390, 260, '#7fa86233'); for (let i = 0; i < 90; i++) { const a = -140 + rnd(i, 95) * 370, b = -6 + rnd(i, 96) * 8; if (b < 2) arbol(a, b, .7 + rnd(i, 97) * .6, 1); }
    for (let f = 0; f < 3; f++) for (let i = 0; i < 17; i++) monte(-145 + i * 23 + rnd(f * 20 + i, 98) * 10, (DATOS.BASE.unaPista ? -27 : -12) - f * 15 + rnd(f * 20 + i, 99) * 5, 13 + rnd(i + f, 90) * 6, f * 20 + i, true);
  }
  // Montes verdes con caseríos y algún árbol suelto, como en los valles del norte
  function lomas() {
    R(-150, -60, 390, 260, '#6f9f4a30'); for (let f = 0; f < 3; f++) for (let i = 0; i < 15; i++) monte(-145 + i * 27 + rnd(f * 20 + i, 98) * 12, -13 - f * 15 + rnd(f * 20 + i, 99) * 5, 14 + rnd(i + f, 90) * 7, f * 20 + i, 2);
    for (let i = 0; i < 130; i++) { const a = -140 + rnd(i, 95) * 370, b = -50 + rnd(i, 96) * 51; if (b < 1) arbol(a, b, .6 + rnd(i, 97) * .6, 1); }
    for (let i = 0; i < 12; i++) { const a = -110 + i * 26 + rnd(i, 81) * 12, b = -6 - rnd(i, 82) * 7; if (!vis(a, b, 4)) continue; R(a + .3, b + .4, 2.6, 2, '#10202c40'); R(a, b, 2.6, 2, '#b5533c'); R(a, b + .95, 2.6, .12, '#8e3d2b'); R(a + .2, b + 2, 2.2, .35, '#f2efe6'); }
  }
  // El lago, detrás de la pista
  function lago() { const L = []; for (let i = 0; i <= 40; i++) L.push([-150 + i * 10, -4.6 - 1.1 * Math.sin(i * .9) - .6 * Math.sin(i * 2.3)]); const F = []; for (let i = 40; i >= 0; i--) F.push([-150 + i * 10, -15 + 1.4 * Math.sin(i * .7)]); x.fillStyle = '#5f9dbb'; x.beginPath(); L.concat(F).forEach((q, i) => i ? x.lineTo(...q) : x.moveTo(...q)); x.fill(); linea('#e6ddc0', .3, ...L); for (let i = 0; i < 16; i++) { const a = -130 + rnd(i, 71) * 350, b = -7.5 - rnd(i, 72) * 5; x.fillStyle = '#fff'; x.beginPath(); x.moveTo(a, b); x.lineTo(a + .9, b + .9); x.lineTo(a - .3, b + .9); x.fill(); } }
  // Molinos de viento en el campo
  function molinos() { for (const [a, b] of [[-22, 12], [-10, 13], [-44, 28], [-16, 34], [-34, 20], [-60, 14]]) { if (casas.some(q => a > q[0] - 3 && a < q[0] + q[2] + 3 && b > q[1] - 3 && b < q[1] + q[3] + 3) || S.apt.tierra.oeste && a > -31 || !vis(a, b, 4)) continue; C(a + .5, b + .6, 1.5, '#10202c38'); C(a, b, 1.4, '#efe6d2'); C(a, b, .95, '#b9a07a'); for (let i = 0; i < 6; i++) { const g = i * Math.PI / 3 + .3; linea('#6b5337', .16, [a, b], [a + Math.cos(g) * 2.5, b + Math.sin(g) * 2.5]); linea('#f7f2e6', .5, [a + Math.cos(g), b + Math.sin(g)], [a + Math.cos(g) * 2.4, b + Math.sin(g) * 2.4]); } } }
  // Bosque de pinos sobre tierra rojiza
  function pinar(tierra = '#a9603a22', claro = '#b0683f40') { R(-150, -60, 390, 260, tierra); for (let i = 0; i < 40; i++) { const a = i % 2 ? 84 + rnd(i, 91) * 90 : -140 + rnd(i, 91) * 370, b = i % 2 ? 4 + rnd(i, 92) * 90 : -50 + rnd(i, 92) * 48; C(a, b, 2 + rnd(i, 93) * 4, claro); } for (let i = 0; i < 900; i++) { const e = i % 2 === 0, a = e ? 80 + rnd(i, 95) * 100 : -140 + rnd(i, 95) * 370, b = e ? 3 + rnd(i, 96) * 40 : -50 + rnd(i, 96) * 51; if (e || b < 1.2) arbol(a, b, .7 + rnd(i, 97) * .7, 2); } }
  // La pista cerrada de Gatwick: está ahí, con las marcas borradas y cruces amarillas
  function reserva() { if (!DATOS.BASE.reserva || S.apt.p2 || S.apt.p2Obra) return; const y = P.PISTA.y0 - P2; R(1.3, y - .35, 76, 4.7, '#8f968c'); R(2, y, 74.8, 4, '#6f777a'); for (let i = 0; i < 34; i++) C(3 + rnd(i, 61) * 72, y + .4 + rnd(i, 62) * 3.2, .12 + rnd(i, 63) * .25, '#7f9a5e'); for (const a of [14, 39, 64]) for (const d of [-1, 1]) linea('#f0c93a', .4, [a - 1.3, y + 2 - 1.3 * d], [a + 1.3, y + 2 + 1.3 * d]); }
  function muelles() {
    R(-150, -60, 390, 62.8, T.agua); R(-150, 8.4, 161.8, 37.1, T.agua); R(62, 8.4, 178, 37.1, T.agua); R(12, 39, 50, 6.5, T.agua); R(78.6, 2.6, 162, 6, T.agua); R(-150, 2.6, 149, 6, T.agua);
    for (const L of [[[-1, 2.8], [78.6, 2.8], [78.6, 8.4], [62, 8.4], [62, 39], [12, 39], [12, 8.4], [-1, 8.4], [-1, 2.8]], [[-150, 45.5], [240, 45.5]]]) { linea('#6d7677', .55, ...L); linea('#c9cdc8', .22, ...L); }
    for (let i = 0; i < 70; i++) { const a = -140 + rnd(i, 81) * 370, b = -50 + rnd(i, 82) * 94; if (b < 1 || b > 10 && (a < 9 || a > 65)) linea('#ffffff26', .12, [a, b], [a + 1.5 + rnd(i, 83) * 2, b]); }
    for (const [a, b, c1] of [[-9, 20, '#c9483d'], [70, 30, '#2f6f9f'], [74, 15, '#e0b13a']]) { RR(a - .7, b - 2.4, 1.4, 4.8, .6, '#f0f2ee'); RR(a - .45, b - 1, .9, 2, .2, c1); }
  }
  // Rascacielos de oficinas junto a la carretera
  function torres(V) { for (let i = 0; i < 16; i++) { const a = -62 + i * 12.5 + rnd(i, 84) * 3, b = V + 6 + rnd(i, 85) * 1.5, w = 6.5 + rnd(i, 86) * 2.5, h = 6 + rnd(i, 87) * 2; if (!vis(a + 3, b + 3, 9)) continue; R(a + 1.1, b + 1.3, w, h, '#10202c4d'); R(a, b, w, h, ['#5d7d92', '#6f8da0', '#8796a0', '#4f6c80'][i % 4]); x.strokeStyle = '#ffffff2e'; x.lineWidth = .08; x.beginPath(); for (let j = .8; j < w; j += .8) { x.moveTo(a + j, b); x.lineTo(a + j, b + h); } for (let j = .8; j < h; j += .8) { x.moveTo(a, b + j); x.lineTo(a + w, b + j); } x.stroke(); R(a + w * .3, b + h * .3, w * .4, h * .4, '#e1e5e4'); R(a + w * .42, b + h * .42, w * .16, h * .16, '#b5483a'); } }
  function trozos() { for (const [q, a, b, c1, d] of DATOS.BASE.cerrado || []) { if (muelle()) return; if (q === 'agua') { R(a + .4, b, c1 - a + 2, d - b + 1, T.agua); const L = []; for (let i = 0; i <= 24; i++) L.push([a + .3 + Math.sin(i * 1.7) * .5, b + (d - b + 1) * i / 24]); linea('#d9c99a', .8, ...L); linea('#ffffffa0', .16, ...L.map(p => [p[0] + .6, p[1]])); } else { R(a - 1, b, c1 - a + 1.6, d - b + 1, '#8d8674'); for (let i = 0; i < 26; i++) monte(a + rnd(i, 88) * (c1 - a + 1), b + 2 + rnd(i, 89) * (d - b - 3), 2.2 + rnd(i, 90) * 2, i + 200, false); } } }
  // En el juego libre el paisaje depende del clima, y los números de la pista, del lugar
  const seca = () => DATOS.BASE.id === 'LEN' || !!DATOS.BASE.libre && /^(sur|canarias)/.test(DATOS.BASE.clima), huertas = () => DATOS.BASE.id === 'VLC' || !!DATOS.BASE.libre && /^(tropico|playa)/.test(DATOS.BASE.clima);
  const rumbo = () => { const B = DATOS.BASE, n = 1 + Math.floor(Math.abs(B.lat * 7.3 + B.lon * 3.1)) % 18; return { SDR: ['11', '29'], VLC: ['12', '30'], LEN: ['05', '23'] }[B.id] || [n, n + 18].map(q => String(q).padStart(2, '0')); };
  function terreno(A) {
    R(-150, -60, 390, 260, T.hierba); if (seca()) R(-150, -60, 390, 260, '#d9bd6a40'); for (let i = 0; i < 26; i++) if (i % 2) R(-1 + i * 3.1, 8, 3.1, 28, '#ffffff0d'); // franjas de siega
    if (DATOS.BASE.paisaje === 'llanura') R(-150, -60, 390, 260, '#d0b15a33');
    if (costera()) { bahia(); if (DATOS.BASE.tempo && !DATOS.BASE.cerrado) molinos(); } else if (muelle()) muelles(); else if (alpes()) { valle(); if (DATOS.BASE.unaPista) lago(); } else if (colinas()) lomas(); else if (DATOS.BASE.paisaje === 'pinar') pinar(); else if (DATOS.BASE.paisaje === 'bosque') pinar('#3f7a3f22', '#5d8f4a40'); else campos(huertas()); reserva(); dv = P.via(A) - 46; parcelasMias(A); trozos();
    // Carretera, aceras y paso de peatones
    const V = 46 + dv, Z = A.tierra || {}, fin = costera() ? dv ? Z.sureste ? 110 : 77.6 : Z.este ? Z.este2 ? 150 : 110 : 77.6 : Z.este ? 240 : 77.6; R(-150, V - .45, fin + 150, 5, T.acera); R(-150, V, fin + 150, 4, T.asfalto); linea('#eef0ea', .09, [-150, V + .25], [fin, V + .25]); linea('#eef0ea', .09, [-150, V + 3.75], [fin, V + 3.75]); x.setLineDash([1.3, 1.1]); linea('#f3f3ea', .13, [-150, V + 2], [fin, V + 2]); x.setLineDash([]);
    for (const m of dd.L('parada')) { const y = m.y + 1; for (const f of [T.acera, T.asfalto]) { const k = f === T.acera ? .25 : 0; for (const a of [m.x - 1.9, m.x + 4.7]) R(a - k, y, 1.2 + 2 * k, V + .3 - y, f); R(m.x - 1.9 - k, y, 7.8 + 2 * k, 1.2 + k, f); } }
    for (const e of dd.L('entrada').concat(dd.L('salida'))) { const y0 = e.y + 1; R(e.x - .3, y0, 2.6, V - y0, T.acera); linea('#a39d8e', .06, [e.x - .3, y0], [e.x - .3, V]); linea('#a39d8e', .06, [e.x + 2.3, y0], [e.x + 2.3, V]); for (let i = 0; i < 8; i++) R(e.x - .1, V + .25 + i * .45, 2.2, .24, '#f1f2ec'); }
    for (const [k, a] of [['taxis', 1], ['expres', 3.6], ['lanzadera', .5]]) for (const m of dd.L(k)) { const y0 = m.y + P.medidas(m).h; if (y0 < V) R(m.x + a, y0 - .2, 1.2, V + .4 - y0, T.asfalto); }
    for (const m of dd.L('aparcamiento')) { const y0 = m.y + 5; if (y0 < V) R(m.x + 6.7, y0 - .2, 1.2, V + .4 - y0, T.asfalto); } for (const m of dd.L('hotel')) { const y0 = m.y + 6; if (y0 < V) R(m.x + 3.9, y0 - .2, 1.2, V + .4 - y0, T.asfalto); }
    for (const q of casas) if (enPie(q, Z) && !(DATOS.BASE.cerrado && cerrado(q[0] + 1.5, q[1] + 1, 3)) && !(muelle() && q[1] < V + 15) && !enVia(q[0], q[1], q[2], q[3], V)) casa(q); if (muelle()) torres(V); autovia(V);
    // Valla entre la zona de aviones y la calle
    x.strokeStyle = '#5a6a5c'; x.lineWidth = .07; x.beginPath(); const F0 = P.finca(A); for (let a = F0.x0; a < Math.min(F0.x1, F0.x1 > 78 ? F0.x1 : 77); a++) { const l = a < 0 || a >= 78 ? (a < 0 ? a >= -30 && Z.suroeste : a < 110 && Z.sureste) ? V - .8 : 45.4 : 35.5, f = Math.floor(l); if (!dd.suelo[P.ix(a, f)] && !dd.suelo[P.ix(a, f - 1)] && !dd.ocu[P.ix(a, f)]) { x.moveTo(a, l); x.lineTo(a + 1, l); x.moveTo(a, l - .15); x.lineTo(a, l + .2); } } x.stroke();
    verdes.forEach(([a, b, r, k, calle], i) => { if (calle) b += dv; else if (b > V - .6 && b < V + 4.8) return; if (!vis(a, b, 2) || DATOS.BASE.cerrado && cerrado(a, b, 1) || muelle() && b < V + 15 && b > V + 5 || enVia(a - r, b - r, 2 * r, 2 * r, V) || (Z.oeste && a > F0.x0 && a < 1.5 && b < 45) || (Z.suroeste && a > -30 && a < 1.5 && b > 44 && b < V)) return; if (a > X0 + 1 && a < X1 - 1 && b < V - 1) { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const q = P.ix(Math.floor(a) + i, Math.floor(b) + j); if (dd.suelo[q] || dd.ocu[q]) return; } if (dd.L('entrada').concat(dd.L('salida')).some(e => Math.abs(a - e.x - 1) < 2.2) || dd.L('hotel').some(m => Math.abs(a - m.x - 4.5) < 1.3 && b > m.y) || dd.L('aparcamiento').some(m => Math.abs(a - m.x - 7.3) < 1.3 && b > m.y) || dd.L('parada').some(m => a > m.x - 2.8 && a < m.x + 6.8 && b > m.y)) return; } arbol(a, b, r, k); });
    pistaDibujo(); // plataforma entre cada puesto y la terminal
    for (const p of dd.puestos) { const g = p.puerta && dd.ids.get(p.puerta); if (!g || p.modo === 'bus') continue; const sur = g.y > p.cy, y0 = sur ? p.y + p.h - .2 : g.y + 1, y1 = sur ? g.y : p.y + .2; if (y1 > y0) { R(p.x - .4, y0, p.w + .8, y1 - y0, T.hormigon); x.save(); x.beginPath(); x.rect(p.x - .4, y0, p.w + .8, y1 - y0); x.clip(); linea('#4f8f63', .9, [g.x + 1, g.y + .5], [p.cx + .9, sur ? p.y + p.h - 1 : p.y + 1]); x.setLineDash([.25, .25]); linea('#ffffffcc', .06, [g.x + .55, g.y + .5], [p.cx + .45, sur ? p.y + p.h - 1 : p.y + 1]); linea('#ffffffcc', .06, [g.x + 1.45, g.y + .5], [p.cx + 1.35, sur ? p.y + p.h - 1 : p.y + 1]); x.setLineDash([]); x.restore(); } }
    rodajes(); recorridos().forEach(cruces);
  }
  // ---------- Autovía ----------
  // Pasa siempre al sur de la calle, a 18 casillas. Sin enlace, los coches siguen de largo
  const AUTO = 18, glorieta = () => { const m = dd && dd.L('enlace')[0]; return m ? m.x + 3 : null; };
  let ejeV = null, ejeL = null; function eje(V) { const k = V + DATOS.BASE.id; if (k !== ejeV) { ejeV = k; const Y = V + AUTO; if (costera()) { ejeL = [[-170, Y], [58, Y]]; for (let i = 1; i <= 12; i++) { const a = i / 12 * Math.PI / 2; ejeL.push([58 + 12 * Math.sin(a), Y + 12 - 12 * Math.cos(a)]); } ejeL.push([70, 230]); } else ejeL = [[-170, Y], [250, Y]]; } return ejeL; }
  const enVia = (a, b, w, h, V) => { const Y = V + AUTO, g = glorieta(); if (a < (costera() ? 72 : 250) && b + h > Y - 3.4 && b < Y + 3.4) return true; if (costera() && a + w > 60 && a < 73.6 && b + h > Y - 3.4 && (a + w > 66 || b < Y + 14)) return true; return g != null && (a + w > g - 5 && a < g + 5 && b + h > V - 2.6 && b < V + 7.4 || a + w > g - 3 && a < g + 3 && b + h > V && b < Y + 9 || a + w > g - 20 && a < g + 20 && b + h > Y - 7.4 && b < Y + 7.4); };
  function autovia(V) {
    const L = eje(V), Y = V + AUTO, g = glorieta(); x.lineJoin = 'round';
    const R4 = g == null ? [] : [[[g + 15, Y - 2.2], [g + 7, Y - 2.8], [g + 1, Y - 6]], [[g - 1, Y - 6], [g - 7, Y - 2.8], [g - 15, Y - 2.2]], [[g - 15, Y + 2.2], [g - 7, Y + 2.8], [g - 1, Y + 6]], [[g + 1, Y + 6], [g + 7, Y + 2.8], [g + 15, Y + 2.2]]].map(curva); for (const r of R4) linea('#a9a98f', 1.7, ...r);
    linea('#a9a98f', 6.6, ...L); linea(T.asfalto, 6, ...L); linea('#eef0ea', 5.4, ...L); linea(T.asfalto, 5.2, ...L); x.setLineDash([1.2, 1.6]); linea('#f3f3ea', 3.3, ...L); x.setLineDash([]); linea(T.asfalto, 3.1, ...L); linea('#eef0ea', 1.1, ...L); linea(T.asfalto, .9, ...L); linea('#6f8f4e', .55, ...L); linea('#c9cfcf', .08, ...L);
    if (g == null) return;
    // Ramales, puente y las dos glorietas pequeñas
    for (const r of R4) linea(T.asfalto, 1.35, ...r);
    R(g - 1.75, V + 4, 3.5, AUTO + 2, '#a9a98f'); R(g - 1.45, V + 4, 2.9, AUTO + 2, T.asfalto); x.setLineDash([.8, .7]); linea('#f3f3ea', .1, [g, V + 6.4], [g, Y - 7.6]); linea('#f3f3ea', .1, [g, Y - 4.2], [g, Y + 4.2]); x.setLineDash([]);
    R(g + 1.75, Y - 3.2, .7, 6.8, '#10202c40'); for (const d of [-1, 1]) R(g + d * 1.7 - .14, Y - 3.6, .28, 7.2, '#dfe2df'); for (const q of [-3.4, 3.4]) linea('#8b938c', .1, [g - 1.5, Y + q], [g + 1.5, Y + q]);
    for (const [b, r] of [[Y - 6, 1.9], [Y + 6, 1.9], [V + 2, 4.2]]) { C(g, b, r + .3, '#a9a98f'); C(g, b, r, T.asfalto); C(g, b, r * .46 + .12, '#eef0ea'); C(g, b, r * .46, '#7ba256'); if (r > 3) { x.strokeStyle = '#f3f3ea'; x.lineWidth = .1; x.setLineDash([.5, .5]); x.beginPath(); x.arc(g, b, 3.1, 0, 7); x.stroke(); x.setLineDash([]); arbol(g - .5, b - .3, .8, 1); arbol(g + .6, b + .4, .6, 2); } else arbol(g, b, .5, 1); }
    for (const [a, b] of [[g + 17, Y - 4.6], [g - 17, Y + 4.6]]) { R(a - 2.1, b - .7, 4.2, 1.4, '#10202c30'); RR(a - 2.2, b - .85, 4.2, 1.4, .15, '#1f5fa8'); pintado('AEROPUERTO', a - .1, b - .1, .72, '#fff'); }
  }
  // Al cruzar la glorieta de la calle, cada vehículo la rodea por su derecha
  function rodea([a, b, ang]) { const g = glorieta(), k = 48 + dv; if (g == null || Math.abs(b - k) > 1.5 || Math.abs(a - g) >= 3) return [a, b, ang]; const u = a - g, h = Math.sqrt(9.1 - u * u), s1 = b > k ? 1 : -1; return h < 1 ? [a, b, ang] : [a, k + s1 * h, s1 > 0 ? Math.atan2(-u, h) : Math.PI - Math.atan2(u, h)]; }
  // Coches de la autovía, y los que entran y salen por el enlace hasta el aparcamiento
  let idaL = null, idaK = '';
  function rutasEnlace(V) {
    const g = glorieta(), D0 = ['aparcamiento', 'expres', 'taxis', 'hotel'].flatMap(k => dd.L(k).map(m => ({ x: m.x + { aparcamiento: 7.3, expres: 4.2, taxis: 1.6, hotel: 4.5 }[k], y: m.y + P.medidas(m).h }))).concat(dd.L('parada').map(m => ({ x: m.x - 1.3, y: m.y + 1.6 }))), k = [g, V, DATOS.BASE.id, ...D0.map(q => q.x + ':' + q.y)].join(); if (k === idaK) return idaL; idaK = k;
    const Y = V + AUTO, C0 = V + 2, arco = (a0, a1, r = 3, b = C0) => { const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / .3)), L = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; L.push([g + r * Math.cos(a), b + r * Math.sin(a)]); } return L; }, H = Math.PI / 2;
    const S1 = curva([[g - 15, Y + 2.2], [g - 7, Y + 2.8], [g - 1.2, Y + 6]]), S2 = curva([[g + 15, Y - 2.2], [g + 7, Y - 2.8], [g + 1.2, Y - 6]]), B1 = curva([[g - 1.2, Y - 6], [g - 7, Y - 2.8], [g - 15, Y - 2.2]]), B2 = curva([[g + 1.2, Y + 6], [g + 7, Y + 2.8], [g + 15, Y + 2.2]]);
    idaL = []; for (const q of D0) { const de = q.x > g ? 1 : -1, cerca = Math.abs(q.x - g) < 3.2, sube = [[g + .65, V + 6.5]].concat(cerca ? arco(H - .25, -H + .3) : arco(H - .25, de > 0 ? .3 : -Math.PI + .3)), fin = cerca ? [[q.x, V - .5], [q.x, q.y]] : [[q.x - de * .8, de > 0 ? V + 3 : V + 1], [q.x + .25, V - .6], [q.x + .25, q.y]], sale = cerca ? [[q.x, q.y], [q.x, V - .5]].concat(arco(-H - .3, -3 * H + .25)) : [[q.x - .25, q.y], [q.x - .25, V - .6], [q.x - de * .8, de > 0 ? V + 1 : V + 3]].concat(arco(de > 0 ? -.3 : Math.PI - .3, de > 0 ? -3 * H + .25 : H + .25));
      const N1 = arco(H * 2, H * .5, 1.45, Y + 6), N2 = [[g + 1.3, Y - 6]], baja = [[g - .65, V + 6.5]];
      idaL.push([[g - 80, Y + 1.9], ...S1, ...N1, [g + .7, Y + 3], ...N2, ...sube, ...fin], [[g + (costera() ? 16 : 80), Y - 1.9], ...S2, ...sube, ...fin], [...sale, ...baja, [g - 1.3, Y - 7], ...B1, [g - 80, Y - 1.9]], [...sale, ...baja, ...arco(-Math.PI + .4, -Math.PI - .4, 1.45, Y - 6), [g - .7, Y - 3], [g - .7, Y + 3.5], ...arco(Math.PI, .1, 1.45, Y + 6), ...B2, [g + (costera() ? 16 : 80), Y + 1.9]]); }
    idaL = idaL.map(L => ({ L, n: largoDe(L) })); return idaL;
  }
  function cochesAutovia(t, n) {
    const V = 46 + dv, L = eje(V), tot = largoDe(L), m = n > .5 ? 7 : 16; if (al / v.z / 2 + v.y < V + 4 && glorieta() == null) return;
    const pon = (q, i, bus) => { if (!vis(q[0], q[1], 2)) return; bus ? autobus(q[0], q[1], q[2], '#d9473a') : auto(q[0], q[1], q[2], COCHES[i % 6]); if (n > .15) luces.push([q[0] + Math.cos(q[2]) * 1.8, q[1] + Math.sin(q[2]) * 1.8, 1.3, '255,244,210'], [q[0] - Math.cos(q[2]) * .8, q[1] - Math.sin(q[2]) * .8, .4, '255,50,40']); }, g = glorieta();
    const tapa = q => g != null && Math.abs(q[0] - g) < 2.3 && Math.abs(q[1] - V - AUTO) < 2.8; // debajo del puente
    for (let i = 0; i < 2 * m; i++) { const d = i % 2 ? 1 : -1, z = ((t * (i % 4 < 2 ? 16 : 19) + i * tot / m / 2 + rnd(i, 77) * 8) % tot) / tot, q = sobre(L, d > 0 ? z : 1 - z), o = d * (i % 4 < 2 ? 2.15 : 1.05), p = [q[0] - Math.sin(q[2]) * o, q[1] + Math.cos(q[2]) * o, q[2] + (d > 0 ? 0 : Math.PI)]; if (!tapa(p)) pon(p, i, i % 9 === 4); }
    if (g == null) return; const Q = rutasEnlace(V); if (!Q.length) return; const N = n > .5 ? 5 : 14; for (let i = 0; i < N; i++) { const r = Q[(i * 5 + (i >> 2)) % Q.length]; pon(sobre(r.L, ((t * 9 + i * 53 + rnd(i, 79) * 30) % (r.n + 6)) / r.n), i + 2); }
  }
  // Las casas que siguen ahí tras comprar parcelas
  const enPie = (q, Z) => (q[4] < 600 || q[4] >= 1000 || DATOS.BASE.id === 'SDR') && !(Z.oeste && q[0] + q[2] > (Z.oeste2 ? X0 : -30) - .5 && q[0] < 8 && q[1] < 46) && !(Z.sur && (q[0] > -31 || q[1] > 45 + dv) && q[1] + q[3] > 45.6 && q[1] < 51 + dv);
  // Terreno comprado: césped segado, relleno sobre la bahía y parcelas en obras
  function parcelasMias(A) {
    const Z = A.tierra || {}, raya = (a, n) => { for (let i = 0; i < n; i += 2) R(a + i * 3.1, 8, 3.1, 28, '#ffffff0d'); }, sdr = costera();
    if (Z.oeste) raya(-30, 9); if (Z.oeste2) raya(-70, 13);
    // En Santander, el este se gana a la bahía: relleno con escollera alrededor
    const L = []; if (Z.este) L.push([77, 3, (Z.este2 ? X1 : 110) - 77, 47]); if (Z.sureste) L.push([77, 44, 33, P.via(A) + 6 - 44]);
    for (const [a, b, w, h] of L) if (sdr) R(a, b, w + .6, h + .4, '#cdbb8c'); for (const [a, b, w, h] of L) R(a + (sdr ? 0 : 1), b + (sdr ? .8 : 0), w - (sdr ? .2 : 1), h - (sdr ? 1 : 0), T.hierba);
    if (sdr) L.forEach(([a, b, w, h], j) => { const otro = L[1 - j], libre = (X, Y) => !otro || X < otro[0] || X > otro[0] + otro[2] || Y < otro[1] || Y > otro[1] + otro[3], n = Math.round((2 * w + h) * 2); for (let i = 0; i < n; i++) { const k = i / 2, p = k < w ? [a + k, b + .2] : k < w + h ? [a + w + .2, b + k - w] : [a + w - (k - w - h), b + h + .1]; if (libre(...p)) C(p[0] + rnd(i, 81) * .9 - .4, p[1] + rnd(i, 82) * .9 - .4, .35 + rnd(i, 83) * .4, ['#7f8583', '#969b98', '#6c7270'][i % 3]); } });
    if (Z.este) raya(78, Z.este2 ? 23 : 10);
    for (const q of A.compras || []) { const t = P.TIERRAS[q.k], { w, h } = P.rectTierra(A, q.k); R(t.x0, t.y0, w, h, T.tierra); vallas(t.x0, t.y0, w, h); for (let i = 0; i < 5; i++) excavadora(t.x0 + 4 + rnd(i, 91) * (w - 8), t.y0 + 3 + rnd(i, 92) * (h - 6)); }
  }
  const P2 = 8;
  function pistaDibujo() {
    if (S.apt.p2 || S.apt.p2Obra) { x.save(); R(-1, P.PISTA.y0 - P2 - 1.6, 80.5, 9, costera() ? '#8fa86a' : T.hierba); x.translate(0, -P2); if (S.apt.p2) for (const a of [3, 72]) { R(a - .3, P.PISTA.y0 + 3.9, 4.6, 4.3, '#8b938c'); R(a, P.PISTA.y0 + 3.9, 4, 4.3, T.rodadura); linea('#f0c93a', .11, [a + 2, P.PISTA.y0 + 3.9], [a + 2, P.PISTA.y0 + 8.1]); } if (S.apt.p2) unaPista(); else { R(2, P.PISTA.y0, 74.8, 4, T.tierra); vallas(2, P.PISTA.y0, 74.8, 4); for (let i = 0; i < 5; i++) excavadora(9 + i * 14, P.PISTA.y0 + 2 + (i % 2) * .8); } x.restore(); }
    unaPista();
  }
  function unaPista() {
    const y = P.PISTA.y0; R(1.3, y - .35, 76, 4.7, '#7d857f'); R(2, y, 74.8, 4, T.asfalto); for (const a of [8, 63]) { const q = x.createLinearGradient(a, 0, a + 9, 0); q.addColorStop(0, '#1c242a00'); q.addColorStop(.5, '#1c242a66'); q.addColorStop(1, '#1c242a00'); R(a, y + 1.15, 9, .5, q); R(a, y + 2.35, 9, .5, q); }
    linea('#f4f5f0', .12, [2.3, y + .25], [76.5, y + .25]); linea('#f4f5f0', .12, [2.3, y + 3.75], [76.5, y + 3.75]); x.setLineDash([1.8, 1.3]); linea('#f4f5f0', .16, [9.5, y + 2], [69.5, y + 2]); x.setLineDash([]);
    for (const [a, d] of [[2.7, 1], [76.1, -1]]) { for (let i = 0; i < 8; i++) R(d > 0 ? a : a - 1.7, y + .5 + i * .39 + (i > 3 ? .1 : 0), 1.7, .2, '#f4f5f0'); pintado(rumbo()[d > 0 ? 0 : 1], a + d * 3.1, y + 2, 1.6, '#f4f5f0', d * Math.PI / 2); for (let i = 0; i < 2; i++) { R(a + d * (9 + i * 3.4) - .7, y + .75, 1.4, .3, '#f4f5f0'); R(a + d * (9 + i * 3.4) - .7, y + 2.95, 1.4, .3, '#f4f5f0'); } }
    for (let a = 4; a < 77; a += 4) { C(a, y - .12, .08, '#fff6c9'); C(a, y + 4.12, .08, '#fff6c9'); } for (let i = 0; i < 4; i++) RR(12 + i * .55, y - .85, .36, .28, .05, i < 2 ? '#d9473a' : '#f5f5f0');
  }
  // Mejoras de la pista: salidas en ángulo, apartaderos y luces de aproximación
  function mejorasPista() {
    const pm = S.apt.pm || {}, y = P.PISTA.y0, B = [...dd.bloques.values()].filter(m => m.y === y + 4), en = (a, b) => dd.ocu[P.ix(a, b)] || dd.suelo[P.ix(a, b)];
    if (pm.salidas) for (const m of B.filter(m => dd.bloques.has(m.x + ',' + (m.y + 2)) && m.x > 9 && m.x < 68)) for (const d of [-1, 1]) { linea('#8b938c', 1.9, [m.x + 1 + d * 5.4, y + 3.4], [m.x + 1, y + 6.6]); linea(T.rodadura, 1.5, [m.x + 1 + d * 5.6, y + 3.3], [m.x + 1, y + 6.6]); linea('#f0c93a', .1, [m.x + 1 + d * 5.4, y + 3.4], [m.x + 1, y + 6.6]); }
    if (pm.apartadero) for (const [si, L] of [[dd.cabeceras.oeste, B.filter(m => m.x <= 6)], [dd.cabeceras.este, B.filter(m => m.x >= 72)]]) if (si && L.length) { const m = L[0], d = m.x <= 6 ? 1 : -1, a = d > 0 ? m.x + 2 : m.x - 6; R(a - .2, m.y - .4, 6.4, 3, '#8b938c'); R(a, m.y - .4, 6, 2.8, T.rodadura); for (let i = 0; i < 2; i++) { const X = a + 1.6 + i * 2.8; linea('#f0c93a', .1, [X, m.y + .1], [X, m.y + 2.1]); linea('#f0c93a', .1, [X - .5, m.y + .3], [X + .5, m.y + .3]); } }
    if (pm.ils) for (const d of [-1, 1]) { const x0 = d < 0 ? 1 : 77.6; for (let i = 1; i < 8; i++) { const a = x0 + d * i * 1.7; for (const b of i === 4 ? [-1.5, -.75, 0, .75, 1.5] : [-.35, 0, .35]) { C(a, y + 2 + b, .13, '#59656d'); C(a, y + 2 + b, .08, '#fff6c9'); } } for (let i = 0; i < 6; i++) R(x0 + d * 13.6, y + .7 + i * .45, .22, .36, i % 2 ? '#f4f5f0' : '#d9473a'); }
  }
  // Recorrido del autobús entre una puerta y su puesto satélite
  // El trazado lo decide el aeropuerto: rodea los edificios. Aquí se quitan los puntos intermedios de cada recta
  // Un vehículo no se ve mientras va por el túnel; desde el sótano solo se ve ahí
  function enTunel(r, g) { if (!r || !r.bajo) return false; let z = 1e9, u = 0; for (const q of r.L) { const k = Math.hypot(q[0] + .5 - g[0], q[1] + .5 - g[1]) + (q[2] ? .01 : 0); if (k < z) { z = k; u = q[2]; } } return !!u; }
  const seVe = (r, g) => enTunel(r, g) === (piso < 0);
  const esquinas = r => { if (!r) return null; const L = r.L.map(([a, b]) => [a + .5, b + .5]), M = L.filter((p, i) => !i || i === L.length - 1 || Math.abs((L[i][0] - L[i - 1][0]) * (L[i + 1][1] - L[i][1]) - (L[i][1] - L[i - 1][1]) * (L[i + 1][0] - L[i][0])) > .01); return M.length > 1 ? M : [M[0], [M[0][0] + .01, M[0][1]]]; };
  const viaBus = p => esquinas(P.viaPuesto(S.apt, p));
  // Donde no hay carretera se ven las rodadas; al cruzar el rodaje, un paso pintado
  function rodadas(r) { if (!r) return; const tipo = ([a, b]) => { const m = dd.ids.get(dd.ocu[P.ix(a, b)]); return m ? m.tipo : ''; }; for (let i = 1; i < r.L.length; i++) { const a = r.L[i - 1], b = r.L[i], t = [tipo(a), tipo(b)]; if (a[2] || b[2]) continue; if (t.includes('rodaje') || t.every(z => z === 'carretera')) continue; const A0 = [a[0] + .5, a[1] + .5], B0 = [b[0] + .5, b[1] + .5], q = a[0] === b[0] ? [.26, 0] : [0, .26]; x.lineCap = 'round'; linea('#a59f7a70', .95, A0, B0); for (const s of [-1, 1]) linea('#7f7a5cb0', .15, [A0[0] + s * q[0], A0[1] + s * q[1]], [B0[0] + s * q[0], B0[1] + s * q[1]]); x.lineCap = 'butt'; } }
  function cruces(r) { if (!r) return; for (let i = 1; i < r.L.length; i++) { const a = r.L[i - 1], b = r.L[i]; if (a[2] || b[2]) continue; if (![a, b].some(([X, Y]) => { const m = dd.ids.get(dd.ocu[P.ix(X, Y)]); return m && m.tipo === 'rodaje'; })) continue; const q = a[0] === b[0] ? [.5, 0] : [0, .5]; x.setLineDash([.22, .18]); for (const s of [-1, 1]) linea('#ffffffd0', .08, [a[0] + .5 + s * q[0], a[1] + .5 + s * q[1]], [b[0] + .5 + s * q[0], b[1] + .5 + s * q[1]]); x.setLineDash([]); } }
  const recorridos = () => dd.puestos.filter(p => p.modo === 'bus').map(p => P.viaPuesto(S.apt, p)).concat(dd.sats.filter(q => q.con && q.con.tipo === 'bus').map(q => P.viaAcceso(S.apt, q.con)));
  function asfalto() {
    const B = dd.L('carretera'); if (!B.length) return; const es = new Set(B.map(m => m.x + ',' + m.y)), va = (a, b) => es.has(a + ',' + b) || dd.bloques.has((a & ~1) + ',' + (b & ~1));
    for (const m of B) R(m.x - .14, m.y - .14, 1.28, 1.28, '#8b938c'); for (const m of B) R(m.x - .01, m.y - .01, 1.02, 1.02, T.asfalto);
    for (const m of B) { const X = m.x + .5, Y = m.y + .5, V = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([i, j]) => va(m.x + i, m.y + j)); for (const [i, j] of V) linea('#f4f5f0', .06, [X + i * .16, Y + j * .16], [X + i * .38, Y + j * .38]); }
  }
  // Autobús por su carril, el derecho según va
  function busCarril(q, ida) { const a = q[2] + (ida ? 0 : Math.PI); x.save(); x.translate(q[0] - Math.sin(a) * .26, q[1] + Math.cos(a) * .26); x.scale(.68, .68); autobus(0, 0, a, '#e0a526'); x.restore(); }
  const largoDe = L => L.reduce((n, p, i) => i ? n + Math.hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1]) : 0, 0);
  // Edificios satélite: el túnel va recto por debajo; el autobús busca paso por la plataforma sin pisar nada
  function viaSat(c) {
    const k = 'v' + c.m.id + c.tipo; let L = sitios.get(k); if (L) return L; const a = [c.m.x + 1, c.m.y + 1], b = [c.o.x + 1, c.o.y + 1]; if (c.tipo !== 'bus') { L = curva([a, [b[0], a[1]], b]); sitios.set(k, L); return L; }
    { const r = esquinas(P.viaAcceso(S.apt, c)); L = r ? r.length > 2 ? curva(r) : r : null; }
    sitios.set(k, L); return L;
  }
  // Túneles vistos desde arriba: trazo discontinuo y una rampa en cada boca
  function tuneles() {
    const L = dd.L('tunel'); if (!L.length || piso < 0) return; x.setLineDash([.28, .22]); for (const m of L) for (const [a, b] of [[1, 0], [0, 1]]) if (P.hay(m.x + a, m.y + b) && P.hayTunel(dd, P.ix(m.x + a, m.y + b, -1))) for (const s of [-1, 1]) linea('#33485a90', .09, [m.x + .5 + s * b * .42, m.y + .5 + s * a * .42], [m.x + .5 + a + s * b * .42, m.y + .5 + b + s * a * .42]); x.setLineDash([]);
    for (const q of P.bocas(S.apt)) { x.save(); x.translate(q.x + .5, q.y + .5); x.rotate(Math.atan2(q.b, q.a)); R(-.62, -.62, 1.3, 1.24, '#8b938c'); const g = x.createLinearGradient(-.5, 0, .7, 0); g.addColorStop(0, '#0f171d'); g.addColorStop(.55, '#3a454c'); g.addColorStop(1, '#59656d'); R(-.5, -.48, 1.2, .96, g); R(-.62, -.62, .16, 1.24, '#c7ccc8'); for (const s of [-1, 1]) linea('#e6b93c', .07, [-.5, s * .54], [.68, s * .54]); x.restore(); }
  }
  function viasSat() {
    for (const { con: c } of dd.sats) { if (!c) continue; const L = viaSat(c); if (c.tipo === 'bus') continue;
      const w = c.tipo === 'tren' ? 1.7 : 1.3; x.lineJoin = 'round'; linea('#10202c30', w + .3, ...L); linea(c.tipo === 'tren' ? '#51606ab0' : '#c9d6dcc0', w, ...L); if (c.tipo === 'tren') { x.setLineDash([.12, .35]); linea('#d7dee0a0', .8, ...L); x.setLineDash([]); } else { x.setLineDash([.3, .3]); linea('#5f7f8f', .5, ...L); x.setLineDash([]); } x.setLineDash([.45, .3]); for (const s of [-1, 1]) linea('#f4f5f0b0', .06, ...L.map(p => [p[0] + s * w / 2, p[1] + s * w / 2])); x.setLineDash([]); }
    for (const m of dd.L('garaje')) if (!dd.suelo[P.ix(m.x, m.y, -1)]) { const q = P.medidas(m); x.setLineDash([.5, .4]); marco(m.x + .1, m.y + .1, q.w - .2, q.h - .2, '#2f6fae90', .1); x.setLineDash([]); RR(m.x + q.w / 2 - .6, m.y + q.h / 2 - .6, 1.2, 1.2, .2, '#2f6fae'); pintado('P', m.x + q.w / 2, m.y + q.h / 2 + .05, 1, '#fff'); }
  }
  // Trenes, autobuses y gente en el pasillo, en movimiento
  function trafico(t) {
    for (const { con: c } of dd.sats) { if (!c || piso) continue; const L = viaSat(c), T1 = QUIETO.matches ? .3 : t;
      if (c.tipo === 'pasillo' || !L) continue; const n = c.tipo === 'tren' ? 1 : 2; for (let i = 0; i < n; i++) { const z = (T1 / (2 * c.min + 1) + i / n) % 1, ida = z < .5, u = cl((ida ? z * 2 : 2 - z * 2) * 1.16 - .08, 0, 1), q = sobre(L, u); if (!vis(q[0], q[1], 3)) continue; if (c.tipo === 'bus') { busCarril(q, ida); continue; }
        x.save(); x.globalAlpha = .82; for (let v1 = -1; v1 <= 1; v1++) { const g = sobre(L, cl(u + v1 * 1.7 / Math.max(6, c.n), 0, 1)); x.save(); x.translate(g[0], g[1]); x.rotate(g[2]); RR(-.8, -.42, 1.6, .84, .2, '#e9edee'); R(-.6, -.24, 1.2, .48, '#2d4a68'); R(-.8, -.05, 1.6, .1, '#a3195b'); x.restore(); } x.restore(); } }
  }
  function rodajes() {
    viasSat(); mejorasPista(); const rec = recorridos(); rec.forEach(rodadas); asfalto(); tuneles();
    const B = [...dd.bloques.values()], hay = (a, b) => dd.bloques.has(a + ',' + b); for (const m of B) R(m.x - .22, m.y - .22, 2.44, 2.44, '#8b938c'); for (const m of B) R(m.x - .02, m.y - (m.y === 8 ? .4 : .02), 2.04, 2.04 + (m.y === 8 ? .4 : 0), T.rodadura);
    x.lineCap = 'round'; x.strokeStyle = '#f0c93a'; x.lineWidth = .11; x.beginPath(); for (const m of B) { const X = m.x + 1, Y = m.y + 1; if (hay(m.x + 2, m.y)) { x.moveTo(X, Y); x.lineTo(X + 2, Y); } if (hay(m.x, m.y + 2)) { x.moveTo(X, Y); x.lineTo(X, Y + 2); } if (m.y === 8) { x.moveTo(X, Y); x.lineTo(X, 7.2); } if (hay(m.x, m.y - 2) || m.y === 8) for (const d of [-1, 1]) if (hay(m.x + 2 * d, m.y)) { x.moveTo(X, Y - 1); x.quadraticCurveTo(X, Y, X + d, Y); } } x.stroke(); x.lineCap = 'butt';
    for (const m of B) { if (m.y === 8) { linea('#f0c93a', .1, [m.x + .1, m.y + .55], [m.x + 1.9, m.y + .55]); x.setLineDash([.2, .15]); linea('#f0c93a', .1, [m.x + .1, m.y + .35], [m.x + 1.9, m.y + .35]); x.setLineDash([]); } for (const [i, j, a, b] of [[-2, 0, 0, 1], [2, 0, 2, 1], [0, -2, 1, 0], [0, 2, 1, 2]]) if (!hay(m.x + i, m.y + j) && !(m.y === 8 && j < 0)) C(m.x + a, m.y + b, .07, '#4c8dff'); }
  }

  // ---------- Terminal ----------
  // Dibuja una planta. Con techo, solo su cubierta, para verla debajo de la que se mira
  function edificio(A, n = 0, techo) {
    const s = dd.suelo, g0 = P.ix(X0, Y0, n), F = (a, y) => P.hay(a, y) ? s[P.ix(a, y, n)] : 0; let vacia = true; for (let i = 0; i < P.GN && vacia; i++) if (s[g0 + i]) vacia = false;
    const tramo = (f, dx, dy, k0, val = F) => { for (let y = Y0; y < Y1; y++) for (let a = X0; a < X1; a++) { const k = val(a, y); if (!k || (k0 && k !== k0)) continue; let b = a; while (b < X1 && val(b, y) === k) b++; R(a - .02 + dx, y - .02 + dy, b - a + .04, 1.04, f); a = b - 1; } };
    if (!vacia) { if (n >= 0) tramo('#10202c47', .7 + n * .4, .8 + n * .5); if (techo) tramo(T.azotea, 0, 0); else { tramo(T.publico, 0, 0, 1); tramo(T.embarque, 0, 0, 2); const ac = A.acab && A.acab[n]; if (ac) for (let k = 1; k < P.ACABADOS.length; k++) tramo(T.acab[k], 0, 0, k, (a, y) => F(a, y) ? +ac[P.ix(a, y)] : 0); } }
    // Embarque internacional: suelo de otro tono
    if (!techo && dd.intl.size) { const g = P.ix(X0, Y0, n); for (const i of dd.intl) if (i >= g && i < g + P.GN) { const [a, y] = P.xy(i); R(a, y, 1.01, 1.01, '#7a4bb026'); } }
    // Zona duty free: suelo dorado y expositores bajos en los bordes
    if (!techo && A.duty && A.duty.length) { const dy = P.calc(A).duty, es = (a, y) => dy.has(P.ix(a, y, n)); let sx = 0, sy = 0, c = 0; for (const i of dy) { const [a, y, q] = P.xy(i); if (q !== n) continue; sx += a + .5; sy += y + .5; c++; R(a, y, 1.01, 1.01, '#f3ead8'); R(a, y, 1.01, .03, '#e2d3b5'); R(a, y, .03, 1.01, '#e2d3b5'); for (const [b, z, X, Y, w, h] of [[0, -1, 0, 0, 1, .09], [0, 1, 0, .91, 1, .09], [-1, 0, 0, 0, .09, 1], [1, 0, .91, 0, .09, 1]]) if (!es(a + b, y + z)) R(a + X, y + Y, w, h, '#c9a24e'); } for (const e of P.calc(A).estantes) if (e.n === n) estante(e); }
    const M1 = new Path2D(), M2 = new Path2D(), V = new Path2D(), so = new Path2D();
    if (!vacia) for (let y = Y0 - 1; y < Y1; y++) for (let a = X0 - 1; a < X1; a++) { const k = F(a, y), d = F(a + 1, y), b = F(a, y + 1); if (!k !== !d) { M1.moveTo(a + 1, y); M1.lineTo(a + 1, y + 1); if (y % 3) { V.moveTo(a + 1, y + .12); V.lineTo(a + 1, y + .88); } if (d) so.rect(a + 1, y, .32, 1); } else if (k !== d) { M2.moveTo(a + 1, y); M2.lineTo(a + 1, y + 1); } if (!k !== !b) { M1.moveTo(a, y + 1); M1.lineTo(a + 1, y + 1); V.moveTo(a + .1, y + 1); V.lineTo(a + .9, y + 1); if (b) so.rect(a, y + 1, 1, .5); } else if (k !== b) { M2.moveTo(a, y + 1); M2.lineTo(a + 1, y + 1); } }
    x.fillStyle = '#10202c2b'; x.fill(so); x.lineCap = 'square'; const st = (p, col, w) => { x.strokeStyle = col; x.lineWidth = w; x.stroke(p); };
    if (!techo) { st(M2, '#10202c26', .4); st(M2, '#f4fafc', .2); st(M2, '#4f9cc6', .09); } st(M1, '#27343d', .46); st(M1, '#eef2f3', .32); x.lineCap = 'butt'; if (n >= 0 && !techo) { st(V, '#6fb7d3', .17); st(V, '#d6f1fb', .05); }
    // El cristal que lo separa: se interrumpe donde hay una cabina
    if (!techo && dd.intl.size) { const C = new Path2D(); for (const i of dd.intl) { const [a, y, q] = P.xy(i); if (q !== n) continue; for (const [b, z, X1, Y1, X2, Y2] of [[1, 0, 1, 0, 1, 1], [-1, 0, 0, 0, 0, 1], [0, 1, 0, 1, 1, 1], [0, -1, 0, 0, 1, 0]]) { const j = P.hay(a + b, y + z) ? P.ix(a + b, y + z, n) : -1; if (j < 0 || s[j] !== 2 || dd.intl.has(j)) continue; C.moveTo(a + X1, y + Y1); C.lineTo(a + X2, y + Y2); } } st(C, '#4b2c75', .2); st(C, '#d9c8f0', .09); }
    for (const o of A.obras) { const Q = o.celdas.map(P.xy); if (techo || Q[0][2] !== n) continue; for (const [a, y] of Q) R(a, y, 1.02, 1.02, T.tierra); for (const i of o.celdas) if (rnd(i, 7) < .09) { const [a, y] = P.xy(i); for (let j = 0; j < 3; j++) R(a + .1, y + .15 + j * .25, .8, .16, '#8d6a3c'); } const X = Q.map(q => q[0]), Y = Q.map(q => q[1]); vallas(Math.min(...X), Math.min(...Y), Math.max(...X) - Math.min(...X) + 1, Math.max(...Y) - Math.min(...Y) + 1); }
  }
  function vallas(a, b, w, h) { marco(a + .12, b + .12, w - .24, h - .24, '#f2c230', .2); x.setLineDash([.4, .4]); marco(a + .12, b + .12, w - .24, h - .24, '#26323a', .2); x.setLineDash([]); }
  function excavadora(a, b) { RR(a - .7, b - .55, 1.4, .3, .08, '#26323a'); RR(a - .7, b + .25, 1.4, .3, .08, '#26323a'); RR(a - .6, b - .4, 1.1, .8, .12, '#f0b429'); RR(a - .1, b - .3, .5, .45, .08, '#35505f'); linea('#d99a16', .2, [a + .4, b + .2], [a + 1.3, b - .1]); linea('#d99a16', .16, [a + 1.3, b - .1], [a + 1.75, b + .4]); RR(a + 1.55, b + .3, .4, .35, .06, '#59646c'); }

  // Cada objeto se dibuja en su propio marco, girado si hace falta
  // Locales con estilo, color o tamaño propios: suelo, toldo, mostrador y muebles que llenan el espacio que haya
  const COLOR = [null, '#8d2a45', '#2f6fae', '#2c8a5b', '#c98a2b', '#3a4650'], LOCAL = {
    cafeteria: ['mesa', ['#caa57c', '#6f4527'], ['#f0d9b0', '#d9703c'], ['#b7a58f', '#3b2a20']], restaurante: ['mesa', ['#d9b48c', '#a8441c'], ['#efe2c0', '#c98a2b'], ['#5a4a4a', '#7a1f33']], sala: ['sillon', ['#4c5b69', '#b98a4a'], ['#3b4a63', '#8a93d6'], ['#7a8a80', '#4f8f6f']],
    tienda: ['estante', ['#e9dcef', '#7d5a94'], ['#dcebf2', '#2f7f9f'], ['#efe6dc', '#3a3230']], prensa: ['estante', ['#dfe7d6', '#5d7d3a'], ['#e6d8c2', '#7a4a2a'], ['#fbe3ea', '#d0508a']], farmacia: ['estante', ['#eaf5ee', '#2c9b66'], ['#fdf0d2', '#e0a526'], ['#e6ecf5', '#5b7fb8']], libre: ['estante', ['#f1ede4', '#24507a'], ['#f3e6ee', '#a3195b'], ['#efe6cf', '#8a5a24']] };
  function local(m, w, h) {
    const [tipo, ...E] = LOCAL[m.tipo], L = m.loc || {}, [suelo, c0] = E[L.e || 0], col = COLOR[L.c || 0] || c0, id = m.id || 1, G = ['#c94f3d', '#e6b93c', '#2f7f6f', '#3f7fb2', '#8c5aa3', '#f4f6f6'];
    R(.08, .12, w, h, '#10202c26'); R(0, 0, w, h, suelo); x.strokeStyle = '#00000012'; x.lineWidth = .03; x.beginPath(); for (let i = .5; i < h; i += .5) { x.moveTo(0, i); x.lineTo(w, i); } x.stroke();
    for (let i = 0; i < Math.max(1, Math.round(w / 3)); i++) empleado(w * (i + .5) / Math.max(1, Math.round(w / 3)), .42, Math.PI / 2, col, id + i); caja(.1, .56, w - .2, .36, .07, tono(col, -.12)); if (tipo !== 'estante') { RR(.25, .6, .5, .2, .04, '#c4ccd0'); for (let i = 0; i < 3; i++) C(w - .4 - i * .26, .7, .07, G[i]); } else { RR(.25, .6, .3, .18, .03, '#1c2c38'); }
    for (let i = 0, n = Math.round(w * 2); i < n; i++) R(i * w / n, -.04, w / n, .28, i % 2 ? '#ffffff' : col); R(0, .22, w, .04, '#10202c30');
    const y0 = 1.12, al = tipo === 'estante' ? .82 : 1, nf = Math.max(1, Math.floor((h - y0 + .12) / al)), pw = tipo === 'estante' ? 1.6 : 1.3, nc = Math.max(1, Math.floor((w - .2) / pw));
    for (let f = 0; f < nf; f++) for (let i = 0; i < nc; i++) { const a = (w / nc) * (i + .5), b = y0 + f * al + .3; if (b > h - .12) continue; const k = id * 5 + f * 3 + i;
      if (tipo === 'mesa') { for (const d of [-.42, .42]) RR(a + d - .13, b - .13, .26, .26, .08, tono(col, -.25)); C(a + .05, b + .07, .27, '#10202c2b'); C(a, b, .26, '#f7f3ea'); C(a - .07, b - .04, .06, G[k % 5]); C(a + .09, b + .06, .05, '#ffffff'); }
      else if (tipo === 'sillon') { RR(a - .5, b - .24, .46, .5, .12, col); RR(a - .42, b - .18, .32, .32, .09, tono(col, .2)); C(a + .22, b, .15, '#e8e2d4'); }
      else { R(a - .58, b - .17, 1.2, .42, '#10202c26'); R(a - .62, b - .22, 1.2, .4, tono(col, -.2)); R(a - .62, b - .22, 1.2, .32, col); for (let j = 0; j < 7; j++) RR(a - .58 + j * .165, b - .18, .12, .22, .03, G[(k + j * 2) % 6]); } }
  }
  let ab = { f: new Set(), c: new Set() }, ocupa = 0, libresEq = 0, nPuerta = new Map(), nPuesto = new Map();
  function objeto(m, icono) {
    const T0 = P.TIPOS[m.tipo], q = P.medidas(m); x.save(); x.translate(m.x, m.y); let w = q.w, h = q.h; if (m.r) { x.translate(w, 0); x.rotate(Math.PI / 2); [w, h] = [h, w]; }
    if (!icono && m.listo > S.t && !m.hecho) { R(0, 0, w, h, T.tierra); vallas(0, 0, w, h); if (w > 3) { excavadora(w / 2 - .5, h / 2); C(w * .22, h * .75, .5, '#a98b5f'); C(w * .22 - .1, h * .75 - .1, .35, '#c9ad80'); } x.restore(); return; }
    const abierto = icono || (m.tipo === 'facturacion' ? ab.f.has(m.id) : m.tipo === 'control' ? ab.c.has(m.id) : true), id = m.id || 1;
    if (LOCAL[m.tipo] && (m.tw || m.loc && (m.loc.e || m.loc.c))) { local(m, w, h); x.restore(); return; } if (m.tipo === 'aseos' && m.tw) { const z = P.TIPOS.aseos; x.scale(w / z.w, h / z.h); }
    switch (m.tipo) {
      case 'salida': R(.1, .25, 1.8, .55, '#6d6552'); for (let i = 0; i < 6; i++) linea('#857b64', .04, [.2 + i * .3, .28], [.2 + i * .3, .78]); R(0, .84, 2, .34, '#eef2f3'); R(.08, .92, .86, .16, '#f3d9a0'); R(1.06, .92, .86, .16, '#f3d9a0'); R(.94, .86, .12, .28, '#c2683a'); linea('#fff', .08, [1, .34], [1, .7]); linea('#fff', .08, [.84, .55], [1, .72], [1.16, .55]); break;
      case 'entrada': R(.1, .25, 1.8, .55, '#5f6d72'); for (let i = 0; i < 6; i++) linea('#75848a', .04, [.2 + i * .3, .28], [.2 + i * .3, .78]); R(0, .84, 2, .34, '#eef2f3'); R(.08, .92, .86, .16, '#8fd8ea'); R(1.06, .92, .86, .16, '#8fd8ea'); R(.94, .86, .12, .28, '#2f7f6f'); break;
      case 'facturacion': if (abierto) empleado(1.25, .2, Math.PI / 2, '#1f3f66', id); caja(.06, .38, 1.88, .46, .1, abierto ? '#2c6c9c' : '#98a5ac'); RR(.12, .42, .62, .28, .05, '#39444b'); linea('#59656d', .03, [.3, .42], [.3, .7]); linea('#59656d', .03, [.5, .42], [.5, .7]); RR(.95, .42, .34, .2, .03, abierto ? '#c9ecff' : '#5b676e'); R(1.42, .46, .34, .2, '#f5f1e6'); break;
      case 'acceso': { const tr = m.con === 'tren', bu = m.con === 'bus'; R(.05, .05, w - .1, h - .1, bu ? '#e8dcb8' : '#cfd9dd'); marco(.05, .05, w - .1, h - .1, '#5f7380', .1); if (bu) { RR(.35, .55, 1.3, .8, .12, '#e0a526'); RR(1.2, .62, .3, .66, .06, '#1f2c35'); for (const a of [.65, 1.3]) C(a, 1.42, .13, '#26323a'); } else { for (let i = 0; i < 6; i++) R(.3, .3 + i * .24, 1.4, .13, tono('#7d8f98', -.06 * i)); if (tr) { RR(.55, .5, .9, 1, .2, '#a3195b'); R(.7, .65, .6, .35, '#d9ecf5'); C(.78, 1.25, .08, '#ffe9a0'); C(1.22, 1.25, .08, '#ffe9a0'); } else { linea('#2f5f96', .16, [.55, 1], [1.4, 1]); linea('#2f5f96', .16, [1.1, .7], [1.42, 1], [1.1, 1.3]); } } break; }
      case 'paso': { R(0, 0, w, h, '#e4ece6'); R(0, 0, w, .06, '#7fb39a'); R(0, h - .06, w, .06, '#7fb39a'); const c = m.auto ? '#2c9b66' : '#6d7a82'; for (const a of m.auto ? [.02, w - .14] : [.02, w / 2 - .06, w - .14]) { R(a + .04, .1, .12, .9, '#10202c33'); RR(a, 0, .12, 1, .04, c); } for (const a of [w * .28, w * .72]) { linea('#2c9b66', .08, [a, .24], [a, .76]); linea('#2c9b66', .08, [a - .15, .58], [a, .78], [a + .15, .58]); } break; }
      case 'patio': { R(.1, .14, w, h, '#10202c26'); R(0, 0, w, h, '#e6dfcc'); RR(.12, .12, w - .24, h - .24, .5, '#6f9d50'); RR(.24, .24, w - .48, h - .48, .42, '#86b465'); RR(1.2, 1.35, 1.6, 1.3, .6, '#cfc7b2'); RR(1.32, 1.47, 1.36, 1.06, .5, '#58b7d6'); linea('#ffffff90', .06, [1.65, 1.85], [2.3, 1.8]); for (let i = 0; i < 18; i++) C(.45 + rnd(i, 3) * 3.1, i % 2 ? .4 + rnd(i, 4) * .7 : 2.95 + rnd(i, 4) * .6, .07, ['#e98a6f', '#f4d35e', '#f4f6f6', '#c94f8a'][i % 4]); arbol(.75, .8, .62, 1); arbol(3.2, .85, .55, 2); arbol(.85, 3.2, .55, 3); arbol(3.2, 3.15, .65, 4); for (const b of [.42, 3.32]) { RR(1.45, b, 1.1, .26, .06, '#a5643a'); linea('#7c4727', .03, [1.5, b + .13], [2.5, b + .13]); } marco(.06, .06, w - .12, h - .12, '#b9d3db', .1); break; }
      case 'robots': caja(.05, .08, 1.9, .62, .08, '#dfe5e7'); for (const a of [.52, 1.46]) { RR(a - .36, .3, .72, .62, .1, '#26323a'); RR(a - .28, .36, .56, .5, .1, '#3a4a54'); } R(.86, .16, .26, .12, '#5fe08d'); if (icono) robot(1.46, .66, Math.PI / 2, 0); break;
      case 'capsulas': { R(.08, .12, w, h, '#10202c26'); R(0, 0, w, h, '#3a3f63'); for (let i = 0; i < 4; i++) { const a = .12 + i * .97; caja(a, .12, .85, 1.5, .3, '#eef1f6', .1); RR(a + .12, .26, .61, 1.12, .24, i % 2 ? '#2b3052' : '#8a93d6'); RR(a + .2, .32, .45, .28, .1, '#f4f6f6'); if (i % 2) RR(a + .16, .66, .53, .62, .16, '#c9ced9'); C(a + .43, 1.5, .05, i % 2 ? '#d9473a' : '#5fe08d'); } R(0, 1.8, w, .06, '#8a93d6'); break; }
      case 'control': if (m.mod) { const v1 = abierto ? '#2f7fb2' : '#87949b'; RR(.1, .12, .94, 1.9, .16, '#10202c33'); RR(.02, .02, .94, 1.92, .16, '#e4eaec'); R(.14, .02, .7, 1.92, '#59656d'); for (let i = 0; i < 12; i++) linea('#6d7a82', .03, [.14, .1 + i * .16], [.84, .1 + i * .16]); caja(-.02, .42, 1.02, 1.12, .2, v1, .1); RR(.12, .54, .74, .72, .12, abierto ? '#bfe9ff' : '#c4ccd0'); RR(.24, 1.6, .46, .26, .05, '#a9774a'); RR(.26, .1, .44, .26, .05, '#c94f3d'); caja(1.04, .5, .16, .86, .05, v1, .05); caja(1.78, .5, .16, .86, .05, v1, .05); linea(abierto ? '#5fe08d' : '#c0392b', .07, [1.2, .93], [1.78, .93]); if (abierto) empleado(1.48, .24, Math.PI / 2, '#2b6b52', id); break; }
        caja(.06, .02, .82, 1.92, .08, '#8b979e', .08); for (let i = 0; i < 14; i++) linea('#6d7a82', .035, [.12, .12 + i * .13], [.82, .12 + i * .13]); caja(.0, .62, .94, .72, .08, abierto ? '#3f4c55' : '#87949b'); RR(.16, .72, .62, .34, .04, '#26323a'); C(.8, 1.12, .05, abierto ? '#5fe08d' : '#c0392b'); RR(.2, 1.45, .5, .32, .05, '#c8ccd0'); RR(.24, .16, .5, .32, .05, '#a9774a'); R(1.08, .74, .16, .5, tono(abierto ? '#2c9b66' : '#87949b', -.2)); R(1.72, .74, .16, .5, tono(abierto ? '#2c9b66' : '#87949b', -.2)); caja(1.06, .72, .84, .2, .05, abierto ? '#2c9b66' : '#87949b', .05); if (abierto) empleado(1.48, .34, Math.PI / 2, '#2b6b52', id); break;
      case 'pasaporte': caja(.06, .06, 1.88, .74, .1, '#2a7d4f', .1); RR(.16, .14, .98, .58, .06, '#cfe9f5'); empleado(.62, .4, Math.PI / 2, '#1d4f37', id); linea('#ffffffb0', .05, [.24, .2], [1.04, .2]); RR(1.28, .16, .5, .52, .06, '#1f3f77'); C(1.53, .36, .12, '#f4d35e'); C(1.53, .36, .07, '#1f3f77'); R(1.4, .55, .26, .05, '#f4d35e'); R(.3, .74, .64, .08, '#5fe08d'); break;
      case 'puerta': caja(.08, .06, 1.84, .42, .08, '#a3195b'); RR(1.05, .1, .72, .22, .03, '#16232c'); R(1.12, .15, .4, .04, '#f4d35e'); R(1.12, .23, .55, .04, '#f4d35e'); empleado(.5, .72, 0, '#7c1246', id); linea('#c9a227', .05, [1.1, .85], [1.85, .85]); C(1.1, .85, .07, '#8a6d1c'); C(1.85, .85, .07, '#8a6d1c'); break;
      case 'cinta': RR(.12, .2, w - .16, h - .28, .85, '#10202c33'); RR(.05, .08, w - .1, h - .2, .85, '#59656d'); RR(.13, .16, w - .26, h - .36, .78, '#2d383f'); RR(.68, .62, w - 1.36, h - 1.3, .3, '#8b979e'); RR(.72, .62, w - 1.44, h - 1.42, .28, '#cfd6d9'); RR(w / 2 - .5, .78, 1, .3, .05, '#16232c'); R(w / 2 - .38, .85, .5, .05, '#f4d35e'); R(w / 2 - .38, .95, .7, .05, '#f4d35e'); break;
      case 'asientos': RR(.1, .28, 2.9, .62, .1, '#10202c30'); R(.1, .44, 2.8, .1, '#8b979e'); for (let i = 0; i < 3; i++) { RR(i + .1, .12, .8, .22, .08, '#234d72'); RR(i + .12, .3, .76, .5, .12, '#235078'); RR(i + .12, .28, .76, .46, .12, '#3f7fb2'); RR(i + .2, .34, .6, .2, .08, '#5a97c6'); } break;
      case 'aseos': R(.08, .12, w, h, '#10202c30'); R(0, 0, w, h, '#dfeef2'); x.strokeStyle = '#c3d8de'; x.lineWidth = .03; x.beginPath(); for (let i = .33; i < w; i += .33) { x.moveTo(i, 0); x.lineTo(i, h); } for (let i = .33; i < h; i += .33) { x.moveTo(0, i); x.lineTo(w, i); } x.stroke(); for (let i = 0; i < 3; i++) { RR(i + .3, .1, .4, .2, .05, '#fff'); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(i + .5, .48, .17, .22, 0, 0, 7); x.fill(); x.fillStyle = '#b9d3db'; x.beginPath(); x.ellipse(i + .5, .5, .1, .14, 0, 0, 7); x.fill(); if (i) linea('#8fa3ab', .08, [i, .05], [i, .95]); } caja(.2, 1.55, 1.7, .34, .08, '#f4f7f8', .08); C(.6, 1.68, .1, '#a9cbd6'); C(1.45, 1.68, .1, '#a9cbd6'); marco(.05, .05, w - .1, h - .1, '#6d7f88', .12); R(2.2, 1.88, .65, .14, '#dfeef2'); break;
      case 'maquina': caja(.12, .1, .76, .8, .06, '#b8372c', .2); RR(.2, .18, .42, .42, .03, '#ffe9c4'); for (let i = 0; i < 6; i++) R(.24 + (i % 3) * .13, .22 + Math.floor(i / 3) * .18, .08, .12, ['#2f7f6f', '#e6b93c', '#b8372c'][i % 3]); R(.68, .24, .12, .22, '#26323a'); break;
      case 'cafeteria': case 'restaurante': { const r = m.tipo === 'restaurante', col = r ? '#a8441c' : '#6f4527'; R(.08, .12, w, h, '#10202c26'); R(0, 0, w, h, r ? '#d9b48c' : '#caa57c'); x.strokeStyle = '#00000014'; x.lineWidth = .03; x.beginPath(); for (let i = .25; i < h; i += .25) { x.moveTo(0, i); x.lineTo(w, i); } x.stroke(); empleado(w * .3, .24, Math.PI / 2, '#f2efe8', id); if (r) empleado(w * .68, .24, Math.PI / 2, '#f2efe8', id + 2); caja(.1, .42, w - .2, .42, .08, col); RR(.25, .46, .5, .2, .04, '#c4ccd0'); for (let i = 0; i < 3; i++) C(w - .5 - i * .28, .56, .08, ['#e6b93c', '#c94f3d', '#f2efe8'][i]); const n = r ? 3 : 3, filas = r ? 2 : 1; for (let f = 0; f < filas; f++) for (let i = 0; i < n; i++) { const a = (w / n) * (i + .5), b = 1.42 + f * 1; for (const [i1, j1] of [[-.42, 0], [.42, 0]]) RR(a + i1 - .13, b + j1 - .13, .26, .26, .08, '#4a5a63'); C(a + .05, b + .09, .27, '#10202c30'); C(a, b, .27, r ? '#fbf7ef' : '#8f633d'); C(a - .03, b - .03, .22, r ? '#fff' : '#a87a50'); C(a + .06, b, .07, '#fff'); } break; }
      case 'tienda': { R(.08, .12, w, h, '#10202c26'); R(0, 0, w, h, '#e9dcef'); const g = ['#c94f3d', '#e6b93c', '#2f7f6f', '#3f7fb2', '#8c5aa3']; for (let f = 0; f < 2; f++) { caja(.15, .14 + f * .82, w - 1.2, .46, .05, '#7d5a94', .12); for (let i = 0; i < 6; i++) R(.22 + i * .28, .19 + f * .82, .2, .2, g[(i + f * 2) % 5]); } caja(w - .8, .3, .5, 1, .06, '#5b3569', .12); R(w - .7, .42, .26, .2, '#c9ecff'); empleado(w - .16, .9, Math.PI, '#5b3569', id); break; }
      case 'quiosco': caja(.14, .16, .72, .62, .08, '#1f6f8b', .14); RR(.24, .2, .52, .26, .04, '#c9ecff'); R(.3, .26, .3, .04, '#1f6f8b'); R(.3, .34, .2, .04, '#1f6f8b'); RR(.24, .82, .52, .12, .04, '#39444b'); break;
      case 'sala': { R(.08, .12, w, h, '#10202c26'); R(0, 0, w, h, '#3d4a57'); R(.18, .18, w - .36, h - .36, '#4c5b69'); for (const [a, b] of [[.45, 1.25], [.45, 2.15], [2, 1.25], [2, 2.15], [3.55, 1.7]]) { RR(a, b, .52, .56, .12, '#b98a4a'); RR(a + .08, b + .06, .36, .34, .1, '#d6ab6c'); C(a + .82, b + .28, .2, '#e9edee'); C(a + .82, b + .28, .06, '#6f4527'); } caja(.35, .3, w - 1.6, .4, .08, '#8a6230', .1); for (let i = 0; i < 5; i++) C(.7 + i * .5, .46, .07, ['#e6b93c', '#c94f3d', '#f2efe8'][i % 3]); empleado(w - .8, .5, Math.PI / 2, '#1c2c38', id); marco(.05, .05, w - .1, h - .1, '#d6ab6c', .08); break; }
      case 'solar': R(-.1, -.1, w + .2, h + .2, '#9aa79a'); for (let f = 0; f < 2; f++) for (let i = 0; i < 3; i++) { const a = .2 + i * 1.92, b = .2 + f * 1.4; R(a + .1, b + .14, 1.75, 1.15, '#10202c40'); R(a, b, 1.75, 1.15, '#1c3f6e'); R(a, b, 1.75, .35, '#2d5b96'); for (let j = 1; j < 5; j++) linea('#8fb4dc', .03, [a + j * .35, b], [a + j * .35, b + 1.15]); linea('#8fb4dc', .03, [a, b + .58], [a + 1.75, b + .58]); marco(a, b, 1.75, 1.15, '#d5dde2', .05); } break;
      case 'escalera': { caja(.02, .02, w - .04, h - .04, .08, '#aab4b9', .06); for (const [a, s] of [[.16, 1], [1.08, -1]]) { R(a, .14, .76, h - .28, '#39444b'); for (let i = 0; i < 11; i++) R(a + .04, .2 + i * (h - .5) / 10.5, .68, .13, i % 2 ? '#7c8890' : '#929ea6'); linea('#16232c', .08, [a, .14], [a, h - .14]); linea('#16232c', .08, [a + .76, .14], [a + .76, h - .14]); const y = h / 2, k = s * .3; linea('#f4d35e', .1, [a + .18, y + k * .5], [a + .38, y - k * .5], [a + .58, y + k * .5]); } break; }
      case 'ascensor': caja(.02, .02, w - .04, h - .04, .08, '#7d8a92', .08); for (const a of [.14, 1.04]) { RR(a, .16, .82, 1.3, .05, '#d7e6ec'); linea('#7d8a92', .05, [a + .41, .16], [a + .41, 1.46]); R(a + .06, .2, .12, 1.2, '#ffffff99'); } RR(.7, 1.58, .6, .28, .04, '#16232c'); x.fillStyle = '#f4d35e'; x.beginPath(); x.moveTo(.82, 1.78); x.lineTo(.9, 1.64); x.lineTo(.98, 1.78); x.moveTo(1.02, 1.64); x.lineTo(1.1, 1.78); x.lineTo(1.18, 1.64); x.fill(); break;
      case 'mesas': for (let i = 0; i < 3; i++) { RR(i + .24, .14, .5, .36, .12, '#3f7fb2'); RR(i + .24, 1.48, .5, .36, .12, '#3f7fb2'); } caja(.1, .58, w - .2, .8, .1, '#b98a58', .1); for (let i = 0; i < 3; i++) { RR(i + .28, .66, .42, .26, .03, '#2b343a'); RR(i + .32, .69, .34, .17, .02, '#c9ecff'); C(i + .85, 1.1, .07, '#f4f6f6'); } break;
      case 'infantil': R(0, 0, w, h, '#f3d98b'); for (let i = 0; i < 9; i++) R((i % 3) + .04, Math.floor(i / 3) + .04, .92, .92, ['#f2b84b', '#7cc3a0', '#e98a6f', '#8fb8e0'][(i * 3 + 1) % 4]); caja(.3, .3, 1.1, .55, .12, '#d9473a', .1); linea('#f4f6f6', .22, [1.4, .55], [2.4, .9]); C(2.4, 2.3, .34, '#10202c30'); C(2.32, 2.22, .34, '#3f7fb2'); C(2.22, 2.12, .1, '#ffffff90'); caja(.4, 1.8, .4, .4, .05, '#2f7f6f', .08); caja(.9, 2.1, .4, .4, .05, '#8c5aa3', .08); marco(.05, .05, w - .1, h - .1, '#ffffffc0', .1); break;
      case 'info': empleado(1, .2, Math.PI / 2, '#8a6a10', id); caja(.1, .4, 1.8, .46, .2, '#e6b93c', .12); C(1, .6, .16, '#fff'); R(.97, .56, .06, .14, '#8a6a10'); C(1, .51, .035, '#8a6a10'); break;
      case 'escultura': C(1.08, 1.12, .82, '#10202c2e'); C(1, 1, .8, '#d9dcdb'); C(1, 1, .68, '#eef0ef'); x.save(); x.translate(1, 1); for (let i = 0; i < 3; i++) { x.rotate(2.1); x.strokeStyle = ['#a3195b', '#2f7f9f', '#e0a526'][i]; x.lineWidth = .2; x.beginPath(); x.arc(.22, 0, .34, .3, 4); x.stroke(); } x.restore(); break;
      case 'senal': RR(.12, .5, .8, .3, .05, '#10202c40'); R(.44, .4, .12, .46, '#59656d'); RR(.03, .12, .94, .56, .07, '#1f4fa3'); marco(.07, .16, .86, .48, '#ffffffd0', .035); C(.3, .27, .065, '#fff'); linea('#fff', .055, [.3, .33], [.3, .45], [.42, .45], [.46, .55]); marco(.24, .4, .01, .01, '#fff', .03); x.strokeStyle = '#fff'; x.lineWidth = .04; x.beginPath(); x.arc(.31, .47, .1, .5, 4.2); x.stroke(); linea('#f4d35e', .07, [.56, .4], [.84, .4]); linea('#f4d35e', .07, [.74, .3], [.84, .4], [.74, .5]); break;
      case 'asiste': R(.08, .12, w, h, '#10202c26'); R(0, 0, w, h, '#dbe7f5'); empleado(.8, .3, Math.PI / 2, '#009b83', id); empleado(1.75, .3, Math.PI / 2, '#009b83', id + 1); caja(.2, .55, 2.1, .46, .14, '#1f4fa3', .12); C(1.25, .74, .15, '#fff'); C(1.25, .67, .035, '#1f4fa3'); linea('#1f4fa3', .04, [1.25, .71], [1.25, .79], [1.32, .79]); for (const a of [.55, 1.5, 2.45]) { C(a, 1.5, .27, '#2b343a'); C(a, 1.5, .2, '#dbe7f5'); RR(a - .16, 1.3, .32, .34, .06, '#2f6fc0'); R(a - .16, 1.62, .32, .06, '#59656d'); } marco(.04, .04, w - .08, h - .08, '#1f4fa3', .07); break;
      case 'aseoada': R(.08, .12, w, h, '#10202c30'); R(0, 0, w, h, '#dfeef2'); RR(.2, .12, .5, .22, .05, '#fff'); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(.45, .55, .2, .26, 0, 0, 7); x.fill(); x.fillStyle = '#b9d3db'; x.beginPath(); x.ellipse(.45, .57, .12, .16, 0, 0, 7); x.fill(); linea('#c94f3d', .06, [.14, .3], [.14, .85]); linea('#c94f3d', .06, [.78, .3], [.78, .85]); caja(1.2, .14, .6, .36, .08, '#f4f7f8', .08); C(1.5, .28, .1, '#a9cbd6'); x.strokeStyle = '#1f4fa3'; x.lineWidth = .05; x.setLineDash([.12, .1]); x.beginPath(); x.arc(1.1, 1.3, .45, 0, 7); x.stroke(); x.setLineDash([]); marco(.05, .05, w - .1, h - .1, '#1f4fa3', .1); R(.75, h - .12, .7, .14, '#dfeef2'); break;
      case 'calma': R(.08, .12, w, h, '#10202c26'); R(0, 0, w, h, '#cfc9e6'); RR(.35, .35, w - .7, h - .7, .5, '#ddd8ef'); for (const [a, b, c] of [[.7, .75, '#7f77b8'], [2.25, .8, '#5f8fa8'], [.75, 2.2, '#5f8fa8'], [2.25, 2.2, '#7f77b8']]) { C(a + .05, b + .08, .36, '#10202c30'); C(a, b, .36, c); C(a - .08, b - .08, .15, '#ffffff40'); } C(1.5, 1.5, .28, '#fff3c4'); C(1.5, 1.5, .15, '#ffe48a'); marco(.05, .05, w - .1, h - .1, '#7f77b8', .1); R(1.1, h - .12, .8, .14, '#cfc9e6'); break;
      case 'tunel': R(-.02, -.02, 1.04, 1.04, '#3a454c'); R(0, .46, .22, .08, '#f4f5f0'); R(.4, .46, .22, .08, '#f4f5f0'); R(.8, .46, .2, .08, '#f4f5f0'); R(0, 0, 1, .07, '#8b938c'); R(0, .93, 1, .07, '#8b938c'); C(.5, .16, .05, '#ffe9a8'); break;
      case 'papelera': C(.55, .6, .26, '#10202c33'); C(.5, .5, .25, '#4d5b66'); C(.5, .5, .17, '#1f2a31'); C(.44, .44, .05, '#8b979e'); break;
      case 'prensa': R(0, 0, w, h, '#dfe7d6'); caja(.1, .1, 1.8, .42, .05, '#5d7d3a', .12); for (let i = 0; i < 6; i++) R(.18 + i * .28, .16, .2, .24, ['#f4f6f6', '#c94f3d', '#3f7fb2', '#e6b93c'][i % 4]); caja(.1, 1.2, .9, .4, .05, '#5d7d3a', .12); R(.2, 1.26, .3, .2, '#c9ecff'); empleado(.55, .95, Math.PI / 2, '#5d7d3a', id); caja(1.35, .9, .45, .9, .05, '#7d9a5a', .1); for (let i = 0; i < 3; i++) R(1.42, .97 + i * .24, .3, .16, ['#c94f3d', '#f4f6f6', '#3f7fb2'][i]); break;
      case 'farmacia': R(0, 0, w, h, '#eaf5ee'); caja(.1, .1, w - .2, .4, .05, '#f4f7f8', .12); for (let i = 0; i < 9; i++) R(.2 + i * .29, .16, .2, .2, ['#8fc9a8', '#c9ecff', '#f1c4b8'][i % 3]); caja(.3, 1.05, 1.5, .42, .06, '#2c9b66', .12); empleado(1.05, .78, Math.PI / 2, '#f4f7f8', id); C(2.45, 1.3, .36, '#2c9b66'); R(2.39, 1.08, .12, .44, '#fff'); R(2.23, 1.24, .44, .12, '#fff'); marco(.05, .05, w - .1, h - .1, '#9cc9b0', .08); break;
      case 'cambio': caja(.12, .1, .76, .7, .06, '#24507a', .14); RR(.22, .18, .56, .24, .03, '#c9ecff'); R(.3, .5, .4, .06, '#f4d35e'); C(.5, .3, .07, '#e0a526'); break;
      case 'libre': { R(.08, .12, w, h, '#10202c26'); R(0, 0, w, h, '#f1ede4'); x.fillStyle = '#d8c9a6'; x.beginPath(); x.moveTo(0, 2.6); x.bezierCurveTo(2, 1.2, 4, 3.6, w, 1.8); x.lineTo(w, 2.7); x.bezierCurveTo(4, 4.4, 2, 2.1, 0, 3.4); x.fill(); const g = ['#c94f3d', '#e6b93c', '#2f7f6f', '#3f7fb2', '#8c5aa3']; for (const [a, b, l] of [[.2, .15, 5.6], [.5, 1, 1.6], [3, 1, 2], [.4, 3.45, 2], [3.4, 3.4, 2.3]]) { caja(a, b, l, .44, .05, '#2b343a', .12); for (let i = 0; i < l / .28 - 1; i++) R(a + .08 + i * .28, b + .06, .18, .2, g[(i + Math.floor(a * 3)) % 5]); } empleado(5.4, 2.9, Math.PI, '#1c2c38', id); empleado(2.7, .85, Math.PI / 2, '#1c2c38', id + 1); marco(.05, .05, w - .1, h - .1, '#b9a06a', .09); break; }
      case 'alquiler': empleado(1.5, .2, Math.PI / 2, '#2f7f6f', id); caja(.06, .38, w - .12, .48, .1, '#2f8f5b', .13); RR(.2, .44, .6, .24, .04, '#f4f6f6'); RR(.28, .5, .44, .1, .05, '#2f8f5b'); RR(1.2, .44, .34, .2, .03, '#c9ecff'); for (let i = 0; i < 3; i++) C(2 + i * .26, .54, .06, '#e0a526'); break;
      case 'oficina': R(.08, .12, w, h, '#10202c26'); R(0, 0, w, h, '#c8d3d8'); for (const [a, b] of [[.35, .4], [2.2, .4], [.35, 1.7]]) { caja(a, b, 1.3, .62, .05, '#e8e2d4', .1); RR(a + .4, b + .08, .44, .16, .03, '#26323a'); RR(a + .42, b + .72, .4, .34, .1, '#4d5b66'); } empleado(1, 1.28, -Math.PI / 2, '#2f5f96', id); empleado(2.85, 1.28, -Math.PI / 2, '#7a4a8c', id + 1); C(3.45, 2.4, .26, '#5fae6b'); C(3.4, 2.35, .14, '#7cc487'); marco(.06, .06, w - .12, h - .12, '#5f7380', .14); marco(.06, .06, w - .12, h - .12, '#bfe3f0', .05); break;
      case 'mirador': R(.08, .12, w, h, '#10202c26'); R(0, 0, w, h, T.acab[1]); R(0, 0, w, .3, '#9fd6e8'); for (let i = 0; i <= 5; i++) linea('#5f7380', .06, [i * w / 5, 0], [i * w / 5, .3]); linea('#5f7380', .08, [0, .3], [w, .3]); for (let i = 0; i < 3; i++) { C(.9 + i * 1.6, .72, .13, '#59656d'); RR(.72 + i * 1.6, .5, .36, .2, .06, '#26323a'); } for (let i = 0; i < 2; i++) { caja(.5 + i * 2.3, 1.9, 1.7, .4, .08, '#7b5a36', .1); } persona(1.3, 1.2, -Math.PI / 2, ROPA[2], PIEL[1], PELO[1]); persona(3.4, 1.15, -Math.PI / 2, ROPA[5], PIEL[0], PELO[2]); break;
      case 'cartel': RR(.08, .5, 1.9, .3, .05, '#10202c40'); caja(.04, .2, 1.92, .46, .05, '#16232c', .08); R(.1, .25, 1.8, .3, ['#c2683a', '#2f7f9f', '#8c5aa3', '#2c9b66'][id % 4]); R(.2, .32, .7, .06, '#fff'); R(.2, .43, .45, .05, '#ffffffb0'); C(1.55, .4, .11, '#ffffffd0'); break;
      case 'banda': case 'desvio': case 'escaner': case 'bajante': if (icono) pieza(m.tipo, [[1, 0], [-1, 0]], 0); break;
      case 'muelle': R(0, 0, w, h, '#77848b'); for (let i = 0; i < 3; i++) { RR(i + .1, .12, .8, .76, .05, '#2d383f'); for (let j = 0; j < 4; j++) linea('#59656d', .04, [i + .15, .25 + j * .17], [i + .85, .25 + j * .17]); R(i + .1, h - .16, .8, .1, i % 2 ? '#26323a' : '#e6b93c'); } marco(.04, .04, w - .08, h - .08, '#4d5b66', .08); break;
      case 'clasif': R(0, 0, w, h, '#59656d'); R(.08, .08, w - .16, h - .16, T.rodadura); RR(.3, 1.2, w - .6, .6, .1, '#2d383f'); for (const a of [1.1, 2.4, 3.7]) { RR(a - .25, .3, .5, h - .6, .08, '#2d383f'); C(a, 1.5, .22, '#e6a823'); C(a, 1.5, .1, '#26323a'); } caja(.25, .25, .5, .5, .05, '#2c6c9c', .1); empleado(4.5, .7, 2.4, '#d9d02f', id); marco(.05, .05, w - .1, h - .1, '#e6b93c', .1); break;
      case 'almacen': R(0, 0, w, h, '#59656d'); R(.08, .08, w - .16, h - .16, '#c3cbce'); for (const b of [.25, 1.15]) { RR(.25, b, w - .5, .6, .04, '#7d8a91'); for (let i = 0; i < 7; i++) RR(.35 + i * .48, b + .1, .38, .4, .05, COCHES[(i * 5 + (b > 1 ? 2 : 0)) % 6]); } marco(.05, .05, w - .1, h - .1, '#4d5b66', .08); break;
      case 'perdidas': empleado(1.3, .2, Math.PI / 2, '#a3195b', id); caja(.06, .38, 1.88, .46, .1, '#a3195b'); RR(.2, .42, .4, .28, .05, '#e9d9b8'); C(1.05, .55, .13, '#fff'); R(1.03, .47, .04, .1, '#a3195b'); C(1.05, .62, .025, '#a3195b'); R(1.42, .46, .34, .2, '#f5f1e6'); break;
      case 'plastifica': caja(.12, .14, .76, .7, .1, '#2f7f6f', .12); C(.5, .46, .24, '#dff3ee'); RR(.36, .33, .28, .26, .04, '#a03a35'); marco(.33, .3, .34, .32, '#ffffffc0', .04); break;
      case 'maletas': R(0, 0, w, h, '#59656d'); R(.1, .1, w - .2, h - .2, T.rodadura); for (const b of [.7, 2.2, 3.7]) { RR(.5, b, w - 1, .6, .1, '#2d383f'); for (let i = 0; i < 24; i++) linea('#46545d', .03, [.6 + i * .29, b + .05], [.6 + i * .29, b + .55]); for (let i = 0; i < 6; i++) RR(.8 + i * 1.1 + rnd(i, b * 10) * .4, b + .13, .5, .34, .06, COCHES[(i * 5 + Math.floor(b)) % 6]); } RR(w - 1.1, .5, .6, h - 1, .1, '#2d383f'); caja(.2, 1.4, .5, .5, .05, '#e6a823', .1); empleado(1.2, 1.75, 0, '#d9d02f', id); empleado(4.2, 3.2, Math.PI, '#d9d02f', id + 1); marco(.05, .05, w - .1, h - .1, '#e6b93c', .1); break;
      case 'garaje': R(0, 0, w, h, T.asfalto); for (let i = 0; i <= 11; i++) for (const b of [.1, h - 2]) linea('#e8ecee', .06, [.1 + i * .8, b], [.1 + i * .8, b + 1.85]); for (let i = 0; i < 22; i++) if (ocupa > i * 1.8 || icono) auto(.5 + (i % 11) * .8, i < 11 ? 1.02 : h - 1.05, i < 11 ? -Math.PI / 2 : Math.PI / 2, COCHES[(i * 5 + id) % 6]); for (let i = 0; i < 3; i++) { linea('#f4f5f0', .1, [1.2 + i * 2.9, 3], [2.2 + i * 2.9, 3]); caja(2.8 + i * 2.8, 2.72, .5, .5, .04, '#c9c4b6', .1); } pintado('P', .8, 3, 1, '#8fc9de'); break;
      case 'estacion': { R(0, 0, w, h, '#4c555b'); R(0, .2, w, 1.5, '#5b5148'); for (let i = 0; i < w * 2; i++) R(i * .5 + .1, .3, .2, 1.3, '#7b6a55'); for (const b of [.55, 1.3]) linea('#c4ccd0', .09, [0, b], [w, b]); R(0, 1.75, w, h - 1.75, T.acab[4]); R(0, 1.75, w, .16, '#e6b93c'); const k = icono || QUIETO.matches ? .9 : 1.2; RR(k + .1, .42, 11.6, 1.2, .3, '#10202c40'); RR(k, .32, 11.6, 1.2, .3, '#e9edee'); R(k + .3, .82, 11, .22, '#a3195b'); for (let i = 0; i < 9; i++) R(k + .7 + i * 1.2, .44, .7, .24, '#2d4a68'); for (let i = 0; i < 4; i++) RR(1.4 + i * 3.4, 2.7, 1.5, .34, .08, '#7b5a36'); RR(6.2, 3.3, 1.6, .4, .05, '#16232c'); R(6.35, 3.42, .8, .07, '#f4d35e'); break; }
      case 'jardin': C(1.5, 1.5, 1.45, '#6f9d50'); C(1.5, 1.5, .9, '#86b465'); for (let i = 0; i < 26; i++) C(1.5 + Math.cos(i * 2.4) * (.3 + i * .04), 1.5 + Math.sin(i * 2.4) * (.3 + i * .04), .09, ['#e98a6f', '#f4d35e', '#f4f6f6', '#c94f8a'][i % 4]); arbol(1.5, 1.4, .75, id); break;
      case 'hotel': { R(.5, .7, w, h, '#10202c40'); R(-.1, -.1, w + .2, h + .2, '#c9c4b6'); R(.2, .2, w - .4, 3.6, '#c7774d'); R(.4, .4, w - .8, 3.2, '#d8d3c7'); for (let i = 0; i < 9; i++) for (const b of [.22, 3.62]) R(.5 + i * .92, b, .6, .16, '#8fd8ea'); for (let i = 0; i < 3; i++) RR(1 + i * 1.3, 1, .9, .7, .05, '#98a5ac'); pintado('HOTEL', w / 2 + 1.2, 2.5, 1, '#8a3f1f'); RR(.6, 4.3, 3, 1.3, .3, '#e9edee'); RR(.75, 4.42, 2.7, 1.06, .25, '#58b7d6'); linea('#ffffff80', .06, [1.1, 4.8], [2, 4.7]); for (let i = 0; i < 3; i++) RR(4.1 + i * .7, 4.4, .4, .9, .08, '#f4f6f6'); arbol(7.2, 5, .7, 1); arbol(8.2, 4.6, .6, 2); break; }
      case 'carga': { R(.4, .5, w, h, '#10202c40'); R(-.1, -.1, w + .2, h + .2, '#8f9693'); R(0, 0, w, h, T.hormigon); R(.2, 2.1, w - .4, h - 2.3, '#5c7f93'); for (let i = 1; i < 16; i++) linea('#4b6b7d', .05, [.2 + i * (w - .4) / 16, 2.1], [.2 + i * (w - .4) / 16, h - .2]); R(.2, 2.1, w - .4, .12, '#8fb0c2'); for (let i = 0; i < 4; i++) R(.7 + i * 1.8, 2, 1.1, .24, '#2f3c45'); pintado('CARGA', w / 2, 4.2, 1.1, '#ffffffd0'); for (let i = 0; i < 6; i++) { const a = .5 + i * 1.2; caja(a, .4 + (i % 2) * .3, .8, .8, .05, ['#d9dfe1', '#c9a36a', '#d9dfe1'][i % 3], .12); linea('#8b979e', .04, [a + .4, .4 + (i % 2) * .3], [a + .4, 1.1 + (i % 2) * .3]); } break; }
      case 'torre': R(-.1, -.1, w + .2, h + .2, '#8f9693'); R(0, 0, w, h, T.hormigon); C(2.1, 2.2, 1.15, '#10202c45'); C(1.5, 1.5, 1.1, '#dfe4e5'); C(1.5, 1.5, .98, '#2d5b78'); for (let i = 0; i < 8; i++) linea('#dfe4e5', .06, [1.5, 1.5], [1.5 + Math.cos(i * .785) * 1, 1.5 + Math.sin(i * .785) * 1]); C(1.5, 1.5, .66, '#eef2f3'); C(1.5, 1.5, .5, '#cfd6d9'); linea('#a3195b', .08, [1.5, 1.5], [1.85, 1.2]); C(1.5, 1.5, .1, '#d9473a'); break;
      case 'cochera': R(-.1, -.1, w + .2, h + .2, '#8f9693'); R(0, 0, w, h, T.hormigon); R(.25, .3, w - .4, 1.1, '#10202c40'); R(.12, .12, w - .3, 1.1, '#4f7f8f'); for (let i = 1; i < 12; i++) linea('#3f6a78', .05, [.12 + i * (w - .3) / 12, .12], [.12 + i * (w - .3) / 12, 1.22]); for (let i = 0; i < 4; i++) linea('#f4f5f0', .06, [.5 + i * 1.3, 1.4], [.5 + i * 1.3, 2.9]); autobus(1.75, 1.75, 0, '#e0a526'); autobus(3.3, 2.55, 0, '#e0a526'); break;
      case 'taller': R(-.1, -.1, w + .2, h + .2, '#8f9693'); R(0, 0, w, h, T.hormigon); R(.3, .35, w - .5, 1.75, '#10202c40'); R(.15, .15, w - .4, 1.75, '#8b9aa3'); for (let i = 1; i < 12; i++) linea('#6f7f89', .05, [.15 + i * (w - .4) / 12, .15], [.15 + i * (w - .4) / 12, 1.9]); R(.15, 1.72, w - .4, .18, '#e6b93c'); caja(.4, 2.2, .9, .5, .06, '#c94f3d', .1); caja(1.55, 2.2, .7, .5, .06, '#2f5f96', .1); C(2.8, 2.45, .24, '#26323a'); C(2.8, 2.45, .1, '#aab5ba'); empleado(3.45, 2.45, Math.PI, '#e0a526', id); break;
      case 'pasillo': { const a = Math.max(w, h), v = h > w; RR(0, 0, w, h, .12, '#8b979e'); if (v) RR(.16, .08, w - .32, h - .16, .06, '#2d383f'); else RR(.08, .16, w - .16, h - .32, .06, '#2d383f'); for (let i = 1; i < a * 4; i++) { const q = i * .25; if (q > .15 && q < a - .15) linea('#52616b', .03, v ? [.2, q] : [q, .2], v ? [w - .2, q] : [q, h - .2]); } for (let i = 0; i < 3; i++) { const q = a * (i + .7) / 3.4; linea('#f4d35e', .07, v ? [.35, q + .15] : [q - .15, .35], v ? [.5, q - .05] : [q + .05, .5], v ? [.65, q + .15] : [q - .15, .65]); } break; }
      case 'taxis': R(-.1, -.1, w + .2, h + .2, '#c9c4b6'); R(0, 0, w, h, T.asfalto); linea('#f4d35e', .08, [.1, 1.05], [w - .1, 1.05]); for (let i = 0; i < 3; i++) if (icono || ocupa > i * 9) auto(.95 + i * 1.55, 1.52, 0, '#f4f6f6'); pintado('TAXI', w / 2, .55, .6, '#f4d35e'); break;
      case 'expres': R(-.1, -.1, w + .2, h + .2, '#c9c4b6'); R(0, 0, w, h, T.asfalto); for (let i = 0; i <= 5; i++) linea('#e8ecee', .06, [.15 + i * .94, .1], [.15 + i * .94, 1.8]); for (let i = 0; i < 5; i++) if (icono ? i % 2 === 0 : ocupa > i * 5 + (id % 3)) auto(.62 + i * .94, .98, -Math.PI / 2, COCHES[(i * 3 + id) % 6]); pintado('EXPRÉS', w / 2, 2.4, .55, '#f4f5f0'); break;
      case 'lanzadera': R(-.1, -.1, w + .2, h + .2, T.acera); R(0, .95, w, h - .95, '#7a3b34'); linea('#f4f5f0', .07, [.1, 1.02], [w - .1, 1.02]); caja(.2, .06, w - .4, .4, .06, '#2a5fa8', .1); RR(.75, 1.2, 3.5, .66, .14, '#10202c40'); RR(.7, 1.15, 3.5, .66, .14, '#2a7f9f'); for (let i = 0; i < 5; i++) RR(.95 + i * .6, 1.25, .44, .46, .05, '#c9ecff'); RR(3.95, 1.22, .18, .52, .05, '#1f2c35'); break;
      case 'enlace': if (!icono) { R(0, 0, w, 1.6, '#7ba25640'); for (const [a, b, r] of [[.6, .7, .6], [1.5, .5, .45], [5.4, .7, .6], [4.5, .5, .45]]) arbol(a, b, r, id + Math.round(a)); break; }
        R(0, 0, w, h, '#86a868'); R(0, 2.5, w, 1.2, T.asfalto); linea('#6f8f4e', .14, [0, 3.1], [w, 3.1]); for (const d of [-1, 1]) linea(T.asfalto, .5, [3 + d * 3, 2.7], [3 + d * 1.6, 2.4], [3, 1.6]); R(2.6, .9, .8, 3.1, T.asfalto); for (const d of [-1, 1]) R(3 + d * .45 - .04, 2.3, .08, 1.6, '#e9ecea'); C(3, 1, .95, T.asfalto); C(3, 1, .42, '#5f8f4a'); auto(1.1, 3.4, 0, COCHES[1]); auto(4.9, 2.8, Math.PI, COCHES[2]); break;
      case 'planta': C(.56, .62, .34, '#10202c33'); C(.5, .52, .27, '#a5643a'); C(.5, .5, .2, '#5a3a24'); for (let i = 0; i < 9; i++) { x.save(); x.translate(.5, .48); x.rotate(i * .7); x.fillStyle = i % 2 ? '#3e8a52' : '#5fae6b'; x.beginPath(); x.ellipse(.22, 0, .24, .085, 0, 0, 7); x.fill(); x.restore(); } break;
      case 'panel': RR(.1, .5, .84, .28, .05, '#10202c40'); R(.44, .3, .12, .5, '#59656d'); RR(.03, .22, .94, .46, .05, '#0f1a21'); for (let i = 0; i < 4; i++) { R(.1, .28 + i * .09, .16, .045, '#8fd8ea'); R(.32, .28 + i * .09, .22 + .28 * rnd(i, id), .045, '#f4d35e'); } break;
      case 'aparcamiento': R(-.15, -.15, w + .3, h + .3, '#c9c4b6'); R(0, 0, w, h, T.asfalto); for (let i = 0; i <= 10; i++) for (const b of [0, 3]) linea('#e8ecee', .06, [i * .8, b + .08], [i * .8, b + 1.9]); for (let i = 0; i < 20; i++) if (ocupa > i * 2 + (id % 2)) auto(.4 + (i % 10) * .8, i < 10 ? 1 : 4, i < 10 ? -Math.PI / 2 : Math.PI / 2, COCHES[(i * 7 + id) % 6]); for (const a of [2, 6]) { linea('#f4f5f0', .1, [a - .5, 2.5], [a + .5, 2.5]); linea('#f4f5f0', .1, [a + .2, 2.3], [a + .5, 2.5], [a + .2, 2.7]); } break;
      case 'parada': R(-.1, -.1, w + .2, h + .2, T.acera); caja(.2, .04, w - .4, .4, .06, '#2f7f6f', .1); R(.3, .1, w - .6, .1, '#7fd0c4'); for (let i = 0; i < 3; i++) RR(.6 + i * 1.1, .52, .6, .16, .04, '#7b5a36'); RR(w - .35, .5, .2, .3, .03, '#2a5fa8'); break;
      case 'carretera': if (icono) { R(-.1, -.1, 1.2, 1.2, '#8b938c'); R(0, 0, 1, 1, T.asfalto); linea('#f4f5f0', .07, [.12, .5], [.42, .5]); linea('#f4f5f0', .07, [.58, .5], [.88, .5]); } break;
      case 'rodaje': if (icono) { R(0, 0, 2, 2, T.rodadura); linea('#f0c93a', .14, [0, 1], [2, 1]); linea('#f0c93a', .14, [1, 0], [1, 2]); } break;
      case 'puesto': case 'puestoG': case 'puestoX': R(-.1, -.1, w + .2, h + .2, '#8f9693'); R(0, 0, w, h, T.hormigon); x.strokeStyle = '#8f969488'; x.lineWidth = .04; x.beginPath(); for (let i = 2; i < w; i += 2) { x.moveTo(i, 0); x.lineTo(i, h); } for (let i = 2; i < h; i += 2) { x.moveTo(0, i); x.lineTo(w, i); } x.stroke(); x.fillStyle = '#3c474e22'; x.beginPath(); x.ellipse(w / 2 + .3, h / 2 + .5, .8, .5, .4, 0, 7); x.fill(); marco(.35, .35, w - .7, h - .7, '#c9483d', .09); linea('#f0c93a', .12, [w / 2, 0], [w / 2, h]); linea('#f0c93a', .12, [w / 2 - .6, h * .8], [w / 2 + .6, h * .8]); if (nPuesto.get(m.id)) pintado(String(nPuesto.get(m.id)), .95, 1.05, .9, '#f0c93a'); break;
      case 'rampa': R(-.1, -.1, w + .2, h + .2, '#8f9693'); R(0, 0, w, h, T.hormigon); R(.35, .4, 3.4, 1.65, '#10202c38'); R(.2, .2, 3.6, 1.6, '#7e8f55'); for (let i = 0; i < 12; i++) linea('#6d7d48', .06, [.35 + i * .3, .2], [.35 + i * .3, 1.8]); R(.2, .2, 3.6, .1, '#a3b378'); for (let i = 0; i < 3; i++) { R(.45 + i * 1.15, 1.62, .85, .22, '#3b454c'); if (libresEq > i || icono) vehiculo('tractor', .88 + i * 1.15, 2.85, Math.PI / 2); } break;
      case 'radarv': { R(-.1, -.1, w + .2, h + .2, '#8f9693'); R(0, 0, w, h, T.hormigon); R(.5, .6, 2.4, 2.2, '#10202c38'); RR(.3, .4, 2.3, 2.1, .12, '#f0f3f4'); R(.3, 2.1, 2.3, .4, '#2f6f9f'); C(1.6, 1.4, 1.02, '#10202c38'); C(1.45, 1.25, 1, '#dfe6ea'); C(1.45, 1.25, .8, '#f7fafb'); for (let i = 0; i < 3; i++) { x.strokeStyle = '#2f6f9f'; x.lineWidth = .08; x.beginPath(); x.arc(1.45, 1.25, .25 + i * .22, -1.1, .3); x.stroke(); } break; }
      case 'quitanieves': R(-.1, -.1, w + .2, h + .2, '#8f9693'); R(0, 0, w, h, T.hormigon); R(.3, .35, 3.6, 1.6, '#10202c38'); R(.2, .2, 3.6, 1.5, '#c9702a'); for (let i = 0; i < 12; i++) linea('#b0601f', .06, [.35 + i * .3, .2], [.35 + i * .3, 1.7]); R(.2, .2, 3.6, .1, '#e59a5b'); for (const a of [.7, 2.4]) { RR(a, 1.75, .9, 1, .12, '#e8791b'); R(a + .1, 2.1, .7, .3, '#21323d'); R(a - .15, 2.75, 1.2, .16, '#f2c230'); } break;
      case 'deshielo': R(-.1, -.1, w + .2, h + .2, '#8f9693'); R(0, 0, w, h, T.hormigon); marco(.2, .2, w - .4, h - .4, '#5b8fb0', .14); for (const a of [.9, 2]) { C(a + .1, 1.1, .5, '#10202c38'); C(a, 1, .48, '#a9d3ea'); C(a, 1, .22, '#dff1fb'); } RR(2.7, .6, .9, 1.6, .15, '#f0f3f4'); R(2.8, 1.7, .7, .35, '#21323d'); RR(.6, 2.2, 1.8, .95, .15, '#f0f3f4'); R(1.85, 2.3, .4, .75, '#21323d'); linea('#d98a1f', .18, [1.2, 2.65], [2.9, 3.3]); C(2.95, 3.3, .22, '#bfe9ff'); break;
      case 'combustible': R(-.1, -.1, w + .2, h + .2, '#8f9693'); R(0, 0, w, h, T.hormigon); marco(.2, .2, w - .4, h - .4, '#7b8580', .14); linea('#a7483b', .12, [1.15, 1.2], [2.85, 1.2], [2.85, 2.9], [1.15, 2.9], [1.15, 1.2]); for (let i = 0; i < 4; i++) { const a = 1.15 + (i % 2) * 1.7, b = 1.2 + Math.floor(i / 2) * 1.65; C(a + .15, b + .2, .72, '#10202c40'); const z = x.createRadialGradient(a - .25, b - .25, .05, a, b, .75); z.addColorStop(0, '#ffffff'); z.addColorStop(.6, '#e3e8e8'); z.addColorStop(1, '#a9b3b5'); C(a, b, .7, z); x.strokeStyle = '#8f9b9e'; x.lineWidth = .04; x.beginPath(); x.arc(a, b, .42, 0, 7); x.stroke(); C(a, b, .1, '#d9473a'); } break;
      case 'hangar': { R(.4, .5, w, h, '#10202c40'); R(0, 0, w, h, '#c3cbcd'); const z = x.createLinearGradient(0, 0, w, 0); z.addColorStop(0, '#6c7f8b'); z.addColorStop(.5, '#a9bac3'); z.addColorStop(1, '#62747f'); R(.12, .12, w - .24, h - .24, z); for (let i = 1; i < 18; i++) linea('#4f606b44', .05, [i * w / 18, .12], [i * w / 18, h - .12]); for (let i = 0; i < 3; i++) for (const a of [1.6, w - 2.4]) R(a, 1.4 + i * 1.9, .8, 1.1, '#d9f0f8'); R(1, .02, w - 2, .3, '#2f3c45'); pintado('BASE NORTE', w / 2, h / 2 + .2, .95, '#ffffffd0'); break; }
    }
    if (m.mod && m.tipo !== 'control') moderno(m, w, h);
    x.restore();
  }
  // Lo que cambia a la vista en un objeto modernizado
  function moderno(m, w, h) {
    const t = m.tipo; if (t === 'puerta') { for (const a of [.98, 1.42, 1.86]) { RR(a - .02, .6, .12, .46, .04, '#10202c40'); RR(a - .06, .55, .12, .46, .04, '#2f7fb2'); } for (const a of [1.2, 1.64]) { R(a - .13, .6, .26, .34, '#bfe9ff90'); C(a, .56, .06, '#16232c'); C(a, .56, .03, '#8fd8ea'); } }
    else if (t === 'cinta') { linea('#2f7fb2', .1, [.75, .25], [w - .75, .25]); linea('#2f7fb2', .1, [.75, h - .3], [w - .75, h - .3]); for (const a of [.3, w - .52]) { caja(a, h / 2 - .36, .22, .62, .05, '#2f7fb2', .05); } }
    else if (/^puesto/.test(t)) { RR(w / 2 - .62, h - .52, 1.24, .36, .06, '#16232c'); for (let i = 0; i < 5; i++) R(w / 2 - .5 + i * .22, h - .42, .12, .16, i === 2 ? '#5fe08d' : '#f4d35e'); caja(.55, h - 1.25, .5, .62, .06, '#2f9f6f', .08); linea('#fff', .06, [.84, h - 1.16], [.72, h - .96], [.86, h - .96], [.74, h - .76]); linea('#2f9f6f', .09, [1, h - .9], [w * .32, h - 1.6], [w / 2 - .4, h * .55]); }
    else { linea('#5fe08d', .09, [.06, h - .05], [w - .06, h - .05]); for (const a of [.1, w - .1]) { RR(a - .1, h - .34, .2, .34, .05, '#16232c'); C(a, h - .2, .05, '#5fe08d'); } }
  }
  function robot(a, b, ang, t) { x.save(); x.translate(a, b); x.rotate(ang); RR(-.26, -.2, .58, .5, .16, '#10202c40'); RR(-.3, -.25, .58, .5, .16, '#f4f6f6'); RR(-.2, -.17, .3, .34, .08, '#2f7fb2'); R(.2, -.25, .1, .5, '#39444b'); C(.12, 0, .05, Math.floor(t * 2) % 2 ? '#5fe08d' : '#2c9b66'); x.restore(); }

  // ---------- Vehículos ----------
  function auto(a, b, ang, col) { x.save(); x.translate(a, b); x.rotate(ang); RR(-.68, -.26, 1.4, .62, .16, '#10202c40'); RR(-.72, -.3, 1.44, .6, .18, col); RR(-.42, -.25, .8, .5, .12, '#1f2c35'); RR(-.28, -.23, .46, .46, .08, tono(col, .18)); R(.62, -.24, .08, .12, '#fff7d0'); R(.62, .12, .08, .12, '#fff7d0'); R(-.71, -.24, .06, .12, '#c0392b'); R(-.71, .12, .06, .12, '#c0392b'); x.restore(); }
  function autobus(a, b, ang, col) { x.save(); x.translate(a, b); x.rotate(ang); RR(-1.4, -.36, 2.9, .84, .12, '#10202c40'); RR(-1.45, -.4, 2.9, .8, .12, col); RR(1.12, -.35, .26, .7, .06, '#1f2c35'); for (let i = 0; i < 2; i++) RR(-.9 + i * 1, -.2, .6, .4, .06, tono(col, .3)); x.restore(); }
  function vehiculo(tipo, a, b, ang, vacio) {
    x.save(); x.translate(a, b); x.rotate(ang); const cab = (X, col) => { RR(X, -.32, .5, .64, .08, col); RR(X + .24, -.27, .16, .54, .04, '#1f2c35'); };
    if (tipo === 'cisterna') { RR(-.95, -.28, 2, .72, .1, '#10202c40'); RR(-1, -.34, 1.4, .68, .3, '#e9eded'); R(-.95, -.05, 1.3, .1, '#d9473a'); cab(.45, '#d9473a'); }
    else if (tipo === 'equipaje') { for (let j = 0; j < 3; j++) { const X = -.3 - j * .85; RR(X - .7, -.25, .72, .62, .05, '#10202c40'); RR(X - .72, -.3, .72, .6, .05, '#8b979e'); if (!vacio) for (let i = 0; i < 4; i++) R(X - .66 + (i % 2) * .32, -.24 + Math.floor(i / 2) * .26, .26, .2, COCHES[(i + j * 2) % 6]); linea('#26323a', .05, [X, 0], [X + .14, 0]); } RR(-.15, -.28, .85, .56, .1, '#e6a823'); RR(.05, -.2, .3, .4, .05, '#26323a'); }
    else if (tipo === 'catering') { RR(-.95, -.3, 2, .76, .06, '#10202c40'); RR(-1, -.38, 1.35, .76, .05, '#f4f6f6'); R(-1, -.38, 1.35, .14, '#2f7f6f'); cab(.4, '#2f7f6f'); }
    else if (tipo === 'escalera') { RR(-.9, -.3, 1.8, .6, .05, '#dfe4e5'); for (let i = 0; i < 9; i++) linea('#8b979e', .05, [-.8 + i * .17, -.26], [-.8 + i * .17, .26]); linea('#e6a823', .07, [-.9, -.3], [.9, -.3]); linea('#e6a823', .07, [-.9, .3], [.9, .3]); }
    else { RR(-.42, -.22, .95, .6, .1, '#10202c40'); RR(-.47, -.28, .95, .56, .1, '#e6a823'); RR(-.15, -.2, .32, .4, .05, '#26323a'); }
    x.restore();
  }

  // ---------- Aviones ----------
  const LARGO = { ATR: 5, E190: 5.7, A220: 7, A320: 7.3, B738: 7.4, A321: 7.8, A339: 9.3, B789: 9.1 }, LOGO = ['#1f6fa3', '#2f8f7b', '#c25a1c', '#6a4c93', '#0f8a9d', '#b23a48'];
  const trazo = f => { const p = new Path2D(); f(p); return p; }, poli = (p, ...q) => { q.forEach((z, i) => i ? p.lineTo(...z) : p.moveTo(...z)); p.closePath(); };
  const FUS = trazo(p => { p.moveTo(5, 0); p.bezierCurveTo(4.85, .42, 4.2, .6, 3.5, .62); p.lineTo(-2.4, .62); p.bezierCurveTo(-3.6, .6, -4.5, .3, -5, .1); p.lineTo(-5, -.1); p.bezierCurveTo(-4.5, -.3, -3.6, -.6, -2.4, -.62); p.lineTo(3.5, -.62); p.bezierCurveTo(4.2, -.6, 4.85, -.42, 5, 0); p.closePath(); });
  const ALA = trazo(p => { for (const s of [1, -1]) poli(p, [1.75, s * .4], [1.2, s * .75], [-1.05, s * 4.7], [-1.62, s * 4.75], [-.98, s * 1.9], [-1.25, s * .4]); }), ALAR = trazo(p => { for (const s of [1, -1]) poli(p, [.8, 0], [.8, s * 1.9], [.5, s * 4.9], [-.1, s * 4.95], [-.45, s * 1.9], [-.5, 0]); });
  const COLA = trazo(p => { for (const s of [1, -1]) poli(p, [-3.55, s * .2], [-4.55, s * 1.75], [-5, s * 1.78], [-4.75, s * .15]); }), COLAR = trazo(p => { for (const s of [1, -1]) poli(p, [-4.15, 0], [-4.4, s * 1.55], [-4.95, s * 1.55], [-4.95, 0]); });
  function avion(px, py, ang, modelo, lib, k = 1, o = {}) {
    const L = LARGO[modelo] * k, e = L / 10, atr = modelo === 'ATR', ala = atr ? ALAR : ALA, cola = atr ? COLAR : COLA, d = .22 + (k - 1) * 3.4;
    x.save(); x.translate(px + d, py + d * 1.25); x.rotate(ang); x.scale(e, e); x.fillStyle = k > 1.05 ? '#10202c30' : '#10202c4d'; x.fill(FUS); x.fill(ala); x.fill(cola); x.restore();
    x.save(); x.translate(px, py); x.rotate(ang); x.scale(e, e); x.lineWidth = .06; x.strokeStyle = '#6f7f88';
    const motores = () => { for (const s of [1, -1]) if (atr) { RR(-.75, s * 1.55 - .27, 2.3, .54, .24, '#dfe5e7'); x.stroke(); RR(1.35, s * 1.55 - .14, .3, .28, .12, '#59656d'); if (o.gira) { C(1.6, s * 1.55, .06, '#26323a'); x.fillStyle = '#26323a33'; x.beginPath(); x.ellipse(1.6, s * 1.55, .1, .82, 0, 0, 7); x.fill(); } else for (let i = -1; i <= 1; i += 2) RR(1.55, s * 1.55 + (i > 0 ? .06 : -.76), .1, .7, .05, '#26323a'); } else { RR(.35, s * 1.62 - .34, 1.6, .68, .22, tono(lib.dos || lib.color, .1)); x.stroke(); RR(1.76, s * 1.62 - .3, .2, .6, .1, '#e9edee'); RR(.12, s * 1.62 - .2, .3, .4, .1, '#6d7a82'); } };
    const alas = () => { const z = x.createLinearGradient(1.5, 0, -1.6, 0); z.addColorStop(0, '#eef1f2'); z.addColorStop(1, '#bcc7cc'); x.fillStyle = z; x.fill(ala); x.stroke(ala); x.strokeStyle = '#8b9aa388'; for (const s of [1, -1]) if (atr) linea('#8b9aa3', .05, [-.18, s * .8], [.05, s * 4.6]); else { linea('#8b9aa3', .05, [-.72, s * .75], [-.55, s * 1.9], [-1.2, s * 4.4]); linea(lib.dos || lib.color, .16, [-1.0, s * 4.66], [-1.66, s * 4.74]); } x.strokeStyle = '#6f7f88'; x.lineWidth = .06; };
    if (!atr) { motores(); alas(); } x.fillStyle = '#dfe5e7'; if (!atr) { x.fill(cola); x.stroke(cola); }
    const g = x.createLinearGradient(0, -.65, 0, .65); g.addColorStop(0, '#c9d2d6'); g.addColorStop(.3, '#ffffff'); g.addColorStop(.6, '#fbfcfc'); g.addColorStop(1, '#b4bfc4'); x.fillStyle = g; x.fill(FUS);
    x.save(); x.clip(FUS); if (lib.dis === 'entero') { R(-5.2, -.7, 10.4, 1.4, lib.color); R(-5.2, -.7, 10.4, .3, '#ffffff30'); R(-5.2, .34, 10.4, .4, '#00000030'); } else if (lib.dis === 'banda') { R(-5.2, -.36, 9.3, .13, lib.color); R(-5.2, .24, 9.3, .13, lib.dos); } else if (lib.dis === 'vientre') { R(-5.2, -.7, 9.6, .24, lib.color); R(-5.2, .46, 9.6, .24, lib.color); } x.fillStyle = lib.color; x.beginPath(); x.moveTo(-2.3, -.7); x.quadraticCurveTo(-3.1, 0, -2.3, .7); x.lineTo(-5.2, .7); x.lineTo(-5.2, -.7); x.fill(); R(-5.2, -.7, 3, .34, '#0000001c'); R(-5.2, .36, 3, .34, '#00000026'); x.restore(); x.stroke(FUS);
    if (atr) { alas(); motores(); x.fillStyle = '#dfe5e7'; x.fill(cola); x.stroke(cola); }
    x.fillStyle = tono(lib.color, -.25); x.beginPath(); x.moveTo(-2.9, 0); x.lineTo(-3.4, .09); x.lineTo(-5.05, .1); x.lineTo(-5.05, -.1); x.lineTo(-3.4, -.09); x.fill();
    x.fillStyle = '#1f2c35'; x.beginPath(); x.moveTo(4.62, .27); x.lineTo(4.18, .42); x.quadraticCurveTo(4.32, 0, 4.18, -.42); x.lineTo(4.62, -.27); x.quadraticCurveTo(4.74, 0, 4.62, .27); x.fill(); if (v.z * e > 7 && lib.nombre) pintado(lib.nombre.toUpperCase().slice(0, 12), atr ? 2.45 : 2.6, .02, .5, lib.dis === 'entero' ? (claro(lib.color) ? '#1c2c38' : '#ffffff') : claro(lib.color) ? '#1c2c38' : tono(lib.color, -.15), Math.abs(ang) > 1.6 && Math.abs(ang) < 4.6 ? Math.PI : 0); x.restore();
    if (o.luces) { const co = Math.cos(ang), se = Math.sin(ang), p = (a, b) => [px + (a * co - b * se) * e, py + (a * se + b * co) * e], T1 = performance.now() / 1000; luces.push([...p(-1.1, 4.7), .35, '40,255,120'], [...p(-1.1, -4.7), .35, '255,60,50']); if (T1 % 1.2 < .18) luces.push([px, py, .9, '255,80,60']); if (o.faro) luces.push([...p(8.5, 0), 3.4, '255,244,210'], [...p(5.4, 0), 1.4, '255,250,230']); }
  }
  const claro = h => (parseInt(h.slice(1, 3), 16) * .3 + parseInt(h.slice(3, 5), 16) * .59 + parseInt(h.slice(5, 7), 16) * .11) > 158;
  const camTaxi = new Map();
  function taxi(id) {
    let L = camTaxi.get(id); if (L) return L; const p = dd.puestos.find(q => q.id === id); if (!p) return null; L = [[p.cx, p.cy], [p.bloque[0] + 1, p.bloque[1] + 1]]; let [a, b] = p.bloque, n = dd.dist.get(a + ',' + b);
    while (n > 0) { const z = [[0, -2], [-2, 0], [2, 0], [0, 2]].find(([i, j]) => dd.dist.get((a + i) + ',' + (b + j)) === n - 1); if (!z) break; a += z[0]; b += z[1]; n--; L.push([a + 1, b + 1]); } L.push([a + 1, 6]); L = curva(L); camTaxi.set(id, L); return L;
  }
  // Redondea las esquinas del recorrido para que los giros sean suaves
  function curva(L) { const M = [L[0]]; for (let i = 1; i < L.length - 1; i++) { const a = L[i - 1], b = L[i], d = L[i + 1], f = (p, q) => { const n = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, k = Math.min(1, n / 2) / n; return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; }, p = f(b, a), q = f(b, d); for (let j = 0; j <= 4; j++) { const t = j / 4; M.push([(1 - t) ** 2 * p[0] + 2 * t * (1 - t) * b[0] + t * t * q[0], (1 - t) ** 2 * p[1] + 2 * t * (1 - t) * b[1] + t * t * q[1]]); } } M.push(L[L.length - 1]); return M; }
  function sobre(L, k) { let tot = 0; const d = []; for (let i = 1; i < L.length; i++) { const q = Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]); d.push(q); tot += q; } let r = cl(k, 0, 1) * tot; for (let i = 0; i < d.length; i++) { if ((r <= d[i] && d[i] > 0) || i === d.length - 1) { const f = d[i] ? Math.min(1, r / d[i]) : 0; return [L[i][0] + (L[i + 1][0] - L[i][0]) * f, L[i][1] + (L[i + 1][1] - L[i][1]) * f, Math.atan2(L[i + 1][1] - L[i][1], L[i + 1][0] - L[i][0])]; } r -= d[i]; } return [...L[0], 0]; }
  function librea(o, propio) { if (propio) { const K = S.cia.marca; return { color: K.a, dos: K.b, dis: K.dis, nombre: S.nombre }; } const R0 = o.rival && Motor.RIVALES[o.rival], c0 = S.apt.contratos.find(q => q.id === o.c), n = o.aer || (c0 && c0.aer) || ''; return { color: R0 ? R0.color : LOGO[[...n].reduce((k, z) => k + z.charCodeAt(0), 0) % 6], nombre: n }; }
  function vuelo(o, t, propio, noche) {
    const f = propio ? o.vuelo : o, mod = o.modelo, lib = librea(o, propio), dib = (p, k, faro) => { if (vis(p[0], p[1], 10)) avion(p[0], p[1], p[2], mod, lib, k, { gira: 1, luces: noche > .15, faro }); };
    if (o.puesto && (!f || f.fase === 'puesto')) {
      const p = dd.puestos.find(q => q.id === o.puesto); if (!p) return; const g = p.puerta && dd.ids.get(p.puerta), sur = !g || g.y > p.cy, m = dd.ids.get(p.id), s = sur ? 1 : -1, L = LARGO[mod], ang = s * Math.PI / 2, sirve = o.serv && o.serv.t1 && t < o.serv.t1; if (!vis(p.cx, p.cy, 10)) return;
      if (g && p.modo !== 'pasarela' && (sirve || !o.serv || o.libre > t - 40)) vehiculo('escalera', p.cx + .95 + L * .02, p.cy + s * L * .3, 0);
      avion(p.cx, p.cy, ang, mod, lib, 1, { luces: noche > .15 && !sirve }); for (const [a, b] of [[-L * .5, -.3], [L * .5, -.3], [0, L * .56]]) { C(p.cx + a, p.cy + s * b, .12, '#e8641b'); C(p.cx + a, p.cy + s * b, .05, '#fff'); }
      if (p.modo === 'pasarela' && g) { const a = [g.x + 1, g.y + (sur ? .1 : .9)], b = [p.cx + L * .075 + .15, p.cy + s * L * .3]; linea('#10202c40', 1, [a[0] + .2, a[1] + .25], [b[0] + .2, b[1] + .25]); linea('#5f7380', .92, a, b); linea('#dfe6e8', .74, a, b); x.setLineDash([.5, .16]); linea('#8fc9de', .3, a, b); x.setLineDash([]); C(b[0], b[1], .58, '#5f7380'); C(b[0], b[1], .47, '#eef2f3'); }
      if (sirve) servicio(o, p, t, L, s); if (o.parado > S.t) { empleado(p.cx + L * .2, p.cy + s * .9, 2.4, '#e6a823', 3); empleado(p.cx - L * .2, p.cy + s * .9, .6, '#e6a823', 2); } return;
    }
    if (!f) return; const dur = Math.max(.1, f.t1 - f.t0), k = (t - f.t0) / dur;
    if (f.fase === 'rodOut') { const L = taxi(f.de || o.de); if (L) { const M = L.slice(0, -1), e = L[L.length - 1]; M.push([e[0], 8.6]); let tot = 0; for (let i = 1; i < M.length; i++) tot += Math.hypot(M[i][0] - M[i - 1][0], M[i][1] - M[i - 1][1]); const p0 = dd.puestos.find(q => q.id === (f.de || o.de)), kb = p0 ? Math.min(.45, Math.hypot(p0.bloque[0] + 1 - p0.cx, p0.bloque[1] + 1 - p0.cy) / tot) : 0, g = sobre(M, k); // sale marcha atrás, empujado por un tractor, y luego gira
      const giro = k < kb ? Math.PI : k < kb + .14 ? Math.PI * (1 - (k - kb) / .14) : 0, an2 = g[2] + giro; if (k < kb) { const l = LARGO[mod] * .5 + .5; vehiculo('tractor', g[0] + Math.cos(an2) * l, g[1] + Math.sin(an2) * l, an2 + Math.PI); } dib([g[0], g[1], an2], 1, k >= kb); } }
    else if (f.fase === 'rodIn') { const L = taxi(o.puesto); if (L) { const e = L[L.length - 1], q = Math.min(.8, .45 * dur) / dur; if (k < q) { const z = k / q; dib([-14 + (e[0] + 14) * (1 - (1 - z) ** 2), S.apt.p2 ? 6 - P2 : 6, 0], 1 + .5 * Math.max(0, 1 - z * 2.4), true); } else dib(sobre((S.apt.p2 ? L.concat([[e[0], 6 - P2]]) : L).slice().reverse(), (k - q) / (1 - q)), 1, true); } }
    else if (f.fase === 'ida' || f.fase === 'despega') { const z = (t - f.t0) / 1.3, L = taxi(f.de || o.de); if (z < 1 && L) { const e = L[L.length - 1][0]; dib([e + (104 - e) * z * z, 6 - Math.max(0, z - .6) * 4, 0], 1 + Math.max(0, z - .55) * 1.4, true); } }
  }
  // Cisterna, equipajes y catering salen de su base, trabajan junto al avión y vuelven
  let moviles = []; // posiciones de los camiones en marcha, para las pruebas
  function servicio(o, p, t, L, s) {
    const k = (t - o.serv.t0) / (o.serv.t1 - o.serv.t0); if (k < 0 || k > 1) return; const n = k < .16 ? k / .16 : k > .84 ? (1 - k) / .16 : 1, via = P.viasServicio(S.apt, p);
    [['combustible', -L * .36, .1, 'cisterna'], ['rampa', L * .2, -L * .17, 'equipaje'], ['rampa', -L * .2, L * .22, 'catering']].forEach(([q, a, b, tipo], i) => { const m = dd.L(q)[0]; if (!m || tipo === 'equipaje' && S.apt.mal) return; const z = P.medidas(m), X = p.cx + a, Y = p.cy + s * b, V = via[q], r = V && V.r; if (!r && n < 1) return; const e = r && esquinas(r), fin = e && e[e.length - 1], C0 = r ? e.concat([[fin[0], cl(fin[1], p.y + .5, p.y + p.h - .5)], [X, Y]]) : [[X, Y - .01], [X, Y]], g = sobre(curva(C0), cl(n - i * .02, 0, 1)), vuelve = n < 1 && k > .5, an = vuelve ? g[2] + Math.PI : g[2], fuera = n < 1 ? .2 : 0; if (r && (n < 1 || piso < 0) && !seVe(r, g)) return; if (n < 1) moviles.push([g[0], g[1]]); vehiculo(tipo, g[0] - Math.sin(an) * fuera, g[1] + Math.cos(an) * fuera, an); });
    if (n === 1) { empleado(p.cx + L * .16 + .5, p.cy - s * L * .05, 2.6, '#d9d02f', 1); empleado(p.cx - L * .3, p.cy + s * .9, .4, '#d9d02f', 3); linea('#26323a', .06, [p.cx - L * .36, p.cy + s * .1], [p.cx - L * .22, p.cy - s * .15]); }
  }

  // ---------- Viajeros ----------
  function camino(p) { let r = rutas.get(p.id); if (!r || r.k !== p.t0 + '/' + p.o) { r = { k: p.t0 + '/' + p.o, L: P.camino(S.apt, p.o, p.m, p.x, p.y, p.n,p.asc) }; r.L = peldanos(r.L); rutas.set(p.id, r); } return r.L; }
  // El motor deja a quien cambia de planta en el centro de la escalera. Aquí la recorre de punta a punta por el lado que toca, y en el ascensor entra en la cabina. El cuarto dato dice en qué va
  function peldanos(L) {
    if (!L.some((q, i) => i && (q[2] || 0) !== (L[i - 1][2] || 0))) return L; const C1 = new Map(); for (const k of ['escalera', 'ascensor']) for (const m of dd.L(k)) { const q = P.medidas(m); C1.set((m.x + q.w / 2 - .5) + ',' + (m.y + q.h / 2 - .5), m); }
    const R1 = L.map(q => q.slice());
    for (let i = 1; i < L.length; i++) {
      if (L[i][2] === 99) { let f = i; while (f < L.length && L[f][2] === 99) f++; const a = L[i - 1], b = L[f] || a, n = f - i + 1; for (let h = i; h < f; h++) R1[h] = [a[0] + (b[0] - a[0]) * (h - i + 1) / n, a[1] + (b[1] - a[1]) * (h - i + 1) / n, 99, 'acceso']; i = f; continue; }
      const m = C1.get(L[i][0] + ',' + L[i][1]); if (!m) continue; let f = i; while (f < L.length && L[f][0] === L[i][0] && L[f][1] === L[i][1]) f++; const e = L[i - 1], fin = L[f - 1][2] || 0, sube = fin > (L[i][2] || 0), W = P.medidas(m).w, tipo = m.tipo + (sube ? '+' : '-'); let c = i; while (c < f && (L[c][2] || 0) === (L[i][2] || 0)) c++;
      for (let h = i; h < f; h++) {
        if (m.tipo === 'ascensor') { R1[h][3] = tipo; continue; }
        const largo = m.r ? W : P.medidas(m).h, cerca = m.r ? e[0] + .5 - m.x < largo / 2 : e[1] + .5 - m.y < largo / 2, va = h < c, n = va ? c - i : f - c, k = va ? (h - i) / Math.max(1, n - 1) : 1 - (h - c + 1) / (n + 1) * .9, y = cerca ? .35 + k * (largo - .7) : largo - .35 - k * (largo - .7), lx = (va === cerca) !== !!m.r ? 1.46 : .54;
        // Con la escalera girada, su lado corto va de derecha a izquierda del plano
        R1[h] = m.r ? [m.x + W - (largo - y) - .5, m.y + lx - .5, L[h][2], tipo] : [m.x + lx - .5, m.y + y - .5, L[h][2], tipo];
      } i = f - 1;
    } return R1;
  }
  // Dónde está ahora la persona elegida, aunque sea en otra planta o bajo tierra
  let foco = null;
  // Dónde se para en la zona duty free: uno de los estantes más cercanos a su camino
  function parada(p, L) { const r = rutas.get(p.id); if (!r || r.s !== undefined) return r && r.s; const C1 = []; P.sitiosDuty(S.apt).forEach(s => { let b = 1e9, k = 0; L.forEach((c, i) => { const d = (c[2] || 0) === s[3] ? Math.hypot(c[0] + .5 - s[0], c[1] + .5 - s[1]) : 1e9; if (d < b) { b = d; k = i; } }); if (b < 6) C1.push({ s, k, b }); }); C1.sort((a, b) => a.b - b.b); return r.s = C1.length ? C1[Math.floor(rnd(p.id, 17) * Math.min(14, C1.length))] : null; }
  function corro(id, modo) { const k = id * 4 + modo; let L = sitios.get(k); if (L) return L; const f = P.campo(S.apt, id, modo); L = []; const q = P.frente(S.apt, id, modo) || [0, 0]; const g0 = P.capa(q[2]) * P.GN; for (let i = g0; i < g0 + P.GN; i++) if (f[i] >= 0 && f[i] < 16 && !dd.cinta.has(i)) { const [a, b] = P.xy(i); L.push([a, b, f[i] + Math.hypot(a - q[0], b - q[1]) * .7]); } L.sort((a, b) => a[2] - b[2]); sitios.set(k, L); return L; }
  // Casillas libres alrededor de un objeto
  function bordes(m) { const k = 'b' + m.id; let L = sitios.get(k); if (!L) { const n = m.n || 0; L = P.borde(m).filter(([a, b]) => { const j = P.ix(a, b, n); return dd.suelo[j] === 1 && !dd.ocu[j] && !dd.cinta.has(j); }); sitios.set(k, L); } return L; }
  // Filas: alfombra, postes y cinta en zigzag. La abertura de cada tramo queda donde gira la cola
  function filas() {
    for (const q of dd.filas) {
      const f = q.r, k0 = q.f; if ((k0.n || 0) !== piso || !vis(f.x + f.w / 2, f.y + f.h / 2, Math.max(f.w, f.h))) continue; const col = k0.rapida || k0.tipo === 'puerta' && k0.prio ? '#b07a12' : { control: '#1f5f8b', pasaporte: '#2a7d4f', puerta: '#7c1246' }[k0.tipo] || '#a3195b', N = q.tum ? f.w : f.h, K = q.tum ? f.h : f.w, atras = q.atras;
      R(f.x + .04, f.y + .04, f.w - .08, f.h - .08, k0.rapida ? '#f3e3b8b0' : '#ffffff80');
      const P2 = (i, j0) => { const j = q.vuelta ? K - j0 : j0; return q.tum ? [f.x + (atras ? N - i : i), f.y + j] : [f.x + j, f.y + (atras ? N - i : i)]; }, cinta = (a, b) => { linea('#10202c2e', .11, [a[0] + .06, a[1] + .1], [b[0] + .06, b[1] + .1]); linea(col, .09, a, b); }, poste = p => { C(p[0] + .05, p[1] + .08, .13, '#10202c38'); C(p[0], p[1], .12, '#3a4650'); C(p[0], p[1], .06, '#cfd8dc'); };
      const zf = q.celdas[q.celdas.length - 1], e = q.entra, deLado = !!(zf && e && (q.tum ? e[1] !== zf[1] : e[0] !== zf[0])), cola = N % 2 ? K : 0;
      for (let i = 0; i <= N; i++) { let a = 0, b = K; if (!i) a = Math.min(1, K); else if (i % 2) b = K - 1; else a = 1; if (i === N && deLado) { a = 0; b = K; } if (b > a) cinta(P2(i, a), P2(i, b)); for (let j = a; j < b; j += 2) poste(P2(i, j)); poste(P2(i, b)); }
      for (const j of [0, K]) cinta(P2(0, j), P2(deLado && j === cola ? N - 1 : N, j)); for (let i = 0; i <= N; i += 2) { poste(P2(i, 0)); poste(P2(i, K)); }
    }
  }
  // Recorrido completo de la cola: las casillas de la fila, su entrada y, detrás, una línea para quien no cabe
  function linea1(q) {
    const k = 'f' + q.f.id; let L = sitios.get(k); if (L) return L; const g = q.f.n || 0, z = q.celdas[q.celdas.length - 1], e = q.entra; L = q.celdas.map(c1 => [c1[0], c1[1]]); L.orden = L.length; sitios.set(k, L); if (!z || !e) return L; if (e[0] !== z[0] || e[1] !== z[1]) L.push(e); L.orden = L.length;
    const no = new Set(); for (const t1 of ['entrada', 'salida', 'paso', 'escalera', 'ascensor', 'facturacion', 'quiosco', 'control', 'pasaporte', 'puerta']) for (const m of dd.L(t1)) if ((m.n || 0) === g || P.TIPOS[t1].sube) for (const [a, b] of P.borde(m)) no.add(a + ',' + b);
    for (const w of dd.filas) { if (w === q) break; if ((w.f.n || 0) === g) { const O = linea1(w); for (const c1 of O.slice(w.celdas.length, O.orden)) no.add(c1[0] + ',' + c1[1]); } }
    const Z = P.zonaFila(q.f.tipo), libre = (a, b) => { if (!P.hay(a, b)) return false; const j = P.ix(a, b, g); return dd.suelo[j] === Z && !dd.ocu[j] && !dd.cinta.has(j); }, usada = new Set([e + '']), DIR = [[0, 1], [1, 0], [-1, 0], [0, -1]], sirve = (a, b, x0, y0) => libre(a, b) && !no.has(a + ',' + b) && !usada.has(a + ',' + b) && !DIR.some(([i, j]) => (a + i !== x0 || b + j !== y0) && usada.has((a + i) + ',' + (b + j)));
    const largo = (a, b, [i, j]) => { let n = 0; while (n < 12 && sirve(a + i * (n + 1), b + j * (n + 1), a + i * n, b + j * n)) n++; return n; }; let [a, b] = e, d = null;
    for (let n = 0; n < 40; n++) { if (!d || !largo(a, b, d)) { d = DIR.map(w => [largo(a, b, w), w]).sort((x1, x2) => x2[0] - x1[0])[0]; if (!d[0]) break; d = d[1]; } a += d[0]; b += d[1]; usada.add(a + ',' + b); L.push([a, b]); }
    // Si ni así caben, repartidos por el suelo libre más cercano al final
    L.orden = L.length; const V1 = new Set([a + ',' + b]), Q = [[a, b]]; for (let h = 0; h < Q.length && Q.length < 260; h++) for (const [i, j] of DIR) { const c1 = [Q[h][0] + i, Q[h][1] + j], k1 = c1 + ''; if (V1.has(k1) || !libre(c1[0], c1[1])) continue; V1.add(k1); Q.push(c1); if (!no.has(k1) && !usada.has(k1)) L.push(c1); } return L;
  }
  // Punto de la cola a s casillas de su principio
  function enZigzag(q, s) { const C1 = linea1(q); if (s > C1.orden && C1.length > C1.orden) { const n = Math.floor((s - C1.orden) * 2), m = C1.length - C1.orden, c1 = C1[C1.orden + Math.floor(n / 2) % m], v1 = Math.min(3, Math.floor(n / 2 / m)) * .22; return [c1[0] + (n % 2 ? .75 : .25) - v1 / 2, c1[1] + (n % 2 ? .3 : .7) + (n % 2 ? v1 : -v1)]; } const u = cl(s - .5, 0, C1.orden - 1), i = Math.floor(u), a = C1[i], b = C1[Math.min(C1.orden - 1, i + 1)]; return [a[0] + .5 + (b[0] - a[0]) * (u - i), a[1] + .5 + (b[1] - a[1]) * (u - i)]; }

  // Dónde está dibujada cada persona. Nadie salta: camina hasta su sitio por casillas libres, sin cruzar cintas ni muebles
  let lado0 = new Map(); const pos = new Map(), plaza = new Map(); let tFila = 0, pisoPos = 0;
  function guia(X, Y) {
    const j0 = P.ix(X, Y, piso), k = 'g' + j0; let c = sitios.get(k); if (c) return c; c = new Int16Array(P.GN).fill(-1); const zona = dd.suelo[j0], base = P.capa(piso) * P.GN, Q = [[X, Y]]; c[j0 - base] = 0;
    for (let h = 0; h < Q.length; h++) { const [a, b] = Q[h], n = c[P.ix(a, b, piso) - base]; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (!P.hay(a + i, b + j)) continue; const w = P.ix(a + i, b + j, piso); if (c[w - base] >= 0 || dd.suelo[w] !== zona || dd.intl.has(w) !== dd.intl.has(j0) || dd.ocu[w] && !dd.pisa.has(w) || dd.cinta.has(w)) continue; c[w - base] = n + 1; Q.push([a + i, b + j]); } } sitios.set(k, c); return c;
  }
  function recto(o, X, Y) { const l = Math.hypot(X - o.x, Y - o.y); if (l <= o.r) { o.x = X; o.y = Y; o.r -= l; return true; } o.x += (X - o.x) * o.r / l; o.y += (Y - o.y) * o.r / l; o.r = 0; return false; }
  function ve(o, X, Y) {
    const tx = Math.floor(X), ty = Math.floor(Y); if (!P.hay(tx, ty)) return recto(o, X, Y); const c = guia(tx, ty), base = P.capa(piso) * P.GN;
    for (let i = 0; i < 200 && o.r > 0; i++) {
      const a = Math.floor(o.x), b = Math.floor(o.y), n = P.hay(a, b) ? c[P.ix(a, b, piso) - base] : -1; if (n < 0 || n < 2) return recto(o, X, Y); let s = null; for (const [i1, j1] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (P.hay(a + i1, b + j1) && c[P.ix(a + i1, b + j1, piso) - base] === n - 1) { s = [a + i1 + .5, b + j1 + .5]; break; } if (!s) return recto(o, X, Y);
      if (!recto(o, s[0], s[1])) return false;
    } return Math.hypot(X - o.x, Y - o.y) < .01;
  }
  function ficha(p, X, Y, t, dt, f) { let o = pos.get(p.id); if (!o || t - o.t > Math.max(4, dt * 1.5) || t < o.t) { o = { x: X, y: Y, a: 0, s: null, f: 0, nueva: 1 }; pos.set(p.id, o); } else o.nueva = 0; o.r = Math.max(0, dt) * P.FILA.ritmo * f; o.x0 = o.x; o.y0 = o.y; o.t = t; return o; }
  const gira = (o, a) => { const mx = o.x - o.x0, my = o.y - o.y0, mov = Math.hypot(mx, my) > .002; if (mov) o.a = Math.atan2(my, mx); else if (a != null) o.a = a; return [o.x, o.y, o.a, mov]; };
  const camina = (p, X, Y, a, t, dt) => { const o = ficha(p, X, Y, t, dt, 1.7); o.f = 0; ve(o, X, Y); return gira(o, a); };
  // En una fila: entra por la abertura, recorre el zigzag y sale por el principio hacia el mostrador
  function anda(p, q, i, t, dt) {
    const fin = q.celdas.length, srv = p.e === 'srv', meta = srv ? .5 : Math.max(.5, (i + .5) / P.FILA.porCasilla), puerta = fin + (linea1(q).length > fin ? .5 : 0), [lx, ly] = srv && lado0.get(p.id) || [0, 0], X = p.x + .5 + lx, Y = p.y + .5 + ly; if (!fin) return camina(p, X, Y, null, t, dt);
    const z0 = srv ? [X, Y] : enZigzag(q, meta), o = ficha(p, z0[0], z0[1], t, dt, srv ? 2 : 1.3); if (o.nueva) { o.f = q.f.id; o.s = srv ? -2 : meta; } else if (o.f !== q.f.id) { o.f = q.f.id; o.s = srv ? -2 : null; }
    const orden = linea1(q).orden; if (!srv && meta > orden || o.s > orden) o.s = null;
    if (o.s == null) { const s = Math.max(puerta, meta), z = enZigzag(q, s); if (ve(o, z[0], z[1])) o.s = s; else if (srv) o.s = null; }
    if (o.s != null && o.s > 0) { const l = meta - o.s, k = cl(l, -o.r, o.r); o.s += k; o.r -= Math.abs(k); [o.x, o.y] = enZigzag(q, o.s); if (srv && o.s <= .5) o.s = -1; }
    if (srv && o.s === -1) { const c0 = q.celdas[0], s = q.atras ? 1 : -1, z = q.tum ? [c0[0] + s, c0[1]] : [c0[0], c0[1] + s], j = P.hay(z[0], z[1]) ? P.ix(z[0], z[1], q.f.n || 0) : -1; if (j < 0 || !dd.suelo[j] || dd.ocu[j] || recto(o, z[0] + .5, z[1] + .5)) o.s = -2; }
    if (srv && o.s === -2) ve(o, X, Y); let a = null; if (!srv && o.s != null) { const z = enZigzag(q, Math.max(.5, meta - .6)); if (Math.hypot(z[0] - o.x, z[1] - o.y) > .05) a = Math.atan2(z[1] - o.y, z[0] - o.x); } return gira(o, a);
  }
  // Personas y minutos encima de cada cola, para verlas de un vistazo
  function marcaColas(L) { for (const q of L) { const s = q.f ? q.f : dd.ids.get(+q.id.slice(1)); if (!s || (s.n || 0) !== piso || (!q.f && !q.n)) continue; const m = q.f ? s : Object.assign({ x: s.x, y: s.y }, P.medidas(s)), gate = q.tipo === 'puerta', mal = !gate && (q.min == null || q.min > 10 || (q.cabe && q.n > q.cabe)), reg = gate ? q.n > q.cabe : q.min > 5; texto(`${q.n} · ${q.min == null ? 'cerrado' : Math.round(q.min) + ' min'}`, m.x + m.w / 2, m.y + m.h + .4, mal ? '#b02a1c' : reg ? '#7a4d05' : '#1d6b42', 13, '#fff'); } }
  const multitud=Personas.crear();
  let bocadillos=[];
  function globos(){
    const centros=[];
    for(const [sel,z,icon] of bocadillos.sort((a,b)=>b[0]-a[0])){
      const [a,b]=aPant(z.x,z.y),y=b-Math.max(23,v.z*.76)-7;
      if(centros.length>=8||centros.some(q=>Math.abs(a-q[0])<39&&Math.abs(y-q[1])<34))continue;
      centros.push([a,y]);
      x.save();x.setTransform(dpr,0,0,dpr,0,0);x.fillStyle=sel?'#fff5cd':'#fff';x.strokeStyle=sel?'#ac2554':'#32536a';
      x.lineWidth=1.5;x.beginPath();x.roundRect(a-15,y-13,30,26,10);x.fill();x.stroke();
      x.beginPath();x.moveTo(a-4,y+12);x.lineTo(a,y+17);x.lineTo(a+4,y+12);x.fill();x.stroke();
      x.fillStyle='#15364b';x.font=icon==='WC'?'bold 11px sans-serif':'bold 16px system-ui';x.textAlign='center';x.textBaseline='middle';x.fillText(icon,a,y+1);x.restore();
    }
  }
  function gente(A,t,opciones){
    multitud.abrir(A,piso,t);bocadillos=[];
    const salidas=new Map(A.vuelos.map(q=>[q.id,q]));
    const frio=[10,11,0,1,2].includes(Motor.fecha(S.t).getUTCMonth());
    const libre=(a,b)=>{const j=P.ix(Math.floor(a),Math.floor(b),piso);return dd.suelo[j]&&!dd.ocu[j]&&!dd.cinta.has(j)};

    const G = A.gente, col = new Map(), as = [], enF = new Map(), dt = cl(t - tFila, 0, 30), llenas = new Map(), sillas = new Set(); if (t < tFila || piso !== pisoPos) pos.clear(); tFila = t; pisoPos = piso; for (const m of dd.L('asientos').concat(dd.L('mesas'))) { if ((m.n || 0) !== piso) continue; let i = 0; for (const [a, b] of P.celdas(m)) as.push([a + .5, b + .52, 0, m.r ? Math.PI : Math.PI / 2, i++]); } const tam = v.z > 13 ? .95 : 1.2, detalle = v.z > 9;
    const pinta = (p, a, b, ang, anda) => {
      const z=multitud.paso(p,a,b,ang,anda,libre,QUIETO.matches), vuelo=salidas.get(p.v);
      const m=dd.ids.get(p.o)?.tipo, elegido=p.id===opciones.id;
      if(!vis(z.x,z.y,2)&&!elegido)return;
      const r=Personas.aspecto(p,S.cia.marca.a,frio),pl=plaza.get(p.id);
      const act=Pasajeros.accion(p,vuelo,t,m,anda,pl?.k.startsWith('s'));
      const frac=cl((t-p.t0)/Math.max(.1,p.t1-p.t0),0,1)||0;
      const k=QUIETO.matches?0:t;
      const giro=act==='charla'?(p.i%2?Math.PI:0)+Math.sin(k*2+p.id)*.2:z.ang;
      if(!elegido&&opciones.gr&&p.gr===opciones.gr){
        C(z.x,z.y+.38,.095,'#fff');C(z.x,z.y+.38,.067,'#007366');
      }
      if(elegido){
        C(z.x,z.y,.59,'#ffcd5090');
        x.beginPath();x.arc(z.x,z.y,.59,0,Math.PI*2);x.lineWidth=Math.max(.032,2/v.z);
        x.strokeStyle='#ac2554';x.stroke();
      }
      const paso=anda?z.paso:0;
      if(p.c===2){x.globalAlpha=.42;C(z.x,z.y,.58,S.eco&&S.eco.hub?Mundiales.ALIANZAS[S.eco.hub.ali].color:'#1f5f8b');x.globalAlpha=1}
      Personas.dibujar(x,p,r,z.x,z.y,giro,tam,v.z,paso,act,k,z.maleta,frac);
      if(p.ayuda&&act==='anda'&&v.z>19)persona(z.x-.58*Math.sin(giro),z.y+.58*Math.cos(giro),giro,'#009b83',PIEL[0],PELO[2],paso,.87);
      if(opciones.burbujas&&v.z>13&&(elegido||p.e==='per'||p.h<40||(p.id*17+Math.floor(t/2))%13===0)){
        const icon=Pasajeros.opinion(p,vuelo,t,m)[0];
        if(icon!=='…'||elegido)bocadillos.push([elegido,z,icon]);
      }
    };
    for (const p of G) if ((p.e === 'col' || p.e === 'esp') && (p.n || 0) === piso) { const fl = (p.e === 'col' || P.enPuerta(salidas.get(p.v), t)) && dd.fila.get(p.o); if (fl) { if (p.e === 'esp') plaza.delete(p.id); const q = enF.get(fl); q ? q.push(p) : enF.set(fl, [p]); continue; } const k = p.o * 3 + (p.e === 'col' ? 1 : 2), q = col.get(k); q ? q.push(p) : col.set(k, [p]); }
    // En cada fila, por orden de llegada, y quien tiene prisa delante si así se ha pedido
    for (const [f, L] of enF) { const urge = p => { if (f.f.tipo === 'puerta') return f.f.prio && P.pagaPrio(p) ? 1 : 0; const w = f.f.prio && A.vuelos.find(z => z.id === p.v); return w && w.dep - S.t < P.FILA.urge ? 1 : 0; }; llenas.set(f, L.length); for (const p of L) p._u = urge(p); L.sort((a, b) => b._u - a._u || a.t0 - b.t0 || a.id - b.id); L.forEach((p, i) => { delete p._u; const z = anda(p, f, i, t, dt); pinta(p, z[0], z[1], z[2], z[3]); }); }
    if (pos.size > 900) for (const [k, o] of pos) if (t - o.t > 40) pos.delete(k);
    // Quienes pasan a la vez por un mismo mostrador o control se ponen uno al lado del otro
    const junto = new Map(), lado = new Map(); for (const p of G) if (p.e === 'srv' && p.o && (p.d === 'S' && p.f < 2 || dd.ids.get(p.o)?.tipo === 'pasaporte')) { const L = junto.get(p.o); L ? L.push(p) : junto.set(p.o, [p]); } for (const [id, L] of junto) { const m = dd.ids.get(id); if (!m || !/^(facturacion|quiosco|control|pasaporte)$/.test(m.tipo) || L.length < 2) continue; const q = P.medidas(m), al = Math.abs(L[0].x + .5 - m.x - q.w / 2) > q.w / 2; L.sort((a, b) => a.t1 - b.t1 || a.id - b.id).forEach((p, i) => { const k = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .42; lado.set(p.id, al ? [0, k] : [k, 0]); }); } lado0 = lado;
    const prisa = p => { const w = A.vuelos.find(z => z.id === p.v); return !w || w.abierto || w.dep - S.t < 25; };
    const filaDe = p => (p.d === 'S' || dd.ids.get(p.o)?.tipo === 'pasaporte') && !(p.m === 3 && dd.ids.get(p.o)?.tipo === 'pasaporte') && dd.fila.get(p.o);
    foco = null; { const p = opciones.id != null && G.find(q => q.id === opciones.id), g = p && dd.ids.get(p.o); if (p) foco = { id: p.id, piso: (p.e === 'bor' || p.e === 'baj') && g ? g.n || 0 : p.n || 0 }; }
    const buses = new Map(); // puestos satélite con gente de camino
    for (const p of G) {
      const j = p.gr?(p.i%2?.24:-.24):(rnd(p.id, 1) - .5) * .5, l = (rnd(p.id, 2) - .5) * .5;
      if (p.e === 'and') { const L = camino(p), fl = filaDe(p), nf = fl ? llenas.get(fl) || 0 : 0, pd = p.pa && parada(p, L); let k = cl((t - p.t0) / Math.max(.01, p.t1 - p.t0), 0, 1) * (L.length - 1);
        // Quien compra o curiosea se desvía al estante, se queda un rato y sigue
        if (pd) { const W = Math.max(.01, p.t1 - p.t0 - p.pa), u = t - p.t0, q = W * pd.k / Math.max(1, L.length - 1); if (u >= q && u < q + p.pa) { if (p.id === opciones.id) foco.piso = pd.s[3]; if (pd.s[3] === piso) pinta(p, ...camina(p, pd.s[0], pd.s[1], pd.s[2], t, dt)); continue; } k = cl((u < q ? u : u - p.pa) / W, 0, 1) * (L.length - 1); }
        // En el primer tramo se ve la llegada a pie desde la acera.
        if(!piso&&p.acceso&&p.huella?.[0]?.[1]===p.t0&&p.huella.length===2){
          const puerta=dd.ids.get(p.acceso);
          if(puerta){
            const u=cl((t-p.t0)/Math.max(.05,p.t1-p.t0),0,1);
            const parte=Math.min(.58,2.7/(L.length+2));
            if(u<parte){
              const h=u/parte, a=puerta.x+1+j+(1-h)*((p.gr||p.id)%5-2)*.75;
              const b=puerta.y+2.7+(p.i||0)*.13;
              pinta(p,a+(p.x+.5+j-a)*h,b+(p.y+.5+l-b)*h,-Math.PI/2,1);
              continue;
            }
            k=(u-parte)/(1-parte)*(L.length-1);
          }
        }
        // Si la cola sale de la fila, se pone al final en vez de ir hasta la entrada
        if (fl && nf >= fl.cabe && (fl.f.n || 0) === piso) { const z = enZigzag(fl, (nf + .5) / P.FILA.porCasilla); let b = 1e9, m = L.length - 1; for (let h = 0; h < L.length; h++) if ((L[h][2] || 0) === piso) { const d = Math.hypot(L[h][0] + .5 - z[0], L[h][1] + .5 - z[1]); if (d < b) { b = d; m = h; } } k = Math.min(k, m); }
        // Entrada y frenada suaves, manteniendo el mismo minuto de llegada.
        const fin=L.length-1, rampa=Math.min(1.2,fin/2);
        if(rampa>0){
          const suave=h=>h*h*(2-h);
          if(k<rampa)k=rampa*suave(k/rampa);
          else if(k>fin-rampa)k=fin-rampa*suave((fin-k)/rampa);
        }
        const i = Math.floor(k), A0 = L[i], B0 = L[Math.min(L.length - 1, i + 1)], en = A0[3] || B0[3];
        if (p.id === opciones.id) { foco.piso = A0[2] === 99 ? 0 : A0[2] || 0; if (en) foco.en = A0[3] || en; if (A0[2] === 99) { foco.x = A0[0] + (B0[0] - A0[0]) * (k - i) + .5; foco.y = A0[1] + (B0[1] - A0[1]) * (k - i) + .5; if (!piso) { C(foco.x, foco.y, .59, '#ffcd5090'); x.beginPath(); x.arc(foco.x, foco.y, .59, 0, Math.PI * 2); x.lineWidth = Math.max(.032, 2 / v.z); x.strokeStyle = '#ac2554'; x.stroke(); } } }
        if ((A0[2] || 0) !== piso) { pos.delete(p.id); continue; }
        // En la escalera se deja llevar; en el ascensor espera de pie
        if (en && en !== 'acceso') { const h = (A0[2] || 0) === (B0[2] || 0) ? k - i : 0, asc = /^asc/.test(en), e = q => q[3] ? asc ? [q[0] + .5 + j * 1.5, q[1] + .5 + l * 1.2] : [q[0] + .5, q[1] + .5] : [q[0] + .5 + j, q[1] + .5 + l], a = e(A0), b = e(B0), mov = Math.hypot(b[0] - a[0], b[1] - a[1]) > .01; pos.delete(p.id); pinta(p, a[0] + (b[0] - a[0]) * h, a[1] + (b[1] - a[1]) * h, mov ? Math.atan2(b[1] - a[1], b[0] - a[0]) : Math.PI / 2, A0[3] && B0[3] ? 0 : 1); continue; } const Z = L[Math.max(0, i - 1)], u = B0 === A0 ? [A0[0] - Z[0], A0[1] - Z[1]] : [B0[0] - A0[0], B0[1] - A0[1]]; const sig=L[Math.min(i+2,fin)],h=k-i;
        const flex=B0[2]===A0[2]&&sig[2]===B0[2]&&h>.6?.12*((h-.6)/.4)**2:0;
        const o = camina(p, A0[0]+(B0[0]-A0[0])*h+.5+j+flex*(sig[0]-B0[0]), A0[1]+(B0[1]-A0[1])*h+.5+l+flex*(sig[1]-B0[1]), Math.atan2(u[1], u[0]), t, dt); pinta(p, o[0], o[1], o[2], o[3]); }
      else if (p.e === 'srv') { const m = dd.ids.get(p.o); if (!m || (m.n || 0) !== piso) continue; const q = P.medidas(m), fl = filaDe(p); if (fl) { const z = anda(p, fl, 0, t, dt), quieto = !z[3] && Math.abs(z[0] - p.x - .5) + Math.abs(z[1] - p.y - .5) < 1.4; pinta(p, z[0], z[1], quieto ? Math.atan2(m.y + q.h / 2 - z[1], m.x + q.w / 2 - z[0]) : z[2], z[3]); } else if (m.tipo === 'facturacion' || m.tipo === 'quiosco' || m.tipo === 'control' || m.tipo === 'pasaporte') pinta(p, ...camina(p, p.x + .5 + (lado.get(p.id) || [0, 0])[0], p.y + .5 + (lado.get(p.id) || [0, 0])[1], Math.atan2(m.y + q.h / 2 - p.y - .5, m.x + q.w / 2 - p.x - .5), t, dt)); else if (m.tipo === 'paso') { const f = P.frente(A, m.id, 2), cx = m.x + q.w / 2, cy = m.y + q.h / 2; if (!f) continue; const al = q.w > q.h, s = al ? Math.sign(f[1] + .5 - cy) || -1 : Math.sign(f[0] + .5 - cx) || -1, i = Math.max(0, Math.floor((p.t1 - t) * P.PASOS[m.auto ? 1 : 0])), c = (p.id % 2 ? .45 : -.45) + (rnd(p.id, 3) - .5) * .2, l0 = Math.min(3, .2 + Math.floor(i / 2) * .45); pinta(p, ...camina(p, al ? cx + c : cx + s * l0, al ? cy + s * l0 : cy + c, al ? -s * Math.PI / 2 : s > 0 ? Math.PI : 0, t, dt)); } else if (m.tipo === 'cinta') { const B = bordes(m), z = B[p.id % B.length] || [p.x, p.y], X = z[0] + .5 + (rnd(p.id, 3) - .5) * .6, Y = z[1] + .5 + (rnd(p.id, 4) - .5) * .6; pinta(p, ...camina(p, X, Y, Math.atan2(m.y + q.h / 2 - Y, m.x + q.w / 2 - X), t, dt)); } else if (m.tipo !== 'aseos') pinta(p, ...camina(p, m.x + .4 + rnd(p.id, 3) * (q.w - .8), m.y + q.h * .55 + rnd(p.id, 4) * q.h * .35, rnd(p.id, 6) * 6.3, t, dt)); }
      else if(p.e==='reune'&&(p.n||0)===piso){
        pinta(p,...camina(p,p.x+.45+(p.i%3-1)*.34,p.y+.5+Math.floor(p.i/3)*.14,p.i%2?0:Math.PI,t,dt));
      }
      else if (p.e === 'per') { if ((p.n || 0) !== piso) continue; pinta(p, p.x + .5 + Math.sin(t + p.id) * .4, p.y + .5 + l, t + p.id, 1); if (v.z > 9) texto('?', p.x + .5, p.y - .2, '#b02a1c', 13, '#fff'); }
      else if (p.e === 'bor' || p.e === 'baj') { const s1 = dd.puestos.find(q => q.id === p.u), g = dd.ids.get(p.o); if (!s1 || !g)continue;
        if(t<p.t0||piso!==(g.n||0))continue;
        const sale=p.e==='bor',q=P.medidas(g),x0=g.x+q.w/2,y0=g.y+q.h/2;
        const inicio=sale?(p.turno??p.t0)+.16:p.t0;
        const k=cl((t-inicio)/Math.max(.05,p.t1-inicio),0,1),n=sale?k:1-k;
        // Leer el pase por turnos y recorrer la pasarela en el sentido del vuelo.
        if(sale&&t<inicio){
          const f=P.frente(A,g.id,3)||P.frente(A,g.id,2);
          if(f)pinta(p,...camina(p,f[0]+.5+j,f[1]+.5+l,Math.atan2(y0-f[1]-.5,x0-f[0]-.5),t,dt));
          continue;
        }
        if(s1.modo==='bus'){
          buses.set(s1.id,[s1,g]);
          if(n<.12)pinta(p,x0+j,y0+l,-Math.PI/2,1);
          else if(p.id===opciones.id){
            const trayecto=viaBus(s1);
            if(trayecto){
              const ruta=curva(trayecto),z=sobre(ruta,n);
              multitud.paso(p,z[0],z[1],z[2],false,libre,true);
              C(z[0],z[1],1.45,'#ffcc5055');busCarril(z,sale);
            }
          }
          continue;
        }
        const s=g.y>s1.cy?1:-1,x1=s1.cx+.9,y1=s1.cy+s*s1.h*.24;
        const ang=Math.atan2(y1-y0,x1-x0)+(sale?0:Math.PI);
        pinta(p,x0+(x1-x0)*n+j*.65,y0+(y1-y0)*n,ang,1);
      }
    }
    trafico(t);
    for (const [s1, g] of buses.values()) { const e = viaBus(s1), rv = P.viaPuesto(S.apt, s1); if (!e) continue; const L = curva(e), n = dd.cocheras ? 3 : 2, per = Math.max(2 * s1.viaje, largoDe(L) / 9); for (let i = 0; i < n; i++) { const z = (t / per + i / n) % 1, ida = z < .5, q = sobre(L, ida ? z * 2 : 2 - z * 2); if (vis(q[0], q[1], 3) && !enTunel(rv, q)) busCarril(q, ida); } }
    for (const [k, L] of col) {
      const id = Math.floor(k / 3), modo = k % 3, g = dd.ids.get(id); if (!g) continue; const z0 = P.medidas(g), gx = g.x + z0.w / 2, gy = g.y + z0.h / 2;
      if (modo === 1) { L.sort((a, b) => a.t0 - b.t0 || a.id - b.id); const q = corro(id, g.tipo === 'pasaporte' ? L[0].m === 3 ? 3 : 2 : 1); L.forEach((p, i) => { const z = q[Math.min(q.length - 1, Math.floor(i / 2))]; if (z) { const a = z[0] + .3 + (i % 2) * .42, b = z[1] + .5 + (rnd(p.id, 2) - .5) * .3; pinta(p, ...camina(p, a, b, Math.atan2(gy - b, gx - a), t, dt)); } }); continue; }
      // Los primeros de cada vuelo se levantan y se acercan por orden de embarque.
      const turno=L.filter(p=>salidas.get(p.v)?.abierto).sort((a,b)=>a.t0-b.t0||a.id-b.id).slice(0,16);
      if(turno.length){
        const sitios=corro(id,P.frente(A,id,3)?3:2).filter(([a,b])=>libre(a+.5,b+.5));
        turno.forEach((p,i)=>{
          const h=sitios[i>>1];if(!h)return;
          const a=h[0]+(i%2?.74:.26),b=h[1]+.5;
          plaza.set(p.id,{g:id,k:'e'+p.id,x:a,y:b,a:Math.atan2(gy-b,gx-a),t,fin:t+.1});
        });
      }
      // Cada persona conserva su asiento o su sitio de pie hasta que embarca
      L.sort((a, b) => a.id - b.id); const q = corro(id, P.frente(A, id, 3) ? 3 : 2), nuevos = [], SD = P.sitiosDuty(A); for (const p of L) { const g1 = plaza.get(p.id); if (g1 && g1.g === id && !(g1.fin && (t > g1.fin || !g1.k.startsWith('e')&&prisa(p))) && !sillas.has(g1.k)) { sillas.add(g1.k); g1.t = t; } else nuevos.push(p); }
      // Parte de quien espera con tiempo de sobra mira estantes, y cambia de sitio cada pocos minutos
      for (const p of nuevos) { if (SD.length && !p.gr && rnd(p.id, 19) < .3 && !prisa(p)) { const r = Math.floor(t / 4) + p.id, i0 = Math.floor(rnd(r, 23) * SD.length); let e = null; for (let i = 0; i < 8 && !e; i++) { const j = (i0 + i * 3) % SD.length, s = SD[j]; if (s[3] === piso && !sillas.has('d' + j) && Math.hypot(s[0] - gx, s[1] - gy) < 18) e = { k: 'd' + j, x: s[0], y: s[1], a: s[2], g: id, t, fin: t + 3 + rnd(r, 29) * 4 }; } if (e) { sillas.add(e.k); plaza.set(p.id, e); continue; } }
        const familiar=p.gr&&p.i&&plaza.get(p.id-1);let m = null, z = 15; for (const h of as) { const d = Math.hypot(h[0] - g.x, h[1] - g.y)+(familiar&&p.i&&familiar.g===id?Math.min(5,Math.hypot(h[0]-familiar.x,h[1]-familiar.y)*2):0); if (d < z && !sillas.has('s' + h[0] + ',' + h[1])) { z = d; m = h; } } let e = null; if (m&&p.asiento!==0) e = { k: 's' + m[0] + ',' + m[1], x: m[0], y: m[1], a: m[3] }; else { // de pie: dos por casilla; si no queda sitio, repartidos
          const w = i => { const h = q[4 + (i >> 1)] || q[i >> 1], a = h[0] + (i % 2 ? .75 : .25) + (rnd(i, 1) - .5) * .12, b = h[1] + (i % 2 ? .3 : .7) + (rnd(i, 2) - .5) * .12; return { k: 'p' + h[0] + ',' + h[1] + ',' + i % 2, x: a, y: b, a: Math.atan2(gy - b, gx - a) + (rnd(p.id, 7) - .5) * 1.6 }; }, tot = Math.max(1, q.length - 4) * 2; if (q.length) { for (let i = 0; i < tot && !e; i++) { const c1 = w(i); if (!sillas.has(c1.k)) e = c1; } if (!e) { e = w(Math.floor(rnd(p.id, 5) * tot)); e.x += (rnd(p.id, 3) - .5) * .5; e.y += (rnd(p.id, 4) - .5) * .5; e.k += '-' + p.id; } } } if (e) { sillas.add(e.k); plaza.set(p.id, Object.assign(e, { g: id, t })); } else plaza.delete(p.id); }
      for (const p of L) { const e = plaza.get(p.id); if (e) pinta(p, ...camina(p, e.x, e.y, e.a, t, dt)); }
    }
    aparatos(A, t);
    if (plaza.size > 900) for (const [k, e] of plaza) if (t - e.t > 5) plaza.delete(k); if (rutas.size > 1500) rutas.clear();
  }

  // ---------- Sucesos de la terminal, averías y locales cerrados ----------
  function sucesos(A, t) {
    const k = QUIETO.matches ? 0 : t * 6, rot = m => { const q = P.medidas(m); return [m.x, m.y, q.w, q.h, m.x + q.w / 2, m.y + q.h / 2]; };
    for (const m of A.objs) { if (!enPiso(m) || P.TIPOS[m.tipo].fuera) continue; const roto = m.roto > S.t, cierra = !roto && m.loc && m.loc.o && !P.abiertoA(m, S.t); if (!roto && !cierra) continue; const [a, b, w, h, cx, cy] = rot(m); if (!vis(cx, cy, 6)) continue; R(a, b, w, h, cierra ? '#10202c80' : '#10202c55');
      if (roto) { for (let i = 0; i < Math.round(w + h) * 2; i++) { const u = i / (Math.round(w + h) * 2) * 2 * (w + h), z = u < w ? [a + u, b] : u < w + h ? [a + w, b + u - w] : u < 2 * w + h ? [a + 2 * w + h - u, b + h] : [a, b + 2 * (w + h) - u]; C(z[0], z[1], .11, i % 2 ? '#fff' : '#d9473a'); } const g = P.borde(m)[0]; if (m.tipo === 'aseos') { x.fillStyle = '#5ab4dcb0'; x.beginPath(); x.ellipse(cx, b + h, .9, .45, 0, 0, 7); x.fill(); } persona(cx + Math.sin(k * .3) * .25, cy, Math.sin(k * .5) * .5, '#e0a526', PIEL[1], PELO[2], 0, 1.05); if (g && v.z > 8) RR(cx + .35, cy + .1, .34, .2, .04, '#b8372c'); }
      if (v.z * w > 40) texto(roto ? 'Averiado' : 'Cerrado', cx, b - .3, '#fff', 11, roto ? '#b02a1c' : '#3a4650'); }
    const V = A.vt; if (!V) return; for (const e of V.ev) {
      if (!e.dec || S.t < e.desde || S.t >= e.hasta) continue; if (e.tipo === 'niebla') continue; if (e.x == null || piso !== 0 || !vis(e.x, e.y, 6)) continue; const X = e.x + .5, Y = e.y + .5, ch = (s, y = -2) => texto(s, X, Y + y, '#fff', 12, '#a3195b');
      if (e.tipo === 'famoso') { if (e.dec === 'privado') continue; const n = e.dec === 'firma' ? 14 : 6; if (e.dec === 'firma') { caja(X - .8, Y - .1, 1.6, .5, .08, '#a3195b'); for (let i = 0; i < 4; i++) RR(X - .6 + i * .32, Y + .02, .22, .22, .03, ['#e6b93c', '#f4f6f6'][i % 2]); } persona(X, Y - .5, Math.PI / 2, '#e6c02a', PIEL[2], '#d9473a', 0, 1.25); for (let i = 0; i < n; i++) { const an = .25 + i / Math.max(1, n - 1) * 2.64, r = 1.25 + (i % 2) * .5, a = X + Math.cos(an) * r, b = Y + Math.sin(an) * r * .95; persona(a, b, an + Math.PI + Math.sin(k * .4 + i) * .15, ROPA[(i * 3) % 8], PIEL[i % 4], PELO[i % 5], 0, .95); if (Math.sin(k * 1.3 + i * 2.1) > .93) { C(a - Math.cos(an) * .3, b - Math.sin(an) * .3, .32, '#ffffffd0'); } } ch(e.dec === 'firma' ? 'Firma de discos' : 'Una cantante famosa'); }
      else if (e.tipo === 'coro') { if (e.dec === 'nada') continue; if (e.dec === 'escenario') { caja(X - 1.7, Y - .95, 3.4, 1.5, .08, '#7a4a2a'); for (let i = 0; i < 7; i++) linea('#5a3318', .03, [X - 1.7 + i * .5, Y - .95], [X - 1.7 + i * .5, Y + .55]); } for (let i = 0; i < 20; i++) persona(X - 1.35 + (i % 10) * .3, Y - .55 + Math.floor(i / 10) * .5 + Math.sin(k + i) * .03, Math.PI / 2, i < 10 ? '#2f6fae' : '#f4f6f6', PIEL[i % 4], PELO[(i * 3) % 5], 0, .72); persona(X, Y + 1.05, -Math.PI / 2, '#26323a', PIEL[0], PELO[1], 0, 1); if (v.z > 8) for (let i = 0; i < 3; i++) { const u = (k * .12 + i / 3) % 1; x.globalAlpha = 1 - u; texto('♪', X - 1 + i, Y - 1 - u * 1.2, '#a3195b', 16); x.globalAlpha = 1; } ch('Coro escolar'); }
      else if (e.tipo === 'perro') { const an = k * .35, r = e.dec === 'cuidador' ? .55 : 1.05, a = X + Math.cos(an) * r, b = Y + Math.sin(an) * r; x.save(); x.translate(a, b); x.rotate(an + Math.PI / 2); RR(-.3, -.12, .56, .26, .12, '#10202c30'); RR(-.32, -.15, .52, .26, .12, '#b9783a'); C(.28, -.02, .14, '#c98a4a'); C(.4, -.02, .05, '#26323a'); linea('#b9783a', .07, [-.3, -.02], [-.46, Math.sin(k * 3) * .12]); x.restore(); persona(e.dec === 'cuidador' ? X : X + Math.cos(an - .9) * r, e.dec === 'cuidador' ? Y : Y + Math.sin(an - .9) * r, e.dec === 'cuidador' ? an : an + Math.PI / 2 - .9, e.dec === 'cuidador' ? '#2c9b66' : '#d9473a', PIEL[1], PELO[3], e.dec === 'cuidador' ? 0 : k * 2, 1); ch('Un perro suelto', -1.6); }
      else if (['encuentro','objetos','excursion','enlace','apoyo','demora'].includes(e.tipo)){
        const visita=e.tipo==='encuentro', cole=e.tipo==='excursion', mayor=e.tipo==='apoyo';
        const equipaje=e.tipo==='objetos'||mayor, juntos=e.dec==='guia';
        const n=cole?8:e.tipo==='demora'?6:4, fase=(1+Math.sin(k*.21))*.5;
        for(let i=0;i<n;i++){
          const a=i%2?1:-1,b=Math.floor(i/2)-(n/4-.5);
          const u=X+a*(visita?.35+fase*1.1:juntos?.4:.76+.16*Math.sin(i+k*.3)),w=Y+b*.7;
          persona(u,w,a>0?Math.PI:0,cole?'#227b91':e.tipo==='demora'?'#9b2548':ROPA[i%8],PIEL[i%4],mayor?'#d2d2c9':PELO[i%5],visita?Math.sin(k*3):0,cole?.72:.98);
          if(equipaje){RR(u+a*.52-.19,w-.14,.38,.28,.05,'#263f59');RR(u+a*.52-.08,w-.12,.14,.24,.02,e.dec==='etiquetas'&&a>0?'#29ce86':'#ffb634')}
          if(e.dec==='merienda')C(u-a*.34,w,.09,'#f1ba67');
        }
        if(visita){RR(X-.87,Y-1.26,1.74,.61,.09,'#fff');texto('¡Hola!',X,Y-.94,'#ac2450',11)}
        if(juntos||e.dec==='carros'||e.dec==='zona')persona(X,Y+1.55,-Math.PI/2,'#008779',PIEL[1],PELO[2],0,1.02);
        ch(({encuentro:'Bienvenida',objetos:'Equipajes',excursion:'Excursión',apoyo:'Asistencia',enlace:'Conexiones',demora:'Tiempo de espera'})[e.tipo],-2.1);
      }
      else if (e.tipo === 'rodaje') { if (e.dec === 'nada') continue; x.globalAlpha = .3; C(X, Y, 1.35, '#fff3c0'); x.globalAlpha = 1; for (const [a, b] of [[-.35, -.1], [.35, -.1]]) persona(X + a, Y + b, a < 0 ? 0 : Math.PI, a < 0 ? '#a3195b' : '#26323a', PIEL[a < 0 ? 0 : 2], PELO[a < 0 ? 4 : 0], 0, 1.1); for (const a of [-1.3, 1.3]) { linea('#26323a', .08, [X + a, Y - 1.1], [X + a, Y - .6]); RR(X + a - .22, Y - 1.25, .44, .3, .05, '#fff3a8'); } RR(X - .2, Y + 1.05, .4, .5, .06, '#26323a'); C(X, Y + 1, .12, '#5b9ec4'); persona(X + .05, Y + 1.75, -Math.PI / 2, '#3a4650', PIEL[1], PELO[2], 0, 1); persona(X - .9, Y + 1.4, -.8, '#e0a526', PIEL[3], PELO[1], 0, 1); if (Math.sin(k * .8) > 0) C(X + .16, Y + 1.12, .05, '#ff4030'); ch('Rodaje'); }
    }
  }
  // La niebla tapa lo de fuera y deja ver la terminal
  function niebla(A, t) { const e = A.vt && A.vt.ev.find(q => q.tipo === 'niebla' && q.dec && S.t >= q.desde && S.t < q.hasta); if (!e) return; const k = Math.min(1, (S.t + 1 - e.desde) / 25, (e.hasta - S.t) / 40); x.globalAlpha = .34 * k; R(-150, -60, 400, 240, '#e8eef1'); for (let i = 0; i < 9; i++) { const a = ((t * .8 + i * 47) % 300) - 120, b = (i * 37) % 100 - 6, r = 26 + (i % 3) * 7; x.globalAlpha = .55 * k; x.drawImage(nube, a - r, b - r * .6, 2 * r, 1.4 * r); } x.globalAlpha = 1; if (e.dec === 'guia') for (const m of dd.L('rodaje')) if (m.id % 3 === 0) { C(m.x + 1, m.y + 1, .5, '#ffe06655'); C(m.x + 1, m.y + 1, .16, '#ffd42a'); } }

  // ---------- Lo que se mueve en las mejoras investigadas ----------
  const giras = { rev: -1, A: null, L: new Map() };
  // Vuelta de cada robot: recorre las casillas libres de alrededor y regresa, siempre por casillas contiguas
  function gira1(m) {
    const q = P.medidas(m), n = m.n || 0, libre = (a, b) => { if (!P.hay(a, b)) return false; const i = P.ix(a, b, n); return dd.suelo[i] && (!dd.ocu[i] || dd.pisa.has(i)) && !dd.cinta.has(i); }, L = [], visto = new Set(), cx = m.x + q.w / 2, cy = m.y + q.h / 2;
    const va = (a, b, k) => { visto.add(a + ',' + b); L.push([a, b]); if (k > 70) return; for (const [i, j] of (a + b) % 7 < 4 ? [[1, 0], [0, 1], [-1, 0], [0, -1]] : [[0, 1], [-1, 0], [0, -1], [1, 0]]) { const X = a + i, Y = b + j; if (visto.size > 90 || visto.has(X + ',' + Y) || Math.hypot(X - cx, Y - cy) > 11 || !libre(X, Y)) continue; va(X, Y, k + 1); L.push([a, b]); } };
    const c = P.borde(m).find(([a, b]) => libre(a, b)); if (c) va(c[0], c[1], 0); return L;
  }
  // ---------- Equipaje ----------
  // Un tramo de cinta elevada: brazos hacia lo que toca y rodillos que avanzan
  function pieza(tipo, V, t, dir) {
    const f = '#2d383f', b = '#8b979e'; for (const [a, c] of V) { const X = a > 0 ? .5 : a < 0 ? 0 : .2, Y = c > 0 ? .5 : c < 0 ? 0 : .2, w = a ? .5 : .6, h = a ? .6 : .5; R(X + .06, Y + .1, w, h, '#10202c33'); }
    for (const [a, c] of V) a ? R(a > 0 ? .5 : 0, .2, .5, .6, b) : R(.2, c > 0 ? .5 : 0, .6, .5, b); R(.2, .2, .6, .6, b); for (const [a, c] of V) a ? R(a > 0 ? .5 : 0, .27, .5, .46, f) : R(.27, c > 0 ? .5 : 0, .46, .5, f); R(.27, .27, .46, .46, f);
    if (dir) { const an = Math.atan2(dir[1], dir[0]); x.save(); x.translate(.5, .5); x.rotate(an); for (let i = 0; i < 2; i++) { const q = ((t * 1.6 + i / 2) % 1) - .5; linea('#e6b93c', .045, [q - .07, -.13], [q + .03, 0], [q - .07, .13]); } x.restore(); }
    if (tipo === 'desvio') { C(.5, .5, .3, '#e6a823'); C(.5, .5, .13, '#26323a'); } if (tipo === 'escaner') { caja(.1, .06, .8, .88, .1, '#dfe6e8', .12); RR(.24, .26, .52, .4, .05, '#2c6c9c'); C(.76, .16, .06, '#2ec27e'); } if (tipo === 'bajante') { caja(.08, .08, .84, .84, .08, '#59656d', .1); linea('#f4d35e', .09, [.5, .22], [.5, .66]); linea('#f4d35e', .09, [.32, .48], [.5, .68], [.68, .48]); }
  }
  function valija(a, b, ang, i, mia) { x.save(); x.translate(a, b); x.rotate(ang || 0); RR(-.15, -.08, .34, .24, .05, '#10202c40'); RR(-.17, -.12, .34, .24, .05, COCHES[i % 6]); R(-.05, -.12, .03, .24, '#ffffff66'); x.restore(); if (mia) { x.strokeStyle = '#a3195b'; x.lineWidth = Math.max(.05, 3 / v.z); x.beginPath(); x.arc(a, b, .36, 0, 7); x.stroke(); } }
  function equipaje(s, A, t, o) {
    const G = Motor.mal(), e = A.mal, Q = G.red(A), det = v.z > 7;
    for (const q of Q.nodo.values()) { const baja = q.m.tipo === 'bajante' && q.n - 1 === piso; if (q.n !== piso && !baja || !vis(q.x, q.y, 2)) continue; const V = []; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (!P.hay(q.x + a, q.y + b)) continue; const j = P.ix(q.x + a, q.y + b, piso); if (q.v.some(z => z.i === j)) { V.push([a, b]); continue; } const m = dd.ids.get(dd.ocu[j]); if (m && [...q.g.ob].some(([z, L]) => z === m && L.includes(q))) V.push([a, b]); } x.save(); x.translate(q.x, q.y); pieza(q.m.tipo, V, QUIETO.matches ? 0 : t, baja ? null : Q.next.get(q.i)); x.restore(); }
    if (!e) return; const pt = piso === 0 && !dd.L('muelle').length && (e.b.length || e.tar.length) ? G.portal(A) : null; if (pt && vis(pt.cx, pt.cy, 2)) { x.save(); x.translate(pt.cx, pt.cy); if (pt.a) x.rotate(Math.PI / 2); RR(-.5, -.14, 1, .28, .04, '#4d5b66'); for (let i = 0; i < 4; i++) R(-.42 + i * .22, -.08, .16, .16, i % 2 ? '#26323a' : '#e6b93c'); x.restore(); }
    // Tractores entre el muelle y los aviones: cargados en un sentido y vacíos en el otro
    if (piso >= 0) for (const q of e.tro) { if (t < q.t0) continue; const V = G.viaPuesto(A, q.m, q.u), d = q.t1 - q.t0; if (!V || V.corta) continue; const vuelve = t > q.t1 + 2, k = vuelve ? 1 - (t - q.t1 - 2) / d : (t - q.t0) / d; if (k < 0) continue; const g = sobre(curva(q.d === 'L' ? V.L.slice().reverse() : V.L), cl(k, 0, 1)); if (V.r && !seVe(V.r, g)) continue; if (vis(g[0], g[1], 4)) vehiculo('equipaje', g[0], g[1], g[2] + (vuelve ? Math.PI : 0), vuelve); }
    for (const q of e.tar) { const g = G.carro(s, q, t); if (!g || g[2] !== piso || !vis(g[0], g[1], 2)) continue; x.save(); x.translate(g[0], g[1]); x.rotate(q.k === 'o' ? 0 : g[3]); if (q.k !== 'o') { RR(-.1, -.3, .95, .66, .06, '#10202c33'); RR(-.12, -.34, .95, .66, .06, '#b9c3c8'); if (g[4]) for (let i = 0; i < Math.min(6, Math.ceil(q.n / 2)); i++) RR(-.05 + (i % 3) * .28, -.28 + Math.floor(i / 3) * .28, .25, .24, .04, COCHES[(i + q.i) % 6]); marco(-.12, -.34, .95, .66, '#59656d', .05); } x.restore(); const an = q.k === 'o' ? 1.5 : g[3]; empleado(g[0] - (q.k === 'o' ? 0 : Math.cos(an) * .42), g[1] - (q.k === 'o' ? 0 : Math.sin(an) * .42), an, '#d9d02f', q.i); }
    const ya = new Set(); for (const b of e.b) { const mia = b.i === o.maleta; if (!mia && (!det || ['bod', 'rec', 'car', 'tro', 'des'].includes(b.e)) || t < b.t0) continue; const g = G.sitio(s, b, t); if (!g || (g[2] || 0) !== piso || !vis(g[0], g[1], 1)) continue; if (!mia && !['cin', 'ci2', 'cil'].includes(b.e)) { const k = Math.round(g[0] * 10) + ',' + Math.round(g[1] * 10); if (ya.has(k)) continue; ya.add(k); } valija(g[0], g[1], g[3], b.i, mia); }
  }
  function aparatos(A, t) {
    if (giras.A !== A || giras.rev !== dd.rev) { giras.A = A; giras.rev = dd.rev; giras.L.clear(); } if (v.z < 5) return; const enPiso1 = m => (m.n || 0) === piso, k = QUIETO.matches ? 0 : t;
    for (const m of dd.L('robots')) { if (!enPiso1(m)) continue; let L = giras.L.get(m.id); if (!L) giras.L.set(m.id, L = gira1(m)); if (L.length < 2) continue; const u = (k * 3 + m.id * 17) % L.length, i = Math.floor(u), a = L[i], b = L[(i + 1) % L.length], f = u - i, X = a[0] + (b[0] - a[0]) * f + .5, Y = a[1] + (b[1] - a[1]) * f + .5; if (!vis(X, Y, 1)) continue; x.globalAlpha = .28; for (let j = 1; j < 5; j++) { const z = L[(i - j + L.length) % L.length]; C(z[0] + .5, z[1] + .5, .3 - j * .04, '#d6f1fb'); } x.globalAlpha = 1; robot(X, Y, Math.atan2(b[1] - a[1], b[0] - a[0]), t); }
    const dentro = (m, f) => { const q = P.medidas(m); if (!vis(m.x + q.w / 2, m.y + q.h / 2, 6)) return; x.save(); x.translate(m.x, m.y); let w = q.w, h = q.h; if (m.r) { x.translate(w, 0); x.rotate(Math.PI / 2); [w, h] = [h, w]; } f(w, h); x.restore(); };
    for (const m of A.objs) {
      if (!m.mod || !enPiso1(m) || m.listo > S.t && !m.hecho) continue;
      if (m.tipo === 'control' && ab.c.has(m.id)) dentro(m, () => { const y = .58 + (Math.sin(k * 5 + m.id) + 1) * .32; linea('#ffffffd0', .07, [.14, y], [.84, y]); });
      else if (m.tipo === 'puerta' && A.vuelos.some(z => z.abierto && z.puerta === m.id)) dentro(m, () => { const n = Math.floor(k * 8) % 2; for (const [i, a] of [1.2, 1.64].entries()) { x.globalAlpha = .5; R(a - .13, .6, .26, .34, i === n ? '#5fe08d' : '#bfe9ff'); x.globalAlpha = 1; } });
      else if (m.tipo === 'cinta' && A.gente.some(p => p.o === m.id)) dentro(m, (w, h) => { for (let i = 0; i < 7; i++) { const u = (k * .9 + i / 7) % 1, a = w - 1.4, z = u * 2; RR((z < 1 ? .7 + a * z : .7 + a * (2 - z)) - .16, z < 1 ? .28 : h - .56, .32, .22, .05, COCHES[i % 6]); } });
    }
    if (P.mej(A).cartel > 1) for (const m of dd.L('cartel')) if (enPiso1(m)) dentro(m, () => { const j = Math.floor(k * .7 + m.id) % 4; R(.1, .25, 1.8, .3, ['#c2683a', '#2f7f9f', '#8c5aa3', '#2c9b66'][j]); C(.4 + j * .3, .4, .1, '#fff'); R(.95 - j * .1, .32, .7, .06, '#ffffffd0'); R(.95 - j * .1, .43, .45, .05, '#ffffffa0'); });
  }

  // ---------- Luz y tiempo ----------
  const noche = h => h < 5.5 || h > 21.5 ? 1 : h < 7.5 ? (7.5 - h) / 2 : h > 19.5 ? (h - 19.5) / 2 : 0;
  function clima(s) { const e = Motor.mundo && s.mundo && Motor.mundo.efecto(s, 'temporal'); if (e) return 1; const d = Math.floor(s.t / 1440), h = (s.t % 1440) / 60, i = 7 + rnd(d, 52) * 10; return rnd(d, 51) < .24 && h > i && h < i + 5 ? .35 : 0; }
  function oscurecer(n, ll) {
    if (n < .03 && !ll) return; const k = [claveCapa, n.toFixed(2), ll].join(); if (k !== claveLuz) {
      claveLuz = k; const g = sombraN.getContext('2d'), f = sombraN.width / an, z = v.z * f, w = sombraN.width, h = sombraN.height, m = (a, b) => Math.round(a + (b - a) * n), t = 1 - ll * .3; g.globalCompositeOperation = 'source-over'; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = `rgb(${m(255, 58) * t},${m(255, 74) * t},${m(255, 118) * (1 - ll * .22)})`; g.fillRect(0, 0, w, h);
      if (n > .05) {
        g.setTransform(z, 0, 0, z, w / 2 - v.x * z, h / 2 - v.y * z); g.globalCompositeOperation = 'lighter'; const foco = (a, b, r, col, fz = .8) => { if (!vis(a, b, r)) return; const q = g.createRadialGradient(a, b, 0, a, b, r); q.addColorStop(0, `rgba(${col},${fz * n})`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.fillRect(a - r, b - r, 2 * r, 2 * r); };
        g.globalAlpha = 1; g.shadowColor = 'rgba(255,226,170,1)'; g.shadowBlur = 1.4 * z; g.fillStyle = `rgba(210,180,125,${n})`; for (let y = Y0; y < Y1; y++) for (let a = X0; a < X1; a++) { if (!dd.suelo[P.ix(a, y)]) continue; let b = a; while (b < X1 && dd.suelo[P.ix(b, y)]) b++; g.fillRect(a, y, b - a, 1.02); a = b - 1; } g.shadowBlur = 0;
        for (const p of dd.puestos) { foco(p.x, p.y + p.h, 7, '255,232,180'); foco(p.x + p.w, p.y + p.h, 7, '255,232,180'); } for (const t1 of ['aparcamiento', 'rampa', 'combustible', 'hangar', 'parada', 'hotel', 'carga', 'torre', 'taller', 'cochera', 'taxis', 'expres', 'lanzadera', 'enlace']) for (const m1 of dd.L(t1)) { const q = P.medidas(m1); foco(m1.x + q.w / 2, m1.y + q.h / 2, 6, '255,214,150', .7); } for (let a = -56; a < 77; a += 7) foco(a, 45.6 + dv, 4.2, '255,196,120', .75); for (const e of dd.L('entrada').concat(dd.L('salida'))) foco(e.x + 1, e.y + 3, 4, '255,226,170'); casas.forEach(q => { if (q[4] % 2 && enPie(q, S.apt.tierra || {})) foco(q[0] + q[2] / 2, q[1] + q[3], 2, '255,190,110', .6); });
      }
      g.globalCompositeOperation = 'source-over';
    }
    x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'multiply'; x.imageSmoothingEnabled = true; x.drawImage(sombraN, 0, 0, c.width, c.height); x.restore();
  }
  function brillos(n) {
    if (n < .15) { luces = []; return; } x.save(); x.globalCompositeOperation = 'lighter'; for (let a = 4; a < 77; a += 4) luces.push([a, 3.88, .45, '255,240,190'], [a, 8.12, .45, '255,240,190']); for (let i = 0; i < 7; i++) luces.push([2.2, 4.5 + i * .5, .35, '70,255,130'], [76.6, 4.5 + i * .5, .35, '255,60,50']);
    for (const m of dd.bloques.values()) for (const [i, j, a, b] of [[-2, 0, 0, 1], [2, 0, 2, 1], [0, 2, 1, 2]]) if (!dd.bloques.has((m.x + i) + ',' + (m.y + j))) luces.push([m.x + a, m.y + b, .32, '60,130,255']);
    for (const [a, b, r, col] of luces) { if (!vis(a, b, r)) continue; const q = x.createRadialGradient(a, b, 0, a, b, r); q.addColorStop(0, `rgba(${col},${.95 * n})`); q.addColorStop(.3, `rgba(${col},${.4 * n})`); q.addColorStop(1, `rgba(${col},0)`); x.fillStyle = q; x.fillRect(a - r, b - r, 2 * r, 2 * r); } x.restore(); luces = [];
  }
  function lluvia(ll) { if (!ll) return; const T1 = QUIETO.matches ? 0 : performance.now() / 1000, n = Math.round((ll > .5 ? 420 : 170) * an * al / 9e5), dx = ll > .5 ? 14 : 3, l = ll > .5 ? 20 : 13; x.save(); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.strokeStyle = ll > .5 ? '#e4f1f86b' : '#e4f1f855'; x.lineWidth = 1.1; x.beginPath(); for (let i = 0; i < n; i++) { const y = ((rnd(i, 61) + T1 * (1.3 + rnd(i, 62) * .5)) % 1) * (al + 40) - 20, a = ((rnd(i, 63) * (an + 200) + y * dx / l) % (an + 200)) - 100; x.moveTo(a, y); x.lineTo(a + dx, y + l); } x.stroke(); x.restore(); }
  // Rachas de viento: hojas y líneas de aire que cruzan la pantalla
  function rachas(k) { const T1 = QUIETO.matches ? 0 : performance.now() / 1000, n = Math.round(46 * k * an * al / 9e5); x.save(); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.lineCap = 'round'; for (let i = 0; i < n; i++) { const q = .7 + rnd(i, 64), a = ((rnd(i, 65) + T1 * .22 * q) % 1) * (an + 260) - 130, b = rnd(i, 66) * al + Math.sin(T1 * q * 2 + i) * 9; if (i % 3) { x.strokeStyle = `rgba(255,255,255,${.28 * k})`; x.lineWidth = 1.3; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + 45 * q, b - 7, a + 95 * q, b + 2); x.stroke(); } else { x.save(); x.translate(a, b); x.rotate(T1 * 5 * q + i); x.fillStyle = ['#8a9a3f', '#b98a3a', '#6f8f45'][i % 9 / 3 | 0]; x.beginPath(); x.ellipse(0, 0, 4, 1.9, 0, 0, 7); x.fill(); x.restore(); } } x.restore(); }
  // ---------- Nieve ----------
  // Con quitanieves, la pista y las calles de rodaje quedan limpias
  function nevado(k) { R(-150, -60, 390, 260, `rgba(244,249,252,${.66 + .24 * k})`); if (dd.L('quitanieves').length) { pistaDibujo(); rodajes(); } }
  function copos(k) { const T1 = QUIETO.matches ? 0 : performance.now() / 1000, n = Math.round(320 * k * an * al / 9e5); x.save(); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.fillStyle = '#ffffffd0'; for (let i = 0; i < n; i++) { const q = .5 + rnd(i, 62), b = ((rnd(i, 61) + T1 * .07 * q) % 1) * (al + 20) - 10, a = (rnd(i, 63) * an + Math.sin(T1 * q + i) * 14 + b * .12) % an; x.beginPath(); x.arc(a, b, .9 + q * 1.1, 0, 7); x.fill(); } x.restore(); }
  // Los equipos de invierno trabajando: la quitanieves en la pista y el deshielo junto a cada avión que se prepara
  function invierno(A, t) {
    const pala = (a, b, g) => { x.save(); x.translate(a, b); x.rotate(g); RR(-1.1, -.5, 2.2, 1, .15, '#e8791b'); R(.35, -.4, .5, .8, '#21323d'); R(1.15, -.85, .28, 1.7, '#f2c230'); C(-.4, 0, .14, '#ffd75a'); x.restore(); };
    if (dd.L('quitanieves').length && A.pista <= t) { const k = t * 2.2 % 140, ida = k < 70, a = ida ? 5 + k : 145 - k; pala(a, P.PISTA.y0 + (ida ? 1.1 : 2.9), ida ? 0 : Math.PI); for (let i = 0; i < 5; i++) C(a + (ida ? 1.5 : -1.5) + rnd(i, 71) * .6, P.PISTA.y0 + (ida ? .1 : 3.9) + (rnd(i, 72) - .5) * .8, .16 + rnd(i, 73) * .2, '#ffffffcc'); }
    if (dd.L('deshielo').length) for (const o of S.aviones.concat(A.visitas)) { if (!o.puesto || !o.serv || !o.serv.t1 || t > o.serv.t1) continue; const p = dd.puestos.find(q => q.id === o.puesto); if (!p || !vis(p.cx, p.cy, 5)) continue; const a = p.x + 1, b = p.cy + .6; RR(a - .5, b - .9, 1, 1.9, .15, '#f0f3f4'); R(a - .4, b + .5, .8, .4, '#21323d'); linea('#d98a1f', .16, [a, b - .2], [a + 1.1, b - .9]); for (let i = 0; i < 9; i++) { const k = (t * 1.7 + i / 9) % 1; C(a + 1.1 + k * 1.5, b - .9 + (rnd(i, 74) - .5) * (.3 + k), .12 + k * .2, `rgba(190,235,255,${.75 * (1 - k)})`); } }
  }
  function manga(ll) { const a = 20, b = 9.6, T1 = QUIETO.matches ? 0 : performance.now() / 1000, g = -.35 + Math.sin(T1 * (ll > .5 ? 7 : 1.4)) * (ll > .5 ? .12 : .18), l = ll > .5 ? 2 : 1.3; C(a, b, .12, '#59656d'); x.save(); x.translate(a, b); x.rotate(g); for (let i = 0; i < 5; i++) { const w = .5 - i * .06; R(i * l / 5, -w / 2, l / 5 + .01, w, i % 2 ? '#fff' : '#e8641b'); } x.restore(); }
  function barcos() { const T1 = QUIETO.matches ? 40 : performance.now() / 1000; [[-9, 1.1, .5], [-4, -.7, .8], [-15, .45, .3]].forEach(([y, k, d], i) => { const a = ((T1 * Math.abs(k) + i * 60) % 190) - 60, X = k > 0 ? a : 70 - a, s = k > 0 ? 1 : -1; if (!vis(X, y, 5)) return; linea('#ffffff40', .3, [X - s * 1.2, y], [X - s * 5, y + .3]); x.save(); x.translate(X, y); x.scale(s, 1); x.fillStyle = i ? '#f4f6f6' : '#c9483d'; x.beginPath(); x.moveTo(1.8, 0); x.quadraticCurveTo(1, .6, -1.3, .5); x.lineTo(-1.3, -.5); x.quadraticCurveTo(1, -.6, 1.8, 0); x.fill(); if (i === 1) { x.fillStyle = '#fffffff0'; x.beginPath(); x.moveTo(1, 0); x.quadraticCurveTo(0, 1.4, -1.1, .9); x.fill(); } else RR(-.9, -.3, 1.2, .6, .1, '#dfe6e8'); x.restore(); }); }

  // ---------- Fotograma ----------
  const enPiso = m => { const T1 = P.TIPOS[m.tipo]; return T1.fuera ? piso >= 0 : T1.sube ? (dd.plantas.get(m.id) || [0]).includes(piso) : (m.n || 0) === piso; };
  // Nombre de la aerolínea sobre lo que tiene reservado
  function reservas(A) { for (const id in A.res || {}) { const m = dd.ids.get(+id); if (!m || (m.n || 0) !== piso || v.z < 9) continue; const q = P.medidas(m), t = A.res[id]; texto(v.z < 20 ? t.split(' ')[0] : t, m.x + q.w / 2, m.y + (m.tipo.startsWith('puesto') ? q.h - .6 : q.h / 2), '#0b4a52', v.z < 20 ? 10 : 12, '#e2fbf4'); } }
  function etiquetas(A, conNota) {
    if (A.res) reservas(A);
    for (const m of A.objs) { const q = P.medidas(m), et = { cafeteria: 'Café', tienda: 'Tienda', restaurante: 'Restaurante', sala: 'Sala vip', aseos: 'Aseos', cinta: 'Equipaje', libre: 'Libre de impuestos', farmacia: 'Farmacia', prensa: 'Prensa', oficina: 'Oficina', mirador: 'Mirador', infantil: 'Zona infantil', asiste: 'Asistencia', aseoada: 'Aseo adaptado', calma: 'Sala tranquila', alquiler: 'Alquiler', garaje: 'Aparcamiento', estacion: 'Estación', entrada: 'Entrada', salida: 'Salida', paso: 'Llegadas', acceso: m.con === 'tren' ? 'Tren' : m.con === 'bus' ? 'Autobús' : 'Pasillo', taller: 'Taller', cochera: 'Autobuses', taxis: 'Taxis', expres: 'Exprés', lanzadera: 'Lanzadera', maletas: 'Equipajes', muelle: 'Muelle', clasif: 'Clasificación', almacen: 'Almacén', perdidas: 'Equipaje perdido' }[m.tipo], obra = m.listo > S.t && !m.hecho; if (!vis(m.x, m.y, 14) || !enPiso(m)) continue; if (m.tipo === 'escalera' && v.z > 15) { const o = (m.n || 0) === piso ? piso + 1 : piso - 1; texto(`${o > piso ? '↑' : '↓'} Planta ${o < 0 ? '−1' : o}`, m.x + q.w / 2, m.y + q.h + .25, '#1c2c38', 11, '#ffffffd9'); } if (obra) texto(`${Math.max(1, Math.ceil((m.listo - S.t) / 1440))} d`, m.x + q.w / 2, m.y + q.h / 2 + (q.w > 3 ? 1.1 : 0), '#3d2f08', 12, '#fff3cf'); else if (et && v.z * q.w > (m.tipo === 'paso' ? 40 : et.length * 9 + 34)) texto(et, m.x + q.w / 2, m.y + q.h + .25, '#1c2c38', 11, '#ffffffd9'); else if (m.tipo === 'puerta' && !conNota && v.z > 13) texto('Puerta ' + nPuerta.get(m.id) + (dd.intl.size && P.frente(A, m.id, 3) ? ' · Internacional' : ''), m.x + q.w / 2, m.y - .55, '#7c1246', 11, '#ffffffe6'); }
    for (const e of dd.estantes) if (e.caja && e.n === piso && v.z > 24 && vis(e.x, e.y, 5)) texto('Duty free', e.x + .5, e.dy > 0 ? e.y - .5 : e.y + (e.dy < 0 ? 1.5 : 1.3), '#6b2442', 12, '#fff6dfe6');
    for (const o of A.obras) { const [a, y, n] = P.xy(o.celdas[0]); if (n === piso) texto('En obras', a + 2.4, y + 1, '#3d2f08', 12, '#fff3cf'); } if (piso < 0) return;
    for (const o of S.aviones.concat(A.visitas)) if (o.puesto && o.serv && !o.serv.t1 && o.serv.esp > 3) { const p = dd.puestos.find(q => q.id === o.puesto); if (p) texto('Espera equipo de rampa', p.cx, p.y + .9, '#b02a1c', 12, '#fff'); } for (const a of S.aviones) if (a.puesto && a.parado > S.t) { const p = dd.puestos.find(q => q.id === a.puesto); if (p) texto('En reparación', p.cx, p.y + .9, '#b02a1c', 12, '#fff'); }
  }
  // Nota de comodidad de cada sitio: se tiñe el suelo que tiene cerca
  function confort(L) {
    const tinta = n => n < 34 ? '192,57,43' : n < 60 ? '214,145,20' : '39,134,84', V = L.filter(z => z.n === piso);
    for (let b = Y0; b < Y1; b++) for (let a = X0; a < X1; a++) { const i = P.ix(a, b, piso); if (!dd.suelo[i]) continue; let d = 99, m = null; for (const z of V) { if ((dd.edif[i] || 0) !== z.ed || dd.suelo[i] !== z.zona) continue; for (const c of z.C) { const q = Math.hypot(c[0] - a - .5, c[1] - b - .5); if (q < d) { d = q; m = z; } } } R(a, b, 1, 1, m && d <= m.r ? `rgba(${tinta(m.nota)},${(.5 - .3 * d / m.r).toFixed(2)})` : '#37495126'); }
    const puestas = []; for (const z of V.slice().sort((p, q) => p.x - q.x)) { let y = z.y - 1.1; while (puestas.some(q => Math.abs(q[0] - z.x) < 150 / v.z && Math.abs(q[1] - y) < 17 / v.z)) y -= 18 / v.z; puestas.push([z.x, y]); texto(`${z.clase === 'hall' ? 'Vestíbulo' : z.clase === 'cinta' ? 'Recogida' : 'Puerta ' + z.num} · ${z.nota}`, z.x, y, `rgb(${tinta(z.nota)})`, 13, '#fff'); }
  }
  let aforo=null;
  function lectores(A,o,t){
    if(!aforo||aforo.a!==A||aforo.piso!==piso||aforo.capa!==o.capa||t<aforo.t)
      aforo={a:A,piso,capa:o.capa,t:-1,celdas:new Map()};
    const muestra=Math.floor(t)>aforo.t;
    const urgentes=new Set(A.vuelos.filter(z=>z.dep-t<20).map(z=>z.id));
    const res=[];
    for(const p of A.gente){
      const z=multitud.get(p.id);if(!z||z.t!==t||p.e==='fut'||p.e==='bor')continue;
      if(o.capa==='flujo'&&muestra){
        const i=P.ix(Math.floor(z.x),Math.floor(z.y),piso);
        aforo.celdas.set(i,(aforo.celdas.get(i)||0)+1);
      }
      if(o.capa==='espera'&&p.e==='col')C(z.x,z.y,.64,'#ffb300b0');
      if(o.capa==='riesgo'&&urgentes.has(p.v))C(z.x,z.y,.6,'#aa164f99');
      if(!o.id&&o.seguir?.v!=null&&p.v===o.seguir.v)res.push([z,p.id===o.seguir.viajero,p]);
    }
    aforo.t=Math.floor(t);
    if(o.capa==='flujo')for(let b=Y0;b<Y1;b++)for(let a=X0;a<X1;a++){
      const i=P.ix(a,b,piso);if(!dd.suelo[i])continue;
      const n=aforo.celdas.get(i)||0;R(a,b,1,1,n?'rgba(0,116,194,'+Math.min(.76,.22+Math.log(n)*.14)+')':'#37495135');
    }
    for(const [z,elegido,p] of res){
      x.beginPath();x.arc(z.x,z.y,elegido?.75:.45,0,Math.PI*2);x.strokeStyle=elegido?'#a3195b':'rgba(1,110,114,.48)';x.lineWidth=elegido?.14:.05;x.stroke();
      if(elegido)texto(Pasajeros.identidad(p).nombre,z.x,z.y-1.25,'#8e164e',12,'#fff');
    }
    for(const id of [o.seguir?.puerta,o.seguir?.puesto]){
      const m=dd.ids.get(id);if(!m||!enPiso(m))continue;const q=P.medidas(m);
      marco(m.x,m.y,q.w,q.h,'#087272',3/v.z);
    }
  }
  function pintar(s, resto, o = {}) { moviles = [];
    S = s; medir(); if (!an) return; piso = o.piso || 0; const A = s.apt, t = s.t + resto, n = A.ref && !A.ref.ab ? 0 : noche((t % 1440) / 60), ll = clima(s), T1 = QUIETO.matches ? 30 : performance.now() / 1000; dd = P.calc(A); if (dd !== revRutas) { rutas.clear(); sitios.clear(); plaza.clear(); camTaxi.clear(); revRutas = dd; claveCapa = ''; }
    const F = P.abiertos(A, 'facturacion', s.t).map(m => m.id), K = P.abiertos(A, 'control', s.t).map(m => m.id); ocupa = n > .9 ? 3 : Math.floor(Math.min(40, A.coches / Math.max(1, dd.L('aparcamiento').length))); libresEq = P.equipos(A, s.t) - P.trabajando(s);
    const blanco = P.nieva(s.t) || P.nieva(s.t - 1440) * .5, cae = P.nieva(s.t), clave = [blanco.toFixed(2), v.x, v.y, v.z, an, al, dpr, dd.rev, A.obras.length, Math.min(A.prox, s.t) === A.prox, piso, F, K, ocupa, libresEq].join();
    if (clave !== claveCapa) { claveCapa = clave; ab = { f: new Set(F), c: new Set(K) }; nPuerta = new Map(dd.L('puerta').map((m, i) => [m.id, i + 1])); nPuesto = new Map(dd.puestos.map((p, i) => [p.id, i + 1])); x = capa.getContext('2d'); camara(x); terreno(A); if (blanco) nevado(blanco); for (const m of A.objs) if (P.TIPOS[m.tipo].fuera) objeto(m); if (piso < 0) { x.globalAlpha = .93; R(-90, -60, 280, 200, T.roca); x.globalAlpha = 1; x.setLineDash([.6, .5]); for (let y = Y0; y < Y1; y++) for (let a = X0; a < X1; a++) { const k = !dd.suelo[P.ix(a, y)]; if (a + 1 < X1 && k !== !dd.suelo[P.ix(a + 1, y)]) linea('#e8d9b8aa', .12, [a + 1, y], [a + 1, y + 1]); if (y + 1 < Y1 && k !== !dd.suelo[P.ix(a, y + 1)]) linea('#e8d9b8aa', .12, [a, y + 1], [a + 1, y + 1]); } x.setLineDash([]); } for (let n = 0; n < piso; n++) edificio(A, n, true); edificio(A, piso); for (const m of A.objs) if (!P.TIPOS[m.tipo].fuera && enPiso(m)) objeto(m); }
    x = lienzo; x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(capa, 0, 0); camara(x);
    const abajo = piso < 0; if (!abajo && !ll && n < .5) for (let i = 0; i < 4; i++) { const a = ((T1 * .45 + i * 52) % 210) - 80, r = 13 + i * 3; x.globalAlpha = .75 * (1 - n * 2); x.drawImage(nube, a - r, i * 15 - 10 - r * .6, 2 * r, 1.4 * r); } x.globalAlpha = 1; if (!abajo) { if (costera()) barcos(); manga(Math.max(ll, P.sopla(s.t))); }
    for (const m of dd.L('cinta')) { if (!enPiso(m)) continue; const q = P.medidas(m); x.save(); x.translate(m.x, m.y); let w = q.w, h = q.h; if (m.r) { x.translate(w, 0); x.rotate(Math.PI / 2); [w, h] = [h, w]; } const nM = A.mal ? A.mal.b.reduce((n, b) => n + (b.e === 'rec' && b.c === m.id), 0) : 0, lleno = Math.min(8, Math.max(nM, !(A.mal && A.mal.on) && A.gente.some(p => p.o === m.id && p.e === 'srv') ? 5 : 0)); for (let i = 0; i < lleno; i++) { const k = ((t * .3 + i / 8) % 1) * 2, a = k < 1 ? .6 + k * (w - 1.2) : w - .6 - (k - 1) * (w - 1.2); RR(a - .19, k < 1 ? .2 : h - .56, .38, .3, .06, COCHES[(i * 5) % 6]); } x.restore(); }
    if (!abajo) for (const m of dd.L('parada')) { const k = t % 11, Y = m.y + 1.6, L = curva([[m.x - 16, 49 + dv], [m.x - 1.3, 49 + dv], [m.x - 1.3, Y], [m.x + 5.3, Y], [m.x + 5.3, 49 + dv], [m.x + 20, 49 + dv]]), z = k < 2 ? .5 * (1 - (1 - k / 2) ** 2) : k < 7 ? .5 : .5 + .5 * ((k - 7) / 2) ** 2; if (k < 9) { const g = rodea(sobre(L, z)); autobus(g[0], g[1], g[2], '#2a7fb8'); } }
    if (!abajo) cochesAutovia(t, n);
    if (!abajo) for (let i = 0, m = n > .5 ? 4 : 10; i < m; i++) { const d = i % 2 ? 1 : -1, z = ((t * 9 + i * 31 + rnd(i, 71) * 20) % 170), q = d > 0 ? z - 85 : 85 - z; if (q < 76 && vis(q, 48 + dv, 3)) { const b = (d > 0 ? 49 : 47) + dv; const g = rodea([q, b, d > 0 ? 0 : Math.PI]); i % 7 === 3 ? autobus(...g, '#d9473a') : auto(...g, COCHES[i % 6]); if (n > .15) luces.push([q + d * 1.8, b, 1.3, '255,244,210'], [q - d * .8, b, .4, '255,50,40']); } }
    if (!abajo) { for (const a of A.visitas) if (a.fase !== 'aire') vuelo(a, t, false, n); for (const a of s.aviones) if (s.t >= a.entrega) vuelo(a, t, true, n); } if (cae && !abajo) invierno(A, t); filas(); gente(A,t,o); equipaje(s, A, t, o); sucesos(A, t);
    if (abajo) equipaje(s, A, t, o);
    if (!abajo) { oscurecer(n, ll); brillos(n); if (cae) copos(cae); else lluvia(ll); if (P.sopla(s.t)) rachas(P.sopla(s.t)); niebla(A, t); } etiquetas(A, o.confort);
    if(s.misionBN?.puesto&&!s.misionBN.fin&&s.t>=s.misionBN.inicio){
      const m=dd.puestos.find(q=>q.id===s.misionBN.puesto);
      if(m){R(m.x,m.y,m.w,m.h,'#ffc45c88');texto('En obras',m.cx,m.cy,'#673602',12,'#fff0c1')}
    }
    if (o.confort) confort(o.confort);
    if (o.capa || o.seguir) lectores(A,o,t);
    else aforo=null;
    if(o.rastro?.length){
      x.save();x.setLineDash([.14,.12]);x.lineWidth=Math.max(.035,2/v.z);x.strokeStyle='#941544';
      x.beginPath();let ant;
      for(const z of o.rastro){
        if(z.piso===piso){
          if(!ant||ant.piso!==piso||Math.hypot(z.x-ant.x,z.y-ant.y)>3)x.moveTo(z.x,z.y);
          else x.lineTo(z.x,z.y);
        }
        ant=z;
      }
      x.stroke();x.restore();
    }
    globos();
    if (o.colas) marcaColas(o.colas);
    if (o.zonas) { x.globalAlpha = .4; for (let y = Y0; y < Y1; y++) for (let a = X0; a < X1; a++) { const q = dd.suelo[P.ix(a, y, piso)]; if (q) R(a, y, 1, 1, dd.intl.has(P.ix(a, y, piso)) ? '#7a4bb0' : q === 2 ? '#2f7cc0' : '#e6b93c'); } x.globalAlpha = 1; }
    if (o.reja) { x.strokeStyle = '#1c2c3826'; x.lineWidth = 1 / v.z; x.beginPath(); const Z = A.tierra || {}, { x0: a0, x1: a1 } = P.finca(A), c0 = Z.suroeste ? -30 : 0, c1 = Z.sureste ? 110 : 78, b1 = 46 + dv; for (let a = a0; a <= a1; a++) { x.moveTo(a, 8); x.lineTo(a, a < c0 || a > c1 ? 46 : b1); } for (let b = 8; b <= b1; b++) { x.moveTo(b > 46 ? c0 : a0, b); x.lineTo(b > 46 ? c1 : a1, b); } x.stroke(); }
    if (o.terreno) for (const k in P.TIERRAS) { const Q = P.TIERRAS[k]; if ((Q.req || []).some(q => !A.tierra[q]) || !P.seVende(k)) continue; const { w, h } = P.rectTierra(A, k), mia = A.tierra[k], ob = A.compras.find(q => q.k === k), X = Q.x0 + w / 2, Y = Q.y0 + h / 2; if (!mia && !ob) { x.globalAlpha = .28; R(Q.x0, Q.y0, w, h, '#a3195b'); x.globalAlpha = 1; } x.setLineDash([1, .6]); marco(Q.x0, Q.y0, w, h, mia ? '#ffffffb0' : '#a3195b', 3 / v.z); x.setLineDash([]); texto(Q.nombre, X, Y - 9 / v.z, '#1c2c38', 15, '#fff'); texto(mia ? 'Es tuya' : ob ? `Lista en ${Math.max(1, Math.ceil((ob.listo - s.t) / 1440))} días` : P.costeTierra(A, k).toLocaleString('es-ES') + ' €', X, Y + 10 / v.z, mia ? '#1d6b42' : '#7c1246', 13, '#fff'); }
    for (const id of o.malos || []) { const m = dd.ids.get(id); if (!m || !enPiso(m)) continue; const q = P.medidas(m), [a, b] = [m.x + q.w - .1, m.y + .1]; C(a, b, 9 / v.z, '#b02a1c'); texto('!', a, b, '#fff', 13); }
    if (o.sel) { const m = dd.ids.get(o.sel); if (m && enPiso(m)) { const q = P.medidas(m); marco(m.x - .1, m.y - .1, q.w + .2, q.h + .2, '#fff', 5 / v.z); marco(m.x - .1, m.y - .1, q.w + .2, q.h + .2, '#a3195b', 3 / v.z); } }
    if (o.marcados) for (const q of o.marcados) { R(q.x, q.y, q.w, q.h, '#a3195b59'); marco(q.x, q.y, q.w, q.h, '#fff', 5 / v.z); marco(q.x, q.y, q.w, q.h, '#a3195b', 3 / v.z); }
    if (o.fan) { const f = o.fan; for (const q of f.L) if (q.tipo || f.tipo) { x.globalAlpha = .75; objeto({ id: 0, tipo: q.tipo || f.tipo, x: q.x, y: q.y, r: q.tipo ? q.r : f.giro, tw: q.tw, th: q.th, con: q.con, listo: 0 }, true); } x.globalAlpha = .75; for (const q of f.L) { R(q.x, q.y, q.w, q.h, q.ok ? '#1d8a5b59' : '#b02a1c80'); marco(q.x, q.y, q.w, q.h, q.ok ? '#14532f' : '#b02a1c', 2 / v.z); } x.globalAlpha = 1; if (f.texto) { const q = f.L[f.L.length - 1]; texto(f.texto, cl(q.x + q.w / 2, v.x - an / v.z / 2 + 8, v.x + an / v.z / 2 - 8), Math.max(q.y - 14 / v.z, v.y - al / v.z / 2 + 1), f.mal ? '#b02a1c' : '#1d6b42', 14, '#fff'); } }
    if (o.cursor) marco(o.cursor[0], o.cursor[1], 1, 1, '#1f5f8b', 3 / v.z);
  }

  // Miniatura de un objeto para el menú de construcción
  const ICONOS = new Map();
  function icono(k, pl) {
    const nu = !pl && k.endsWith('*'), cla = pl || k; if (ICONOS.has(cla)) return ICONOS.get(cla); if (nu) k = k.slice(0, -1); const w0 = 168, h0 = 108, q = nuevoLienzo(w0, h0), tp = P.TIPOS[k], antes = x, z0 = v.z; x = q.getContext('2d'); const mp = pl && P.medidasPlano(pl), w = pl ? mp.w : tp ? tp.w : 6, h = pl ? mp.h : tp ? tp.h : 4, z = Math.min(w0 / (w + .5), h0 / (h + .5), 62); x.translate((w0 - w * z) / 2, (h0 - h * z) / 2); x.scale(z, z); const oc = ocupa; ocupa = 26;
    if (pl) for (const [tipo, a, b, r] of pl.L) objeto({ id: 0, tipo, x: a, y: b, r, listo: 0 }, true); else if (tp) objeto({ id: 0, tipo: k, x: 0, y: 0, listo: 0, mod: nu ? 1 : 0 }, true); else if (/^acab/.test(k)) { R(0, 0, 6, 4, T.acab[+k[4]] || T.publico); marco(.1, .1, 5.8, 3.8, '#ffffffa0', .12); } else if (k === 'copiar' || k === 'vender') { R(0, 0, 6, 4, T.publico); for (const a of [.6, 2.6]) objeto({ id: 0, tipo: 'asientos', x: a, y: 1.4, listo: 0 }, true); x.setLineDash([.3, .2]); marco(.35, .7, 5.3, 2.4, k === 'copiar' ? '#1f6fa3' : '#b02a1c', .14); x.setLineDash([]); } else if (k === 'fila') { R(0, 0, 6, 4, T.publico); for (const [y, a, b] of [[.6, 1, 5.6], [1.6, .4, 4.6], [2.6, 1.4, 5.6], [3.5, .4, 5.6]]) { linea('#a3195b', .12, [a, y], [b, y]); C(a, y, .15, '#3a4650'); C(b, y, .15, '#3a4650'); } for (let i = 0; i < 5; i++) { C(1.2 + i * .8, 1.1, .26, ROPA[i % 8]); C(1.2 + i * .8, 2.1, .26, ROPA[(i + 3) % 8]); } } else if (k === 'derribo') { R(0, 0, 6, 4, T.hierba); R(0, 0, 3.4, 4, T.publico); vallas(3, .4, 2.6, 3.2); excavadora(4, 2); } else if (k === 'satelite') { R(0, 0, 6, 4, T.hierba); R(0, 2.9, 6, 1.1, T.publico); marco(-.2, 2.9, 6.4, 1.4, '#27343d', .2); R(1.2, .5, 3.6, 1.2, T.embarque); marco(1.2, .5, 3.6, 1.2, '#27343d', .2); x.setLineDash([.2, .16]); linea('#2f5f96', .2, [3, 1.8], [3, 2.8]); x.setLineDash([]); } else if (k === 'duty' || k === 'noduty') { for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) R(i, j, 1.01, 1.01, k === 'noduty' && i > 2 ? T.embarque : (i + j) % 2 ? '#e9cf94' : '#f1dcae'); const h = k === 'duty' ? 6 : 3; for (const y of [.15, 3.45]) { R(.1, y, h - .2, .4, '#6b2442'); for (let i = 0; i < h * 2 - 1; i++) R(.3 + i * .48, y + .09, .26, .22, ['#e6b93c', '#d9e6ea', '#c2683a', '#7fb3a0'][i % 4]); } for (let i = 0; i < h / 2; i++) C(1 + i * 1.8, 2 + (i % 2) * .4, .3, ROPA[i]); } else { R(0, 0, 6, 4, k === 'embarque' ? T.embarque : T.publico); if (k === 'edificio') { R(3.6, 0, 2.4, 4, T.tierra); vallas(3.6, 0, 2.4, 4); } marco(.15, .15, 5.7, 3.7, '#27343d', .3); marco(.15, .15, 5.7, 3.7, '#eef2f3', .18); }
    x = antes; ocupa = oc; v.z = z0; const u = q.toDataURL(); ICONOS.set(cla, u); return u;
  }

  // ---------- Ratón, dedos y rueda ----------
  const celda = e => { const q = aMundo(e.offsetX, e.offsetY); return [cl(Math.floor(q[0]), X0, X1 - 1), cl(Math.floor(q[1]), Y0, Y1 - 1)]; };
  c.addEventListener('contextmenu', e => e.preventDefault());
  c.addEventListener('keydown', () => { c.style.outline = ''; }); c.addEventListener('pointerdown', e => { c.style.outline = 'none'; c.focus({ preventScroll: true }); c.setPointerCapture(e.pointerId); dedos.set(e.pointerId, [e.offsetX, e.offsetY]); if (dedos.size > 1) { if (ges && ges.usa) ev.cancela && ev.cancela(); ges = { mueve: 99 }; return; } const usa = e.button === 0 && ev.activa && ev.activa(); ges = { usa, x: e.offsetX, y: e.offsetY, mueve: 0, boton: e.button }; if (usa) ev.empieza(celda(e)); });
  c.addEventListener('pointermove', e => {
    const p = dedos.get(e.pointerId); if (!p) { if (ev.pasa) ev.pasa(celda(e)); return; } const otro = [...dedos].find(([i]) => i !== e.pointerId), dx = e.offsetX - p[0], dy = e.offsetY - p[1]; dedos.set(e.pointerId, [e.offsetX, e.offsetY]);
    if (otro) { const q = otro[1], a = Math.hypot(p[0] - q[0], p[1] - q[1]), b = Math.hypot(e.offsetX - q[0], e.offsetY - q[1]); if (a > 5) zoom(b / a, (q[0] + e.offsetX) / 2, (q[1] + e.offsetY) / 2); return; }
    if (ges && ges.usa) { ev.sigue(celda(e)); return; } if (ges) ges.mueve += Math.abs(dx) + Math.abs(dy); tocado = true; v.x -= dx / v.z; v.y -= dy / v.z; limitar();
  });
  const suelta = e => { if (!dedos.delete(e.pointerId) || dedos.size || !ges) return; const g = ges; ges = null; if (g.usa) e.type === 'pointerup' ? ev.acaba(celda(e)) : ev.cancela(); else if (e.type === 'pointerup' && g.mueve < 6) g.boton === 2 ? ev.derecho() : ev.toca(celda(e),multitud.buscar(...aMundo(e.offsetX,e.offsetY),Math.max(.43,8/v.z))); };
  c.addEventListener('pointerup', suelta); c.addEventListener('pointercancel', suelta); c.addEventListener('pointerleave', () => { if (!dedos.size && ev.sale) ev.sale(); });
  c.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0018)), e.offsetX, e.offsetY); }, { passive: false });
  function ver(id) { if (!S) return; const m = P.calc(S.apt).ids.get(id); if (!m) return; const q = P.medidas(m); v.x = m.x + q.w / 2; v.y = m.y + q.h / 2; v.z = Math.max(v.z, 16); tocado = true; limitar(); }
  function mirar(a, b, w, h) { medir(); if (!an) return; v.x = a + w / 2; v.y = b + h / 2; v.z = Math.min(an / (w + 6), al / (h + 6)); tocado = true; limitar(); }
  return { COLOR, posicion:()=>({...v}), restaurar:q=>{Object.assign(v,q);tocado=true;limitar()}, ubicacion:id=>multitud.get(id)||(foco&&foco.id===id&&foco.x!=null?foco:undefined), foco:id=>foco&&foco.id===id?foco:null, visibles:()=>multitud.todos(), camiones:()=>moviles, mirar, pintar, icono, clima, zoom, encuadre, ver, eventos: o => ev = o, pantalla: (a, b) => { const q = aPant(a, b), r = c.getBoundingClientRect(); return [q[0] + r.x, q[1] + r.y]; } };
})();
