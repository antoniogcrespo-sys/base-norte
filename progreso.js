// Pantallas de Investigación y del panel «Cómo ganar más».
window.Progreso = (function () {
  const D = DATOS, M = Motor, L = M.lab, K = M.LAB, P = Aeropuerto, R = K.RAMAS, Q = K.PROYECTOS; let U, S, memo = {}, lado = 'apt';
  const LADOS = { apt: ['El aeropuerto', ['apt', 'pla', 'neg', 'exp']], cia: ['La compañía', ['op', 'com']] };
  const uno = (n, a, b) => `${U.num(n)} ${Math.round(n) === 1 ? a : b}`, mas = n => (Math.round(n) > 0 ? '+' : '') + U.eur(n);
  // Se recalcula solo cuando cambia algo que influya
  const clave = () => { const s = S(); return JSON.stringify([Math.floor(s.t / M.DIA), s.etapa, s.aviones.map(a => [a.id, a.modelo, a.cab, a.propio, a.plan.map(p => [p.dest, p.dia, p.dep])]), Object.entries(s.rutas).map(([d, r]) => [d, r.precio]), s.apt.contratos.length, s.apt.ofertas.map(q => q.id), s.ops, s.lab, s.cia.serv, s.cia.ali, s.apt.rev]); };
  function guarda(que, f) { const k = clave(), m = memo[que]; return m && m.k === k ? m.v : (memo[que] = { k, v: f() }).v; }

  // ---------- Cómo ganar más ----------
  function ganar() {
    const s = S(); if (s.fin) return ''; const { btn, eur } = U, I = guarda('ideas', () => M.asesor.ideas(s)).slice(0, 6), m = Math.max(1, ...I.map(x => x.sem));
    if (!s.aviones.some(a => a.plan.length)) return '';
    return `<section class="ganar"><h3>Cómo ganar más</h3>${I.length ? `<p class="gris">Cada idea se ha ensayado por separado con tu compañía de hoy. Las cifras son lo que sumarías por semana y no se pueden sumar entre sí.</p><ol>${I.map(x => `<li><div><strong>${U.esc(x.titulo)}</strong><p>${U.esc(x.texto)}${x.coste ? ` <span class="gris">Cuesta ${eur(x.coste)} de entrada${x.lento ? '' : `: lo recuperas en ${uno(Math.ceil(x.coste / x.sem), 'semana', 'semanas')}`}.</span>` : ''}${x.ojo ? ' <span class="mal">Te quedaría poco dinero para aguantar las primeras semanas: mejor espera a tener más caja.</span>' : ''}</p></div><span class="barra-g"><i style="width:${x.sem / m * 100}%"></i></span><span class="val bien">${mas(x.sem)}</span>${btn(x.a, x.v || '', x.t)}</li>`).join('')}</ol>` : '<p>No veo ninguna mejora clara: horarios, precios y puestos están bien aprovechados.</p>'}</section>`;
  }

  const mejores = (n, sin = []) => { const s = S(); return s.fin || !s.aviones.some(a => a.plan.length) ? [] : guarda('ideas', () => M.asesor.ideas(s)).filter(x => !sin.includes(x.id)).slice(0, n); };

  // ---------- Investigación ----------
  const ahorro = x => x.sem == null ? '' : x.sem > 50 ? `<p class="bien">${mas(x.sem)} por semana con tu compañía de hoy</p>` : '<p class="gris">Hoy apenas te aportaría dinero.</p>';
  function tarjeta(x) {
    const s = S(), { btn, eur } = U, q = Q[x.id], cur = s.lab.cur === x.id, sem = Math.ceil(x.faltan / 7);
    const im = dibujo(q); if (x.hecho) return `<article class="proy hecho" id="p-${x.id}">${im}<h4>${q.nombre}</h4><p>${q.da}</p><p class="bien">Terminado</p></article>`;
    const luego = Object.keys(Q).filter(i => Q[i].pide === x.id), abre = luego.length ? `<p class="gris">Abre paso a ${luego.map(i => Q[i].nombre.toLowerCase()).join(' y ')}.</p>` : '', cola = x.enCola >= 0 ? `<p>${x.enCola ? `Número ${x.enCola + 1} en la cola.` : 'Es el siguiente de la cola.'}</p>` : '', poner = x.cabeCola ? btn('encola', x.id, 'Poner en cola') : '';
    const pie = cur ? `<progress max="${q.sem * 7}" value="${x.dias}" aria-label="Avance"></progress><p>En marcha: ${uno(x.faltan, 'día', 'días')} para terminar.</p>` : !x.libre ? `<p class="gris">Antes: ${Q[q.pide].nombre.toLowerCase()}.</p>${cola}${poner ? `<div class="acc">${poner}</div>` : ''}` : `${cola}<div class="acc">${poner}${btn('investiga', x.id, s.lab.cur ? 'Hacerlo ya' : x.dias ? 'Continuar' : 'Investigar', x.mejor && !s.lab.cur ? 'pri' : '', s.fin || s.caja < x.coste ? 'disabled' : '')}</div>`;
    return `<article class="proy${x.libre || cur ? '' : ' lejos'}${cur ? ' cur' : ''}" id="p-${x.id}">${im}<h4>${q.nombre}${x.mejor && !s.lab.cur ? ' <span class="chapita">Recomendado</span>' : ''}</h4><p>${q.da}</p>${ahorro(x)}${x.nota ? `<p class="gris">${x.nota}</p>` : ''}<p class="gris">${eur(x.coste)} por semana, ${uno(sem, 'semana', 'semanas')}.${x.vuelve ? ` Recuperas todo en ${uno(x.vuelve, 'semana', 'semanas')}.` : ''}</p>${abre}${pie}</article>`;
  }
  // Miniatura de lo que desbloquea cada proyecto
  const tipoDe = q => q.abre && Object.keys(P.TIPOS).find(k => P.TIPOS[k].lab === q.abre), modDe = q => q.abre && Object.keys(P.MODERNO).find(k => P.MODERNO[k].lab === q.abre);
  const dibujo = q => { const k = tipoDe(q) || modDe(q) && modDe(q) + '*' || { digital: 'cartel' }[Object.keys(Q).find(i => Q[i] === q)]; return k ? `<img src="${Plano.icono(k)}" alt="" width="84" height="54">` : ''; };
  // Lo que ya está investigado y todavía no se ha puesto en el aeropuerto
  function listo() {
    const s = S(), { btn, eur } = U, A = s.apt, L = [];
    for (const id of s.lab.hechos) { const q = Q[id], k = tipoDe(q), T = k && P.TIPOS[k]; if (T && !A.objs.some(m => m.tipo === k)) L.push([k, T.nombre, `Construir: ${eur(T.coste)}`, 'necesito', k]); else if (modDe(q)) { const F = P.sinModerno(A, q.abre); if (F.length) L.push([modDe(q) + '*', P.MODERNO[modDe(q)].nombre, `Para ${F.length === 1 ? 'uno' : F.length} de los que tienes`, 'aModernos', '']); } else if (q.abre === 'este' && !A.tierra.este && !A.compras.some(c => c.k === 'este')) L.push([null, 'Parcela este', eur(P.costeTierra(A, 'este')), 'aTerreno', '']); else if (q.abre === 'pista2' && !A.p2 && !A.p2Obra) L.push([null, 'Segunda pista', eur(P.PISTA2.coste), 'aTerreno', '']); }
    return L.length ? `<section class="listo"><h3>Ya puedes usarlo en tu aeropuerto</h3><p class="gris">Está investigado y aún no lo has puesto. Es opcional.</p><div class="obras">${L.map(([k, n, c, a, v]) => btn(a, v, `${k ? `<img src="${Plano.icono(k)}" alt="" width="84" height="54">` : ''}<span>${n}</span><span>${c}</span>`)).join('')}</div></section>` : '';
  }
  function enfoca(id) { if (Q[id]) { const z = Object.keys(LADOS).find(k => LADOS[k][1].includes(Q[id].rama)); if (z !== lado||filtro!=='todo'||rama) { filtro='todo';rama='';lado = z; U.pintar(); } } const e = document.getElementById('p-' + id); if (!e) return; if(e.closest('details'))e.closest('details').open=true; e.scrollIntoView({ block: 'center' }); e.classList.add('mira'); }
  let filtro='todo', rama='';
  function investigacion() {
    const s = S(), { btn, eur } = U, I = guarda('lab', () => L.lista(s)), c = I.find(x => x.id === s.lab.cur), m = I.find(x => x.mejor), n = s.lab.hechos.length, cola = L.cola(s);
    const tit = c ? `Investigas «${Q[c.id].nombre.toLowerCase()}». Quedan ${uno(c.faltan, 'día', 'días')} y ${eur(c.resta)}.` : n === I.length ? 'Has completado toda la investigación.' : 'No hay ningún proyecto en marcha.';
    return `<div class="ancho"><h2>Investigación</h2><p class="titular">${tit}</p><p class="gris" style="max-width:75ch">Un proyecto cada vez; los demás pueden esperar en una cola y empiezan solos. Se paga día a día y puedes parar o cambiar sin perder lo avanzado. No es obligatorio: todo lo que ya usas sigue disponible. Con más aviones cuesta algo más, porque hay que formar a más gente, pero también ahorras más.</p>${c ? `<div class="acc">${btn('paralab', '', 'Parar el proyecto')}${s.caja < c.coste / 7 ? '<span class="mal">Está detenido: no hay dinero en caja.</span>' : ''}</div>` : m ? `<div class="acc">${btn('investiga', m.id, `Empezar por «${Q[m.id].nombre.toLowerCase()}»`, 'pri', s.fin || s.caja < m.coste ? 'disabled' : '')}<span class="gris">Es lo que antes recuperas.</span></div>` : ''}
    ${cola.length ? `<h3>Después, por orden</h3><ol class="colalab">${cola.map(id => `<li><span>${Q[id].nombre}</span>${btn('desencola', id, 'Quitar', '', `aria-label="Quitar de la cola: ${Q[id].nombre}"`)}</li>`).join('')}</ol>` : ''}${listo()}
    <div class="fichas" role="group" aria-label="Qué quieres mejorar" style="margin-top:22px">${Object.entries(LADOS).map(([k, [t, B]]) => { const Z = I.filter(x => B.includes(Q[x.id].rama)); return btn('ladolab', k, `${t} (${Z.filter(x => x.hecho).length} de ${Z.length})`, '', `aria-pressed="${lado === k}"`); }).join('')}</div>
    <div class="bn-line"><label>Problema <select id="labTema"><option value="">Todos</option>${LADOS[lado][1].map(k=>`<option value="${k}" ${rama===k?'selected':''}>${R[k].nombre}</option>`).join('')}</select></label>
    <label>Inversión <select id="labFiltro">${Object.entries({todo:'Todas',bajo:'Hasta 50.000 € pendientes',pronto:'Retorno en un año',libre:'Disponibles'}).map(([k,t])=>`<option value="${k}" ${filtro===k?'selected':''}>${t}</option>`).join('')}</select></label></div>
    <div class="ramas">${Object.entries(R).filter(([k]) => LADOS[lado][1].includes(k)&&(!rama||rama===k)).map(([k, r]) => `<section><h3>${r.nombre}</h3><p class="gris">${r.lema}</p>${familia(I.filter(x=>Q[x.id].rama===k))}</section>`).join('')}</div></div>`;
  }
  function familia(L){
    const l=L.filter(x=>filtro==='todo'||!x.hecho&&(filtro==='bajo'?x.resta<=50000:filtro==='pronto'?x.vuelve>0&&x.vuelve<=52:x.libre));
    const tarde=x=>!x.hecho&&x.vuelve>104&&x.id!==S().lab.cur, t=l.filter(tarde);
    return l.length?l.filter(x=>!tarde(x)).map(tarjeta).join('')+(t.length?`<details><summary>Más adelante · ${t.length}</summary>${t.map(tarjeta).join('')}</details>`:''):'<p>Sin coincidencias.</p>';
  }
  document.addEventListener('change',e=>{if(e.target.id==='labTema'){rama=e.target.value;U.pintar()}if(e.target.id==='labFiltro'){filtro=e.target.value;U.pintar()}});
  const ACC = {
    'g-volar': () => { const n = M.asesor.llenar(S()); U.hecho(n ? { ok: true } : { ok: false, msg: 'No quedan huecos que mejoren el resultado.' }, `Añadidos ${uno(n, 'vuelo', 'vuelos')}.`); }, 'g-precio': () => { const r = M.asesor.precios(S()); U.hecho(r, `Precio cambiado en ${uno(r.n, 'ruta', 'rutas')}.`); },
    'g-podar': () => { const n = M.asesor.podar(S()); U.hecho({ ok: true }, `${uno(n, 'vuelo quitado', 'vuelos quitados')}.`); },
    'g-aerolineas': () => { Taller.pestana('aerolineas'); U.ir('aeropuerto'); }, investiga: v => U.hecho(L.empezar(S(), v), `Proyecto en marcha: ${Q[v].nombre.toLowerCase()}.`), ladolab: v => { rama=''; lado = v; U.pintar(); }, encola: v => U.hecho(L.encolar(S(), v), 'Añadido a la cola.'), desencola: v => U.hecho(L.desencolar(S(), v), 'Quitado de la cola.'), aModernos: () => { Taller.modernos(); U.ir('aeropuerto'); }, aTerreno: () => { Taller.pestana('terreno'); U.ir('aeropuerto'); }, paralab: () => U.hecho(L.parar(S()), 'Proyecto parado. Lo avanzado se guarda.')
  };
  return { enfoca, ganar, mejores, investigacion, ACC, init: u => { U = u; S = u.s; }, reset: () => memo = {} };
})();
