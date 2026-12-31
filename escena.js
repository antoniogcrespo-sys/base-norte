// Animación de vuelos y viajeros mientras no corre el tiempo. Mueve una copia de la partida: nunca toca la de verdad ni su dinero.
(function (raiz) {
  function crear(M) {
    const DIA = M.DIA, FIN = 1380, TRAMO = 110; let INI = 420; let c = null, de = null, t0 = 0, hora = null, resto = 0, sucia = true;
    const sale = (s, d) => s.aviones.some(a => a.entrega <= s.t && a.plan.some(p => p.dia === d));
    // Ensaya el día y busca el rato con más gente en la terminal y más aviones a la vista
    function mejorHora() {
      const L = [], n = Math.max(1, c.aviones.length), d = Math.floor(c.t / DIA) * DIA; while (c.t < d + FIN && !c.fin) { const t = c.t; M.avanzar(c, 10); if (c.t === t) break; const v = c.aviones.filter(a => a.vuelo).length; L.push({ h: c.t - d, g: c.apt.gente.filter(p => p.e !== 'fut' && p.e !== 'baj').length, a: v / n * (1 - v / n) * 4 + c.apt.visitas.length / n / 2 }); }
      const m = Math.max(1, ...L.map(x => x.g)); let b = { h: 420, v: -1 }; for (const x of L) if (x.h >= 330 && x.h <= FIN - TRAMO) { const W = L.filter(y => y.h >= x.h && y.h < x.h + TRAMO), v = W.reduce((k, y) => k + (y.g>0?1:0)+y.g / m + y.a / 2, 0) / W.length + Math.min(...W.map(y => y.g)) / m; if (v > b.v) b = { h: x.h, v }; } // Evita abrir el plano vacío cuando el intervalo empieza antes de la primera llegada.
      return L.find(x=>x.h>=b.h&&x.h<b.h+TRAMO&&x.g>0)?.h??b.h;
    }
    // Copia la partida y la lleva hasta la hora que se estaba viendo, en el próximo día con vuelos
    function copia(s) {
      de = s; t0 = s.t; sucia = false; c = JSON.parse(JSON.stringify(s)); if (c.mundo) { c.mundo.crisis = null; c.mundo.prox = Infinity; }
      let d = Math.floor(s.t / DIA); for (let i = 0; i < 7; i++) if (sale(s, (d + i) % 7)) { d += i; break; }
      if (hora == null) { while (c.t < d * DIA && !c.fin) M.avanzar(c, d * DIA - c.t); INI = hora = mejorHora(); return copia(s); }
      const h = d * DIA + hora; while (c.t < h && !c.fin) M.avanzar(c, h - c.t); resto = 0;
    }
    // Avanza «min» minutos la copia y la devuelve. Con «fija» no se rehace aunque la partida avance
    function mueve(s, min, fija) {
      if (!c || (!fija && (sucia || de !== s || t0 !== s.t))) copia(s); else { resto += min; const n = Math.floor(resto); resto -= n; if (n) M.avanzar(c, n); }
      hora = c.t % DIA; if (hora >= FIN || hora < 300 || c.fin) { hora = INI; if (fija) { const r = Math.ceil(c.t / DIA) * DIA + INI; while (c.t < r && !c.fin) M.avanzar(c, r - c.t); } else copia(s); }
      return c;
    }
    return { mueve, resto: () => resto, ensucia: () => sucia = true, reset: () => { c = de = null; hora = null; sucia = true; } };
  }
  const E = { crear }; raiz.Escena = E; if (typeof module !== 'undefined') module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);
