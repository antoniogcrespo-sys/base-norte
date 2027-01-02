// Secciones de Construir: cada objeto está en un solo sitio. Lo usan el panel y el buscador.
(function (raiz) {
  // k: clave, t: nombre, para: qué hay, G: apartados [título, objetos, zonas]
  const L = [
    { k: 'edificio', t: 'Edificio', para: 'El suelo, las zonas, las puertas de la calle y lo que une las plantas.', G: [['Suelo y zonas', [], ['edificio', 'satelite', 'embarque', 'publica', 'derribo']], ['Entradas y salidas', ['entrada', 'salida', 'paso']], ['Entre plantas', ['escalera', 'ascensor']], ['Acabados del suelo', [], 'acabados']] },
    { k: 'viajeros', t: 'Facturar y embarcar', para: 'El camino de quien viaja: mostrador, controles y puerta.', G: [['Facturación', ['facturacion', 'quiosco']], ['Seguridad', ['control']], ['Embarque', ['puerta']], ['Orden en las colas', [], ['fila', 'quitafila']]] },
    { k: 'inter', t: 'Zona internacional', para: 'Puertas solo para los vuelos que cruzan una frontera, detrás de pasaportes.', G: [['Zona y pasaportes', ['pasaporte'], ['intl', 'nointl']]] },
    { k: 'equipaje', t: 'Equipaje', para: 'Desde el mostrador hasta el avión, y del avión a la recogida.', G: [['Recogida', ['cinta', 'perdidas']], ['Cintas', ['banda', 'desvio', 'bajante']], ['Clasificar y cargar', ['muelle', 'clasif', 'maletas', 'almacen', 'escaner']], ['Para el viajero', ['plastifica']]] },
    { k: 'comodidad', t: 'Comodidad', para: 'Esperar bien, en un sitio limpio y agradable.', G: [['Esperar', ['asientos', 'mesas', 'aseos', 'infantil']], ['Limpieza', ['papelera', 'robots']], ['Ambiente', ['planta', 'patio', 'escultura']]] },
    { k: 'ayuda', t: 'Ayuda y accesibilidad', para: 'Que cualquier persona llegue a su avión sin perderse.', G: [['Orientarse', ['info', 'panel', 'senal']], ['Moverse', ['asiste', 'pasillo']], ['Servicios adaptados', ['aseoada', 'calma']]] },
    { k: 'negocio', t: 'Tiendas y locales', para: 'Lo que deja dinero dentro de la terminal.', G: [['Paso por tiendas', [], ['duty', 'noduty']], ['Comer y beber', ['cafeteria', 'restaurante', 'maquina']], ['Comprar', ['tienda', 'libre', 'prensa', 'farmacia']], ['Descansar', ['sala', 'capsulas', 'mirador']], ['Servicios y alquileres', ['cambio', 'alquiler', 'oficina', 'cartel']]] },
    { k: 'plataforma', t: 'Aviones y pista', para: 'Todo lo que rodea al avión en tierra.', G: [['Puestos de avión', ['puesto', 'puestoG', 'puestoX']], ['Caminos', ['rodaje', 'carretera', 'tunel']], ['Atender al avión', ['rampa', 'combustible', 'cochera']], ['Mantenimiento y control', ['hangar', 'taller', 'torre']], ['Invierno', ['quitanieves', 'deshielo']], ['Viento', ['radarv']], ['Mercancía', ['carga']]] },
    { k: 'accesos', t: 'Accesos y exterior', para: 'Cómo se llega al aeropuerto y lo que hay alrededor.', G: [['Aparcar', ['aparcamiento', 'garaje', 'expres']], ['Llegar sin coche', ['parada', 'taxis', 'lanzadera', 'estacion']], ['Carretera', ['enlace']], ['Alrededores', ['hotel', 'jardin', 'solar']]] }
  ];
  // Lo que cambia algo que ya está puesto
  const CAMBIAR = { editar: ['Mover, copiar y vender', 'Mueve, copia o vende varias cosas a la vez, y coloca conjuntos ya hechos.', ['vender', 'mover', 'moveredif', 'copiar']], moderno: ['Modernizar', 'Mejora lo que ya tienes sin moverlo.'], reforma: ['Reforma integral', 'Cierra unas semanas, véndelo todo y empieza de cero en el mismo terreno, sin perder las rutas.'] };
  const de = new Map(); for (const s of L) for (const [, O] of s.G) for (const k of O) de.set(k, s.k);
  const existe = k => L.some(s => s.k === k) || !!CAMBIAR[k], E = { L, CAMBIAR, de: k => de.get(k) || 'edificio', existe, nombre: k => (L.find(s => s.k === k) || { t: (CAMBIAR[k] || [''])[0] }).t };
  raiz.Secciones = E; if (typeof module !== 'undefined') module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);
