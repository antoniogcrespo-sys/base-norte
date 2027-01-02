// Rondas: el juego avanza por semanas. Junta lo que pide respuesta y sabe cuándo pararse. No sabe nada de la pantalla.
(function (raiz) {
  const DIA = 1440, SEM = 7 * DIA;
  function crear(D, H) {
    const total = w => D.tierra ? [w.vuelos + (w.visitas || 0), w.pax + (w.est && w.est.ajP || 0), w.tarde + (w.visTarde || 0)] : [w.vuelos, w.pax, w.tarde], hoy = s => Math.floor(s.t % SEM / DIA);
    // Si la partida tiene s.ron, las crisis solo aparecen al empezar una semana (lo mira mundo.js)
    function pon(s, si) { if (!si) { s.ritmo = 'tiempo'; delete s.ron; return; } s.ritmo = 'rondas'; if (!s.ron) s.ron = { n: 0, dias: [], ult: [], ac: total(s.semana), marca: s.nid, vivo: false }; }
    // Avanza como mucho hasta medianoche y apunta el día terminado
    function paso(s, n) {
      const t0 = s.t, u0 = s.historial[s.historial.length - 1], r = H.avanzar(s, Math.min(n, DIA - s.t % DIA)), R = s.ron; if (s.t === t0 || s.t % DIA) return r;
      const cierra = s.t % SEM === 0, u = s.historial[s.historial.length - 1], w = cierra && u !== u0 ? u : s.semana, z = total(w); R.dias.push({ d: (s.t / DIA - 1) % 7, v: z[0] - R.ac[0], p: z[1] - R.ac[1], t: z[2] - R.ac[2] }); R.ac = z;
      if (cierra) { R.n++; R.ult = R.dias; R.dias = []; R.ac = [0, 0, 0]; R.marca = s.nid; } return r;
    }
    function hasta(s, t) { while (s.t < t && !s.fin) paso(s, t - s.t); }
    const dia = s => hasta(s, (Math.floor(s.t / DIA) + 1) * DIA);
    // Lo que ha pasado en la semana que acaba de cerrarse, sin repetir avisos iguales
    function sucesos(s) {
      if (s.t % SEM) return []; const c = s.mundo.crisis && H.mundo.crisis(s).titulo + '.', L = new Map();
      for (const a of s.avisos) if (!(Object.keys(s.rutas).length && /^Tu primer avión/.test(a.texto)) && a.t > s.t - SEM && a.id < s.ron.marca && !/^Semana cerrada/.test(a.texto) && a.texto !== c) { const q = L.get(a.texto); if (q) q.n++; else L.set(a.texto, { texto: a.texto, tipo: a.tipo, imp: a.imp, n: 1 }); }
      return [...L.values()].sort((a, b) => b.imp - a.imp);
    }
    // Lo que conviene mirar antes de jugar la semana. La crisis va aparte, porque hay que decidirla
    function bandeja(s) {
      const L = [], fin = (Math.floor(s.t / SEM) + 1) * SEM, h = n => String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0'), B = s.bol; if (s.fin || H.ref && H.ref.cerrado(s)) return L; { const n = H.ref ? H.ref.espera(s).length : 0; if (n) L.push({ tono: 'mal', titulo: n === 1 ? 'Una ruta espera puesto' : `${n} rutas esperan puesto`, texto: `Desde la reforma no tienen sitio a su hora. Si en ${H.ref.semanas(H.ref.quedan(s))} siguen igual, se van.`, a: 'necesito', v: 'puestoG', t: 'Construir un puesto' }); }
      if (s.rojos) L.push({ tono: 'mal', titulo: 'Estás sin dinero', texto: `${4 - s.rojos === 1 ? 'Si acabas esta semana en números rojos, la compañía quiebra.' : `Te quedan ${4 - s.rojos} semanas para volver a tener caja.`}`, a: 'ir', v: 'credito', t: 'Ver el crédito' });
      if (B && B.opa) L.push({ tono: 'mal', titulo: 'Pueden quitarte la compañía', texto: 'Un rival tiene más acciones tuyas que tú.', a: 'ir', v: 'acciones', t: 'Ver Acciones' }); else if (B && B.junta && B.junta.faltas) L.push({ tono: 'mal', titulo: 'La junta está descontenta', texto: 'Otro trimestre en pérdidas y te sustituye.', a: 'ir', v: 'acciones', t: 'Ver Acciones' });
      for (const q of s.ops.sub) if (q.of) L.push({ titulo: `Elige quién se queda el slot de las ${h(q.hora)}`, texto: `Tienes ${q.of.length} ${q.of.length === 1 ? 'oferta' : 'ofertas'}.${q.hasta <= fin ? ' Caducan esta semana.' : ''}`, a: 'ir', v: 'slots', t: 'Ver ofertas' });
      if (H.vid) for (const q of H.vid().pendientes(s)) L.push({ titulo: q.titulo, texto: `Será ${q.cuando}. Puedes elegir qué hacer.`, a: 'vida', v: '', t: 'Decidir' });
      if (H.mal && Object.keys(s.rutas).length) { const G = H.mal(), e = G.E(s), u = s.historial[s.historial.length - 1], z = u && u.mal; if (!e.on && !e.visto) { const a = G.arranque(s); if (a && a.gana > 1000) L.push({ titulo: 'Puedes gestionar las maletas', texto: `Cobrándolas ganarías unos ${(Math.round(a.gana / 100) * 100).toLocaleString('es-ES', { useGrouping: 'always' })} € más por semana. Es opcional.`, a: 'malir', v: '', t: 'Ver cómo' }); } else if (e.on && u && u.malOn && z.tar > 15 && z.tar > .02 * (z.s + z.l)) L.push({ tono: 'mal', titulo: `${z.tar} maletas llegaron tarde`, texto: `Te costaron ${Math.round(z.rec).toLocaleString('es-ES', { useGrouping: 'always' })} € en indemnizaciones.`, a: 'malir', v: '', t: 'Ver qué hacer' }); }
      if (s.eco && s.historial.length && s.historial[s.historial.length - 1].desvios) { const n = s.historial[s.historial.length - 1].desvios; L.push({ tono: 'mal', titulo: 'Faltan puestos para los aviones', texto: `La semana pasada ${n === 1 ? 'un vuelo de otra aerolínea se fue' : `${n} vuelos de otras aerolíneas se fueron`} a otro aeropuerto porque no había sitio. Ese vuelo no te paga.`, a: 'necesito', v: 'puestoG', t: 'Construir un puesto' }); }
      if (s.eco && s.eco.fase !== 'aire') { if (s.eco.lic) L.push({ titulo: 'Ya puedes crear tu aerolínea', texto: 'Tienes la licencia. No caduca: hazlo cuando te convenga.', a: 'ir', v: 'flota', t: 'Ver cómo' }); }
      else if (!s.aviones.length) L.push({ titulo: 'Tu aerolínea no tiene aviones', texto: 'Alquila el primero y abre una ruta.', a: 'ir', v: 'flota', t: 'Ir a Flota' });
      else if (!Object.keys(s.rutas).length) L.push({ titulo: 'Abre tu primera ruta', texto: `${D.BASE.primeras} son buenas candidatas.`, a: 'ir', v: 'mapa', t: 'Ir al mapa' });
      else for (const a of s.aviones) if (a.entrega < fin && !a.rel && !a.reserva && !a.plan.length && !(a.parado > s.t)) L.push({ titulo: `${a.nombre} no tiene vuelos`, texto: a.entrega > s.t ? 'Llega esta semana. Puedes prepararle ya el horario.' : 'Su alquiler se paga igual.', a: 'horario', v: a.id, t: 'Darle vuelos' });
      return L;
    }
    // Al jugar varias semanas seguidas, motivo para pararse
    function motivo(s) { if (s.fin) return 'La partida ha terminado.'; if (s.mundo.crisis) return 'Hay una crisis que decidir.'; const a = sucesos(s).find(x => x.imp); if (a) return a.texto; if (s.eco && s.eco.v === 2 && s.apt.ofertas.some(q => q.cad && q.cad - s.t > 3.5 * 7 * DIA)) return 'Ha llegado una propuesta de una aerolínea.'; return s.ops.sub.some(q => q.of && q.hasta - s.t > 7 * DIA) ? 'Han llegado ofertas para un slot.' : ''; }
    const f = Number.isFinite, dias = L => Array.isArray(L) && L.length <= 7 && L.every(x => x && [x.d, x.v, x.p, x.t].every(f));
    const valido = R => !!R && [R.n, R.marca].every(f) && dias(R.dias) && dias(R.ult) && Array.isArray(R.ac) && R.ac.length === 3 && R.ac.every(f);
    return { pon, paso, hasta, dia, hoy, sucesos, bandeja, motivo, valido };
  }
  const E = { crear }; raiz.Rondas = E; if (typeof module !== 'undefined') module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);
