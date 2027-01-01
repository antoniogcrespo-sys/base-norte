// Pantalla «En venta»: los aeropuertos que puedes comprar, su inspección y la mudanza
window.Mercado = (() => {
  const D = DATOS, M = Motor, P = Aeropuerto, V = M.ven; let U;
  const sn = (n, a, b) => `${U.num(n)} ${n === 1 ? a : b}`, lista = L => `<ul class="puntos">${L.map(q => `<li>${q}</li>`).join('')}</ul>`;
  // Plano en pequeño, hecho con las mismas casillas que el aeropuerto de verdad
  const COLOR = { pasajeros: '#2f6f9f', comodidad: '#7ba35d', negocio: '#c2683a', equipaje: '#7a5c99', ayuda: '#2c9b8a', edificio: '#59656d', exterior: '#c9c2ad', accesos: '#c9c2ad' };
  function mini(c) {
    const A = V.muestra(c), B = D.base(c + '-' + V.LISTA[c].tam + 'v'), r = (x, y, w, h, f, o = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${o}/>`, L = [r(0, 0, 78, 51, B.paisaje === 'alpes' ? '#9fbf86' : '#a9be8b')];
    if (B.mar) L.push(r(0, 0, 78, 3, '#8fbfd0')); if (B.paisaje === 'alpes') for (let i = 0; i < 9; i++) L.push(`<path d="M${i * 9 - 3} 3l6-${4 + i % 3}l6 ${4 + i % 3}z" fill="#8a9a8c"/>`); for (const [q, a, b, x, y] of B.cerrado || []) L.push(r(a, b, x - a + 1, y - b + 1, q === 'agua' ? '#8fbfd0' : '#a39b88'));
    L.push(r(2, 4, 75, 4, '#56606a'), `<path d="M6 6h68" stroke="#fff" stroke-width=".4" stroke-dasharray="3 2"/>`, r(0, 46, 78, 4, '#7c858b'));
    for (let y = 8; y < 46; y++) for (let x = 0; x < 78; x++) { const k = A.suelo[P.ix(x, y)]; if (k === '0') continue; let n = x; while (A.suelo[P.ix(n, y)] === k) n++; L.push(r(x, y, n - x, 1.05, k === '2' ? '#dbe9f4' : '#f6f1e4')); x = n - 1; }
    for (const m of A.objs) { const q = P.medidas(m), T = P.TIPOS[m.tipo]; L.push(m.tipo === 'rodaje' ? r(m.x, m.y, q.w, q.h, '#7c858b') : m.tipo.startsWith('puesto') ? r(m.x, m.y, q.w, q.h, '#c3c9cb', 'stroke="#fff" stroke-width=".4"') : r(m.x + .1, m.y + .1, q.w - .2, q.h - .2, T.grupo === 'plataforma' ? '#8d979c' : COLOR[T.grupo] || '#59656d', 'rx=".3"')); }
    return `<svg class="mini" viewBox="0 0 78 51" role="img" aria-label="Plano de ${U.esc(B.nombre)}: pista arriba, terminal en el centro y carretera abajo">${L.join('')}</svg>`;
  }
  function mio(s) {
    const T = V.tuyo(s); return `<section class="trato"><h3 style="margin-top:0">${U.esc(D.BASE.nombre)}, tu aeropuerto</h3>${T.semanas ? `<dl class="datos"><dt>Te darían por él</dt><dd><strong>${U.eur(T.valor)}</strong></dd><dt>Por lo que gana</dt><dd>${U.eur(T.porNeto)}</dd><dt>Por lo que has construido</dt><dd>${U.eur(T.porObra)}</dd></dl><p class="gris">Son ${V.SEMANAS} semanas de lo que gana el aeropuerto, ahora ${U.eur(T.neto)} por semana, más el ${Math.round(V.OBRA * 100)} % de lo construido. Lo que gane tu aerolínea no cuenta: va contigo.</p>` : '<p class="gris">Su precio se sabrá cuando cierres la primera semana.</p>'}</section>`;
  }
  function tarjeta(f) {
    const B = f.B, e = U.eur; return `<article class="ficha venta"><h3>${U.esc(B.nombre)}</h3><p class="gris">${f.V.real}</p>${mini(f.cod)}<p>${f.V.lema}</p>
    <dl class="datos"><dt>Precio</dt><dd>${f.rebaja ? `<s class="gris">${e(f.lista)}</s> ` : ''}<strong>${e(f.precio)}</strong></dd><dt>Gana al año</dt><dd>${e(Math.round(f.cuentas.neto * 52 / 1e4) * 1e4)}</dd><dt>Viajeros por semana</dt><dd>${U.num(f.cuentas.pax)}</dd><dt>Vuelos al día</dt><dd>${f.V.vuelos.length}</dd><dt>Pista</dt><dd>${U.num(B.pista)} m${B.ampliar.length ? '' : ', no se puede alargar'}</dd></dl>
    <h4>A favor</h4>${lista(f.V.bien)}<h4>Problemas</h4><ul class="puntos">${f.V.problemas.map(([t, x]) => `<li><strong>${t}.</strong> ${x}</li>`).join('')}</ul>
    ${f.insp ? `<h4>Lo que encontró la inspección</h4>${f.ocultos.length ? `<ul class="puntos">${f.ocultos.map(q => `<li><strong>${q.nombre}.</strong> ${q.texto} <span class="bien">Te rebajan ${e(q.cuesta)}.</span></li>`).join('')}</ul>` : '<p class="bien">Nada escondido: lo que ves es lo que hay.</p>'}` : '<p class="gris">Puede haber problemas que no se ven. Si pides una inspección, lo que aparezca se descuenta del precio. Si no, lo descubrirás al llegar.</p>'}
    ${f.msg ? `<p class="mal">${f.msg}</p>` : `<p>Con la venta del tuyo ${f.venta >= f.precio ? `te sobrarían <b class="bien">${e(f.venta - f.precio)}</b>` : `tendrías que poner <b>${e(f.precio - f.venta)}</b>`}.</p>`}
    <div class="acc">${U.btn('venMira', f.cod, 'Ver la mudanza', 'pri')}${f.insp ? '' : U.btn('venInsp', f.cod, U.confirma() === 'venInsp-' + f.cod ? 'Confirmar' : `Inspeccionar por ${e(V.INSPECCION)}`, '', U.s().caja < V.INSPECCION || U.s().fin ? 'disabled' : '')}</div></article>`;
  }
  function pantalla() {
    const s = U.s(); if (!V.on(s)) return `<div class="ancho tapa"><h2>Aeropuertos en venta</h2><p>${s.desafio ? 'Durante un desafío no se puede cambiar de aeropuerto.' : 'Comprar otro aeropuerto es cosa de las partidas que empiezan «Con el aeropuerto». Esta empezó con tu primer avión.'}</p></div>`;
    V.apunta(s).visto = 1; const L = V.mercado(s), Q = V.reg(s).pasado;
    return `<div class="ancho"><h2>Aeropuertos en venta</h2><p class="intro">Solo se lleva un aeropuerto a la vez: para comprar otro, vendes el tuyo y te mudas. Los que están en venta ya funcionan, cada uno con sus problemas por arreglar.</p>${mio(s)}${L.length ? `<div class="cols ventas">${L.map(tarjeta).join('')}</div>` : '<p>Ahora mismo no queda ninguno en venta: ya has pasado por todos.</p>'}${Q.length ? `<h3>Aeropuertos que has llevado</h3><ul class="puntos">${Q.map(q => `<li><strong>${U.esc(q.nombre)}.</strong> ${sn(q.semanas, 'semana', 'semanas')}. Lo vendiste por ${U.eur(q.venta)}.</li>`).join('')}</ul>` : ''}</div>`;
  }
  // Todo lo que pasa antes de decir que sí
  function dialogo(c, error) {
    const s = U.s(), m = V.mudanza(s, c), e = U.eur, aire = s.eco.fase === 'aire', nom = L => L.map(a => `${U.esc(a.nombre)} (${D.MODELOS[a.modelo].corto})`).join(', '), viene = ['Lo que has investigado', s.eco.lic || aire ? 'La licencia para volar' : '', aire ? `Tu aerolínea, con su dinero, sus colores y sus tripulaciones` : '', m.cabe.length ? `${sn(m.cabe.length, 'avión', 'aviones')}: ${nom(m.cabe)}` : '', s.prestamo ? `Tu deuda de ${e(s.prestamo)}` : '', 'Parte de la confianza de las aerolíneas que ya te conocen'].filter(Boolean);
    const queda = [`${sn(m.contratos, 'contrato', 'contratos')} con otras aerolíneas, y lo que tuvieras alquilado`, 'El edificio, las parcelas y todo lo construido', m.rutas ? `${sn(m.rutas, 'ruta propia', 'rutas propias')}: tendrás que abrir otras desde allí` : '', m.vuelve.length ? `${sn(m.vuelve.length, 'avión que no cabe', 'aviones que no caben')}: ${nom(m.vuelve)}. ${m.vendidos ? `Los tuyos se venden por ${e(m.vendidos)}, para la aerolínea` : 'Se devuelven sin pagar nada'}` : '', m.acc ? `Tus acciones de otras compañías: se venden por ${e(m.acc)}, para la aerolínea` : '', s.eco.subs.length ? 'Las subvenciones que cobras' : ''].filter(Boolean);
    U.dialogo(`<h2>Mudarse a ${U.esc(m.B.nombre)}</h2>${error ? `<p class="mal" role="alert">${error}</p>` : ''}<dl class="datos"><dt>En caja</dt><dd>${e(s.caja)}</dd><dt>Vendes ${U.esc(D.BASE.nombre)}</dt><dd class="bien">+${e(m.venta)}</dd><dt>Compras ${U.esc(m.B.nombre)}</dt><dd>−${e(m.precio)}</dd><dt>Empiezas con</dt><dd><strong>${e(m.queda)}</strong></dd></dl>
    <div class="cols"><section><h3>Viene contigo</h3>${lista(viene)}</section><section><h3>Se queda allí</h3>${lista(queda)}</section></div>${m.insp ? '' : '<p class="mal">No has pedido la inspección. Si hay algo escondido, lo pagarás tú.</p>'}${m.msg ? `<p class="mal">${m.msg}</p>` : ''}<p class="gris">Antes de mudarte se guarda la partida tal como está, en Partidas. Puedes volver a ella cuando quieras.</p>
    <form method="dialog" class="acc">${U.btn('venSi', c, 'Vender y mudarme', 'pri', `type="button" ${m.puede ? '' : 'disabled'}`)}<button>Ahora no</button></form>`); document.getElementById('dlg').classList.add('ancha');
  }
  // Avisos de la pantalla Semana
  function pendiente(s) {
    if (!V.on(s) || s.fin || s.eco.fase === 'elige') return []; const L = [], d = P.calc(s.apt);
    if (D.BASE.nieve) { const f = ['quitanieves', 'deshielo'].filter(k => !d.L(k).length && !s.apt.objs.some(m => m.tipo === k)); let n = 0; const l = s.t - s.t % M.DIA; for (let i = 0; i < 7 - Math.floor(s.t % M.SEM / M.DIA); i++) if (P.nieva(l + i * M.DIA + 600)) n++; if (n && f.length) L.push({ tono: 'mal', titulo: n === 1 ? 'Esta semana nevará un día' : `Esta semana nevará ${n} días`, texto: `Te falta ${f.length === 2 ? 'un garaje de quitanieves y un equipo de deshielo' : f[0] === 'quitanieves' ? 'un garaje de quitanieves' : 'un equipo de deshielo'}: saldrán tarde muchos vuelos.`, a: 'necesito', v: f[0], t: 'Construir' }); }
    if (!(s.eco.ven && s.eco.ven.visto) && V.mercado(s).some(f => f.puede)) L.push({ titulo: 'Ya puedes comprar otro aeropuerto', texto: 'Vendes el tuyo y te mudas. Mira cuáles hay y qué problemas tienen. No hay prisa.', a: 'ir', v: 'venta', t: 'Ver en venta' }); return L;
  }
  const ACC = {
    venInsp: c => U.dosPasos('venInsp-' + c, () => { const r = V.inspeccionar(U.s(), c); U.hecho(r, r.ok ? r.n ? `La inspección encontró ${sn(r.n, 'problema', 'problemas')}. Ya está descontado del precio.` : 'La inspección no encontró nada escondido.' : ''); }),
    venMira: c => dialogo(c), venSi: c => { const r = U.muda(c); if (!r.ok) dialogo(c, r.msg); }
  };
  return { init: u => { U = u; }, pantalla, pendiente, ACC };
})();
