// Efectos ambientales locales. La gestión permanece en silencio.
window.Ambiente=(()=>{
  let ctx, motor, sala, anterior='', avisoId='',crisis=null, ajustes={amb:0,alert:0,voz:false};
  try{Object.assign(ajustes,JSON.parse(localStorage.getItem('bn-audio')||'{}'))}catch{}
  function ruido(f,q){
    const b=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate), datos=b.getChannelData(0);
    for(let i=0;i<datos.length;i++)datos[i]=2*Math.random()-1;
    const fuente=ctx.createBufferSource(),filtro=ctx.createBiquadFilter(),nivel=ctx.createGain();
    fuente.buffer=b;fuente.loop=true;filtro.type='bandpass';filtro.frequency.value=f;filtro.Q.value=q;
    nivel.gain.value=0;fuente.connect(filtro).connect(nivel).connect(ctx.destination);fuente.start();
    return {filtro,nivel};
  }
  function iniciar(){
    if(!ctx&&window.AudioContext){ctx=new AudioContext();motor=ruido(110,1.3);sala=ruido(590,1)}
    if(ctx?.state==='suspended')ctx.resume().catch(()=>{});
  }
  document.addEventListener('pointerdown',()=>{if(ajustes.amb||ajustes.alert)iniciar()});
  function aviso(id,texto){
    if(id===avisoId||document.hidden)return;avisoId=id;
    if(ctx&&ajustes.alert){
      const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime;
      o.frequency.value=620;g.gain.setValueAtTime(.0001,t);
      g.gain.linearRampToValueAtTime(ajustes.alert*.0006,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+.32);
      o.connect(g).connect(ctx.destination);o.start();o.stop(t+.34);
    }
    if(ajustes.voz&&'speechSynthesis' in window&&!speechSynthesis.speaking){
      const voz=speechSynthesis.getVoices().find(v=>v.localService&&v.lang.startsWith('es'));
      if(voz){const u=new SpeechSynthesisUtterance(texto);u.voice=voz;u.lang=voz.lang;u.volume=.55;speechSynthesis.speak(u)}
    }
  }
  const anunciados=new WeakSet();
  function actualiza(s,v,activo){
    if(activo&&v==='aeropuerto')for(const q of s.apt.vuelos){
      if(!q.abierto||anunciados.has(q))continue;
      anunciados.add(q);
      const puerta=Aeropuerto.calc(s.apt).L('puerta').findIndex(g=>g.id===q.puerta)+1;
      const destino=DATOS.DESTINOS[q.dest]?.nombre||q.dest;
      aviso('embarque'+q.id,'Embarque con destino a '+destino+(puerta?', puerta '+puerta:'')+'.');
    }
    if(s.mundo.crisis&&s.mundo.crisis!==crisis)aviso('crisis'+s.t,'Hay una incidencia pendiente de decisión.');
    crisis=s.mundo.crisis;
    if(!ctx)return;
    const n=activo&&!document.hidden&&v==='aeropuerto'?ajustes.amb/100:0;
    const rodando=s.aviones.filter(a=>['rodIn','rodOut'].includes(a.vuelo?.fase));
    const pista=rodando.length>0, cam=Plano.posicion();
    const cerca=n?Math.max(.15,...rodando.map(a=>{
      const pos=Aeropuerto.calc(s.apt).ids.get(a.vuelo.de||a.puesto);
      if(!pos)return .5;
      return Math.min(1,12/Math.max(1,Math.hypot(pos.x-cam.x,pos.y-cam.y)));
    })):0;
    const personas=Math.min(s.apt.gente.length/90,1);
    const k=[n,pista,Math.round(cerca*20),Math.round(personas*10)].join();if(k===anterior)return;anterior=k;
    const t=ctx.currentTime;
    motor.filtro.frequency.setTargetAtTime(pista?160:85,t,.4);
    motor.nivel.gain.setTargetAtTime(n*(pista?.55*cerca:.11),t,.3);
    sala.nivel.gain.setTargetAtTime(n*(.035+personas*.12),t,.2);
  }
  document.addEventListener('visibilitychange',()=>{if(ctx&&document.hidden){ctx.suspend()}else if(ctx)iniciar()});
  function panel(U){
    const campo=(k,t)=>`<label>${t}<input data-son="${k}" type="range" min="0" max="100" value="${ajustes[k]}"></label>`;
    U.dialogo(`<h2>Sonido del aeropuerto</h2><p>El ambiente se oye durante la operación en directo y el avance semanal.</p>
      ${campo('amb','Terminal y motores')}${campo('alert','Avisos')}
      <label class="bn-check"><input type="checkbox" data-son="voz" ${ajustes.voz?'checked':''}> Megafonía · voz local en español</label>
      <p class="gris">La megafonía requiere una voz en español instalada en el dispositivo.</p>
      <div class="acc"><button id="probarBN">Probar aviso</button><button data-a="luego">Cerrar</button></div>`);
    document.querySelectorAll('[data-son]').forEach(e=>e.oninput=()=>{
      ajustes[e.dataset.son]=e.type==='checkbox'?e.checked:+e.value;iniciar();
      try{localStorage.setItem('bn-audio',JSON.stringify(ajustes))}catch{}
    });
    document.getElementById('probarBN').onclick=()=>{iniciar();aviso(Date.now(),'Última llamada. Embarque por la puerta uno.')};
  }
  return {actualiza,aviso,panel};
})();
