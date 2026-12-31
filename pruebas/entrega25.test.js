const test=require('node:test'), A=require('node:assert/strict');
const M=require('../motor.js'), P=require('../aeropuerto.js'), PX=require('../pasajeros.js');
const copia=s=>JSON.parse(JSON.stringify(s));
function ejemplo(){
  const s=M.nueva('Alas del Norte',25,'SDR');
  s.mundo.prox=1e12;
  A.ok(M.abrirRuta(s,'BCN').ok);
  A.ok(M.rellenar(s,s.aviones[0].id).ok);
  s.rutas.BCN.mat=1;s.apt.asistencia=true;
  return s;
}
test('todos los perfiles aparecen y las familias comparten apellido, equipaje y llegada',()=>{
  const perfiles=new Set();
  for(let k=1;k<=15;k++){
    const L=Array.from({length:85},(_,i)=>({id:i+100,t1:100+i*.6,b:i%2}));
    PX.repartir(L,0,L.length,k,true);
    for(const p of L){
      perfiles.add(p.perfil);
      A.deepEqual(PX.identidad(copia(p)),PX.identidad(p));
      if(!p.gr)continue;
      const g=L.filter(q=>q.gr===p.gr);
      A.equal(g.length,p.miembros);
      A.ok(Math.abs(g[0].t1-p.t1)<2);
      if(p.perfil==='familia'){
        A.equal(PX.identidad(p).nombre.split(' ')[1],PX.identidad(g[0]).nombre.split(' ')[1]);
        A.equal(p.b,g[0].b);
        A.equal(PX.identidad(p).edad<18,p.i>=2);
      }
    }
  }
  A.deepEqual(perfiles,new Set(Object.keys(PX.perfiles)));
});
test('la silla necesita ascensor y su camino no reutiliza el de la escalera',()=>{
  const s=M.nueva('Prueba',18);s.caja=5e7;
  A.ok(M.edificar(s,'edificio',26,25,53,34,1).ok);M.avanzar(s,4320);
  A.ok(M.edificar(s,'embarque',26,25,53,28,1).ok);
  A.ok(M.construir(s,'escalera',37,25,1,0).ok);
  const c=M.construir(s,'tienda',41,26,0,1);A.ok(c.ok);
  const pos=P.frente(s.apt,P.calc(s.apt).L('control')[0].id,2);
  A.ok(P.campo(s.apt,c.id,2)[P.ix(...pos)]>0);
  A.equal(P.campo(s.apt,c.id,2,true)[P.ix(...pos)],-1);
  A.ok(M.construir(s,'ascensor',45,25,0,0).ok);
  A.equal(P.camino(s.apt,c.id,2,...pos,true).at(-1)[2],1);
});
test('la ficha refleja compras, reencuentros, turnos de embarque y maletas reales',()=>{
  const s=ejemplo(),ayuda=new Set();let compras=0,maleta=0,reunion=0,turno=0;
  while(s.t<620){
    M.avanzar(s,1);
    for(const p of s.apt.gente){
      if(p.ayuda)ayuda.add(p.id);
      if(p.gasto>0&&p.huella.some(h=>h[0]==='cafeteria'))compras++;
      if(p.recogida&&p.d==='L'&&p.huella.some(h=>h[0]==='cinta'))maleta++;
      if(p.e==='reune'&&p.gr&&p.reunion>s.t)reunion++;
      if(p.e==='bor'){
        A.equal(p.huella.at(-1)[0],'embarque');
        A.ok(p.turno>=p.t0&&p.turno<p.t1);
        if(p.turno>p.t0)turno++;
      }
    }
  }
  A.ok(compras&&maleta&&reunion&&turno);
  A.ok(ayuda.size>0);A.equal(ayuda.size,s.semana.asistidos);
});
test('la asistencia se liquida una sola vez y se conserva al guardar con pasajeros en tránsito',()=>{
  const s=ejemplo(),c=s.caja,i=s.semana.inv;M.avanzar(s,580-s.t);const q=copia(s);
  A.ok(P.valido(q.apt));
  for(const z of [s,q])M.avanzar(z,M.SEM-z.t);
  const w=s.historial.at(-1);
  A.equal(w.suel,P.sueldos(s.apt)+6*w.asistidos);
  A.ok(Math.abs(c+w.result-w.inv+i-s.caja)<1);
  A.deepEqual(copia(s),copia(q));
});
test('un enlace tiene en cuenta el tiempo hasta la salida y las demoras del vuelo siguiente',()=>{
  const enlazar=(min,demora=0)=>{
    const s=M.nueva('Prueba',2);
    s.apt.vuelos.push({id:7,pid:8,hoy:0,pax:5,abierto:1,dep:s.t+min,av1:demora});
    const l=M.cia.enlaza(s,[{b:8,n:3}]);
    return [l.length,s.semana.perdCon];
  };
  A.deepEqual(enlazar(14),[0,3]);A.deepEqual(enlazar(15),[1,0]);A.deepEqual(enlazar(12,5),[1,0]);
});
test('una partida anterior sin perfil ni huella se puede reanudar',()=>{
  const s=ejemplo();M.avanzar(s,10);delete s.apt.asistencia;
  for(const p of s.apt.gente){
    for(const k of ['perfil','huella','gr','miembros','i','ayuda','asiento','asc'])delete p[k];
    if(p.e==='reune')p.e='per';
    A.ok(PX.identidad(p).nombre);
  }
  const q=M.migrar(copia(s));M.avanzar(q,300);
  A.ok(P.valido(q.apt));A.ok(Number.isFinite(q.caja));
});
