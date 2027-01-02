// Pantalla de la semana: informe, decisiones y botón de jugar. También lleva el paso de los días y el día en vivo.
window.Semana = (function () {
  const D = DATOS, M = Motor, R = M.ron, $ = i => document.getElementById(i), DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'], VEL = ['Pausa', 'Lenta', 'Normal', 'Rápida', 'Muy rápida'];
  let U, S, espera = 0, juego = null, tramo = null, txt = null;
  // La animación se puede apagar; empieza apagada solo si el equipo pide menos movimiento
  const anima = () => on() && (S().ron.anim == null ? !matchMedia('(prefers-reduced-motion:reduce)').matches : S().ron.anim), escena = () => !!juego && !juego.rapido;
  const on = () => !!S().ron, vivo = () => on() && S().ron.vivo, jugando = () => !!juego, may = t => t[0].toUpperCase() + t.slice(1), cuenta = (n, a, b) => `${U.num(n)} ${n === 1 ? a : b}`;
  const fecha = (t, o) => new Intl.DateTimeFormat('es-ES', Object.assign({ day: 'numeric', month: 'long', timeZone: 'UTC' }, o)).format(M.fecha(t)), lunes = s => Math.floor(s.t / M.SEM) * M.SEM, aMedias = s => s.t % M.SEM >= M.DIA || (s.t % M.SEM > 400 && !s.ron.vivo);
  const vuelosDia = (s, d) => s.aviones.reduce((n, a) => n + (a.entrega < lunes(s) + (d + 1) * M.DIA ? a.plan.filter(p => p.dia === d).length : 0), 0);

  // ---------- Cabecera ----------
  function cabecera(vel) {
    const s = S(), { btn } = U; let h;
    if (jugando()) h = `<span>Jugando ${DIAS[R.hoy(s)]}</span>${!juego.rapido?btn('pausaBN','',juego.pausaActiva?'Seguir':'Pausa'):''}${btn('saltar', '', 'Saltar')}`;
    else if (on() && !s.ron.vivo) h = btn('jugar', 1, aMedias(s) ? 'Terminar la semana' : 'Jugar la semana', 'pri', s.fin ? 'disabled' : '') + btn('verdia', R.hoy(s), `Ver el ${DIAS[R.hoy(s)]}`, '', s.fin ? 'disabled' : '');
    else h = `<div class="vel" role="group" aria-label="Velocidad">${VEL.map((t, i) => btn('vel', i, t, '', `aria-pressed="${i === vel}"`)).join('')}</div>${on() ? btn('jugar', 1, 'Terminar la semana', 'pri') : ''}`;
    if (!jugando() && U.deshace()) h += btn('deshacer', '', 'Deshacer', '', `title="Deshace el último cambio de horarios, rutas o precios"`);
    if (h !== txt) { const a = document.activeElement && document.activeElement.closest('#turno') && document.activeElement.dataset.k; $('turno').innerHTML = h; txt = h; if (a) { const e = $('turno').querySelector(`[data-k="${a}"]`); if (e) e.focus(); } }
    
  }

  // ---------- Pantalla ----------
  function dias(L, activo) { // siete días: vuelos y viajeros
    const m = Math.max(1, ...L.map(x => x.p)); return `<ol class="dias">${DIAS.map((n, d) => { const x = L.find(q => q.d === d); return `<li class="${x ? '' : 'falta'}${d === activo ? ' activo' : ''}"><b>${may(n).slice(0, 3)}<span class="resto">${n.slice(3)}</span></b><span class="col"><i style="height:${x ? x.p / m * 100 : 0}%"></i></span>${x ? `<span>${cuenta(x.p, 'viajero', 'viajeros')}</span><small>${x.v ? cuenta(x.v, 'trayecto', 'trayectos') + (x.t ? `, ${x.t} tarde` : '') : 'Sin vuelos'}</small>` : '<span>&nbsp;</span><small>&nbsp;</small>'}</li>`; }).join('')}</ol>`;
  }
  function informe(s) {
    const { btn, eur, esc, col } = U, H = s.historial, u = H[H.length - 1]; if (!u || s.t % M.SEM || u.fin && s.t - u.fin >= M.SEM) return ''; const mas = n => (Math.round(n) > 0 ? '+' : '') + eur(n);
    const I = M.informe(s, u, H[H.length - 2]), C = I.cambios.slice(0, 3), Q = R.sucesos(s).slice(0, 8), T = tramo && tramo.n > 1 ? tramo : null;
    return `<section class="parte"><h3>Cómo ha ido la semana pasada</h3><p class="titular">${u.result >= 0 ? 'Has ganado' : 'Has perdido'} <span class="${col(u.result)}">${eur(Math.abs(u.result))}</span>${I.dif != null ? `, ${eur(Math.abs(I.dif))} ${I.dif >= 0 ? 'más' : 'menos'} que la semana anterior` : ''}.</p>${T ? `<p>En las ${T.n} semanas seguidas: ${mas(T.total)}.${T.por ? ` Me he parado aquí: ${esc(T.por)}` : ''}</p>` : ''}
    ${ConfortVista.semana(s, u, H[H.length - 2])}
    ${u.malOn && u.mal ? `<p class="bn-line">Equipaje · ${cuenta(u.mal.s, 'maleta facturada', 'maletas facturadas')} · ${eur(u.mal.ing)} cobrados · ${u.mal.tar} tarde y ${u.mal.per} perdidas · ${eur(u.mal.rec + u.mal.gar)} en indemnizaciones</p>` : ''}
    ${u.asistidos?`<p class="bn-line">Asistencia a viajeros · ${u.asistidos} acompañamientos · ${eur(u.asistidos*6)} incluidos en personal.</p>`:''}
    ${cronica(s,u)}${Object.values(u.pactosBN||{}).map(q=>`<p class="bn-line">${esc(q.aer)} · ${q.n} visitas · ${eur(q.total)} · Espera media en seguridad de todo el aeropuerto ${(u.colas.control[1]/Math.max(1,u.colas.control[0])).toFixed(1)} min · ${u.sinPuestoBN||0} vuelos propios esperaron puesto · ${u.remolquesBN||0} reubicaciones en tierra (total semanal)</p>`).join('')}${s.ron.ult.length ? dias(s.ron.ult) : ''}<div class="cols">${C.length ? `<div><h4>Lo que más cambió</h4><ul class="cambios">${C.map(c => `<li><span>${c.d ? D.DESTINOS[c.d].nombre : c.nombre}<br><small>${may(c.por)}</small></span><span class="${col(c.dif)}">${mas(c.dif)}</span></li>`).join('')}</ul></div>` : ''}${Q.length ? `<div><h4>Qué ha pasado</h4><ul class="avisos">${Q.map(a => `<li class="${a.tipo === 'info' ? '' : a.tipo}">${esc(a.texto)}${a.n > 1 ? ` (${a.n} veces)` : ''}</li>`).join('')}</ul></div>` : ''}</div><div class="acc">${btn('ir', 'compania', 'Ver las cuentas')}</div></section>`;
  }
  // Selección breve de registros del cierre. Se puede consultar sin animación.
  function cronica(s,w) {
    const L=[], usados=new Set();
    function vuelo(titulo,e){
      if(!e||usados.has(e.pid+'-'+e.t))return;
      usados.add(e.pid+'-'+e.t);
      const anterior=e.anterior&&D.DESTINOS[e.anterior]?.nombre;
      const a=M.avion(s,e.av),p=a?.plan.find(q=>q.id===e.pid);
      const puerta=e.puerta&&Aeropuerto.calc(s.apt).ids.has(e.puerta);
      const cod=M.siglas(s.nombre)+' '+(100+e.pid%900);
      const texto=`${U.esc(cod)} → ${U.esc(D.DESTINOS[e.d]?.nombre||e.d)} · ${e.pax} viajeros. 
        ${e.retraso?e.retraso+' min de demora. Causa principal · '+U.esc(e.causa)+'.':'Salida puntual.'}
        ${e.arr?'Heredó '+e.arr+' min del vuelo anterior'+(anterior?' a '+U.esc(anterior):'')+'.':''}`;
      const botones=(p?U.btn('incidenciaBN',a.id+':'+p.id,'Revisar esta escala'):'')+
        (puerta?U.btn('puertaBN',e.puerta,'Localizar puerta'):'');
      L.push({t:e.t,titulo,texto,botones});
    }
    vuelo('Primera demora heredada',w.cadena);
    vuelo('Primer retraso de más de 15 minutos',w.primeraDemoraBN);
    vuelo('Mayor retraso',w.demora);
    vuelo('Embarque en autobús',w.busBN);
    vuelo('Primera salida',w.primera);
    if(w.obraBN)L.push({t:w.obraBN.t,titulo:'Obra terminada',texto:U.esc(w.obraBN.texto),botones:U.btn('ir','aeropuerto','Ver terminal')});
    L.sort((a,b)=>a.t-b.t);
    if(w.perdCon)L.push({t:null,titulo:'Conexiones',texto:w.perdCon+' enlaces perdidos en la semana.',botones:U.btn('ir','conexiones','Revisar enlaces')});
    if(!L.length)return '';
    return `<div class="bn-cronica"><div class="acc"><b>Momentos de la semana</b>
      ${L.map((q,i)=>U.btn('momentoBN',i,String(i+1),'',`aria-label="${q.titulo}" aria-pressed="${!i}"`)).join('')}
      ${L.length>1&&!matchMedia('(prefers-reduced-motion:reduce)').matches?U.btn('repetirBN','','Reproducir') :''}</div>
      ${L.map((q,i)=>`<article ${i?'hidden':''}><b>${q.t===null?'':may(DIAS[Math.floor(q.t/M.DIA)%7])+' · '+U.hora(q.t%M.DIA)+' · '}${q.titulo}</b><p>${q.texto}</p><div class="acc">${q.botones}</div></article>`).join('')}</div>`;
  }
  let pase=0;
  function momento(i,auto=false){
    clearTimeout(pase);
    const el=document.querySelector('.bn-cronica');
    if(!el)return;
    const L=[...el.querySelectorAll('article')], play=el.querySelector('[data-a=repetirBN]');
    L.forEach((q,j)=>q.hidden=j!==i);
    el.querySelectorAll('[data-a=momentoBN]').forEach((q,j)=>q.setAttribute('aria-pressed',j===i));
    if(!play)return;
    play.textContent=auto&&i<L.length-1?'Pausar':'Reproducir';
    if(auto&&i<L.length-1)pase=setTimeout(()=>{if(el.isConnected)momento(i+1,true)},3200);
  }
  function decisiones(s) {
    const { btn, eur, esc } = U, c = M.mundo.crisis(s), L = R.bandeja(s).filter(q => q.a !== 'vida').concat(Gestion.pendiente(s), Mercado.pendiente(s)).sort((a, b) => (b.tono === 'mal') - (a.tono === 'mal')), [I, R0] = M.con.aire(s, () => [Progreso.mejores(1, ['volar', 'precio', 'quitar', 'cambio', 'devolver']), Mesa.resumen()]);
    return `<section><div class="bn-decision"><h3>Tus decisiones</h3>${s.aviones.length ? btn('compararBN','','Comparar planes') : ''}</div>${L.length ? `<ul class="bandeja">${L.slice(0,1).map(x => `<li class="${x.tono || ''}"><div><strong>${esc(x.titulo)}</strong><p>${esc(x.texto)}</p></div>${btn(x.a, x.v, x.t)}</li>`).join('')}</ul>${L.length>1?`<details><summary>Otros pendientes (${L.length-1})</summary>${L.slice(1).map(x=>`<p>${esc(x.titulo)} · ${esc(x.texto)} ${btn(x.a,x.v,x.t)}</p>`).join('')}</details>`:''}` : ''}
    ${I.length || R0 ? `<h4>Ideas para ganar más</h4><ul class="bandeja">${R0}${I.map(x => `<li><div><strong>${esc(x.titulo)}</strong><p>${esc(x.texto)}${x.coste ? ` <span class="gris">Cuesta ${eur(x.coste)}.</span>` : ''}</p></div><span class="bien">+${eur(x.sem)} por semana</span>${btn(x.a, x.v || '', x.t)}</li>`).join('')}</ul>` : ''}${L.length || I.length || R0 ? '' : c ? '<p>Solo queda la crisis de arriba.</p>' : '<p>No hay nada pendiente. Puedes jugar la semana.</p>'}</section>`;
  }
  function crisis(s) { const c = M.mundo.crisis(s); return c ? `<article class="crisis"><h3>${c.titulo}</h3><p><strong>Decide antes de jugar la semana.</strong></p><p>${U.esc(c.texto)}</p>${U.salidas(c)}<p class="gris">En caja: ${U.eur(s.caja)}</p></article>` : ''; }
  function portada(s) {
    const w=s.historial.at(-1),o=M.objetivo(s),prev=s.historial.at(-2);
    const dato=(k,v)=>`<div><small>${k}</small><strong>${v}</strong></div>`;
    return `<div class="bn-summary">${dato(s.eco&&s.eco.fase==='aire'?'Caja del aeropuerto':'Caja',U.eur(s.caja))}${dato(ReformaVista.activa(s)?'Última semana abierto':'Último resultado',w?U.eur(w.result):'Sin cierre')}${dato('Cambio de caja',w?U.eur(w.caja-(prev?.caja??M.des().ficha(s)?.caja??s.eco?.caja0??DATOS.BASE.caja)):'—')}${dato('Puntualidad',w?.punt!=null?Math.round(w.punt*100)+' %':s.eco&&w?.visitas?Math.round(100-w.visTarde/w.visitas*100)+' %':'—')}</div>
    ${s.desafio?Estrellas.panel(s):''}${M.des().activo(s)?'':o?`<p class="bn-line"><b>${Gestion.tierra(s)?s.eco.lic?'Licencia conseguida':`Licencia · ${s.racha}/4 semanas`:`Etapa ${s.etapa} · ${s.racha}/4 semanas`}</b>${o.texto}. ${o.estado} ${U.btn('ir','objetivos','Ver objetivos','txt')}</p>`:'<p class="bn-line">Campaña superada · Juego libre</p>'}
    ${w&&w.result<0?`<p class="bn-loss">Pérdida de ${U.eur(-w.result)} · Alquiler ${U.eur(w.alq)}, estructura ${U.eur(w.estr)}, aeropuerto ${U.eur(w.netoApt)}. ${U.btn('ir','compania','Ver desglose','txt')}</p>`:''}`;
  }
  function pantalla() {
    const s = S(), { btn } = U; if (!on()) return ''; if (Gestion.elige(s)) return `<div class="ancho semana"><h2 id="tsem" tabindex="-1">Abre tu aeropuerto: ${D.BASE.nombre}</h2>${Gestion.semana(s)}</div>`; const l = lunes(s), h = R.hoy(s), rango = `Semana del ${fecha(l)} al ${fecha(l + 6 * M.DIA)}`;
    if (jugando()) { const T = s.t % M.SEM ? s.ron.dias : s.ron.ult; return `<div class="ancho semana"><h2 id="tsem" tabindex="-1">${rango}</h2><p id="titBN" class="titular">Jugando ${DIAS[h]}</p>${dias(T, h)}</div>`; }
    return `<div class="ancho semana"><h2 id="tsem" tabindex="-1">${rango}</h2>${s.fin ? '' : crisis(s)}${s.ron.n || s.fin ? '' : '<p class="gris intro">Juegas por semanas. Decide sin prisa: nada avanza hasta que pulses «Jugar la semana». También puedes ver cualquier día en vivo.</p>'}${s.ron.dias.length ? `<section><h3>Lo que llevas de semana</h3>${dias(s.ron.dias, h)}</section>` : ''}${portada(s)}${s.fin ? '' : (q => q ? `<section>${q}</section>` : '')(Negocios.sucesos())}${ReformaVista.activa(s) && !s.fin ? ReformaVista.obra(s) : Gestion.semana(s) + (s.fin ? '' : decisiones(s))}${Campana.portada(U, 1)}${informe(s)}${window.Puntual ? Puntual.html() : ''}
    ${s.fin ? '' : `<section><h3>${aMedias(s) ? 'Terminar la semana' : 'Jugar la semana'}</h3><div class="acc">${btn('jugar', 1, aMedias(s) ? 'Terminar la semana' : 'Jugar la semana', 'pri')}${btn('jugar', 4, 'Jugar 4 semanas seguidas')}</div><p class="gris">Las semanas seguidas se paran si pasa algo importante.</p>
    ${ReformaVista.activa(s) ? '</section>' : `<h4>Ver un día en vivo</h4><p class="gris">Los días anteriores se juegan solos. Al acabar el día, vuelves aquí.</p><div class="fichas">${DIAS.map((n, d) => d < h ? '' : btn('verdia', d, `${may(n)}<small>${Gestion.tierra(s) ? cuenta(s.apt.contratos.filter(c => c.par == null && Aeropuerto.vuela(c, d)).length, 'salida', 'salidas') : cuenta(vuelosDia(s, d), 'salida tuya', 'salidas tuyas')}</small>`)).join('')}</div></section>`}`}
    ${s.avisos.length ? `<details><summary>Avisos recientes</summary><ul class="avisos">${s.avisos.slice(0, 10).map(a => `<li class="${a.tipo === 'info' ? '' : a.tipo}">${U.esc(a.texto)}</li>`).join('')}</ul></details>` : ''}
    <p class="gris cambio">${btn('anim', '', `Ver vuelos y viajeros al jugar: ${anima() ? 'sí' : 'no'}`, '', `aria-pressed="${anima()}"`)}</p><p class="gris">${s.ron.vivo ? '' : `¿Prefieres que el tiempo corra? ${btn('ritmo', 'tiempo', 'Jugar en tiempo real', 'txt')}`}</p></div>`;
  }

  // ---------- Jugar ----------
  function frena() { const s = S(); if (Gestion.elige(s)) { U.ir('semana'); U.nota('Antes de empezar, elige con qué aerolíneas abre tu aeropuerto.'); return true; } if (!s.mundo.crisis) return false; U.ir('semana'); U.nota('Antes de seguir, decide qué hacer con la crisis.'); const e = document.querySelector('.crisis button:not(:disabled)'); if (e) e.focus(); return true; }
  function jugar(n) {
    const s = S(); if (!on() || jugando() || s.fin || frena()) return; if (!s.eco && !s.aviones.some(a=>a.plan.length) && !s.semana.vuelos) {
      const c=JSON.parse(JSON.stringify(s)), caja=c.caja;
      try { R.hasta(c,lunes(c)+M.SEM); } finally { M.situar(s); }
      if (!confirm('Sin vuelos propios. Variación estimada de caja hasta el domingo: '+U.eur(c.caja-caja)+'. ¿Quieres avanzar igualmente?')) return;
    }
    s.ron.vivo = false; U.para(); U.guardar(); juego = { etapa:s.etapa, quedan: n, n: 0, total: 0, rapido: !anima(), pausa: n > 1 ? 600 : 1800 }; tramo = null; U.ir('semana'); espera = setTimeout(tic, juego.rapido ? 30 : 0);
  }
  function tic() {
    const s = S(), j = juego; if (!j) return; const a = Date.now();
    if(j.pausaActiva)return;
    if(!j.rapido){
      const base=Math.floor(s.t/M.DIA)*M.DIA;
      if(j.base!==base){
        j.base=base;j.inicio=performance.now();
        const sal=M.panelVuelos(s).salidas.filter(q=>(q.propio||Gestion.tierra(s))&&q.t>=s.t&&q.t<base+M.DIA);
        j.foco=sal.find(q=>q.clave===String(s.ultimoPlanBN))||sal[0];
        j.dep=j.foco?.t??Math.max(s.t,base+480);
        j.desde=Math.max(s.t,j.dep-50);
      }
      const k=(performance.now()-j.inicio)/j.pausa;
      if(k<1){
        const objetivo=k<.55?j.desde+(j.dep+10-j.desde)*k/.55:j.dep+10+(k-.55)*320;
        R.hasta(s,Math.min(base+M.DIA-1,Math.floor(objetivo)));
        const el=$('titBN'),q=j.foco;
        if(el){
          const a=q&&s.aviones.find(x=>x.vuelo?.pid===+q.clave), v=q&&s.apt.vuelos.find(x=>x.pid===+q.clave);
          const estado=v?(v.emb+' embarcados · '+s.apt.gente.filter(p=>p.v===v.id&&p.e==='col').length+' en cola'):
            a?({rodOut:'Rodaje',ida:'En vuelo',escala:'En destino',vuelta:'De regreso',rodIn:'Llegada'}[a.vuelo.fase]||'En operación'):'';
          const e=s.semana.ultimaSalida?.[a?.id];
          const cambio=s.ultimoPlanBN&&q?.clave===String(s.ultimoPlanBN)?'Horario modificado · ':'';
          el.textContent=cambio+may(DIAS[R.hoy(s)])+' · '+U.hora(s.t%M.DIA)+' · '+(q?q.cod+' → '+q.ciudad+(estado?' · '+estado:''):'Operación del aeropuerto')+(e&&e.pid===+q?.clave&&e.retraso>15?' · +'+e.retraso+' min por '+e.causa:'');
          if(q&&a?.vuelo?.fase==='ida')Ambiente.aviso('sale'+q.clave+'-'+base,'Despegue con destino a '+q.ciudad);
        }
        U.reloj();espera=setTimeout(tic,22);return;
      }
    }
    do {
      R.dia(s); if (s.t % M.SEM === 0 || s.fin) { const u = s.historial[s.historial.length - 1]; j.n++; j.quedan--; j.total += u ? u.result : 0; const por = R.motivo(s); if (!j.quedan || por) { tramo = { n: j.n, total: j.total, por: j.quedan ? por : '' }; return acaba(); } }
    } while (j.rapido && Date.now() - a < 60);
    U.pintar(); espera = setTimeout(tic, j.rapido ? 0 : 1);
  }
  function acaba() { delete S().ultimoPlanBN;const gana=juego?.etapa<=5&&S().etapa>5; juego = null; U.guardar(); U.ir('semana'); $('tsem').focus({ preventScroll: true }); if (S().fin) U.final();else if(Estrellas.celebra());else if(gana)U.triunfo(); }
  function verDia(d) {
    const s = S(); if (!on() || jugando() || s.fin || frena()) return; d = Math.max(d, R.hoy(s)); const ini = lunes(s) + d * M.DIA, P = s.aviones.flatMap(a => a.plan.filter(p => p.dia === d).map(p => p.dep)); R.hasta(s, ini + Math.max(300, Math.min(480, ...P) - 75)); if (s.fin) return acaba();
    s.ron.vivo = true; U.guardar(); U.ir('aeropuerto'); U.anda(2);
  }
  // Tras avanzar en vivo: a medianoche el juego se para y vuelve a la pantalla de la semana
  function trasVivo() { const s = S(); if (!vivo() || (s.t % M.DIA && !s.fin)) return false; s.ron.vivo = false; U.para(); if (s.t % M.SEM === 0) tramo = null; const L = s.t % M.SEM ? s.ron.dias : s.ron.ult, x = L[L.length - 1]; U.guardar(); U.ir('semana'); $('tsem').focus({ preventScroll: true }); if (s.fin) U.final(); else if(Estrellas.celebra()); else if(s.etapa>5&&s.diarioBN?.hitos.some(h=>h.id==='meta6'&&h.n*M.SEM===s.t))U.triunfo();else U.nota(`Fin del ${DIAS[x.d]}: ${cuenta(x.v, 'trayecto', 'trayectos')} y ${cuenta(x.p, 'viajero', 'viajeros')}.`); return true; }
  function reset() { clearTimeout(espera); juego = tramo = null; txt = null; }
  const ACC = {
    momentoBN:i=>momento(+i),
    repetirBN:()=>{
      const el=document.querySelector('.bn-cronica');
      if(el.querySelector('[data-a=repetirBN]').textContent==='Pausar')momento(+el.querySelector('[aria-pressed=true]').dataset.v);
      else momento(0,true);
    },
    pausaBN:()=>{const j=juego;if(!j)return;
      clearTimeout(espera);
      if(j.pausaActiva){j.inicio+=performance.now()-j.pausaActiva;j.pausaActiva=0;espera=setTimeout(tic,0)}
      else j.pausaActiva=performance.now();cabecera(0);
    },
    jugar: v => jugar(+v), saltar: () => { if (juego) { juego.pausaActiva=0; juego.rapido = true; clearTimeout(espera); U.pintar(); espera = setTimeout(tic, 0); } }, verdia: v => verDia(+v),
    anim: () => { S().ron.anim = !anima(); U.guardar(); U.pintar(); },
    ritmo: v => { U.para(); R.pon(S(), v === 'rondas'); reset(); U.guardar(); U.ir(v === 'rondas' ? 'semana' : 'mapa'); U.nota(v === 'rondas' ? 'Ahora juegas por semanas.' : 'El tiempo corre cuando eliges una velocidad.'); }
  };
  return { init: u => { U = u; S = u.s; }, cabecera, pantalla, trasVivo, vivo, on, anima, escena, jugando, foco:()=>juego?.foco?.clave, pausado:()=>!!juego?.pausaActiva, reset, ACC };
})();
