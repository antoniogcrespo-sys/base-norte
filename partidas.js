// Partidas guardadas en el navegador, aparte de la que se está jugando. No conoce la pantalla.
(function (raiz) {
  const TOPE = 12;
  // Cada partida ocupa una clave: primera línea, su ficha; el resto, la partida tal cual
  function crear(alm, prefijo) {
    const clave = id => prefijo + id, lee = id => { const t = alm.getItem(clave(id)); if (!t) return null; const i = t.indexOf('\n'); try { const f = JSON.parse(t.slice(0, i)); return f && typeof f === 'object' ? { f, texto: t.slice(i + 1) } : null; } catch { return null; } };
    const ids = () => Array.from({ length: alm.length }, (_, i) => alm.key(i)).filter(k => k && k.startsWith(prefijo)).map(k => k.slice(prefijo.length));
    const lista = () => ids().map(id => { const x = lee(id); return x && Object.assign({}, x.f, { id }); }).filter(Boolean).sort((a, b) => b.cuando - a.cuando);
    // tipo: 'pausa', una partida que se aparta para jugar otra; 'punto', una copia a la que volver
    function guarda(s, tipo, cuando = Date.now(), intercambio = null) {
      const L = ids(); if (L.length >= TOPE && !(L.length === TOPE && L.includes(intercambio))) return { ok: false, msg: `Ya tienes ${TOPE} partidas guardadas. Borra alguna antes.` };
      let n = cuando; while (L.includes(String(n))) n++; const f = { nombre: s.nombre, base: s.base || 'SDR', t: s.t, caja: s.caja, aviones: s.aviones.length, fin: !!s.fin, tipo, cuando };
      try { alm.setItem(clave(n), JSON.stringify(f) + '\n' + JSON.stringify(s)); } catch { return { ok: false, msg: 'El navegador no tiene sitio para otra partida. Borra alguna o descárgala en un archivo.' }; }
      return { ok: true, id: String(n) };
    }
    return { lista, guarda, texto: id => { const x = lee(id); return x && x.texto; }, borra: id => alm.removeItem(clave(id)) };
  }
  const E = { crear, TOPE }; raiz.Partidas = E; if (typeof module !== 'undefined') module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);
