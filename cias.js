// Las aerolíneas que pueden venir a tu aeropuerto y de qué tipo es cada una. Solo datos.
(function (raiz) {
  // gancho: cuánta gente atrae; aviso: semanas que aguanta vacía; desde: vuelos por semana que tiene que tener el aeropuerto
  const TIPOS = {
    regional: { nombre: 'Regional', gancho: 1.05, aviso: 6, desde: 0, lema: 'Avión pequeño y ciudades cercanas. Trae poca gente, pero es fiel.' },
    barato: { nombre: 'Bajo coste', gancho: 1.5, aviso: 3, desde: 0, lema: 'Billetes baratos y aviones llenos. Paga poco, entra en rutas que ya funcionan y se va pronto si no llena.' },
    tradicional: { nombre: 'Tradicional', gancho: 1.05, aviso: 5, desde: 12, lema: 'Paga bien y se fija en la puntualidad y en la terminal.' },
    bandera: { nombre: 'Bandera extranjera', gancho: 1.6, aviso: 8, desde: 16, lema: 'Vuela solo a su gran aeropuerto. Muchos de sus viajeros siguen viaje desde allí, así que llena mejor y tiene paciencia.' },
    largo: { nombre: 'Largo radio', gancho: 1.7, aviso: 8, desde: 45, lema: 'Cruza océanos pocos días por semana. Es la que más paga por cada vuelo.' }
  };
  const LARGO = 3800; // desde estos kilómetros, una compañía de bandera viene en avión de largo radio
  const b = (hub, paga, mide, aguante) => ({ hub, tipo: 'bandera', modelos: ['A320', 'E190'], paga: paga || 1.15, aguante: aguante || .9, mide: mide || 'sat' }), l = (hub, paga) => ({ hub, tipo: 'barato', modelos: ['A320'], paga: paga || .88, aguante: 1.3, mide: 'punt' });
  const CIAS = {
    Sequana: b('CDG', 1.16), Rhenia: b('FRA', 1.18, 'punt'), Tejo: b('LIS', 1.08, 'sat', .7), Polder: b('AMS', 1.14, 'punt'), Meseta: b('MAD', 1.1), Tirreno: b('FCO', 1.08, 'sat', .8), Albión: b('LHR', 1.2), Fiordo: b('CPH', 1.14, 'punt'), Bósforo: b('IST', 1.12),
    'Anglia Jet': l('STN'), Lombarda: l('BGY', .86), Eirwing: l('DUB', .92),
    Hudson: b('JFK', 1.2), Magnolia: b('ATL', 1.16), 'Hoja Roja': b('YYZ', 1.14), Anáhuac: b('MEX', 1.06), Páramo: b('BOG', 1.06), Ipanema: b('GRU', 1.08),
    'Perla del Golfo': b('DXB', 1.25), Azafrán: b('DEL', 1.04), Merlión: b('SIN', 1.22), 'Gran Canal': b('PEK', 1.12), Hinode: b('HND', 1.22, 'punt'), Coral: b('SYD', 1.14), Sabana: b('JNB', 1.06), Abisinia: b('ADD', 1.04)
  };
  const SUYO = { 'Brisa Atlántica': 'regional', 'Azul Express': 'regional', Volantia: 'barato', 'Celtia Air': 'tradicional', Norjet: 'tradicional', Lusair: 'tradicional' };
  for (const a in CIAS) CIAS[a].lema = TIPOS[CIAS[a].tipo].lema;
  const E = { TIPOS, CIAS, SUYO, LARGO }; raiz.Cias = E; if (typeof module !== 'undefined') module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);
