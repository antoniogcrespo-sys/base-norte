// La animación depende del recorrido y del reloj simulado. No escribe en la partida.
(function(root){
  const PI=['#f1bd89','#c98055','#794835','#e1a071','#ffdbb4','#ab694b'];
  const PE=['#432b27','#c07841','#232635','#7c4132','#dbac62','#442b21','#192029'];
  const colores=['#008a90','#d44853','#3981bd','#f49923','#995295','#479367','#db6032','#5865be','#008279','#bc427c'];
  const norm=a=>Math.atan2(Math.sin(a),Math.cos(a));
  const X=root.Pasajeros;
  function aspecto(p,uniforme,frio){
    const i=p.id,k=X.tipo(p),g=p.gr||i;
    const ropa=({empresa:'#28425f',equipo:g%2?'#1a78ab':'#b22349',escolar:'#317a7e',tripulacion:uniforme,
      guia:'#e65c28',mayor:'#85729a'})[k]||colores[(i*7+(frio?3:0))%10];
    return {ropa,k,piel:PI[(i*13+(i>>2))%6],pelo:k==='mayor'?'#d4d0c6':PE[(i*17+(i>>3))%7],
      bolsa:colores[(i*3+2)%10],nino:X.menor(p),frio};
  }
  function dibujar(x,p,r,a,b,ang,tam,z,paso,accion,t,bag,frac){
    const {k,ropa,piel,pelo,bolsa,nino,frio}=r;
    const sombra='#0d223438',osc='#192f45',bl='#fbfbf2',s=Math.sin(paso),silla=k==='silla';
    const e=(a,b,u,v,c)=>{x.fillStyle=c;x.beginPath();x.ellipse(a,b,u,v,0,0,6.284);x.fill()};
    const rect=(a,b,w,h,c,rad=.03)=>{x.fillStyle=c;x.beginPath();x.roundRect(a,b,w,h,rad);x.fill()};
    const tr=(a,b,u,v,c,l)=>{x.strokeStyle=c;x.lineWidth=l;x.beginPath();x.moveTo(a,b);x.lineTo(u,v);x.stroke()};
    const sentada=['libro','sueno','cafe','sentado'].includes(accion)||accion==='movil'&&p.e==='esp';
    const gesto=(1+Math.sin(4*t+p.id))*.5, bebe=accion==='cafe'?.1*gesto:0;
    const entrega=accion==='facturacion', bandeja=accion==='control', juego=accion==='infantil';
    const f=tam*(nino?.74:k==='equipo'?1.04:.96);
    x.save();x.translate(a,b);x.scale(f,f);
    e(.065,.082,.237,.27,sombra);
    x.rotate(ang);x.lineCap='round';
    if(z<11){e(0,0,.2,.29,ropa);e(.03,0,.14,.14,pelo);x.restore();return}
    const lleva=p.b&&(p.d==='S'?p.f===0:p.recogida);
    if(lleva||k==='tripulacion'||accion==='cinta'&&frac>.72){
      x.save();x.rotate(bag);
      const u=entrega?-.48+1.05*frac:-.5,h=.23;
      tr(-.07,h,u,h,osc,.035);
      rect(u-.135,h-.09,.31,.25,sombra);
      for(const d of [-.09,.09])e(u-.14,h+d,.036,.027,osc);
      rect(u-.16,h-.125,.32,.25,osc,.055);
      rect(u-.135,h-.11,.265,.22,bolsa,.045);
      tr(u-.08,h-.065,u+.07,h-.065,'#ffffff95',.023);
      rect(u+.025,h+.005,.066,.085,bl,.01);x.restore();
    }
    const a0=sentada?.24:s*(accion==='corre'?.24:.165);
    for(const j of [-1,1]){
      const pie=sentada?a0:silla?.24:a0*j;
      tr(.02,j*.084,pie,j*.095,'#364661',.106);
      e(pie+.055,j*.095,.093,.055,k==='equipo'?bl:osc);
      if(z>30)tr(pie+.087,j*.068,pie+.087,j*.117,'#b3c5ce',.018);
      if(silla){rect(-.19,j*.31-.033,.43,.066,osc);rect(-.12,j*.31-.013,.28,.026,'#9cc7d8');}
    }
    if(silla){rect(-.21,-.26,.4,.52,'#1178a7');rect(-.24,-.22,.08,.44,osc)}
    x.save();x.rotate(s*.095);x.translate(.015*Math.abs(s),0);
    e(-.01,0,.185,.266,osc);e(0,0,.176,.25,ropa);
    if(k==='equipo'||k==='escolar'||k==='tripulacion'){
      for(const j of [-1,1])tr(-.092,j*.18,.089,j*.18,k==='tripulacion'?'#fdcf56':bl,.032);
    }
    for(const j of [-1,1]){
      const mano=accion==='charla'&&j<0?.08+.21*gesto:sentada||bandeja||entrega||juego||accion==='pago'||accion==='tarjeta'?.265-(j<0?bebe:0):lleva&&j>0?-.12:.05-j*s*.155;
      const h=j*(sentada?.16:.26);
      tr(-.02,j*.19,mano*.75,h,ropa,.118);
      e(mano,h,.055,.05,piel);
    }
    if(k==='empresa'){rect(-.13,-.36,.3,.107,'#724634');rect(-.03,-.35,.052,.09,'#e0ad63')}
    if(k==='mochila'||k==='escolar'||nino){
      rect(-.305,-.175,.235,.35,'#193d4a',.08);rect(-.29,-.15,.2,.3,bolsa,.06);
      rect(-.31,-.1,.08,.2,'#00000038');tr(-.23,-.1,-.23,.1,'#ffffffab',.019);
    }
    if((r.frio&&!r.nino)||k==='tripulacion')tr(.1,-.16,.11,.14,k==='tripulacion'?'#ffd66f':bolsa,.057);
    if(k==='guia'){tr(.06,-.25,.25,-.67,osc,.035);rect(.17,-.69,.34,.2,'#ffb300');rect(.21,-.64,.18,.04,bl)}
    if(k==='mayor'&&!sentada){tr(.05,.25,.25+s*.095,.34,'#725444',.045);e(.25+s*.095,.34,.036,.036,osc)}
    if(k==='familia'&&p.i===0&&p.gr%2===0&&accion==='anda'){
      tr(.09,-.22,.49,-.22,osc,.035);rect(.34,-.415,.45,.39,osc,.1);
      rect(.38,-.38,.29,.32,'#f3c498',.09);e(.62,-.22,.15,.17,ropa);
    }
    if(p.bo||p.compra){rect(-.075,.26,.23,.17,'#ffcb4b');rect(.04,.26,.035,.17,'#974020')}
    if(bandeja){const y=(frac-.5)*.81;rect(.25,y-.15,.32,.3,'#628599');rect(.28,y-.125,.27,.25,'#d7e3ed');rect(.31,y-.08,.13,.16,bolsa)}
    if(juego&&nino){const d=.36+.23*gesto;e(d,0,.115,.115,'#fff5de');e(d,.05*Math.cos(t*4),.057,.057,'#183b55')}
    if(accion==='cafe'){e(.27-bebe,-.135,.083,.083,bl);e(.27-bebe,-.135,.057,.057,'#733a20')}
    if(accion==='sueno'){x.translate(-.045+.018*gesto,.034);x.rotate(.43)}
    if(accion==='saluda'){tr(-.03,-.21,.11,-.39,ropa,.095);e(.12+gesto*.12,-.4,.059,.059,piel)}
    if(accion==='libro'){rect(.22,-.16,.22,.32,bl);tr(.22,0,.43,0,'#7f9298',.018)}
    if(['movil','tarjeta','pago'].includes(accion)){rect(.22,-.22,.19,.135,osc);rect(.24,-.205,.143,.1,accion==='tarjeta'?bl:'#9fe9ff');rect(.28,-.205,.035,.1,'#1d798e')}
    x.rotate((accion==='mira'?Math.sin(t*4)*.7:sentada?.21:s*.07));
    e(.026,0,.183,.182,sombra);e(.04,0,.17,.162,piel);
    e(.2,0,.04,.034,piel);
    for(const j of [-1,1])e(.008,j*.165,.043,.028,piel);
    e(-.02,0,.165,.174,pelo);e(-.032,-.03,.115,.115,'#ffffff14');
    if(p.id%5===1)e(-.18,0,.087,.085,pelo);
    if(k==='tripulacion'||k==='equipo'||k==='turista'&&p.id%2===0||k==='escolar'){
      const c=k==='tripulacion'?osc:k==='escolar'?'#ffc837':k==='equipo'?ropa:bolsa;
      e(.129,0,.122,.129,k==='tripulacion'?osc:c);e(-.01,0,.17,.175,c);
      tr(.049,-.129,.049,.129,k==='tripulacion'?'#ffd050':'#ffffff77',.025);
    }
    if(k==='empresa'||k==='mayor'||k==='turista'&&p.id%3===0)for(const j of [-1,1])e(.154,j*.087,.032,.069,osc);
    x.restore();x.restore();
  }
  // Retrato de la tarjeta. Comparte la paleta y accesorios del personaje cenital.
  function retrato(x,p,r){
    const {k,pelo,piel,ropa,bolsa}=r, oscuro='#183042';
    const oval=(a,b,w,h,c)=>{
      x.fillStyle=c;x.beginPath();x.ellipse(a,b,w,h,0,0,Math.PI*2);x.fill();
    };
    const caja=(a,b,w,h,c,rad=0)=>{
      x.fillStyle=c;x.beginPath();x.roundRect(a,b,w,h,rad);x.fill();
    };
    const trazo=(a,b,c,d,e,f,color,grosor)=>{
      x.lineWidth=grosor;x.strokeStyle=color;x.beginPath();x.moveTo(a,b);x.quadraticCurveTo(c,d,e,f);x.stroke();
    };
    x.lineCap='round';
    oval(66,56,39,42,pelo);
    if(p.id%5===1)oval(88,19,21,17,pelo);
    if(p.id%3===0)caja(27,52,78,50,pelo,13);
    oval(66,139,56,43,ropa);
    caja(54,80,24,28,piel,9);
    for(const a of [34,98])oval(a,64,7,10,piel);
    caja(33,28,66,69,piel,29);
    trazo(35,47,72,48,86,26,pelo,12);
    trazo(79,29,89,44,98,46,pelo,9);
    for(const a of [52,80]){
      trazo(a-5,54,a,51,a+5,53,pelo,3);
      oval(a,64,3.8,5,oscuro);oval(a+1,62,1.1,1.3,'white');
      if(k==='empresa'||k==='mayor'){
        x.strokeStyle=oscuro;x.lineWidth=3;x.beginPath();x.arc(a,64,12,0,Math.PI*2);x.stroke();
        caja(64,62,4,3,oscuro);
      }
    }
    trazo(59,80,66,86,73,80,'#773738',3);
    if(k==='escolar'||k==='equipo'||k==='tripulacion'||k==='turista'&&p.id%2===0){
      const c=k==='escolar'?'#ffc837':k==='tripulacion'?oscuro:k==='equipo'?ropa:bolsa;
      oval(66,32,39,24,c);caja(27,35,78,9,oscuro,4);
      caja(58,26,16,5,'#ffde87',2);
    }
    if(k==='empresa'||k==='tripulacion'){caja(61,106,10,26,'#ffcf60',4)}
    else if(r.frio)trazo(44,102,64,121,88,102,bolsa,9);
  }
  // Separación local limitada al espacio transitable de la misma zona.
  function crear(){
    let prev=new Map(),ahora=new Map(),grilla=new Map(),apt,piso,reloj=-1;
    function abrir(A,n,t){
      prev=A===apt&&piso===n&&t>=reloj?ahora:new Map();
      ahora=new Map();grilla.clear();apt=A;piso=n;reloj=t;
    }
    function paso(p,a,b,ang,mov,libre,quieto){
      const o=prev.get(p.id),dt=o?Math.max(0,reloj-o.t):1;
      const dist=o?Math.hypot(a-o.a,b-o.b):0;
      let u=0,v=0;
      if(p.e==='and'&&libre(a,b)){
        const i=Math.floor(a),j=Math.floor(b);
        for(let l=i-1;l<=i+1;l++)for(let m=j-1;m<=j+1;m++){
          for(const q of grilla.get(l+m*512)||[]){
            const h=a-q.x,k=b-q.y,d=Math.hypot(h,k);
            if(d>=.62)continue;
            const r=(.62-d)*.75;
            u+=r*(d>.01?h/d:-Math.sin(ang));v+=r*(d>.01?k/d:Math.cos(ang));
          }
        }
        const w=Math.min(1,.38/Math.max(.001,Math.hypot(u,v)));u*=w;v*=w;
      }
      if(o&&dt<.5){
        const f=1-Math.exp(-dt*13);
        u=o.u+(u-o.u)*f;v=o.v+(v-o.v)*f;
        ang=o.ang+norm(ang-o.ang)*(1-Math.exp(-dt*20));
      }
      // Reserva holgura en las esquinas para no recortar la esquina de una cinta.
      if(u||v){
        const x=a+u,y=b+v;
        if(!libre(x,y)||!libre(x-.19,y-.19)||!libre(x+.19,y-.19)||
          !libre(x-.19,y+.19)||!libre(x+.19,y+.19))u=v=0;
      }
      const x=a+u,y=b+v,k=Math.floor(x)+512*Math.floor(y);
      const paso=quieto?0:((o?.paso??p.id)+Math.min(1.7,dist)*(6.6+p.id%7*.46))%6.283;
      const maleta=o?norm(o.ang+o.maleta-ang)*Math.exp(-dt*8):0;
      const q={a,b,u,v,x,y,ang,maleta,paso,t:reloj,id:p.id,piso};
      ahora.set(p.id,q);if(!grilla.has(k))grilla.set(k,[]);grilla.get(k).push(q);
      return q;
    }
    function buscar(x,y,r){
      let id;
      for(const q of ahora.values()){
        const d=Math.hypot(q.x-x,q.y-y);if(d<r){r=d;id=q.id}
      }
      return id;
    }
    return {abrir,paso,buscar,get:id=>ahora.get(id),todos:()=>ahora};
  }
  root.Personas={aspecto,dibujar,retrato,crear};
})(typeof window==='undefined'?globalThis:window);

