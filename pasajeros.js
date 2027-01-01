// Perfiles estables. El vuelo y el índice identifican al grupo sin pedir azar al motor.
(function(root){
  const perfiles={empresa:'Viaje de negocios',familia:'Familia',pareja:'Pareja',amigos:'Amigos',equipo:'Equipo deportivo',
    grupo:'Viaje organizado',guia:'Guía de grupo',escolar:'Excursión escolar',mochila:'Mochilero',mayor:'Persona mayor',
    turista:'Turista',silla:'Movilidad reducida',tripulacion:'Tripulación en traslado'};
  const nombres='Olivia Leo Nora Raúl Nerea Sergio Inés Hugo Carla Víctor Aitana Nil Candela Nico Berta Abel Mar Joan Vera Lucas Sofía Iker María Omar Ana Samuel Carmen Martín Elisa Adrián Eva Jan'.split(' ');
  const apellidos='Ruiz García Pérez Ramos Vidal Vega Soto Alonso Díaz Moreno Castro Serra Gómez Cobo Santos García León Pardo Gil Flores Chen Ortiz Prieto Pino Castillo Ríos'.split(' ');
  const solo=['empresa','turista','mochila','mayor','turista','silla','empresa','turista','mochila','turista','empresa','mayor','turista','turista','empresa','turista'];
  const tipo=p=>p.perfil||solo[p.id%solo.length];
  const menor=p=>tipo(p)==='familia'&&p.i>=2||tipo(p)==='escolar'&&p.i>0;
  function identidad(p){
    const j=(p.id*23+Math.floor(p.id/7))%nombres.length;
    const apellido=tipo(p)==='familia'?p.gr:p.id;
    const edad=menor(p)?6+p.id%10:tipo(p)==='mayor'?66+p.id%19:19+p.id*17%44;
    return {nombre:nombres[j]+' '+apellidos[(apellido*7+Math.floor(apellido/11))%apellidos.length],
      edad,perfil:perfiles[tipo(p)]};
  }
  function repartir(G,desde,n,clave,salida,neg=.25){
    if(salida){
      const orden=G.slice(desde,desde+n).sort((a,b)=>a.t1-b.t1).map(p=>p.t1);
      // Repartir los bloques organizados hacia el centro de la ventana.
      for(let j=0;j<n;j++)G[desde+j].t1=orden[(j+Math.floor(n*.32))%n];
    }
    let i=0;
    const grupo=(tipo,cantidad)=>{
      if(i+cantidad>n)return;
      const lider=G[desde+i];
      // Reunir reservas próximas sin concentrar a todos los viajeros a la vez.
      const momento=salida?G.slice(desde+i,desde+i+cantidad).map(q=>q.t1).sort((a,b)=>a-b)[Math.floor(cantidad/2)]:0;
      for(let j=0;j<cantidad;j++){
        const p=G[desde+i++];
        p.perfil=tipo==='grupo'&&!j?'guia':tipo;
        p.gr=lider.id;p.i=j;p.miembros=cantidad;
        if(salida){
          p.t1=momento+j*.13;
          if(tipo==='familia'||tipo==='pareja')p.b=lider.b;
          if(tipo==='tripulacion')p.b=0;
        }
      }
    };
    const bloque=[['equipo',9],['escolar',12],['grupo',14],['tripulacion',3],['amigos',4]][clave%5];
    if(n>=20)grupo(...bloque);
    while(i<n){
      const r=(clave+i*37)%29,antes=i;
      if(r===0||r===4)grupo('familia',4);
      if(r===8||r===15)grupo('pareja',2);
      if(r===20)grupo('amigos',3);
      if(antes===i){
        const p=G[desde+i++];
        p.perfil=(p.id*47%100)<neg*70?'empresa':solo[(p.id+clave)%solo.length];
      }
    }
  }
  function marcha(p,v,t,ayuda){
    const k=tipo(p);
    if(k==='silla')return ayuda?1:.8;
    if(v&&v.dep-t<17&&k!=='mayor')return 1.33;
    return ({empresa:1.15,mayor:ayuda?1:.76,familia:.88,grupo:.92,guia:.92,escolar:.94,tripulacion:1.08})[k]||.94+(p.gr||p.id)%5*.03;
  }
  function marca(p,k,t){
    const h=p.huella||(p.huella=[]);
    if(h.at(-1)?.[0]!==k&&h.length<14)h.push([k,t]);
  }
  function gasto(p,g){p.gasto=(p.gasto||0)+g}
  function opinion(p,v,t,m){
    const k=tipo(p);
    if(p.e==='per')return ['?','No encuentro un camino. Necesito indicaciones.'];
    if(p.e==='bor')return ['✈','¡Ya embarco!'];
    if(p.e==='baj')return ['↓','Acabamos de aterrizar.'];
    if(p.e==='col'&&t-p.t0>=9)return ['😠','Llevo '+Math.floor(t-p.t0)+' minutos en esta cola.'];
    if(v&&v.dep-t<16&&p.e!=='esp')return ['⏱','Tengo que llegar a la puerta cuanto antes.'];
    if(p.h<45)return ['😠','Este viaje se está haciendo largo.'];
    if(p.reunion>t)return ['👋','Voy a esperar a los demás.'];
    if(p.e==='esp'&&v?.abierto)return ['✈','Han abierto el embarque. Voy a preparar mi tarjeta.'];
    if(p.e==='esp'&&!p.asiento)return ['💤','Me vendría bien un asiento libre.'];
    if(p.e==='esp'&&k==='mayor')return ['💤','Aquí puedo descansar antes de salir.'];
    if(p.e==='esp'&&p.gr)return ['😊','Ya estamos en la puerta.'];
    if(m==='pasaporte')return ['🛂','Llevo el pasaporte en la mano.'];
    if(m==='cinta')return ['🧳','A ver si sale mi maleta.'];
    if(m==='aseos')return ['WC','Busco los aseos.'];
    if(m==='cafeteria'||m==='restaurante')return ['☕','Me da tiempo a tomar algo.'];
    if(m==='tienda'||m==='libre'||p.bo)return ['🛍','Quiero llevarme un recuerdo.'];
    if(m==='infantil')return ['⚽','¡Un rato para jugar!'];
    if(m==='asiste')return ['♿','Voy a pedir que me acompañen.'];
    if(m==='aseoada')return ['WC','Por fin un aseo donde me puedo mover.'];
    if(m==='calma')return ['🤫','Qué bien, un poco de silencio.'];
    if(p.h>=80)return ['♥','Da gusto viajar así.'];
    if(p.ayuda)return ['😊','Me han acompañado por la terminal.'];
    if(p.e==='col')return ['…','Espero mi turno.'];
    if(p.e==='esp')return ['✓','Tengo tiempo para descansar.'];
    return ['😊',p.d==='L'?'Ya casi estoy fuera.':'Todo va según lo previsto.'];
  }
  function accion(p,v,t,m,mov,sentado){
    if(p.e==='bor')return t-(p.turno??p.t0)<.24?'tarjeta':'anda';
    if(p.d==='L'&&(m==='salida'||m==='entrada')&&p.t1-t<.85&&(p.gr||p.id%4===0))return 'saluda';
    if(p.e==='per'||p.pa&&t<p.t0+p.pa)return 'mira';
    if(mov)return v&&v.dep-t<17?'corre':'anda';
    if(p.e==='reune')return 'charla';
    if(p.e==='srv')return ({quiosco:'facturacion',pasaporte:'tarjeta',cafeteria:'cafe',restaurante:'cafe',tienda:'pago',libre:'pago',maquina:'pago'})[m]||m;
    if(p.e==='esp'){
      if(v?.abierto)return 'tarjeta';
      if(sentado)return ['movil','sueno','libro','sentado','movil'][(p.id+Math.floor(t/6))%5];
      return p.gr?'charla':'mira';
    }
    return p.e==='col'&&p.id%2===0?'movil':'mira';
  }
  const P={perfiles,tipo,menor,identidad,repartir,marcha,marca,gasto,opinion,accion};
  root.Pasajeros=P;if(typeof module!=='undefined')module.exports=P;
})(typeof window==='undefined'?globalThis:window);

