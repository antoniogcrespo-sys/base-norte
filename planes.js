// Vista previa reproducible. No se avanza nunca el original.
(function(root) {
  function crear(M,D,P) {
    const copia=s=>JSON.parse(JSON.stringify(s));
    function plan(s,z) {
      const c=copia(s), a=M.avion(c,z.av);
      if(!a || a.reserva || M.cam.quieto(c,a)) throw Error('Selecciona un avión en servicio que no esté en sustitución.');
      for(const d of z.destinos) {
        const r=M.abrirRuta(c,d); if(!r.ok)throw Error(r.msg);
      }
      if(z.oferta) {
        const r=M.firmar(c,z.oferta); if(!r.ok)throw Error(r.msg);
      }
      if(z.rehacer)M.vaciar(c,a.id);
      M.rellenar(c,a.id);
      if(z.frecuencia){
        const anteriores=new Set(z.rehacer?[]:M.avion(s,a.id).plan.map(p=>p.id));
        const cantidades=new Map();
        for(const v of a.plan.slice().sort((x,y)=>Number(anteriores.has(y.id))-Number(anteriores.has(x.id))||x.dep-y.dep)){
          const id=v.dia+'-'+v.dest, n=cantidades.get(id)||0;
          if(n>=z.frecuencia&&!anteriores.has(v.id))M.quitar(c,a.id,v.id);
          else cantidades.set(id,n+1);
        }
      }
      if(z.modo==='caja') {
        // Eliminar añadidos que hoy pierden dinero, sin mover el resto de la flota.
        const fijos=new Set(z.rehacer?[]:M.avion(s,a.id).plan.map(p=>p.id));
        for(const d in c.rutas) {
          const margen=v=>M.prever(c,d,v,{mat:c.rutas[d].mat}).margen;
          for(;;){
            const V=M.vuelosRuta(c,d); let mejor=margen(V)+150, quitar;
            for(const p of V)if(p.avion===a.id&&!fijos.has(p.id)){
              const q=margen(V.filter(v=>v.id!==p.id));
              if(q>mejor){mejor=q;quitar=p}
            }
            if(!quitar)break;
            M.quitar(c,a.id,quitar.id);
          }
        }
      }
      if(z.modo==='puntual')M.pun().airea(c,a,40);
      if(z.precios)M.asesor.precios(c);
      if(z.destinos.some(d=>!a.plan.some(v=>v.dest===d)))throw Error('Alguna ruta nueva quedaría sin vuelos. Prueba a rehacer la semana o selecciona menos destinos.');
      if(z.rehacer&&!a.plan.length)throw Error('El nuevo horario quedaría vacío.');
      return c;
    }
    // Sorteos emparejados por vuelo, incluso si una tienda cambia el número de compras.
    function serie(id){
      let n=77131;
      for(const ch of id)n=Math.imul(n^ch.charCodeAt(0),16777619);
      return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296};
    }
    const dinero = s => s.caja + (s.eco ? s.eco.aire : 0);
    function* simular(estado,original,semanas=4,obras=false){
      const c=copia(estado), caja=dinero(c), tope=Math.floor(c.t/M.SEM)+semanas;
      const stats={semanas:[],pico:0,sinPuesto:0,remolques:0,demoras:0,vuelos:0,espera:0,personas:0,seg:0,ingreso:0,perdidos:0,contratos:0};
      if(obras)c[P.ensayo]=serie;
      M.ron.pon(c,true); c.ron.vivo=false; c.rng=77131;
      c.mundo.crisis=null; c.mundo.prox=1e12;
      try{
        while(c.t<tope*M.SEM&&!c.fin){
          M.situar(c);
          const t=c.t;
          M.ron.paso(c,30);
          if(t===c.t)throw Error('El ensayo no puede avanzar en este momento.');
          stats.pico=Math.max(stats.pico,c.aviones.filter(a=>a.puesto).length+c.apt.visitas.filter(a=>a.puesto).length);
          if(c.t%M.SEM===0){
            const w=c.historial.at(-1),q=w.colas.control;
            stats.sinPuesto+=w.sinPuestoBN||0;
            stats.remolques+=w.remolquesBN||0;
            stats.semanas.push(w.result); stats.demoras+=w.tarde;stats.vuelos+=w.vuelos;
            stats.espera+=q[1];stats.personas+=q[0];stats.ingreso+=w.netoApt;
            stats.perdidos+=w.perdCon||0;stats.contratos+=w.contr||0;
          }
          if(c.t%M.DIA===0){M.situar(original);yield}
        }
        return {...stats, caja:dinero(c), inversion:dinero(original)-caja, fin:c.fin, puestos:M.apt(c).puestos.length,
          seg:stats.espera/Math.max(1,stats.personas),punt:stats.vuelos?1-stats.demoras/stats.vuelos:null};
      }finally{M.situar(original)}
    }
    return {copia,plan,simular};
  }
  root.Planes={crear}; if(typeof module!=='undefined')module.exports=root.Planes;
})(typeof window==='undefined'?globalThis:window);

