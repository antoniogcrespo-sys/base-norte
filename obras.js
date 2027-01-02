// Mover objetos, grupos y edificios enteros; ajustar locales, y quitar filas sobrantes. No conoce la pantalla.
(function (raiz) {
  function crear(D, P, H) {
    const SIN = 'No tienes dinero suficiente.', mal = msg => ({ ok: false, msg }), VEC = [[0, 1], [0, -1], [1, 0], [-1, 0]];
    // Dentro del edificio es gratis. Fuera cuesta la décima parte de lo que vale
    const costeMover = m => P.TIPOS[m.tipo].fuera || P.TIPOS[m.tipo].suelto ? Math.round((P.costeDe(m) + (m.pas ? P.PASARELA : 0)) * .1) : 0;
    const foto = A => ({ objs: A.objs.map(m => Object.assign({}, m)), filas: (A.filas || []).map(f => Object.assign({}, f)), suelo: A.suelo, alto: A.alto.slice(), acab: Object.assign({}, A.acab), duty: A.duty && A.duty.slice(), intl: A.intl && A.intl.slice(), gente: A.gente.map(p => [p, p.x, p.y]) });
    // Se restauran los mismos objetos, para que nada que los tenga a mano se quede con una copia
    function vuelve(A, f) { const m = new Map(A.objs.map(o => [o.id, o])); A.objs = f.objs.map(o => { const q = m.get(o.id); if (!q) return o; for (const k in q) if (!(k in o)) delete q[k]; return Object.assign(q, o); }); A.filas = f.filas; A.suelo = f.suelo; A.alto = f.alto; A.acab = f.acab; if (f.duty) A.duty = f.duty; else delete A.duty; if (f.intl) A.intl = f.intl; else delete A.intl; for (const [p, x, y] of f.gente) { p.x = x; p.y = y; } A.rev++; }
    // Ningún avión puede quedarse sin puesto ni aislado de la pista
    function avionesBien(s) { if (H.cerrado && H.cerrado(s)) return ''; const d = P.calc(s.apt), ids = new Set(d.puestos.map(p => p.id)); if (!H.alojar(d, s.aviones)) return 'Tus aviones se quedarían sin puesto.'; return s.aviones.concat(s.apt.visitas).some(a => a.puesto && !ids.has(a.puesto)) ? 'Dejaría aislado a un avión: el puesto tiene que tocar una calle de rodaje unida a la pista.' : ''; }
    const deAvion = m => /^puesto|^rodaje$/.test(m.tipo);
    function mover(s, id, x, y, r, n) {
      const A = s.apt, m = P.calc(A).ids.get(id); if (!m) return mal('Ya no está.'); const coste = costeMover(m); if (coste && H.pobre(s, coste)) return mal(SIN);
      const f = foto(A), c = P.moverObj(A, id, x, y, r, n); if (!c.ok) return c; if (deAvion(m)) { const e = avionesBien(s); if (e) { vuelve(A, f); return mal(e); } }
      if (coste) H.paga(s, coste, 'Traslado en el aeropuerto'); return Object.assign(c, { coste, foto: f });
    }
    // ---------- Grupos ----------
    const movible = m => m.tipo !== 'acceso';
    function elegir(A, x0, y0, x1, y1, n) {
      const L = P.dentroDe(A, x0, y0, x1, y1, n).filter(movible), a = Math.min(x0, x1), b = Math.max(x0, x1), c = Math.min(y0, y1), e = Math.max(y0, y1), F = (A.filas || []).filter(f => (f.n || 0) === n && f.x >= a && f.y >= c && f.x + f.w - 1 <= b && f.y + f.h - 1 <= e);
      if (!L.length && !F.length) return mal('Ahí no hay nada que mover. El rectángulo tiene que coger los objetos enteros.'); const R = L.map(m => Object.assign({ x: m.x, y: m.y }, P.medidas(m))).concat(F);
      return { ok: true, ids: L.map(m => m.id), filas: F.map(f => f.id), x: Math.min(...R.map(q => q.x)), y: Math.min(...R.map(q => q.y)), w: Math.max(...R.map(q => q.x + q.w)) - Math.min(...R.map(q => q.x)), h: Math.max(...R.map(q => q.y + q.h)) - Math.min(...R.map(q => q.y)), par: L.some(m => m.tipo === 'rodaje'), n, coste: L.reduce((k, m) => k + costeMover(m), 0) };
    }
    // Repaso rápido para la vista previa: sitio libre, terreno propio y dentro o fuera del edificio según toque
    function previo(A, g, dx, dy, n) {
      const d = P.calc(A), yo = new Set(g.ids), out = []; for (const id of g.ids) { const m = d.ids.get(id); if (!m) continue; const T = P.TIPOS[m.tipo], q = P.medidas(m), z = T.fuera ? 0 : n; let ok = true; for (const [a, b] of P.celdas(m)) { const X = a + dx, Y = b + dy; if (!P.hay(X, Y) || P.natural(A, X, Y)) { ok = false; break; } const i = P.ix(X, Y, z), o = d.ocu[i]; if ((o && !yo.has(o)) || (T.fuera ? d.suelo[i] : !T.suelto && !d.suelo[i])) { ok = false; break; } } out.push({ m, x: m.x + dx, y: m.y + dy, w: q.w, h: q.h, ok }); } return out;
    }
    function grupo(s, g, dx, dy, n) {
      const A = s.apt, ids = new Set(g.ids), L = A.objs.filter(m => ids.has(m.id)), F = (A.filas || []).filter(f => g.filas.includes(f.id)); if (g.par) { dx = 2 * Math.round(dx / 2); dy = 2 * Math.round(dy / 2); } if (!L.length && !F.length) return mal('Eso ya no está.'); if (!dx && !dy && n === g.n) return mal('Está en el mismo sitio.');
      const coste = L.reduce((k, m) => k + costeMover(m), 0); if (coste && H.pobre(s, coste)) return mal(SIN); const f = foto(A); let quedan = L.slice(), falla = mal('No cabe ahí.');
      A.objs = A.objs.filter(m => !ids.has(m.id)); A.filas = (A.filas || []).filter(q => !F.includes(q)); A.rev++;
      // Lo que depende de otro objeto del grupo espera a que ese otro esté puesto
      while (quedan.length) { const resto = []; let n1 = 0; for (const m of quedan) { const z = P.TIPOS[m.tipo].fuera ? 0 : n, c = P.comprobar(A, m.tipo, m.x + dx, m.y + dy, m.r, -1, z, m.tw && [m.tw, m.th]); if (!c.ok) { resto.push(m); falla = mal(`${P.TIPOS[m.tipo].nombre}: ${c.msg.charAt(0).toLowerCase()}${c.msg.slice(1)}`); continue; } m.x = c.x; m.y = c.y; if (z) m.n = z; else delete m.n; A.objs.push(m); A.rev++; n1++; } if (!n1) break; quedan = resto; }
      if (quedan.length) { A.objs.push(...quedan); vuelve(A, f); return falla; }
      for (const q of F) { const c = P.comprobarFila(A, q.x + dx, q.y + dy, q.x + dx + q.w - 1, q.y + dy + q.h - 1, n); if (!c.ok) { vuelve(A, f); return mal('Una fila no cabe: ' + c.msg.charAt(0).toLowerCase() + c.msg.slice(1)); } const z = Object.assign({}, q, { x: c.x, y: c.y, tipo: c.tipo }); if (n) z.n = n; else delete z.n; A.filas.push(z); A.rev++; }
      if (L.some(deAvion)) { const e = avionesBien(s); if (e) { vuelve(A, f); return mal(e); } }
      const orden = new Map(f.objs.map((m, i) => [m.id, i])); A.objs.sort((a, b) => orden.get(a.id) - orden.get(b.id)); A.rev++; P.proxima(A); if (coste) H.paga(s, coste, 'Traslado en el aeropuerto'); return { ok: true, n: L.length + F.length, coste, foto: f };
    }
    // ---------- Edificios enteros ----------
    // Casillas de todas las plantas del edificio que hay en (x, y)
    function edificioEn(A, x, y) {
      const d = P.calc(A); if (!P.hay(x, y) || !d.suelo[P.ix(x, y)]) return mal('Pulsa sobre un edificio, en la planta 0.'); if (A.obras.length) return mal('Espera a que terminen las obras del edificio.');
      const k = d.edif[P.ix(x, y)], base = new Set(), C = new Set(); for (let i = 0; i < P.GN; i++) if (d.suelo[i] && d.edif[i] === k) { base.add(i); C.add(i); }
      for (const n of [1, 2, -1]) { const g = P.capa(n) * P.GN, Q = []; for (const i of base) if (d.suelo[g + i]) { C.add(g + i); Q.push(g + i); } while (Q.length) { const [a, b] = P.xy(Q.pop()); for (const [p, q] of VEC) if (P.hay(a + p, b + q)) { const j = P.ix(a + p, b + q, n); if (d.suelo[j] && !C.has(j)) { C.add(j); Q.push(j); } } } }
      const Z = [...base].map(i => P.xy(i)), X = Z.map(q => q[0]), Y = Z.map(q => q[1]), x0 = Math.min(...X), y0 = Math.min(...Y); let coste = 0; for (const i of C) coste += P.SUELO[P.xy(i)[2]][0] * .2;
      return { ok: true, k, C, x: x0, y: y0, w: Math.max(...X) - x0 + 1, h: Math.max(...Y) - y0 + 1, coste: Math.round(coste / 1000) * 1000 };
    }
    function cabeEdificio(A, e, dx, dy) {
      const d = P.calc(A), v = P.via(A); for (const i of e.C) {
        const [x, y, n] = P.xy(i), X = x + dx, Y = y + dy; if (!P.hay(X, Y)) return mal('Se sale de la finca.'); const t = P.natural(A, X, Y); if (t || Y < 16 || Y > v - 3) return mal(t === 'ajeno' ? 'Ese terreno no es tuyo. Puedes comprar parcelas en Construir, Pista y terreno.' : 'El edificio no puede ocupar ese terreno.');
        const j = P.ix(X, Y, n), o = d.ids.get(d.ocu[j]); if (d.suelo[j] && !e.C.has(j)) return mal('Choca con otro edificio.'); if (o && (P.TIPOS[o.tipo].fuera || !e.C.has(j))) return mal(`Ahí hay ${P.TIPOS[o.tipo].nombre.toLowerCase()}. Muévelo antes.`);
        if (!n && VEC.some(([a, b]) => P.hay(X + a, Y + b) && d.suelo[P.ix(X + a, Y + b)] && !e.C.has(P.ix(X + a, Y + b)))) return mal('Quedaría pegado a otro edificio.');
      } return { ok: true, coste: e.coste };
    }
    function edificio(s, x, y, dx, dy) {
      const A = s.apt, e = edificioEn(A, x, y); if (!e.ok) return e; if (!dx && !dy) return mal('Está en el mismo sitio.'); const c = cabeEdificio(A, e, dx, dy); if (!c.ok) return c; if (H.pobre(s, e.coste)) return mal(SIN);
      const f = foto(A), va = i => { const [a, b, n] = P.xy(i); return P.ix(a + dx, b + dy, n); }, en = (a, b, n) => P.hay(a, b) && e.C.has(P.ix(a, b, n)), mueve = (z, n, cero = '0') => { const g = P.capa(n) * P.GN, S = z.split(''), T = []; for (const i of e.C) if (Math.floor(i / P.GN) * P.GN === g) { T.push([va(i) - g, z[i - g]]); S[i - g] = cero; } for (const [i, q] of T) S[i] = q; return S.join(''); };
      A.suelo = mueve(A.suelo, 0); A.alto = A.alto.map((z, i) => z ? mueve(z, [1, 2, -1][i]) : z); A.acab = Object.assign({}, A.acab); for (const n in A.acab) A.acab[n] = mueve(A.acab[n], +n); if (A.duty) A.duty = A.duty.map(i => e.C.has(i) ? va(i) : i); if (A.intl) A.intl = A.intl.map(i => e.C.has(i) ? va(i) : i);
      for (const m of A.objs) if (!P.TIPOS[m.tipo].fuera && en(m.x, m.y, m.n || 0)) { m.x += dx; m.y += dy; } for (const q of A.filas || []) if (en(q.x, q.y, q.n || 0)) { q.x += dx; q.y += dy; } for (const p of A.gente) if (en(p.x, p.y, p.n || 0)) { p.x += dx; p.y += dy; }
      A.rev++; H.paga(s, e.coste, 'Traslado de un edificio'); return { ok: true, coste: e.coste, foto: f };
    }
    // ---------- Filas que sobran ----------
    // No llevan a nadie o, en una semana entera, no juntaron más gente que puestos hay
    function sobran(A) { return P.calc(A).filas.map(q => ({ id: q.f.id, f: q.f, motivo: !q.serv.length ? P.zonaFila(q.f.tipo) === 2 ? 'No lleva a ninguna puerta ni control de pasaportes.' : 'No lleva a ningún mostrador ni control.' : q.f.pico0 != null && q.f.pico0 <= q.serv.length ? 'La semana pasada casi nadie tuvo que esperar en ella.' : '' })).filter(q => q.motivo); }
    // ---------- Locales ----------
    const limpia = L => { for (const k in L) if (!L[k]) delete L[k]; return Object.keys(L).length ? L : undefined; };
    function pon(m, L) { const q = limpia(Object.assign({}, m.loc, L)); if (q) m.loc = q; else delete m.loc; }
    function quitarFilas(s, ids) { const L = (s.apt.filas || []).filter(f => ids.includes(f.id)); let vale = 0; for (const f of L) { const r = P.quitarFila(s.apt, f.id); if (r.ok) vale += r.vale; } if (!L.length) return mal('Ahí no hay ninguna fila.'); H.paga(s, -vale, 'Filas quitadas'); return { ok: true, n: L.length, vale, filas: L }; }
    function ponerFilas(s, L, vale) { const d = P.calc(s.apt); for (const f of L) for (let y = f.y; y < f.y + f.h; y++) for (let x = f.x; x < f.x + f.w; x++) { const i = P.ix(x, y, f.n || 0); if (!d.suelo[i] || d.ocu[i] || s.apt.filas.some(q => (q.n || 0) === (f.n || 0) && x >= q.x && x < q.x + q.w && y >= q.y && y < q.y + q.h)) return mal('Ahora hay algo donde estaba la fila.'); } s.apt.filas.push(...L); s.apt.rev++; H.paga(s, vale, 'Filas'); return { ok: true }; }
    // Deshacer un traslado: solo devuelve cada cosa a su sitio, sin tocar ventas ni viajeros
    function atras(s, f, coste) { const A = s.apt, m = new Map(f.objs.map(o => [o.id, o])); for (const o of A.objs) { const q = m.get(o.id); if (!q) continue; o.x = q.x; o.y = q.y; if (q.r) o.r = 1; else delete o.r; if (q.n) o.n = q.n; else delete o.n; } A.filas = f.filas; A.suelo = f.suelo; A.alto = f.alto; A.acab = f.acab; if (f.duty) A.duty = f.duty; else delete A.duty; if (f.intl) A.intl = f.intl; else delete A.intl; A.rev++; if (coste) H.paga(s, -coste, 'Traslado deshecho'); }
    // Un puesto puede crecer o menguar sin moverlo de su calle
    const PUESTOS = ['puesto', 'puestoG', 'puestoX'];
    function verPuesto(s, id, tipo) { const A = s.apt, m = P.calc(A).ids.get(id); if (!m || !PUESTOS.includes(m.tipo) || !PUESTOS.includes(tipo) || m.tipo === tipo) return mal('No se puede reformar.'); const a = P.TIPOS[m.tipo], b = P.TIPOS[tipo], L = []; let c = mal(''); for (let i = 0; i <= Math.abs(b.w - a.w); i += 2) for (let j = 0; j <= Math.abs(b.h - a.h); j++) L.push([m.x + Math.sign(a.w - b.w) * i, m.y + Math.sign(a.h - b.h) * j]); for (const [x, y] of L) { c = P.comprobar(A, tipo, x, y, 0, id, 0); if (c.ok) break; } if (!c.ok) return mal('No cabe: hay algo al lado o no tocaría la calle de rodaje.'); const d = b.coste - a.coste; return { ok: true, x: c.x, y: c.y, coste: d > 0 ? d : Math.round(d / 2) }; }
    function cambiarPuesto(s, id, tipo) {
      const c = verPuesto(s, id, tipo); if (!c.ok) return c; if (H.pobre(s, c.coste)) return mal(SIN); const A = s.apt, m = P.calc(A).ids.get(id), f = foto(A), a = s.aviones.concat(A.visitas).find(q => q.puesto === id); if (a && D.MODELOS[a.modelo].tam > P.TIPOS[tipo].tam) return mal('El avión que hay ahora no cabría.');
      const t0 = m.tipo; m.tipo = tipo; m.x = c.x; m.y = c.y; A.rev++; const e = avionesBien(s); if (e) { m.tipo = t0; vuelve(A, f); return mal(e); } H.paga(s, c.coste, 'Reforma de un puesto'); return c;
    }
    const COSTE_ESTILO = m => Math.round(P.costeDe(m) * .15 / 500) * 500;
    // k: e estilo, p precios, a alquilado, o solo horas punta, c color. Cambiar de estilo cuesta una reforma
    function ajustar(s, id, L) {
      const m = P.calc(s.apt).ids.get(id); if (!m || !P.ajustable(m)) return mal('Este local no se puede ajustar.'); const R = { e: [0, 1, 2], p: [-1, 0, 1], a: [0, 1], o: [0, 1], c: [0, 1, 2, 3, 4, 5] }; for (const k in L) if (!R[k] || !R[k].includes(L[k])) return mal('Esa opción no existe.');
      const coste = L.e != null && L.e !== (m.loc && m.loc.e || 0) ? COSTE_ESTILO(m) : 0; if (coste && H.pobre(s, coste)) return mal(SIN); if (coste) H.paga(s, coste, 'Reforma de un local'); pon(m, L); s.apt.rev++; return { ok: true, coste };
    }
    const tapados = A => P.problemas({ apt: A, t: 0, aviones: [], mundo: {} }).filter(p => /llega|tapa/.test(p.texto)).length;
    function agrandar(s, id, dw, dh) {
      const A = s.apt, m = P.calc(A).ids.get(id); if (!m || !P.medible(m.tipo)) return mal('Esto tiene un solo tamaño.'); const T = P.TIPOS[m.tipo], q = [(m.tw || T.w) + dw, (m.th || T.h) + dh], t = P.talla(m.tipo, q) || [T.w, T.h]; if (t[0] !== q[0] || t[1] !== q[1]) return mal(dw + dh > 0 ? 'No puede ser más grande.' : 'No puede ser más pequeño.');
      const antes = P.costeDe(m), coste = Math.round(T.coste * t[0] * t[1] / (T.w * T.h)) - antes; if (coste > 0 && H.pobre(s, coste)) return mal(SIN); const w = m.r ? dh : dw, h = m.r ? dw : dh; let c; for (const [x, y] of [[m.x, m.y], [m.x - w, m.y], [m.x, m.y - h], [m.x - w, m.y - h]]) { c = P.comprobar(A, m.tipo, x, y, m.r, id, m.n || 0, t); if (c.ok) break; if (dw + dh < 0) break; }
      if (!c.ok) return mal(/ocupado|fila/.test(c.msg) ? 'No cabe: aparta antes lo que tiene al lado.' : c.msg); const a0 = [m.x, m.y, m.tw, m.th], n0 = tapados(A); m.x = c.x; m.y = c.y; if (P.talla(m.tipo, t)) [m.tw, m.th] = t; else { delete m.tw; delete m.th; } A.rev++;
      if (tapados(A) > n0) { [m.x, m.y] = a0; if (a0[2]) [m.tw, m.th] = a0.slice(2); else { delete m.tw; delete m.th; } A.rev++; return mal('Así taparía el paso a otro sitio. Deja un pasillo libre.'); } H.paga(s, coste > 0 ? coste : Math.round(coste / 2), 'Tamaño de un local'); return { ok: true, coste };
    }
    // Lo que dejaría el local por semana con cada ajuste, a partir de la gente que pasó la última semana
    function calcula(s, m) {
      const A = s.apt, d = P.calc(A), T = P.TIPOS[m.tipo], u = s.historial[s.historial.length - 1]; if (!u || !u.est || !u.est.segN || u.est.segN.reduce((a, b) => a + b, 0) < 100) return null;
      const neg = P.negocios(A), H0 = d.L(m.tipo).filter(q => q.id !== m.id), otros = H0.length + 1, suyo = H0.reduce((n, q) => n + P.localDe(q, neg).gana, 0), X = P.mod(m), N = u.est.segN;
      const da = L => { const q = Object.assign({}, m, { loc: L }), Z = P.localDe(q, neg), v = P.srvDe(q); let n = 0; for (let h = 0; h < 24; h++) { if (!N[h] || !P.abiertoA(Object.assign({}, q, { roto: 0 }), h * 60 + 30)) continue; const quiere = N[h] / otros * Math.min(.9, T.gana * (Z.gana + suyo) / otros) * .8, cabe = 7 * 60 * P.cabeDe(q) / v * .55; n += Math.min(quiere, cabe); } return { n, venta: n * T.gasto * Z.gasto * (X && X.gasto || 1) * Z.parte }; };
      const hoy = da(m.loc), real = m.antes != null && m.cliA > 20 && !(m.loc && m.loc.a) ? m.antes : null, k = real && hoy.venta ? Math.max(.4, Math.min(2.2, real / hoy.venta)) : 1;
      return L => { const q = Object.assign({}, m, { loc: L }), z = da(L); return { n: z.n * k, neto: z.venta * k + P.canon(q) - P.mantDe(q) - (X ? X.mant : 0) }; };
    }
    function consejo(s, id) {
      const m = P.calc(s.apt).ids.get(id), f = m && P.ajustable(m) && calcula(s, m); if (!f) return null; const hoy = f(m.loc), L0 = m.loc || {}, L = []; let b = null;
      for (const e of [0, 1, 2]) for (const p of [-1, 0, 1]) for (const a of [0, 1]) for (const o of [0, 1]) { const q = { e, p, a, o }, r = f(q), reforma = e !== (L0.e || 0) ? COSTE_ESTILO(m) : 0, nota = r.neto - reforma / 26; L.push(Object.assign({ L: q }, r)); if (!b || nota > b.nota) b = { L: q, nota, neto: r.neto, n: r.n, reforma }; }
      const gana = b.neto - hoy.neto; return { hoy, mejor: b, gana, vale: gana > Math.max(200, .03 * Math.abs(hoy.neto)) && (b.L.e !== (L0.e || 0) || b.L.p !== (L0.p || 0) || b.L.a !== (L0.a || 0) || b.L.o !== (L0.o || 0)), uno: L => f(Object.assign({}, L0, L)) };
    }
    return { quitarFilas, ponerFilas, atras, verPuesto, cambiarPuesto, PUESTOS, mover, costeMover, elegir, previo, grupo, edificioEn, cabeEdificio, edificio, sobran, ajustar, agrandar, consejo, COSTE_ESTILO, vuelve };
  }
  const E = { crear }; raiz.Obras = E; if (typeof module !== 'undefined') module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);
