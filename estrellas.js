// Pantallas de los desafíos: elegir uno, ver cómo vas y cerrar con las estrellas conseguidas
window.Estrellas = (() => {
  const M = Motor, DS = M.des(); let U, marcas, elegido = Object.keys(DS.LISTA)[0];
  const NOMBRE = ['Sin estrellas', 'Una estrella', 'Dos estrellas', 'Tres estrellas'], semanas = n => n === 1 ? '1 semana' : n + ' semanas';
  const pinta = (n, texto) => `<span class="estrellas" role="img" aria-label="${texto || NOMBRE[n]}">${[1, 2, 3].map(i => `<i class="${i <= n ? 'si' : ''}" aria-hidden="true">${i <= n ? '★' : '☆'}</i>`).join('')}</span>`;
  // Al empezar: todos están abiertos desde el principio
  function elegir() {
    return `<fieldset class="bases desafios"><legend>Elige un desafío</legend>${Object.entries(DS.LISTA).map(([id, T]) => { const n = marcas.de(id); return `<label class="base"><input type="radio" name="desafio" value="${id}" ${id === elegido ? 'checked' : ''}><span><strong>${T.nombre}</strong><em>${T.dificultad} · ${semanas(T.semanas)} ${pinta(n, 'Tu mejor resultado: ' + NOMBRE[n].toLowerCase())}</em></span><span class="det">${T.lema} <b>${T.reto}</b></span><ol class="det pide">${T.metas.map((m, i) => `<li>${pinta(i + 1)} ${DS.metaTexto(m)}</li>`).join('')}<li class="pista">${T.pista}</li></ol></label>`; }).join('')}</fieldset>`;
  }
  const valor = () => elegido = (document.querySelector('[name=desafio]:checked') || {}).value || elegido, marca = id => { if (DS.LISTA[id]) elegido = id; };
  // Se llama al guardar: las estrellas quedan aunque luego se borre la partida
  function apunta(s) { if (s.desafio && s.desafio.n) marcas.apunta(s.desafio.id, s.desafio.n); }
  const lista = (s, i) => `<ul class="condiciones">${DS.condiciones(s, i).map(c => `<li class="${c.ok ? 'ok' : ''}"><span>${c.ok ? '<b class="bien">Conseguido</b> ' : ''}${c.nombre}</span><span><strong>${c.texto}</strong> · pide ${c.falta}</span>${c.menos || !c.pide || c.ok ? '' : `<progress max="${c.pide}" value="${Math.max(0, Math.min(c.pide, c.v))}" aria-label="${c.nombre}"></progress>`}</li>`).join('')}</ul>`;
  function panel(s) {
    const d = s.desafio, T = DS.ficha(s); if (!T) return ''; const q = DS.quedan(s);
    if (d.fin) return `<section class="desafio"><h3>${T.nombre} ${pinta(d.n)}</h3><p>${d.n === 3 ? `Superado en ${semanas(d.sem)}.` : 'Desafío terminado.'} La partida sigue abierta: puedes continuar sin límite.</p><div class="acc">${U.btn('desRepite', '', d.n === 3 ? 'Elegir otro desafío' : 'Repetir o elegir otro')}</div></section>`;
    return `<section class="desafio"><h3>${T.nombre} ${pinta(d.n)}</h3><p>${T.reto} <b>${q === 1 ? 'Es la última semana.' : `Quedan ${semanas(q)}.`}</b></p><h4>Para ${['la primera', 'la segunda', 'la tercera'][d.n]} estrella</h4>${lista(s, d.n)}<p class="gris">${T.pista}</p>${d.n < 2 ? `<details><summary>Ver las tres metas</summary><ol class="pide">${T.metas.map((m, i) => `<li>${pinta(i + 1)} ${DS.metaTexto(m)}</li>`).join('')}</ol></details>` : ''}</section>`;
  }
  // Una vez por cada estrella nueva y otra al terminar
  function celebra() {
    const s = U.s(), d = s.desafio; if (!d || s.fin) return false; const v = d.n + (d.fin ? 10 : 0); if (v === (d.visto || 0)) return false; d.visto = v; U.guardar(); const T = DS.ficha(s);
    const t = d.n === 3 ? '¡Desafío superado!' : d.fin ? 'Fin del desafío' : d.n === 1 ? 'Primera estrella' : 'Segunda estrella';
    U.dialogo(`<div class="premio">${pinta(d.n)}<h2>${t}</h2><p>${d.n === 3 ? `«${T.nombre}», con las tres estrellas en ${semanas(d.sem)}.` : d.fin ? `«${T.nombre}» termina ${d.n ? 'con ' : ''}${NOMBRE[d.n].toLowerCase()}.` : `La has conseguido en «${T.nombre}». Quedan ${semanas(DS.quedan(s))} para la siguiente.`}</p></div>${d.n < 3 ? `<h3>${d.fin ? `Lo que faltaba para la ${['primera', 'segunda', 'tercera'][d.n]}` : 'Siguiente meta'}</h3>${lista(s, d.n)}` : ''}<div class="acc"><button class="pri" data-a="luego">Seguir jugando</button>${d.fin ? U.btn('desRepite', '', d.n === 3 ? 'Elegir otro desafío' : 'Repetir o elegir otro') : ''}</div>${d.fin ? '<p class="gris">La compañía es tuya: puedes continuar sin plazo ni metas.</p>' : ''}`); return true;
  }
  const init = (u, alm) => { U = u; marcas = Desafios.marcas(alm, 'base-norte-estrellas-v1'); };
  return { init, elegir, valor, marca, apunta, panel, celebra, ACC: { desRepite: () => { marca(U.s().desafio && U.s().desafio.id); U.nueva('desafios'); } } };
})();
