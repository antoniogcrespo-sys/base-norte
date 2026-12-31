const test=require('node:test');
const assert=require('node:assert/strict');
const M=require('../motor'),P=require('../aeropuerto'),D=require('../datos');
const F=require('../planes').crear(M,D,P);
function inicio(){
  const s=M.nueva('Cantábrico',1,'SDR');
  M.ron.pon(s,true);
  M.abrirRuta(s,'BCN');
  M.rellenar(s,s.aviones[0].id);
  return s;
}
function resultado(it){
  let x;
  do{x=it.next()}while(!x.done);
  return x.value;
}
test('Barcelona distingue rotaciones, trayectos y madurez',()=>{
  const s=inicio(),v=M.vuelosRuta(s,'BCN');
  assert.equal(v.length,14);
  assert.equal(Math.round(M.prever(s,'BCN',v,{mat:s.rutas.BCN.mat}).ocup*100),60);
  assert.equal(Math.round(M.prever(s,'BCN').ocup*100),94);
  M.ron.hasta(s,M.SEM);
  assert.equal(s.historial[0].vuelos,28);
  assert.equal(s.historial[0].primera.d,'BCN');
  assert.ok(s.diarioBN.hitos.some(h=>h.id==='vuelo'));
  assert.equal(s.historial[0].ultimaSalida,undefined);
});
test('el plan simultáneo abre dos rutas y un contrato sin alterar la partida',()=>{
  const s=inicio(),antes=JSON.stringify(s);
  const c=F.plan(s,{av:s.aviones[0].id,destinos:['MAD','STN'],modo:'red',rehacer:true,oferta:s.apt.ofertas[0].id});
  assert.equal(c.aviones[0].plan.length,21);
  const a=resultado(F.simular(c,s));
  assert.equal(a.semanas.length,4);
  assert.equal(a.inversion,90000);
  assert.ok(a.contratos>0);
  assert.deepEqual(resultado(F.simular(c,s)),a);
  assert.equal(JSON.stringify(s),antes);
});
test('la frecuencia respeta el horario previo hasta autorizar su sustitución',()=>{
  const s=inicio(),z={av:s.aviones[0].id,destinos:[],modo:'red',frecuencia:1};
  assert.equal(F.plan(s,z).aviones[0].plan.length,14);
  assert.equal(F.plan(s,{...z,rehacer:true}).aviones[0].plan.length,7);
});
test('los ensayos de terminal emparejan el tráfico y mantienen el azar original',()=>{
  const s=inicio(),c=F.copia(s),rng=s.rng;
  c.rng=123;
  assert.deepEqual(resultado(F.simular(s,s,1,true)),resultado(F.simular(c,s,1,true)));
  assert.equal(s.rng,rng);
  assert.equal(s[P.ensayo],undefined);
});
test('León puede superar la etapa regional con conectividad y beneficio sin ayuda',()=>{
  const s=M.nueva('Meseta',8,'LEN');
  s.etapa=2;s.regionalBN=true;
  const w={rutas:{BCN:{vuelos:4},PMI:{vuelos:4},MAD:{vuelos:4},AGP:{vuelos:4}},punt:.8,result:16001,ayuda:16000};
  s.historial.push(w);assert.ok(M.objetivo(s).cumple);
  w.result=16000;assert.ok(!M.objetivo(s).cumple);
  w.result=20000;w.rutas.AGP.vuelos=3;assert.ok(!M.objetivo(s).cumple);
});
test('la obra de temporada cierra un puesto y lo devuelve al terminar el reto',()=>{
  const s=M.nueva('Levante',1,'VLC'),libres=P.libres(s);
  s.misionBN={inicio:0,tipo:'obras',puesto:libres[0].id,pax:500,racha:0,nombre:'Temporada alta'};
  assert.equal(P.libres(s).length,libres.length-1);
  s.mundo.prox=1e12;M.ron.pon(s,true);M.ron.hasta(s,8*M.SEM);
  assert.equal(s.misionBN.fin,true);assert.equal(s.misionBN.exito,false);
  assert.equal(P.libres(s).length,libres.length);
});
test('avanzar a trozos y saltar dan el mismo diario y cierre de semana',()=>{
  const s=inicio(),c=F.copia(s);
  M.ron.hasta(s,M.SEM);
  while(c.t<M.SEM)M.ron.paso(c,Math.min(17,M.SEM-c.t));
  assert.deepEqual(s.historial,c.historial);
  assert.equal(s.rng,c.rng);
  assert.deepEqual(s.diarioBN,c.diarioBN);
});
