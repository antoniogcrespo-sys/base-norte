// Partidas guardadas: node --test pruebas/partidas.test.js
const test = require('node:test'), A = require('node:assert'), M = require('../motor.js'), G = require('../partidas.js');
const almacen = (tope = 1e9) => { const m = new Map(); return { m, get length() { return m.size; }, key: i => [...m.keys()][i] ?? null, getItem: k => m.has(k) ? m.get(k) : null, removeItem: k => m.delete(k), setItem(k, v) { let n = v.length; for (const [q, x] of m) if (q !== k) n += x.length; if (n > tope) throw new Error('lleno'); m.set(k, v); } }; };
test('se guardan partidas de bases distintas y se recuperan idénticas', () => { const al = almacen(), P = G.crear(al, 'p-'); al.setItem('otra', 'x'); const a = M.nueva('Una\n"dos"', 1, 'SDR'); M.avanzar(a, 5000); const ta = JSON.stringify(a), x = P.guarda(a, 'pausa', 10), b = M.nueva('Dos', 2, 'LEN'), y = P.guarda(b, 'punto', 10); A.ok(x.ok && y.ok && x.id !== y.id); A.equal(P.texto(x.id), ta); A.deepEqual(P.lista().map(q => q.base).sort(), ['LEN', 'SDR']); const c = JSON.parse(ta), d = JSON.parse(P.texto(x.id)); M.situar(c); M.avanzar(c, 9000); M.situar(d); M.avanzar(d, 9000); A.deepEqual(d, c); P.borra(x.id); A.equal(P.lista().length, 1); A.equal(al.getItem('otra'), 'x'); });
test('sin sitio o con demasiadas avisa y no estropea nada', () => { const s = M.nueva('x', 1), n = JSON.stringify(s).length, al = almacen(n * 1.5), P = G.crear(al, 'p-'); A.ok(P.guarda(s, 'pausa').ok); A.ok(!P.guarda(s, 'pausa').ok); A.equal(P.lista().length, 1); const Q = G.crear(almacen(), 'p-'); for (let i = 0; i < G.TOPE; i++) A.ok(Q.guarda(s, 'punto').ok); A.ok(!Q.guarda(s, 'punto').ok); });
test('una entrada rota no impide ver las demás', () => { const al = almacen(), P = G.crear(al, 'p-'); al.setItem('p-1', 'basura'); al.setItem('p-2', 'null\n{}'); P.guarda(M.nueva('x', 1), 'punto'); A.equal(P.lista().length, 1); A.equal(P.texto('1'), null); });
test('a tope el intercambio reserva el nuevo estado antes de soltar el antiguo', () => {
  const P=G.crear(almacen(),'p-'), s=M.nueva('Inicial',1);
  for(let i=0;i<12;i++) P.guarda(s,'punto',i);
  A.equal(P.guarda(s,'pausa',44,'inexistente').ok,false);
  const x=P.guarda({...s,nombre:'Actual'},'pausa',44,'3');
  A.ok(x.ok); A.equal(JSON.parse(P.texto('3')).nombre,'Inicial');
  P.borra('3'); A.equal(P.lista().length,12); A.equal(JSON.parse(P.texto(x.id)).nombre,'Actual');
});
