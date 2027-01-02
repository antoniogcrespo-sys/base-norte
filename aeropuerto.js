// El aeropuerto: edificio, objetos, pasajeros, plataforma, plantilla y contratos.
// Avanza minuto a minuto y no conoce la pantalla. El estado es serializable.
(function (raiz) {
  const PX=raiz.Pasajeros||require('./pasajeros.js');
  const D = raiz.DATOS || require('./datos.js'), TAM = m => D.MODELOS[m].tam;
  // Rejilla con sitio para todas las parcelas. El terreno original va de 0 a 79 y de 0 a 49
  const X0 = -70, X1 = 150, Y0 = 0, Y1 = 106, GW = X1 - X0, GN = GW * (Y1 - Y0), PISOS = [2, 1, 0, -1];
  const DIA = 1440, NUNCA = 1e12, PASO = 8; // celdas que se andan por minuto
  const PISTA = { x0: 2, x1: 77, y0: 4, y1: 7 };
  // Mejoras de la pista: se hacen de noche, sin cerrarla
  const PISTAS = {
    salidas: { nombre: 'Salidas rápidas', para: 'Calles en ángulo para dejar la pista sin frenar del todo. Cada aterrizaje la ocupa un minuto menos.', coste: 240000, mant: 500, dias: 12 },
    apartadero: { nombre: 'Apartaderos en cabecera', para: 'Los aviones esperan su turno ya colocados junto a la pista. Cada despegue la ocupa un minuto menos.', coste: 180000, mant: 350, dias: 9 },
    ils: { nombre: 'Luces y aterrizaje guiado', para: 'Luces de aproximación y guía por radio en las dos cabeceras. Los temporales causan la mitad de retrasos.', coste: 210000, mant: 700, dias: 10 }
  };
  const o = (nombre, w, h, coste, mant, grupo, para, mas) => Object.assign({ nombre, w, h, coste, mant, grupo, para }, mas);
  // Pasaportes: lo que deja cada viajero, lo que más puede molestar la espera y el margen con el que ya no se entretiene a nadie
  // Zona internacional: cristal por casilla, mantenimiento y lo que gasta de más quien ya ha pasado la frontera
  const INTL = { coste: 250, mant: 3, gasto: 1.35 };
  const PASAP = { tasa: 2, h: 2, tope: 10, sale: 20, deja: 16 };
  const TIPOS = {
    entrada: o('Puerta de entrada', 2, 1, 15000, 60, 'pasajeros', 'Por aquí entra la gente, y también sale si no hay puerta de salida. Va en la fachada, mirando a la carretera.', { dentro: 1, zona: 1, nivel: [0] }),
    salida: o('Puerta de salida', 2, 1, 15000, 60, 'pasajeros', 'Para quien llega de un vuelo: sale sin cruzarse con quien entra, y eso gusta a todos. Mejor cerca del equipaje. Va en la fachada, mirando a la carretera.', { dentro: 1, zona: 1, nivel: [0] }),
    facturacion: o('Mostrador de facturación', 2, 1, 25000, 80, 'pasajeros', 'Atiende a quien lleva maleta. Cada mostrador abierto necesita una persona.', { dentro: 1, gira: 1, srv: 1.2, zona: 1 }),
    quiosco: o('Máquina de facturar', 1, 1, 22000, 90, 'pasajeros', 'Imprime la tarjeta y recoge la maleta. No necesita personal, pero va algo más lenta que un mostrador.', { dentro: 1, srv: 1.8, zona: 1, lab: 'quiosco' }),
    paso: o('Paso de salida', 2, 1, 30000, 80, 'pasajeros', 'Quien llega pasa por aquí de la zona de embarque a la pública, sin cruzarse con el control. Debe tocar las dos zonas. Mejor cerca del equipaje.', { dentro: 1, gira: 1, srv: .1 }),
    acceso: o('Acceso al satélite', 2, 2, 0, 0, 'oculto', 'Por aquí se va y se vuelve del edificio satélite. Puedes moverlo dentro de su edificio.', { dentro: 1, zona: 2, nivel: [0], unico: 1 }),
    control: o('Control de seguridad', 2, 2, 90000, 250, 'pasajeros', 'Une la zona pública con la de embarque: debe tocar las dos. Necesita una persona.', { dentro: 1, srv: .45 }),
    pasaporte: o('Control de pasaportes', 2, 1, 45000, 450, 'pasajeros', 'Para vuelos que cruzan una frontera, al salir y al llegar. Cada viajero que pasa te deja ' + PASAP.tasa + ' €. Va en la zona de embarque, de camino a las puertas. El coste semanal incluye al personal. Es opcional: con pocas cabinas se forma cola.', { dentro: 1, gira: 1, srv: .3, zona: 2 }),
    puerta: o('Puerta de embarque', 2, 1, 40000, 80, 'pasajeros', 'En la zona de embarque y junto a la fachada. Cuanto más cerca del avión, mejor. Vale en la planta 0 y en la 1.', { dentro: 1, gira: 1, zona: 2, nivel: [0, 1] }),
    cinta: o('Cinta de equipaje', 5, 2, 110000, 250, 'pasajeros', 'Quien llega con maleta la recoge aquí, en la zona pública.', { dentro: 1, gira: 1, srv: 6, cabe: 60, zona: 1 }),
    asientos: o('Asientos', 3, 1, 4000, 5, 'comodidad', 'Tres plazas. Ponlos cerca de cada puerta: esperar de pie enfada.', { dentro: 1, gira: 1 }),
    aseos: o('Aseos', 3, 2, 45000, 180, 'comodidad', 'Imprescindibles en la zona de embarque.', { dentro: 1, gira: 1, srv: 3, cabe: 10 }),
    maquina: o('Máquina de bebidas', 1, 1, 5000, 20, 'negocio', 'Poca venta, pero cabe en cualquier rincón.', { dentro: 1, srv: 1, cabe: 2, gasto: 3.5, gana: .15 }),
    cafeteria: o('Cafetería', 4, 2, 70000, 600, 'negocio', 'Rentable en la zona de embarque, con gente esperando.', { dentro: 1, gira: 1, srv: 11, cabe: 16, gasto: 7.5, gana: .36 }),
    tienda: o('Tienda', 3, 2, 60000, 500, 'negocio', 'Vende sobre todo en la zona de embarque. En la pública solo compra parte de quien llega.', { dentro: 1, gira: 1, srv: 7, cabe: 10, gasto: 11, gana: .22 }),
    restaurante: o('Restaurante', 5, 3, 160000, 1500, 'negocio', 'Gasto alto, pero solo entra quien embarca con calma.', { dentro: 1, gira: 1, srv: 24, cabe: 30, gasto: 16, gana: .24 }),
    sala: o('Sala vip', 5, 3, 120000, 900, 'negocio', 'Quien quiere tranquilidad paga por entrar. Va en la zona de embarque.', { dentro: 1, gira: 1, srv: 24, cabe: 24, gasto: 28, gana: .15, zona: 2, lab: 'sala' }),
    capsulas: o('Cápsulas de descanso', 4, 2, 85000, 450, 'negocio', 'Camas por horas para quien espera. En la zona de embarque. Pocos clientes, pero pagan bien y descansan.', { dentro: 1, gira: 1, srv: 32, cabe: 8, gasto: 21, gana: .05, zona: 2, lab: 'capsulas' }),
    planta: o('Planta', 1, 1, 500, 1, 'comodidad', 'Alegra a quien espera cerca. Mejor repartidas que amontonadas.', { dentro: 1, adorno: 1 }),
    panel: o('Panel de vuelos', 1, 1, 8000, 10, 'comodidad', 'Tranquiliza a los viajeros.', { dentro: 1, adorno: 1 }),
    aparcamiento: o('Aparcamiento', 8, 5, 90000, 300, 'exterior', 'Caben 40 coches al día y cada uno paga 14 €.', { fuera: 'calle' }),
    parada: o('Parada de bus y taxi', 4, 1, 40000, 80, 'exterior', 'Llegar es más cómodo.', { fuera: 'calle' }),
    rodaje: o('Calle de rodaje', 2, 2, 8000, 25, 'plataforma', 'Une los puestos con la pista. Si llega a los dos extremos, la pista se libera antes.', { fuera: 'aire', dias: 2 }),
    tunel: o('Túnel de servicio', 1, 1, 9000, 15, 'plataforma', 'Los vehículos pasan por debajo de la terminal o de lo que estorbe. Arrastra de un lado al otro: en cada punta que quede al aire libre sale una rampa. Va en el sótano, por fuera de las salas.', { dentro: 1, adorno: 1, suelto: 1, nivel: [-1] }),
    carretera: o('Carretera de servicio', 1, 1, 1500, 5, 'plataforma', 'Por aquí van los autobuses y los camiones a los puestos. Arrastra para trazarla por fuera del edificio. Con el recorrido entero asfaltado, el viaje dura hasta dos minutos menos y es más cómodo. Al llegar a una calle de rodaje, la cruzan.', { fuera: 'libre' }),
    puesto: o('Puesto pequeño', 6, 6, 140000, 700, 'plataforma', 'Para ATR 72 y E190-E2. Debe tocar una calle de rodaje.', { fuera: 'aire', dias: 3, tam: 1 }),
    puestoG: o('Puesto grande', 8, 8, 260000, 1100, 'plataforma', 'Para aviones de hasta 206 asientos, como A320 o 737. Debe tocar una calle de rodaje.', { fuera: 'aire', dias: 4, tam: 2 }),
    puestoX: o('Puesto de largo radio', 10, 9, 520000, 2000, 'plataforma', 'Para A330 y 787, y también para los demás. Debe tocar una calle de rodaje.', { fuera: 'aire', dias: 6, tam: 3 }),
    solar: o('Placas solares', 6, 3, 45000, -1500, 'exterior', 'Rebajan 1.500 € por semana los gastos del aeropuerto. Hasta cuatro grupos.', { fuera: 'libre', dias: 2, lab: 'solar', max: 4 }),
    rampa: o('Base de rampa', 4, 4, 120000, 500, 'plataforma', 'De aquí salen los vehículos. Cada base permite tres equipos a la vez.', { fuera: 'aire', dias: 3 }),
    combustible: o('Depósito de combustible', 4, 4, 180000, 600, 'plataforma', 'El segundo y el tercero acortan 4 minutos cada escala.', { fuera: 'aire', dias: 3 }),
    quitanieves: o('Garaje de quitanieves', 4, 3, 160000, 700, 'plataforma', 'Limpia la pista y las calles cuando nieva. Los aviones aterrizan a su hora y la pista se libera antes.', { fuera: 'aire', dias: 3, max: 1, si: 'nieve' }),
    deshielo: o('Equipo de deshielo', 4, 4, 140000, 650, 'plataforma', 'Camiones que quitan el hielo de las alas antes de despegar. Sin ellos se hace a mano y cada salida tarda hasta 30 minutos más los días de nieve; con ellos, 4.', { fuera: 'aire', dias: 3, max: 1, si: 'nieve' }),
    radarv: o('Radar de viento', 3, 3, 190000, 650, 'plataforma', 'Ve venir las rachas y guía a los aviones entre ellas. Los días de viento casi todos aterrizan a la primera.', { fuera: 'aire', dias: 4, max: 1, si: 'viento' }),
    hangar: o('Hangar', 9, 8, 400000, 1800, 'plataforma', 'Abarata el mantenimiento un 12 % y reduce las averías. Sirven hasta dos.', { fuera: 'aire', dias: 7 }),
    // Entre plantas
    escalera: o('Escaleras mecánicas', 2, 3, 60000, 150, 'edificio', 'Unen esta planta con la de encima. Necesitan edificio en las dos.', { dentro: 1, gira: 1, sube: 1, nivel: [-1, 0, 1] }),
    ascensor: o('Ascensor', 2, 2, 90000, 200, 'edificio', 'Para en todas las plantas que haya encima y debajo. Más lento que las escaleras.', { dentro: 1, sube: 9 }),
    // Interior
    mesas: o('Mesas con enchufes', 3, 2, 9000, 10, 'comodidad', 'Seis plazas para trabajar mientras se espera. En la zona de embarque.', { dentro: 1, gira: 1, zona: 2 }),
    infantil: o('Zona infantil', 3, 3, 35000, 120, 'comodidad', 'Las familias esperan más contentas. En la zona de embarque.', { dentro: 1, srv: 10, cabe: 14, zona: 2 }),
    info: o('Punto de información', 2, 1, 14000, 60, 'comodidad', 'Mejora un poco la satisfacción de todos. Cuentan hasta dos.', { dentro: 1, gira: 1, adorno: 1 }),
    senal: o('Cartel adaptado', 1, 1, 2500, 5, 'ayuda', 'Letra grande, dibujos, relieve y braille. Quien es mayor o tiene movilidad reducida se orienta mejor. Cuentan hasta seis.', { dentro: 1, adorno: 1 }),
    asiste: o('Punto de asistencia', 3, 2, 38000, 420, 'ayuda', 'Quien es mayor o tiene movilidad reducida pasa por aquí al llegar y sale con acompañante: va más deprisa y más tranquilo. En la zona pública, cerca de la entrada. El coste semanal incluye al personal.', { dentro: 1, gira: 1, srv: 1.5, cabe: 8, zona: 1 }),
    aseoada: o('Aseo adaptado', 2, 2, 24000, 90, 'ayuda', 'Espacio para girar la silla, barras y cambiador. Lo usan quienes tienen movilidad reducida, personas mayores y familias. En la zona de embarque.', { dentro: 1, gira: 1, srv: 4, cabe: 4, zona: 2 }),
    calma: o('Sala tranquila', 3, 3, 32000, 110, 'ayuda', 'Luz suave y sin megafonía, para quien lo pasa mal con el ruido o necesita parar un rato. En la zona de embarque.', { dentro: 1, srv: 12, cabe: 10, zona: 2 }),
    escultura: o('Escultura', 2, 2, 25000, 20, 'comodidad', 'Una pieza que se recuerda. Alegra a quien espera cerca tanto como cuatro plantas.', { dentro: 1, adorno: 1 }),
    patio: o('Patio verde', 4, 4, 95000, 220, 'comodidad', 'Árboles, agua y bancos bajo un lucernario. Alegra a quien espera cerca más que ninguna otra cosa.', { dentro: 1, adorno: 1, lab: 'patio' }),
    robots: o('Base de robots', 2, 1, 38000, 260, 'comodidad', 'Un robot friega la planta día y noche. Limpia como una persona en cada turno, así que puedes recortar limpieza. Hasta cuatro.', { dentro: 1, gira: 1, max: 4, lab: 'robots' }),
    papelera: o('Papelera', 1, 1, 400, 5, 'comodidad', 'La terminal se ensucia más despacio. Cuentan hasta ocho.', { dentro: 1, adorno: 1 }),
    prensa: o('Prensa y libros', 2, 2, 24000, 160, 'negocio', 'Compra rápida: se vende bien junto a las puertas.', { dentro: 1, gira: 1, srv: 3, cabe: 6, gasto: 4.5, gana: .2 }),
    farmacia: o('Farmacia', 3, 2, 48000, 420, 'negocio', 'Pocos clientes, pero compran caro.', { dentro: 1, gira: 1, srv: 5, cabe: 6, gasto: 13, gana: .07 }),
    cambio: o('Cajero y cambio', 1, 1, 12000, 40, 'negocio', 'Cobra comisión y ocupa una casilla.', { dentro: 1, srv: 2, cabe: 3, gasto: 4, gana: .07 }),
    libre: o('Tienda libre de impuestos', 6, 4, 240000, 2200, 'negocio', 'La que más vende si pasa mucha gente. En la zona de embarque.', { dentro: 1, gira: 1, srv: 8, cabe: 40, gasto: 17, gana: .3, zona: 2, lab: 'libre' }),
    alquiler: o('Alquiler de coches', 3, 1, 40000, 300, 'negocio', 'Para quien llega. En la zona pública, camino de la salida.', { dentro: 1, gira: 1, srv: 4, cabe: 10, gasto: 12, zona: 1 }),
    oficina: o('Oficina de aerolínea', 4, 3, 55000, 150, 'negocio', 'Alquiler fijo, sin depender de los viajeros. Se ocupa una, más otra por cada contrato con una aerolínea. En zona pública de las plantas 1 y 2.', { dentro: 1, gira: 1, renta: 1, zona: 1, nivel: [1, 2] }),
    mirador: o('Mirador', 5, 3, 90000, 500, 'negocio', 'La gente paga por ver los aviones, más cuantos más vuelos haya. En zona pública de las plantas 1 y 2.', { dentro: 1, gira: 1, renta: 1, zona: 1, nivel: [1, 2], max: 1 }),
    cartel: o('Pantalla publicitaria', 2, 1, 9000, 10, 'negocio', 'Los anunciantes pagan según cuánta gente pase. Hasta ocho.', { dentro: 1, gira: 1, renta: 1, adorno: 1, max: 8 }),
    // Sótano
    maletas: o('Sala de equipajes', 8, 5, 220000, 900, 'equipaje', 'También clasifica treinta maletas por minuto si la unes con cintas a los mostradores y al muelle. Compensa con colas en facturación o muchas escalas. Los mostradores y máquinas van un 20 % más rápido y cada escala dura 3 minutos menos. Solo en el sótano.', { dentro: 1, nivel: [-1], max: 1 }),
    garaje: o('Aparcamiento subterráneo', 9, 6, 210000, 500, 'pasajeros', 'Compensa cuando el aparcamiento de fuera se llena. Caben 60 coches y cada uno paga 18 €. Puede ir en el sótano de la terminal, con entrada directa a pie, o bajo cualquier terreno tuyo sin hacer sótano: entonces se entra por la puerta.', { dentro: 1, zona: 1, nivel: [-1], suelto: 1 }),
    estacion: o('Estación de tren', 14, 4, 850000, 2200, 'pasajeros', 'Para compañías grandes: un 5 % más de viajeros en todas tus rutas, y parte llega en tren. Solo en el sótano.', { dentro: 1, zona: 1, nivel: [-1], max: 1, lab: 'estacion' }),
    // Equipaje
    banda: o('Cinta transportadora', 1, 1, 900, 3, 'equipaje', 'Lleva las maletas de los mostradores al muelle, o del muelle a la recogida. Va elevada: la gente pasa por debajo. Arrastra para poner un tramo.', { dentro: 1, adorno: 1, nivel: [0, 1, -1] }),
    muelle: o('Muelle de maletas', 3, 1, 32000, 110, 'equipaje', 'Aquí cargan y descargan los tractores del equipaje. En la fachada, mejor hacia los aviones. Une aquí tus cintas.', { dentro: 1, gira: 1, adorno: 1, nivel: [0] }),
    clasif: o('Sala de clasificación', 5, 3, 98000, 320, 'equipaje', 'Lee cada etiqueta y separa las maletas por vuelo: doce por minuto y casi sin errores. Pégala a una cinta que salga de los mostradores.', { dentro: 1, gira: 1, adorno: 1, nivel: [0, 1, -1] }),
    almacen: o('Almacén de maletas', 4, 2, 42000, 90, 'equipaje', 'Guarda noventa maletas de quien llega con mucha antelación, para que no llenen la sala. Pégalo a la sala o a su cinta.', { dentro: 1, gira: 1, adorno: 1, nivel: [0, 1, -1] }),
    escaner: o('Escáner de maletas', 1, 1, 36000, 110, 'equipaje', 'Encuentra los objetos prohibidos sin abrir la maleta. Ponlo encima de una cinta que ya tengas.', { dentro: 1, adorno: 1, nivel: [0, 1, -1] }),
    desvio: o('Desvío de cintas', 1, 1, 6500, 25, 'equipaje', 'Reparte las maletas donde se cruzan varias cintas. Sin él, el cruce se atasca. Ponlo encima de una cinta.', { dentro: 1, adorno: 1, nivel: [0, 1, -1] }),
    bajante: o('Montacargas de maletas', 1, 1, 14000, 45, 'equipaje', 'Une una cinta con la que haya justo debajo, en la planta inferior. Sirve para llevar el equipaje por el sótano.', { dentro: 1, adorno: 1, nivel: [0, 1] }),
    perdidas: o('Equipaje perdido', 2, 1, 26000, 130, 'equipaje', 'Quien no encuentra su maleta reclama aquí. Se enfada menos y recuperas muchas: cada reclamación te cuesta un 40 % menos. Cerca de la recogida.', { dentro: 1, gira: 1, srv: 4, cabe: 12, zona: 1 }),
    plastifica: o('Plastificadora', 1, 1, 13000, 45, 'equipaje', 'Envuelve maletas antes de facturar. Pocos clientes, pero pagan bien. Cerca de los mostradores.', { dentro: 1, srv: 1.5, cabe: 6, gasto: 11, gana: .07, zona: 1 }),
    // Exterior
    jardin: o('Jardín', 3, 3, 4000, 10, 'exterior', 'Mejora la llegada. Cuentan hasta cuatro.', { fuera: 'libre' }),
    hotel: o('Hotel', 9, 6, 420000, 2000, 'exterior', 'Cuarenta y cinco habitaciones. Se llena más cuantos más viajeros pasen por el aeropuerto.', { fuera: 'calle', dias: 10, renta: 1, max: 2, lab: 'hotel' }),
    carga: o('Terminal de carga', 8, 6, 380000, 1400, 'plataforma', 'Cada avión que sale lleva mercancía y paga, más cuanto más grande. Debe tocar una calle de rodaje.', { fuera: 'aire', dias: 6, renta: 1, max: 1, lab: 'carga' }),
    cochera: o('Cochera de autobuses', 5, 3, 120000, 900, 'plataforma', 'Para los puestos que embarcan en autobús: viaje más corto y cómodo, y dos vuelos más a la vez sin hacer cola en la puerta. El coste semanal incluye los conductores.', { fuera: 'aire', dias: 3, max: 3 }),
    taller: o('Taller de pista', 4, 3, 150000, 700, 'plataforma', 'Mecánicos a pie de avión: un 12 % menos de imprevistos. Cabe donde no entra un hangar. Sirven hasta dos.', { fuera: 'aire', dias: 3, max: 2 }),
    pasillo: o('Pasillo rodante', 5, 1, 45000, 160, 'comodidad', 'La terminal se recorre un 12 % más rápido y tus viajeros llegan más contentos a la puerta. Se camina por encima. Sirven hasta tres.', { dentro: 1, gira: 1, adorno: 1, max: 3 }),
    // Accesos
    taxis: o('Bolsa de taxis', 5, 2, 45000, 120, 'accesos', 'Llegar es más cómodo y los taxistas pagan por usarla, más cuantos más viajeros haya.', { fuera: 'calle', renta: 1, max: 1 }),
    expres: o('Aparcamiento exprés', 5, 3, 80000, 250, 'accesos', 'Para dejar o recoger a alguien. Ingresa según los viajeros que pasen, aunque el aparcamiento grande esté lleno.', { fuera: 'calle', dias: 2, renta: 1, max: 1 }),
    lanzadera: o('Lanzadera al centro', 5, 2, 260000, 2200, 'accesos', 'Autobús con carril propio: un 3 % más de viajeros en todas tus rutas y mejor llegada. El coste semanal incluye los conductores.', { fuera: 'calle', dias: 6, max: 1 }),
    enlace: o('Enlace con la autovía', 6, 4, 520000, 300, 'accesos', 'Una glorieta en tu calle, un puente y cuatro ramales con la autovía que pasa al sur. Viene gente de más lejos: un 3 % más de viajeros en todas tus rutas. Va pegado a la calle; tú eliges en qué punto.', { fuera: 'calle', dias: 10, max: 1 }),
    torre: o('Torre de control nueva', 3, 3, 350000, 1200, 'plataforma', 'Un 15 % menos de imprevistos en tus vuelos.', { fuera: 'aire', dias: 8, max: 1 })
  };
  // Versión moderna de objetos que ya tienes. Se investiga y luego se instala en cada uno. srv y emb: tiempo, más bajo es más rápido
  const venta = c => ({ lab: 'mventa', nombre: 'Cobro sin caja', para: 'Se coge y se sale: atiende un 20 % más rápido y vende un 15 % más.', coste: c, mant: 60, srv: .8, gasto: 1.15 }), toma = (c, e) => ({ lab: 'mtoma', nombre: 'Toma eléctrica y guiado', para: `El avión aparca solo y apaga su motor. Está listo 4 minutos antes y cada salida deja unos ${e} €: es combustible que ahorras, o luz que te paga la otra compañía.`, coste: c, mant: 90, giro: 4 });
  const LUZ = [0, 45, 80, 170], MODERNO = {
    control: { lab: 'mcontrol', nombre: 'Túnel de escaneo', para: 'Nadie saca nada de la maleta. Pasa mucha más gente por hora con la misma persona.', coste: 65000, mant: 160, srv: .6, h: 2 },
    puerta: { lab: 'mpuerta', nombre: 'Embarque con la cara', para: 'Dos arcos con cámara en lugar de enseñar la tarjeta. Se embarca un 40 % más rápido.', coste: 32000, mant: 90, emb: .6 },
    cinta: { lab: 'mcinta', nombre: 'Entrega rápida de maletas', para: 'Las maletas llegan clasificadas. Se esperan la mitad de tiempo.', coste: 48000, mant: 120, srv: .5, h: 3 },
    cafeteria: venta(24000), tienda: venta(21000), restaurante: venta(56000), libre: venta(80000), prensa: venta(9000), farmacia: venta(17000), puesto: toma(38000, LUZ[1]), puestoG: toma(60000, LUZ[2]), puestoX: toma(110000, LUZ[3])
  };
  const mod = m => m && m.mod && MODERNO[m.tipo] || null, srvDe = m => TIPOS[m.tipo].srv * (mod(m) && mod(m).srv || 1) * (m.loc && m.loc.e ? ESTILOS[m.tipo][m.loc.e - 1].srv : 1);
  // ---------- Locales ajustables: estilo, precios, quién lo lleva, horario, tamaño y color ----------
  // neg: a quién gusta más. 1, a quien viaja por trabajo; -1, a quien va de vacaciones
  const es = (nombre, para, gasto, gana, srv, mant, h, neg) => ({ nombre, para, gasto, gana, srv, mant, h, neg });
  const ESTILOS = {
    cafeteria: [es('Para llevar', 'Barato y rapidísimo: atiende a mucha más gente en hora punta.', .8, 1.15, .55, -80, -1, .3), es('Café de especialidad', 'Menos clientes que gastan más y salen contentos.', 1.38, .78, 1.1, 160, 2, .8)],
    restaurante: [es('Bufé', 'Todo a la vista y rápido: ideal con mucha gente.', .82, 1.2, .65, -150, 0, -.7), es('Cocina de autor', 'Pocas mesas, cuentas altas y buen recuerdo.', 1.6, .62, 1.15, 450, 4, .9)],
    tienda: [es('Recuerdos', 'Imanes, anchoas y camisetas para quien vuelve a casa.', 1.12, 1, 1, 60, 0, -1), es('Moda y viaje', 'Maletas y ropa: entra menos gente y gasta más.', 1.75, .6, 1.2, 140, 1, .8)],
    prensa: [es('Librería', 'Libros y revistas: compras más tranquilas.', 1.4, .75, 1.3, 40, 2, .7), es('Chucherías y juegos', 'Lo que piden las familias antes de subir.', .85, 1.3, .8, 0, 1, -1)],
    farmacia: [es('Óptica y sol', 'Gafas y cremas para quien va a la playa.', 1.35, .85, 1.1, 60, 0, -1), es('Bienestar', 'Descanso y viajes largos.', 1.2, .9, 1, 50, 2, .6)],
    libre: [es('Perfumería', 'Marcas conocidas y cestas grandes.', 1.25, .85, 1.1, 250, 1, .5), es('Sabores de la tierra', 'Producto local para regalar.', .95, 1.12, .9, 0, 2, -.8)],
    sala: [es('Silencio y trabajo', 'Cabinas y buen café. Cobra más.', 1.3, .8, 1.1, 150, 4, 1), es('Abierta a todos', 'Entrada más barata para llenar la sala.', .75, 1.4, 1, 0, -2, -.4)]
  };
  const PRECIOS = { [-1]: ['Bajos', .85, n => 1.29 - .3 * n, 1], 0: ['Normales', 1, () => 1, 0], 1: ['Altos', 1.25, n => .665 + .25 * n, -2] }, COLORES = ['Original', 'Granate', 'Azul', 'Verde', 'Ocre', 'Grafito'];
  const RENTA = { fijo: .55, parte: .16 }, PUNTA = [[300, 660], [960, 1260]]; // alquilado: canon fijo sobre el mantenimiento, más parte de las ventas
  const ajustable = m => !!ESTILOS[m.tipo], area = m => { const T = TIPOS[m.tipo]; return m.tw ? m.tw * m.th / (T.w * T.h) : 1; };
  const abiertoA = (m, t) => !(m.roto > t) && (!(m.loc && m.loc.o) || PUNTA.some(([a, b]) => t % DIA >= a && t % DIA < b));
  // Todo lo que cambia un local respecto al normal. neg: parte de viajeros de trabajo
  function localDe(m, neg = .5) {
    const L = m.loc || {}, E = L.e ? ESTILOS[m.tipo][L.e - 1] : null, Q = PRECIOS[L.p || 0], k = area(m);
    return { gasto: (E ? E.gasto : 1) * Q[1] * (1 + .08 * (k - 1)), gana: (E ? E.gana * Math.max(.4, 1 + 1.1 * E.neg * (neg - .5)) : 1) * Q[2](neg) * (1 + .22 * (k - 1)), h: (E ? E.h : 0) + Q[3] - (L.a ? 1 : 0), parte: L.a ? RENTA.parte : 1, k };
  }
  const canon = m => m.loc && m.loc.a ? TIPOS[m.tipo].mant * RENTA.fijo * area(m) : 0;
  const mantDe = m => { const T = TIPOS[m.tipo], L = m.loc; if (!L && !m.tw) return T.mant; return Math.round(L && L.a ? 0 : (T.mant * area(m) + (L && L.e ? ESTILOS[m.tipo][L.e - 1].mant : 0)) * (L && L.o ? .62 : 1)); };
  const costeDe = m => Math.round(TIPOS[m.tipo].coste * area(m)), cabeDe = m => Math.round((TIPOS[m.tipo].cabe || 1) * area(m));
  const negocios = A => A.nq && A.nq[1] > 50 ? A.nq[0] / A.nq[1] : .5;
  const medible = tipo => !!ESTILOS[tipo] || tipo === 'aseos';
  // Tamaños admitidos: del normal al doble por cada lado
  const talla = (tipo, t) => { const T = TIPOS[tipo]; if (!t || !medible(tipo)) return null; const w = Math.max(T.w, Math.min(2 * T.w, t[0] | 0)), h = Math.max(T.h, Math.min(2 * T.h, t[1] | 0)); return w === T.w && h === T.h ? null : [w, h]; };
  // Lo que falta por modernizar de lo que abre una investigación
  const sinModerno = (A, lab) => A.objs.filter(m => MODERNO[m.tipo] && MODERNO[m.tipo].lab === lab && !m.mod && (m.listo <= 0 || m.hecho));
  // Parcelas que se pueden comprar
  const TIERRAS = {
    oeste: { nombre: 'Parcela oeste', x0: -30, x1: -1, y0: 8, y1: 45, dias: 10, coste: { SDR: 900000, VLC: 800000, LEN: 500000 }, para: 'Plataforma para unos doce puestos más, hangares y carga.' },
    sur: { nombre: 'Parcela sur', x0: 0, x1: 77, y0: 46, y1: 59, dias: 14, coste: { SDR: 750000, VLC: 700000, LEN: 400000 }, para: 'La carretera se aleja y queda sitio para agrandar la terminal, aparcar o poner un hotel.' },
    este: { nombre: 'Parcela este', x0: 78, x1: 109, y0: 8, y1: 45, dias: 28, coste: { SDR: 2400000, VLC: 900000, LEN: 600000 }, lab: 'este', para: 'Plataforma para unos doce puestos más junto a la cabecera.' },
    oeste2: { nombre: 'Gran parcela oeste', x0: -70, x1: -31, y0: 8, y1: 45, dias: 14, req: ['oeste'], coste: { SDR: 1300000, VLC: 1100000, LEN: 750000 }, para: 'Otra plataforma entera: puestos de largo radio, un edificio satélite grande o la zona de carga.' },
    este2: { nombre: 'Gran parcela este', x0: 110, x1: 149, y0: 8, y1: 45, dias: 34, req: ['este'], coste: { SDR: 3200000, VLC: 1200000, LEN: 850000 }, para: 'La finca llega hasta el final por el este. Cabe otra terminal satélite con sus puestos.' },
    sur2: { nombre: 'Segunda parcela sur', x0: 0, x1: 77, y0: 60, y1: 79, dias: 16, req: ['sur'], coste: { SDR: 1100000, VLC: 950000, LEN: 600000 }, para: 'La carretera se aleja otra vez. Hay sitio para puestos al otro lado de la terminal.' },
    sur3: { nombre: 'Tercera parcela sur', x0: 0, x1: 77, y0: 80, y1: 99, dias: 18, req: ['sur2'], coste: { SDR: 1400000, VLC: 1200000, LEN: 800000 }, para: 'El límite de la finca por el sur: para terminales enormes o una ciudad aeroportuaria.' },
    suroeste: { nombre: 'Esquina suroeste', x0: -30, x1: -1, y0: 46, y1: 59, dias: 12, req: ['oeste', 'sur'], esquina: 1, coste: { SDR: 600000, VLC: 550000, LEN: 350000 }, para: 'Une las parcelas oeste y sur. Si la carretera se aleja más, esta esquina crece sin pagar otra vez.' },
    sureste: { nombre: 'Esquina sureste', x0: 78, x1: 109, y0: 46, y1: 59, dias: 20, req: ['este', 'sur'], esquina: 1, coste: { SDR: 1500000, VLC: 650000, LEN: 420000 }, para: 'Une las parcelas este y sur. Si la carretera se aleja más, esta esquina crece sin pagar otra vez.' }
  }, MANT_TIERRA = 900;
  const ACABADOS = [['Original', 0], ['Madera', 40], ['Mármol', 90], ['Moqueta', 50], ['Hormigón pulido', 30], ['Césped artificial', 60]];
  const SUELO = { 0: [1500, 1], 1: [2200, 2], 2: [2800, 2], [-1]: [3000, 3] }, PASARELA = 150000, PUERTA = { coste: 20000, mant: 60 }, PASOS = [10, 25], SATELITE = 1.25, PISTA2 = { coste: 3200000, mant: 9000, dias: 45, hito: 300 }, DUTY = { coste: 2500, mant: 40, gasto: 9, gana: .34 }, SUELDO = 480, COCHE = 14, COCHE_G = 18, TREN = 1.6;
  const ROLES = { facturacion: { nombre: 'Facturación', para: 'Una persona por mostrador abierto' }, seguridad: { nombre: 'Seguridad', para: 'Una persona por control abierto' }, rampa: { nombre: 'Equipos de rampa', para: 'Cada equipo prepara un avión' }, limpieza: { nombre: 'Limpieza', para: 'Una persona cuida de unos 90 viajeros' } };
  const AEROLINEAS = ['Brisa Atlántica', 'Volantia', 'Celtia Air', 'Norjet', 'Azul Express', 'Lusair'], CIUDADES = ['París', 'Berlín', 'Ginebra', 'Oporto', 'Edimburgo', 'Vigo', 'Granada', 'Ibiza', 'Viena', 'Marrakech'];
  // Mejoras investigadas que afectan al plano
  const SINMEJ = { emb: 1, con: 1, ocup: 0, marco: 1, tierra: 1, obra: 1 }, mej = A => A.mej || SINMEJ;
  const cl = (x, a, b) => Math.max(a, Math.min(b, x)), capa = n => n < 0 ? 3 : n || 0, ix = (x, y, n) => capa(n) * GN + (y - Y0) * GW + x - X0, xy = i => { const k = Math.floor(i / GN), r = i - k * GN, a = r % GW; return [a + X0, (r - a) / GW + Y0, k === 3 ? -1 : k]; }, hay = (x, y) => x >= X0 && y >= Y0 && x < X1 && y < Y1, mal = msg => ({ ok: false, msg });
  const VEC = [[0, 1], [0, -1], [1, 0], [-1, 0]];
  const medidas = m => { const T = TIPOS[m.tipo]; const w = m.tw || T.w, h = m.th || T.h; return m.r ? { w: h, h: w } : { w, h }; };
  const celdas = m => { const { w, h } = medidas(m), c = []; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) c.push([m.x + i, m.y + j]); return c; };
  function borde(m) { const { w, h } = medidas(m), c = []; for (let i = 0; i < w; i++) c.push([m.x + i, m.y + h]); for (let i = 0; i < w; i++) c.push([m.x + i, m.y - 1]); for (let j = 0; j < h; j++) c.push([m.x - 1, m.y + j], [m.x + w, m.y + j]); return c.filter(([x, y]) => hay(x, y)); }
  const via = A => { const T = A.tierra || {}; return T.sur ? T.sur2 ? T.sur3 ? 100 : 80 : 60 : 46; };
  // Hasta dónde llega la finca a cada lado, y lo que ocupa hoy cada parcela
  const finca = A => { const T = A.tierra || {}; return { x0: T.oeste ? T.oeste2 ? X0 : -30 : 0, x1: T.este ? T.este2 ? X1 : 110 : 78 }; };
  const rectTierra = (A, k) => { const T = TIERRAS[k]; return { x: T.x0, y: T.y0, w: T.x1 - T.x0 + 1, h: (T.esquina ? Math.max(60, via(A)) - 1 : T.y1) - T.y0 + 1 }; };
  function natural(A, x, y) {
    const T = A.tierra || {}, v = via(A); if (!hay(x, y)) return 'fuera'; if (D.BASE.cerrado) for (const [q, a, b, c, d] of D.BASE.cerrado) if (x >= a && x <= c && y >= b && y <= d && !(x < 0 && T.oeste)) return q; if (y < PISTA.y0) return 'agua'; if (y <= PISTA.y1) return 'pista'; if (y >= v) return y < v + 4 ? 'carretera' : 'ajeno';
    if (x < 0) return (y < 46 ? x >= -30 ? T.oeste : T.oeste2 : x >= -30 && T.suroeste) ? '' : 'ajeno'; if (x >= 78) return (y < 46 ? x < 110 ? T.este : T.este2 : x < 110 && T.sureste) ? '' : D.BASE.id === 'SDR' || D.BASE.mar ? 'agua' : 'ajeno'; return x < 7 && y >= 36 && y < 46 && D.BASE.id === 'SDR' && !T.oeste ? 'ciudad' : '';
  }
  // Suelo de cada planta: la baja está en A.suelo y las demás en A.alto (primera, segunda y sótano)
  const planta = (A, n) => { const k = capa(n); return (k ? A.alto && A.alto[k - 1] : A.suelo) || ''; };
  // La rejilla de las entregas 8 a 23 medía 140 por 66
  const GW0 = 140, GN0 = GW0 * 66;
  function regrilla(A) {
    const de = i => { const k = Math.floor(i / GN0), r = i % GN0; return k * GN + (Math.floor(r / GW0) - Y0) * GW + r % GW0 - 30 - X0; }, S = z => { if (!z) return z; const Q = new Array(GN).fill('0'); for (let i = 0; i < GN0; i++) if (z[i] !== '0') Q[de(i)] = z[i]; return Q.join(''); };
    A.suelo = S(A.suelo); A.alto = A.alto.map(S); for (const k in A.acab || {}) A.acab[k] = S(A.acab[k]); if (A.duty) A.duty = A.duty.map(de); if (A.intl) A.intl = A.intl.map(de); for (const q of A.obras) q.celdas = q.celdas.map(de); A.rev++; return true;
  }
  // Lleva a la rejilla actual un plano guardado con la antigua, de 80 por 50
  function ampliar(A) {
    if (A.alto && A.suelo.length === GN0) return regrilla(A);
    if (A.alto) return false; const cambia = i => ix(i % 80, Math.floor(i / 80)), S = new Array(GN).fill('0'); for (let i = 0; i < 4000; i++) S[cambia(i)] = A.suelo[i]; A.suelo = S.join('');
    for (const q of A.obras) q.celdas = q.celdas.map(cambia); Object.assign(A, { alto: ['', '', ''], tierra: {}, compras: [], planos: [] }); A.rev++; return true;
  }

  // ---------- Terminal inicial ----------
  function nuevo() {
    const A = { v: 3, rev: 1, nid: 1, suelo: '', obras: [], objs: [], prox: NUNCA, personal: { facturacion: [2, 2], seguridad: [1, 1], rampa: [2, 2], limpieza: [1, 1] }, gente: [], vuelos: [], visitas: [], contratos: [], ofertas: [], pista: 0, limpio: 92, coches: 0, alto: ['', '', ''], tierra: {}, compras: [], planos: [], filas: [], filasOk: 1 };
    const S = new Array(GN).fill('0'); for (let y = 25; y <= 34; y++) for (let x = 26; x <= 53; x++) S[ix(x, y)] = y <= 28 ? '2' : '1'; A.suelo = S.join('');
    const m = (tipo, x, y, r) => A.objs.push(Object.assign({ id: A.nid++, tipo, x, y, listo: 0 }, r ? { r: 1 } : {}));
    for (let y = 8; y <= 12; y += 2) m('rodaje', 38, y); for (let x = 26; x <= 56; x += 2) m('rodaje', x, 14);
    m('puesto', 30, 16); m('puestoG', 40, 16); if (D.BASE.id === 'VLC' || D.BASE.tam === 'g') m('puestoG', 50, 16); m('rampa', 24, 17); m('combustible', 62, 8);
    m('puerta', 32, 25); m('puerta', 43, 25); m('asientos', 31, 27); m('asientos', 35, 27); m('asientos', 42, 27); m('asientos', 46, 27); m('aseos', 27, 25); m('cafeteria', 49, 25);
    m('control', 39, 28); m('paso', 42, 28); m('facturacion', 29, 30); m('facturacion', 32, 30); m('facturacion', 35, 30); m('cinta', 46, 30); m('entrada', 34, 34); m('entrada', 44, 34); m('panel', 40, 32); m('planta', 27, 33); m('planta', 52, 33);
    m('aparcamiento', 28, 38); m('parada', 40, 37);
    return A;
  }
  function paraFlota(aviones) {
    const A = nuevo(), g = aviones.filter(a => a.modelo === 'A320').length, n = aviones.length;
    if (n > 2 || g > 1) for (let x = 8; x <= 70; x += 2) if (comprobar(A, 'rodaje', x, 14).ok) { A.objs.push({ id: A.nid++, tipo: 'rodaje', x, y: 14, listo: 0 }); A.rev++; } else if (x < 26) for (let q = 24; q >= x; q -= 2) if (comprobar(A, 'rodaje', q, 14).ok) { A.objs.push({ id: A.nid++, tipo: 'rodaje', x: q, y: 14, listo: 0 }); A.rev++; }
    for (const [tipo, y, falta] of [['puestoG', 16, () => calc(A).grandes < g], ['puesto', 8, () => calc(A).total < n], ['puestoG', 16, () => calc(A).total < n]]) for (let x = 8; x <= 70 && falta(); x += 2) if (comprobar(A, tipo, x, y).ok) { A.objs.push({ id: A.nid++, tipo, x, y, listo: 0 }); A.rev++; }
    A.personal.rampa = [Math.max(2, Math.min(3, Math.ceil(n / 2))), Math.max(2, Math.min(3, Math.ceil(n / 2)))]; return A;
  }
  // Dinero que se devuelve al pasar del plano de módulos a este
  function valorAnterior(B) { const c = { rodaje: 15000, regional: 180000, media: 320000, puerta: 480000, terminal: 700000, hangar: 450000, servicios: 300000 }, base = 13 * 15000 + 180000 + 320000 + 700000; let v = -base; for (const m of B.mods || []) v += c[m.tipo] || 0; for (const q in B.areas || {}) for (let i = 0; i < B.areas[q].n + (B.areas[q].obra ? 1 : 0); i++) v += [120000, 240000, 420000][i] || 0; return Math.max(0, v); }

  // ---------- Datos derivados del plano (se recalculan al cambiarlo) ----------
  const memo = new WeakMap();
  function der(A) { let d = memo.get(A); if (!d || d.rev !== A.rev) { d = derivar(A); d.vias = caminos(A, d).vias; memo.set(A, d); if (d.por.carretera) asfalta(A, d); } return d; }
  // Los recorridos de los vehículos solo dependen de lo que hay fuera y en el sótano. Se conservan mientras eso no cambie, también en el ensayo
  const guardados = new Map();
  function caminos(A, d) {
    let a = 7, b = 11; const mete = v => { a = Math.imul(a ^ v, 16777619); b = Math.imul(b + v, 1540483477) ^ (b >>> 13); };
    for (const o of [0, GN * 3]) for (let i = 0; i < GN; i++) { const j = i + o; if (d.suelo[j]) { mete(i + 1); mete(-1); } else if (d.ocu[j]) { mete(i + 1); mete(d.ocu[j]); } }
    for (const o of A.obras) for (const c of o.celdas) mete(c + 3);
    const tipos = A.objs.filter(m => TIPOS[m.tipo].fuera || m.tipo === 'tunel').map(m => m.id + m.tipo).join(), k = [D.BASE.id, a, b, JSON.stringify(A.tierra), A.p2 || '', via(A), tipos].join('/');
    let c = guardados.get(k); if (!c) { if (guardados.size > 5) guardados.delete(guardados.keys().next().value); guardados.set(k, c = { vias: new Map(), serv: new Map(), plan: new Map() }); } d.caminos = c; return c;
  }
  // Con carretera, el autobús tarda menos. Sin ella, todo sigue como antes
  function asfalta(A, d) {
    for (const p of d.puestos) { const v = p.modo === 'bus' && viaPuesto(A, p); if (!v) continue; p.asfalto = v.asfalto; p.viaje = Math.max(1, p.viaje - Math.round(2 * v.asfalto)); }
    for (const { con: c } of d.sats) if (c && c.tipo === 'bus') { const v = viaAcceso(A, c); if (v) c.min *= 1 - .3 * v.asfalto; }
  }
  function derivar(A) {
    const suelo = new Uint8Array(4 * GN), ocu = new Int32Array(4 * GN), por = {}, ids = new Map(), plantas = new Map();
    for (const n of PISOS) { const S = planta(A, n), k = capa(n) * GN; for (let i = 0; i < S.length; i++) suelo[k + i] = S.charCodeAt(i) - 48; }
    const pisa = new Set(); // casillas ocupadas por las que sí se camina: los pasillos rodantes
    for (const m of A.objs) if (!TIPOS[m.tipo].sube) for (const [x, y] of celdas(m)) { ocu[ix(x, y, m.n)] = m.id; if (m.tipo === 'pasillo' || ELEVA[m.tipo]) pisa.add(ix(x, y, m.n)); }
    // Escaleras y ascensores ocupan todas las plantas que unen
    for (const m of A.objs) if (TIPOS[m.tipo].sube) { const P = plantasDe(m, suelo, ocu); plantas.set(m.id, P); for (const n of P) for (const [x, y] of celdas(m)) ocu[ix(x, y, n)] = m.id; }
    for (const m of A.objs) { ids.set(m.id, m); if (m.listo <= 0 || m.hecho) (por[m.tipo] = por[m.tipo] || []).push(m); }
    const L = t => por[t] || [], bloques = new Map(L('rodaje').map(m => [m.x + ',' + m.y, m])), dist = new Map(), cabeceras = { oeste: 0, este: 0 }; let ocup = 7; const { edif, sats } = derivaSats(suelo, por, ids, mej(A).cap || 1), vale = g => { const k = edif[ix(g.x, g.y)]; return !k || !!sats[k - 1].con; };
    // Recorrido por las calles de rodaje desde la pista
    const enPista = b => b.y === PISTA.y1 + 1 && b.x >= 0 && b.x < 78;
    const comp = new Map(); let nc = 0;
    for (const [k, m] of bloques) { if (comp.has(k)) continue; nc++; const q = [m]; comp.set(k, nc); let izq = 0, der_ = 0; while (q.length) { const b = q.pop(); if (enPista(b)) { if (b.x <= PISTA.x0 + 4) izq = 1; if (b.x >= PISTA.x1 - 5) der_ = 1; } for (const [i, j] of VEC) { const z = (b.x + 2 * i) + ',' + (b.y + 2 * j); if (bloques.has(z) && !comp.has(z)) { comp.set(z, nc); q.push(bloques.get(z)); } } } cabeceras.oeste |= izq; cabeceras.este |= der_; ocup = Math.min(ocup, izq && der_ ? 3 : izq || der_ ? 5 : 7); }
    const cola = [...bloques.values()].filter(enPista); cola.forEach(b => dist.set(b.x + ',' + b.y, 0));
    for (let i = 0; i < cola.length; i++) { const b = cola[i], n = dist.get(b.x + ',' + b.y); for (const [a, c] of VEC) { const z = (b.x + 2 * a) + ',' + (b.y + 2 * c); if (bloques.has(z) && !dist.has(z)) { dist.set(z, n + 1); cola.push(bloques.get(z)); } } }
    const tocaRodaje = m => { let d = null, b = null; for (const [x, y] of borde(m)) { const k = (x & ~1) + ',' + (y & ~1); if (dist.has(k) && (d == null || dist.get(k) < d)) { d = dist.get(k); b = bloques.get(k); } } return b && { d, b }; };
    const puestos = [], sueltos = [];
    for (const m of L('puesto').concat(L('puestoG'), L('puestoX'))) { const t = tocaRodaje(m); if (!t) { sueltos.push(m.id); continue; } const { w, h } = medidas(m), cx = m.x + w / 2, cy = m.y + h / 2; let g = null, dg = 1e9; for (const p of L('puerta')) { if (!vale(p)) continue; const z = Math.hypot(p.x + 1 - cx, p.y + .5 - cy); if (z < dg) { dg = z; g = p.id; } } const st = m.sat && !m.pas && L('puerta').find(p => p.id === m.sat && vale(p)); if (st) { g = st.id; dg = Math.hypot(st.x + 1 - cx, st.y + .5 - cy); } const enBus = g != null && (!!st || !(m.pas && dg <= 9) && dg > 16), bs = L('cochera').length; puestos.push({ id: m.id, x: m.x, y: m.y, w, h, cx, cy, tam: TIPOS[m.tipo].tam, grande: TIPOS[m.tipo].tam > 1, tx: cl(Math.round(t.d / 7) + 1, 2, 9), bloque: [t.b.x, t.b.y], puerta: g, dist: dg, sat: !!st, viaje: enBus ? bs ? cl(Math.round(dg / 16) + 1, 2, 5) : 6 : 0, modo: g == null ? 'nada' : enBus ? 'bus' : m.pas && dg <= 9 ? 'pasarela' : dg <= 16 ? 'pie' : 'bus' }); }
    const hg = Math.min(2, L('hangar').filter(m => tocaRodaje(m)).length);
    let mant = 3000; for (const m of A.objs) mant += mantDe(m) + (m.pas ? 700 : 0) + (m.auto ? PUERTA.mant : 0) + (mod(m) ? mod(m).mant : 0) + (m.pri && ids.get(m.par) && ENLACES[m.con] ? ENLACES[m.con].mant + ENLACES[m.con].mantC * lejosDe(m, ids.get(m.par)) : 0); if (A.p2) mant += PISTA2.mant; let cel = 0; for (const v of suelo) if (v) cel++; mant += cel * 3 + Object.keys(A.tierra || {}).length * MANT_TIERRA; for (const f of A.filas || []) mant += f.w * f.h * FILA.mant; const pm = A.pm || {}; for (const k in PISTAS) if (pm[k]) mant += PISTAS[k].mant; const mz = A.p2 ? 0 : D.BASE.mezcla || 0, oc0 = Math.max(2, ocup + mej(A).ocup) + mz, ocA = Math.max(1, oc0 - (pm.salidas ? 1 : 0)), ocD = Math.max(1, oc0 - (pm.apartadero ? 1 : 0));
    const duty = new Set((A.duty || []).filter(i => suelo[i] === 2)); mant += duty.size * DUTY.mant; const intl = new Set((A.intl || []).filter(i => suelo[i] === 2)); mant += intl.size * INTL.mant; mant -= (1 - (mej(A).casa || 1)) * (mant - TIPOS.solar.mant * L('solar').length);
    const nexos = new Map(), une = (i, j, c, id) => { const q = nexos.get(i); q ? q.push([j, c, id]) : nexos.set(i, [[j, c, id]]); }; for (const [id, P] of plantas) { const m = ids.get(id), esc = m.tipo === 'escalera'; for (const a of P) for (const b of P) if (a !== b) for (const [x, y] of borde(m)) { const i = ix(x, y, a), j = ix(x, y, b); if (suelo[i] && suelo[j] && !ocu[i] && !ocu[j]) une(i, j, esc ? 8 : 10 + 4 * Math.abs(a - b), id); } }
    let pintadas = 0; if (A.acab) for (const k in A.acab) for (const c of A.acab[k]) if (c !== '0') pintadas++; const n = t => L(t).length, bajo = n('maletas');
    for (const { con } of sats) if (con) { const f = m => borde(m).map(([x, y]) => ix(x, y)).filter(i => suelo[i] === 2 && !ocu[i]), w = Math.max(1, Math.round(con.min * PASO)); for (const i of f(con.m)) for (const j of f(con.o)) { une(i, j, w, con.m.id); une(j, i, w, con.m.id); } }
    const FL = derivaFilas(A, suelo, ocu, por), estantes = montaDuty(duty, suelo, ocu, ids, nexos, FL.en); for (const e of estantes) if (!e.fina) FL.cinta.add(e.i); // la gente rodea los estantes igual que las cintas
    return { edif, sats, duty, intl, estantes, pisa, filas: FL.L, fila: FL.de, enFila: FL.en, cinta: FL.cinta, rapidas: FL.L.some(f => f.f.rapida && f.serv.length), plantas, nexos, tiron: (1 + .05 * n('estacion')) * (1 + .03 * n('lanzadera')) * (1 + .03 * n('enlace')), andar: PASO * (1 + .12 * Math.min(3, n('pasillo'))), rapidez: bajo ? .8 : 1, robots: Math.min(4, n('robots')), sucio: 1 - .05 * Math.min(8, n('papelera')), accesos: L('entrada').concat(L('estacion'), L('garaje').filter(m => suelo[ix(m.x, m.y, m.n)])), rev: A.rev, suelo, ocu, por, ids, L, bloques, dist, ocA, ocD, mezcla: mz, ocup: (ocA + ocD) / 2, cabeceras, ils: !!pm.ils, cocheras: n('cochera'), puestos, sueltos, total: puestos.length, grandes: puestos.filter(p => p.grande).length, hangar: hg, mantF: 1 - .12 * hg, averias: (1 - .2 * hg) * (n('torre') ? .85 : 1) * (1 - .12 * Math.min(2, n('taller'))), giro: -4 * cl(L('combustible').length - 1, 0, 2) - (bajo ? 3 : 0), sinCombustible: !L('combustible').length, mant, celdas: cel, asientos: L('asientos').filter(m => suelo[ix(m.x, m.y, m.n)] === 2).length * 3 + n('mesas') * 6, bonito: Math.min(6, L('planta').length * .5) + Math.min(4, L('panel').length * 2) + Math.min(2, n('info')) + Math.min(4.5, n('escultura') * 1.5) + Math.min(2, n('jardin') * .5) + 2.5 * Math.min(2, n('patio')) + 1.5 * n('taxis') + n('lanzadera') + .7 * Math.min(3, n('pasillo')) + Math.min(3, pintadas / 150), maxEquipos: L('rampa').length * 3, plazasCoche: L('aparcamiento').length * 40 + n('garaje') * 60, plazasBajo: n('garaje') * 60, parada: L('parada').length > 0, campos: new Map(), frentes: new Map(), vias: new Map() };
  }
  const calc = der;
  // ---------- Carreteras de servicio ----------
  // Recorrido del autobús entre dos rectángulos, siempre por fuera de los edificios y sin pisar nada. Prefiere la carretera y puede cruzar el rodaje
  const VIA = { carretera: 2, libre: 5, rodaje: 6, gira: 2, lejos: 7, pegado: 1 };
  // ser: vehículos de servicio, que se ciñen a la carretera en cuanto hay alguna. tun: puede proponer túneles nuevos
  const TUN = { hecho: 2, nuevo: 14, boca: 3, rampa: 24 };
  const hayTunel = (d, i) => { const m = d.ocu[i] && d.ids.get(d.ocu[i]); return !!m && m.tipo === 'tunel'; };
  // Una boca es la punta de un túnel con terreno libre o carretera encima
  function bocas(A) {
    const d = der(A), out = []; if (d.bocas) return d.bocas;
    for (const m of d.L('tunel')) { const V = VEC.filter(([a, b]) => hay(m.x + a, m.y + b) && hayTunel(d, ix(m.x + a, m.y + b, -1))), i = ix(m.x, m.y), z = d.ocu[i] && d.ids.get(d.ocu[i]); if (V.length < 2 && !d.suelo[i] && (!z || z.tipo === 'carretera')) out.push({ x: m.x, y: m.y, a: V.length ? -V[0][0] : 0, b: V.length ? -V[0][1] : 1 }); } return d.bocas = out;
  }
  function rutaBus(A, a, b, R = 5, mas, ser, tun) {
    const d = der(A), k0 = [a.x, a.y, a.w, a.h, b.x, b.y, b.w, b.h, ser || ''].join(); if (!mas && d.vias.has(k0)) return d.vias.get(k0);
    const W = ser && (d.L('carretera').length || mas && mas.size) ? { carretera: 1, libre: 12, rodaje: 8 } : VIA, obra = new Set(A.obras.flatMap(o => o.celdas)), coste = new Map(), paso = (x, y) => { if (!hay(x, y)) return 0; const i = ix(x, y); let c = coste.get(i); if (c == null) { const m = d.ocu[i] && d.ids.get(d.ocu[i]); c = natural(A, x, y) || d.suelo[i] || obra.has(i) ? 0 : !m ? mas && mas.has(i) ? W.carretera : W.libre + (VEC.some(([p, q]) => hay(x + p, y + q) && d.suelo[ix(x + p, y + q)]) ? VIA.pegado : 0) : W[m.tipo] || 0; coste.set(i, c); } return c; };
    const T0 = GN * 3, baja = tun || d.L('tunel').length > 0, B0 = baja && new Set(bocas(A).map(q => ix(q.x, q.y))), bajo = (x, y) => { if (!hay(x, y)) return 0; const j = ix(x, y, -1); if (hayTunel(d, j)) return TUN.hecho; if (mas && mas.has(j)) return TUN.hecho; return tun && !d.suelo[j] && !d.ocu[j] && !natural(A, x, y) ? TUN.nuevo : 0; };
    const lejos = (q, x, y) => Math.max(q.x - x, 0, x - q.x - q.w + 1) + Math.max(q.y - y, 0, y - q.y - q.h + 1), Q = [], g = new Map(), de = new Map(), mete = (c, x, y, v, p, u) => { const e = ((u ? T0 : 0) + ix(x, y)) * 5 + v; if (g.has(e) && g.get(e) <= c) return; g.set(e, c); de.set(e, p); (Q[c] = Q[c] || []).push([x, y, v, e]); };
    for (let y = a.y - R; y < a.y + a.h + R; y++) for (let x = a.x - R; x < a.x + a.w + R; x++) { const l = lejos(a, x, y); if (l && l <= R && paso(x, y)) mete((l - 1) * VIA.lejos, x, y, 4, null); }
    let z = 1e9, fin = null; for (let c = 0; c < Q.length && c < z; c++) for (const [x, y, v, e] of Q[c] || []) { if (g.get(e) !== c) continue; const u = e >= T0 * 5, l = u ? 0 : lejos(b, x, y); if (l && l <= R && c + (l - 1) * VIA.lejos < z) { z = c + (l - 1) * VIA.lejos; fin = e; } for (let i = 0; i < 4; i++) { const X = x + VEC[i][0], Y = y + VEC[i][1], w = u ? bajo(X, Y) : paso(X, Y); if (w) mete(c + w + (v < 4 && v !== i ? VIA.gira : 0), X, Y, i, e, u); }
      if (baja) { const j = ix(x, y), listo = B0.has(j), nueva = tun && !d.ocu[j] && !hayTunel(d, j + T0) && !(mas && mas.has(j + T0)) || mas && mas.has(j + T0) && VEC.filter(([p, q]) => hay(x + p, y + q) && (mas.has(ix(x + p, y + q, -1)) || hayTunel(d, ix(x + p, y + q, -1)))).length < 2; if (listo || nueva) { const w = listo || !tun ? TUN.boca : TUN.rampa; if (u ? paso(x, y) : bajo(x, y)) mete(c + w, x, y, v, e, !u); } } }
    let r = null; if (fin != null) { const L = []; for (let e = fin; e != null; e = de.get(e)) { const q = xy(Math.floor(e / 5)); L.push(q[2] < 0 ? [q[0], q[1], -1] : [q[0], q[1]]); } L.reverse(); const cava = L.filter(q => q[2] && !hayTunel(d, ix(q[0], q[1], -1)) && !(mas && mas.has(ix(q[0], q[1], -1)))), falta = L.filter(([x, y, u]) => !u && !d.ocu[ix(x, y)] && !(mas && mas.has(ix(x, y)))), n = L.filter(([x, y, u]) => { if (u) return true; const m = d.ids.get(d.ocu[ix(x, y)]); return m ? m.tipo === 'carretera' : mas && mas.has(ix(x, y)); }).length; r = { L, falta, asfalto: n / Math.max(1, n + falta.length) }; if (baja) { r.cava = cava; if (L.some(q => q[2])) r.bajo = 1; } } if (!mas && !tun) d.vias.set(k0, r); return r;
  }
  const rectDe = m => Object.assign({ x: m.x, y: m.y }, medidas(m));
  // Camiones: de la cisterna y de la base de rampa que mejor le venga hasta el puesto
  function viasServicio(A, p, mas, tun) {
    const d = der(A), f = k => { let b = null; for (const m of d.L(k)) { const r = rutaBus(A, rectDe(m), { x: p.x, y: p.y, w: p.w, h: p.h }, 2, mas, 1, tun); if (!b || r && (!b.r || r.L.length < b.r.L.length)) b = { m, r }; } return b; };
    return { combustible: f('combustible'), rampa: f('rampa') };
  }
  // Con todo el camino asfaltado, el equipo llega antes y el avión queda listo antes
  const RONDA = 2;
  function asfaltado(A, id) { const d = der(A); if (!d.L('carretera').length) return false; const M1 = d.caminos.serv; if (!M1.has(id)) { const p = d.puestos.find(q => q.id === id), V = p && Object.values(viasServicio(A, p)).filter(Boolean); M1.set(id, !!V && V.length > 0 && V.every(q => q.r && !q.r.falta.length)); } return M1.get(id); }
  // De la puerta al puesto, y de un acceso al otro si el satélite se une por autobús
  const viaPuesto = (A, p, mas) => { const g = p.modo === 'bus' && der(A).ids.get(p.puerta); return g ? rutaBus(A, rectDe(g), { x: p.x, y: p.y, w: p.w, h: p.h }, 5, mas) : null; };
  const viaAcceso = (A, c, mas) => rutaBus(A, rectDe(c.m), rectDe(c.o), 14, mas);
  // ---------- Edificio satélite ----------
  // min: minutos de viaje según las casillas de distancia. cap: personas por minuto. h: cuánto gusta
  const ENLACES = {
    pasillo: { nombre: 'Pasillo subterráneo', para: 'Se va andando por cintas rodantes. Buena opción si está cerca.', fijo: 90000, por: 5000, mant: 300, mantC: 25, cap: 25, dias: 8, h: 0, min: n => n / (PASO * 1.5) },
    tren: { nombre: 'Tren subterráneo', para: 'El más rápido si está lejos y el que más gente mueve. Caro de mantener.', fijo: 450000, por: 6000, mant: 4500, mantC: 20, cap: 60, dias: 15, h: 2, min: n => 1 + n / (PASO * 6) },
    bus: { nombre: 'Autobús por la superficie', para: 'Barato y listo enseguida, pero lento, y se forman esperas si salen varios vuelos.', fijo: 60000, por: 500, mant: 1800, mantC: 10, cap: 12, dias: 2, h: -3, min: n => 3 + n / (PASO * 3) }
  };
  const lejosDe = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  // Edificios de la planta 0 que no tocan la terminal, con su conexión si ya funciona
  function derivaSats(suelo, por, ids, mas = 1) {
    const edif = new Uint8Array(GN), sats = [], visto = new Uint8Array(GN), base = new Set(); for (const t of ['entrada', 'control', 'facturacion', 'quiosco']) for (const m of por[t] || []) if (!m.n) base.add(ix(m.x, m.y));
    for (let i = 0; i < GN; i++) { if (!suelo[i] || visto[i]) continue; const Q = [i]; visto[i] = 1; let es = false; for (let h = 0; h < Q.length; h++) { const [x, y] = xy(Q[h]); if (base.has(Q[h])) es = true; for (const [a, b] of VEC) { if (!hay(x + a, y + b)) continue; const j = ix(x + a, y + b); if (suelo[j] && !visto[j]) { visto[j] = 1; Q.push(j); } } } if (!es && base.size && sats.length < 200) { sats.push({ k: sats.length + 1, clave: i, celdas: Q, con: null }); for (const j of Q) edif[j] = sats.length; } }
    for (const m of por.acceso || []) { const o = m.pri && ids.get(m.par); if (!o || o.listo > 0 && !o.hecho || !ENLACES[m.con]) continue; const a = edif[ix(m.x, m.y)], b = edif[ix(o.x, o.y)]; if (a === b || a && b) continue; const n = lejosDe(m, o), E = ENLACES[m.con]; sats[(a || b) - 1].con = { m, o, tipo: m.con, n, min: E.min(n), cap: Math.round(E.cap * mas * (m.con === 'bus' && D.BASE.buses || 1)) }; }
    return { edif, sats };
  }

  // ---------- Zona duty free: estantes de pared, islas y cajas ----------
  // Nunca tapan un objeto con el que se trata ni parten el paso: cada estante deja unidas las casillas de su alrededor
  const BLANDO = { asientos: 1, planta: 1, panel: 1, papelera: 1, mesas: 1, escultura: 1 };
  function montaDuty(duty, suelo, ocu, ids, nexos, filas) {
    const L = [], pone = new Set(); if (!duty.size) return L; const O = [...duty].sort((a, b) => a - b), en = (x, y, n) => hay(x, y) ? ix(x, y, n) : -1, libre = i => i >= 0 && suelo[i] === 2 && !ocu[i] && !pone.has(i) && !filas.has(i);
    const AN = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]];
    const cabe = (x, y, n) => { const i = en(x, y, n); if (!libre(i) || nexos.has(i)) return false; for (const [a, b] of VEC) { const j = en(x + a, y + b, n), m = j >= 0 && ocu[j] && ids.get(ocu[j]); if (m && !BLANDO[m.tipo]) return false; }
      const v = AN.map(([a, b]) => libre(en(x + a, y + b, n))); if (!v.some((q, k) => q && k % 2)) return false; let tr = 0; for (let k = 1; k < 8; k += 2) if (v[k] && !(v[(k + 1) % 8] && v[(k + 2) % 8])) tr++; return tr <= 1; };
    const mete = (x, y, n, dx, dy, isla) => { const i = ix(x, y, n); pone.add(i); L.push({ i, x, y, n, dx, dy, isla }); };
    for (const i of O) { const [x, y, n] = xy(i); if ((x + 2 * y) % 6 === 0) continue; for (const [a, b] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) { const j = en(x + a, y + b, n), f = en(x - a, y - b, n); if (j >= 0 && suelo[j] === 2 || !libre(f) || !cabe(x, y, n)) continue; mete(x, y, n, -a, -b, 0); break; } }
    for (const i of O) { const [x, y, n] = xy(i); if (x % 4 > 1) continue; if (AN.every(([a, b], k) => (k === 3 || k === 7 || libre(en(x + a, y + b, n)))) && libre(i) && cabe(x, y, n)) mete(x, y, n, 0, 1, 1); }
    // Donde no cabe un estante hondo, una balda fina pegada al borde que no estorba el paso
    for (const i of O) { const [x, y, n] = xy(i); if (!libre(i) || nexos.has(i) || (x + 2 * y) % 7 === 0) continue; for (const [a, b] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) { const j = en(x + a, y + b, n); if (j >= 0 && suelo[j] === 2) continue; if (VEC.some(([c, d]) => { const q = en(x + c, y + d, n), m = q >= 0 && ocu[q] && ids.get(ocu[q]); return m && !BLANDO[m.tipo]; })) break; L.push({ i, x, y, n, dx: -a, dy: -b, fina: 1 }); break; } }
    // Una caja por cada doce estantes de pared, repartidas
    const W = L.filter(e => !e.isla && !e.fina); for (let k = W.length > 3 ? Math.min(6, Math.ceil(W.length / 12)) : 0, q = 0; q < k; q++) W[Math.floor((q + .5) * W.length / k)].caja = 1; return L;
  }
  // Sitios donde pararse a mirar: [x, y, ángulo hacia el estante, planta]
  function sitiosDuty(A) { const d = der(A); if (d.sitiosDuty) return d.sitiosDuty; const L = [], T = new Set(d.estantes.filter(e => !e.fina).map(e => e.i)), va = (x, y, n) => { const j = hay(x, y) ? ix(x, y, n) : -1; return j >= 0 && d.suelo[j] === 2 && !d.ocu[j] && !T.has(j); };
    for (const e of d.estantes) for (const s of e.isla ? [1, -1] : [1]) { const a = e.dx * s, b = e.dy * s; if (e.fina) { for (const k of [-.24, .24]) L.push([e.x + .5 + a * .12 + (b ? k : 0), e.y + .5 + b * .12 + (a ? k : 0), Math.atan2(-b, -a), e.n]); continue; } if (va(e.x + a, e.y + b, e.n)) for (const k of [-.24, .24]) L.push([e.x + .5 + a * .72 + (b ? k : 0), e.y + .5 + b * .72 + (a ? k : 0), Math.atan2(-b, -a), e.n]); } return d.sitiosDuty = L; }

  // ---------- Filas: cinta que ordena la cola de uno o varios mostradores o controles ----------
  const FILA = { coste: 200, mant: 4, min: 4, max: 120, lejos: 2, porCasilla: 2, paciencia: 10, suelta: 6, ritmo: 14, pase: 5, urge: 40, flex: .1, embarca: .85, prio: 6, antes: 25 }, CLASE = { facturacion: 'facturacion', quiosco: 'facturacion', control: 'control', pasaporte: 'pasaporte', puerta: 'puerta' };
  // Zona donde va cada fila: pública o de embarque
  const zonaFila = tipo => tipo === 'puerta' || tipo === 'pasaporte' ? 2 : 1;
  // Quien espera en la puerta se pone en la fila poco antes de salir, o al abrirse el embarque
  const enPuerta = (v, t) => !!v && !!(v.abierto || v.puerta && v.dep - t < FILA.antes), pagaPrio = p => PX.tipo(p) === 'empresa' ? p.id % 5 < 2 : p.id % 10 < 1;
  const separa = (f, m) => { const { w, h } = medidas(m); return Math.max(0, m.x - (f.x + f.w), f.x - (m.x + w), m.y - (f.y + f.h), f.y - (m.y + h)); };
  function derivaFilas(A, suelo, ocu, por) {
    const L = [], de = new Map(), en = new Map(), cinta = new Set(); if (!A.filas || !A.filas.length) return { L, de, en, cinta };
    for (const f of A.filas) { L.push({ f, serv: [], celdas: [], cabe: 0 }); for (let y = f.y; y < f.y + f.h; y++) for (let x = f.x; x < f.x + f.w; x++) en.set(ix(x, y, f.n), f.id); }
    // Cada mostrador atiende a la fila más cercana de su clase
    for (const k in CLASE) for (const m of k === 'puerta' ? [] : por[k] || []) { let b = null, z = FILA.lejos + 1; for (const q of L) if (q.f.tipo === CLASE[k] && (q.f.n || 0) === (m.n || 0)) { const s = separa(q.f, m); if (s < z) { z = s; b = q; } } if (b) { b.serv.push(m); de.set(m.id, b); } }
    // Cada puerta tiene su propia fila: la más cercana que quede libre
    { const Q = []; for (const m of por.puerta || []) for (const q of L) if (q.f.tipo === 'puerta' && (q.f.n || 0) === (m.n || 0)) { const s = separa(q.f, m); if (s <= FILA.lejos) Q.push([s, m, q]); } Q.sort((a, b) => a[0] - b[0] || a[1].id - b[1].id || a[2].f.id - b[2].f.id); for (const [, m, q] of Q) if (!q.serv.length && !de.has(m.id)) { q.serv.push(m); de.set(m.id, q); } }
    // La cola serpentea desde el lado de los mostradores hacia atrás
    for (const q of L) {
      const f = q.f, n = q.serv.length || 1, c = q.serv.reduce((t, m) => { const z = medidas(m); return [t[0] + (m.x + z.w / 2) / n, t[1] + (m.y + z.h / 2) / n]; }, [0, 0]), dx = q.serv.length ? c[0] - f.x - f.w / 2 : 0, dy = q.serv.length ? c[1] - f.y - f.h / 2 : -1, tum = Math.abs(dx) - f.w / 2 > Math.abs(dy) - f.h / 2; q.tum = tum;
      // Si la fila toca un mostrador, su primera línea queda libre para quien está siendo atendido
      const r = q.r = { x: f.x, y: f.y, w: f.w, h: f.h }; if ((tum ? f.w : f.h) > 1 && q.serv.some(m => separa(f, m) === 0)) { if (tum) { r.w--; if (dx <= 0) r.x++; } else { r.h--; if (dy <= 0) r.y++; } }
      const N = tum ? r.w : r.h, K = tum ? r.h : r.w, atras = q.atras = tum ? dx > 0 : dy > 0; 
      // El zigzag empieza por el lado que deja la abertura más cerca de las puertas
      const Z = zonaFila(f.tipo), pts = (Z === 2 ? ['control', 'escalera', 'ascensor'] : ['entrada', 'salida', 'paso', 'escalera', 'ascensor', 'estacion', 'garaje']).flatMap(k => por[k] || []).filter(m => TIPOS[m.tipo].sube || (m.n || 0) === (f.n || 0)), u = atras ? 0 : N - 1, lejos = b => { const x = r.x + (tum ? u : b), y = r.y + (tum ? b : u); return Math.min(99, ...pts.map(m => Math.hypot(m.x - x, m.y - y))); }, fin = v => (N % 2 ? 1 : 0) ^ v ? K - 1 : 0, vuelta = q.vuelta = lejos(fin(1)) < lejos(fin(0)) ? 1 : 0;
      for (let i = 0; i < N; i++) for (let j = 0; j < K; j++) { const a = atras ? N - 1 - i : i, dcha = (i + vuelta) % 2, b = dcha ? K - 1 - j : j, x = r.x + (tum ? a : b), y = r.y + (tum ? b : a), o = ix(x, y, f.n); cinta.add(o); if (suelo[o] === Z && !ocu[o]) q.celdas.push([x, y, dcha ? -1 : 1]); } q.cabe = q.celdas.length * FILA.porCasilla;
    }
    // Se entra por detrás de la última casilla; si ahí hay una pared, por un lado o por la propia casilla
    for (const q of L) { const z = q.celdas[q.celdas.length - 1]; if (!z) continue; const s = q.atras ? -1 : 1, lado = z[2] > 0 ? 1 : -1, V = q.tum ? [[s, 0], [0, lado], [0, -lado]] : [[0, s], [lado, 0], [-lado, 0]], vale = ([a, b]) => { const x = z[0] + a, y = z[1] + b, o = hay(x, y) && ix(x, y, q.f.n); return o !== false && suelo[o] === zonaFila(q.f.tipo) && !ocu[o] && !cinta.has(o); }, v = V.find(vale); q.entra = v ? [z[0] + v[0], z[1] + v[1]] : [z[0], z[1]]; }
    return { L, de, en, cinta };
  }
  function comprobarFila(A, x0, y0, x1, y1, n = 0) {
    const d = der(A), x = Math.min(x0, x1), y = Math.min(y0, y1), w = Math.abs(x0 - x1) + 1, h = Math.abs(y0 - y1) + 1, Z = hay(x, y) && d.suelo[ix(x, y, n)] === 2 ? 2 : 1;
    for (let b = y; b < y + h; b++) for (let a = x; a < x + w; a++) { if (!hay(a, b)) return mal('Ahí no cabe.'); const i = ix(a, b, n); if (!d.suelo[i]) return mal('Las filas van dentro de la terminal, en la zona pública o en la de embarque.'); if (d.suelo[i] !== Z) return mal('La fila no puede mezclar la zona pública y la de embarque.'); if (d.intl.size && d.intl.has(i) !== d.intl.has(ix(x, y, n))) return mal('La fila no puede cruzar el cristal de la zona internacional.'); if (d.ocu[i]) return mal('Quita antes lo que hay en medio.'); if (d.enFila.has(i)) return mal('Ahí ya hay una fila.'); }
    for (const k of ['entrada', 'salida', 'paso', 'escalera', 'ascensor'].concat(Z === 2 ? 'control' : [])) for (const m of d.L(k)) if ((k === 'ascensor' || (m.n || 0) === n) && borde(m).some(([a, b]) => a >= x && a < x + w && b >= y && b < y + h)) return mal('Deja libre el paso delante de ' + { entrada: 'la puerta', salida: 'la puerta', paso: 'el paso de salida', escalera: 'la escalera', ascensor: 'el ascensor', control: 'el control de seguridad' }[k] + '.');
    if (w * h < FILA.min) return mal('Es muy pequeña: hacen falta cuatro casillas.'); if (w * h > FILA.max) return mal('Es demasiado grande: divídela en dos.');
    let b = null, z = FILA.lejos + 1; for (const k in CLASE) if (zonaFila(CLASE[k]) === Z) for (const m of d.L(k)) if ((m.n || 0) === n) { const s = separa({ x, y, w, h }, m) + (d.fila.has(m.id) ? .5 : 0); if (s < z) { z = s; b = CLASE[k]; } }
    if (!b) return mal('Debe quedar a dos casillas, como mucho, de ' + (Z === 2 ? 'una puerta de embarque o un control de pasaportes.' : 'un mostrador o un control.')); if (Z === 2 && d.filas.some(q => q.entra && (q.f.n || 0) === n && q.entra[0] >= x && q.entra[0] < x + w && q.entra[1] >= y && q.entra[1] < y + h)) return mal('Taparía la entrada de otra fila.');
    const der1 = derivaFilas({ filas: (A.filas || []).concat({ id: -9, x, y, w, h, n, tipo: b }) }, d.suelo, d.ocu, d.por), nueva = der1.L.pop(); return { ok: true, x, y, w, h, n, tipo: b, cabe: nueva.cabe, abre: !!nueva.entra && !der1.cinta.has(ix(nueva.entra[0], nueva.entra[1], n)), coste: w * h * FILA.coste };
  }
  function ponerFila(A, ...q) { const c = comprobarFila(A, ...q); if (!c.ok) return c; const f = { id: A.nid++, x: c.x, y: c.y, w: c.w, h: c.h, tipo: c.tipo }; if (c.n) f.n = c.n; (A.filas = A.filas || []).push(f); A.rev++; return Object.assign(c, { id: f.id }); }
  function quitarFila(A, id) { const f = (A.filas || []).find(q => q.id === id); if (!f) return mal('Esa fila ya no existe.'); A.filas = A.filas.filter(q => q !== f); A.rev++; return { ok: true, vale: Math.round(f.w * f.h * FILA.coste / 2) }; }
  // Parte en dos la fila de varios controles y deja uno para el paso rápido
  function separarRapida(A, id) {
    const f = (A.filas || []).find(q => q.id === id), otras = (A.filas || []).filter(q => q !== f), q0 = f && der(A).filas.find(q => q.f === f); if (!f || f.tipo !== 'control' || q0.serv.length < 2) return mal('Hacen falta dos controles en la misma fila.'); let b = null;
    for (const eje of ['x', 'y']) { const L = eje === 'x' ? 'w' : 'h'; for (let k = 1; k < f[L]; k++) for (const lado of [0, 1]) { const a = Object.assign({}, f, { [L]: k }), c = Object.assign({}, f, { [eje]: f[eje] + k, [L]: f[L] - k }), [N, R] = lado ? [c, a] : [a, c]; if (N.w * N.h < FILA.min || R.w * R.h < FILA.min) continue; R.id = -1; R.rapida = 1; const B = Object.assign({}, A, { filas: otras.concat(N, R), rev: 0 }), d = der(B), s = z => d.filas.find(q => q.f === z).serv.length; if (s(R) !== 1 || s(N) !== q0.serv.length - 1) continue; const nota = Math.abs(R.w * R.h / (f.w * f.h) - .35); if (!b || nota < b.nota) b = { nota, N, R }; } }
    if (!b) return mal('Esta fila no se puede partir: dibuja otra junto a un solo control.'); b.R.id = A.nid++; delete b.R.prio; A.filas = otras.concat(b.N, b.R); A.rev++; return { ok: true, id: b.R.id };
  }
  // Propone una fila para cada grupo de mostradores o controles que aún no la tenga
  function proponerFilas(A, clases = ['facturacion', 'control']) {
    const out = [], B = Object.assign({}, A, { filas: (A.filas || []).slice(), rev: 0 }), hechos = new Set();
    for (let paso = 0; paso < (clases.includes('puerta') ? 60 : 12); paso++) {
      memo.delete(B); const d = der(B); let g = null; for (const k in CLASE) { if (g) break; if (!clases.includes(CLASE[k])) continue; for (const m of d.L(k)) if (!d.fila.has(m.id) && !hechos.has(m.id)) { g = [m]; if (k !== 'puerta') for (let i = 0; i < g.length; i++) for (const q in CLASE) if (CLASE[q] === CLASE[k]) for (const o of d.L(q)) if (!g.includes(o) && !d.fila.has(o.id) && !hechos.has(o.id) && (o.n || 0) === (m.n || 0)) { const z = medidas(g[i]); if (separa({ x: g[i].x, y: g[i].y, w: z.w, h: z.h }, o) <= 3) g.push(o); } break; } }
      if (!g) break; g.forEach(m => hechos.add(m.id)); const n = g[0].n || 0, X = Math.min(...g.map(m => m.x)), Y = Math.min(...g.map(m => m.y)), X2 = Math.max(...g.map(m => m.x + medidas(m).w)) - 1, Y2 = Math.max(...g.map(m => m.y + medidas(m).h)) - 1; let mejor = null;
      // Prueba rectángulos a los cuatro lados y prefiere el zigzag que deje libre el sitio de quien está siendo atendido
      const prueba = r => { const c = comprobarFila(B, r[0], r[1], r[2], r[3], n); if (!c.ok || c.tipo !== CLASE[g[0].tipo] || c.w * c.h > 50 || g.some(m => separa(c, m) > FILA.lejos)) return; const pega = g.some(m => separa(c, m) === 0), hondo = r[4] - (pega ? 1 : 0); if (hondo < 1 || c.tipo === 'puerta' && c.w * c.h > 30 || zonaFila(c.tipo) === 2 && !c.abre) return; const nota = Math.min(c.cabe, 60) + (hondo > 1 ? 6 : 0) - c.w * c.h * .1; if (!mejor || nota > mejor.nota) mejor = { nota, c, r: r.slice(0, 4) }; };
      for (let p = 5; p; p--) for (const s of [0, 1]) {
        for (let a = X - 4; a <= X2; a++) for (let b = a + 1; b <= X2 + 4; b++) { prueba([a, Y2 + 1 + s, b, Y2 + p + s, p]); prueba([a, Y - p - s, b, Y - 1 - s, p]); }
        for (let a = Y - 4; a <= Y2; a++) for (let b = a + 1; b <= Y2 + 4; b++) { prueba([X - p - s, a, X - 1 - s, b, p]); prueba([X2 + 1 + s, a, X2 + p + s, b, p]); }
      }
      if (mejor) { out.push(Object.assign(mejor.c, { q: [...mejor.r, n] })); B.filas.push({ id: -1 - paso, x: mejor.c.x, y: mejor.c.y, w: mejor.c.w, h: mejor.c.h, n, tipo: mejor.c.tipo }); }
    }
    return out;
  }
  // Cómo está ahora cada cola: una por fila y una por cada mostrador sin ella
  function colasAhora(s) {
    const A = s.apt, d = der(A), n = new Map(), ab = new Set(abiertos(A, 'facturacion', s.t).concat(d.L('quiosco'), abiertos(A, 'control', s.t), d.L('pasaporte').filter(m => !(m.roto > s.t))).map(m => m.id)), out = []; for (const p of A.gente) if (p.e === 'col') n.set(p.o, (n.get(p.o) || 0) + 1);
    const mete = (tipo, serv, q) => { const o = serv.filter(m => ab.has(m.id)), k = serv.reduce((z, m) => z + (n.get(m.id) || 0), 0), v = o.reduce((z, m) => z + 1 / (vel(A, d, m) * ritmo(A, s.t)), 0); out.push({ id: q ? 'f' + q.f.id : 'm' + serv[0].id, f: q && q.f, tipo, serv: serv.length, abiertos: o.length, n: k, cabe: q ? q.cabe : 0, min: v ? k / v : k ? null : 0 }); };
    // En una puerta solo cuenta quien ya está en la fila, no quien espera sentado
    const V = new Map(A.vuelos.map(v => [v.id, v])), puerta = q => { const g = q.serv[0], L = g ? A.gente.filter(p => p.e === 'esp' && p.o === g.id && enPuerta(V.get(p.v), s.t)) : [], k = L.length; out.push({ id: 'f' + q.f.id, f: q.f, tipo: 'puerta', serv: q.serv.length, abiertos: g && A.vuelos.some(v => v.abierto && v.puerta === g.id) ? 1 : 0, n: k, cabe: q.cabe, min: k * .1 * FILA.embarca, g: g && g.id }); };
    for (const q of d.filas) q.f.tipo === 'puerta' ? puerta(q) : mete(q.f.tipo, q.serv, q); for (const k in CLASE) if (k !== 'puerta') for (const m of d.L(k)) if (!d.fila.has(m.id)) mete(CLASE[k], [m]); return out;
  }
  // Plantas seguidas que une una escalera o un ascensor desde la suya
  function plantasDe(m, suelo, ocu) { const cs = celdas(m), n0 = m.n || 0, libre = n => cs.every(([x, y]) => { const i = ix(x, y, n); return suelo[i] && (!ocu[i] || ocu[i] === m.id); }), P = [n0]; for (let n = n0 + 1; n <= 2 && n - n0 <= TIPOS[m.tipo].sube && libre(n); n++) P.push(n); if (m.tipo === 'ascensor') for (let n = n0 - 1; n >= -1 && libre(n); n--) P.push(n); return P; }
  // Distancias a un objeto andando. modo 1: zona pública, 2: embarque, 0: cualquiera
  const CRUZAR = 15, andando = (c, i) => c.pasos && c[i] > 0 ? c.pasos[i] : c[i];
  // modo 0, cualquier sitio; 1, zona pública; 2, embarque; 3, embarque internacional, detrás de pasaportes
  const enZona = (d, i, modo) => !modo ? !!d.suelo[i] : modo === 3 ? d.intl.has(i) : d.suelo[i] === modo && !(modo === 2 && d.intl.size && d.intl.has(i));
  function campo(A, id, modo, accesible=false) {
    const d = der(A), k = (accesible?-1:1)*(id * 4 + modo); let c = d.campos.get(k); if (c) return c; c = new Int16Array(4 * GN).fill(-1); const m = d.ids.get(id), B = [[]], pasa = i => enZona(d, i, modo) && (!d.ocu[i] || d.pisa.has(i));
    // Con fila, el destino es su entrada; cruzar una cinta cuesta tanto que se rodea siempre que se puede
    const f0 = m && d.fila.get(id), zf = f0 && zonaFila(f0.f.tipo), fl = f0 && (modo === zf || modo === 3 && zf === 2) && (!d.intl.size || zf !== 2 || f0.entra && enZona(d, ix(f0.entra[0], f0.entra[1], f0.f.n), modo)) && f0, con = d.cinta.size > 0, pasos = con ? c.pasos = new Int16Array(4 * GN) : null;
    if (m) for (const [x, y] of fl && fl.entra ? [fl.entra] : borde(m)) { const i = ix(x, y, m.n); if (pasa(i) && c[i] < 0) { c[i] = 0; B[0].push(i); } }
    // Por orden de distancia: un paso entre casillas, y más al cambiar de planta
    const pon = (j, z, i, w) => { if (w === 1 && con && d.cinta.has(j)) z += CRUZAR - 1; if ((c[j] < 0 || c[j] > z) && pasa(j)) { c[j] = z; if (con) pasos[j] = pasos[i] + w; (B[z] = B[z] || []).push(j); } };
    for (let z = 0; z < B.length; z++) if (B[z]) for (const i of B[z]) { if (c[i] !== z) continue; const r = i % GN, x = r % GW; if (r + GW < GN) pon(i + GW, z + 1, i, 1); if (r >= GW) pon(i - GW, z + 1, i, 1); if (x < GW - 1) pon(i + 1, z + 1, i, 1); if (x) pon(i - 1, z + 1, i, 1); const q = d.nexos.get(i); if (q) for (const [j, w, enlace] of q) if(!accesible||d.ids.get(enlace)?.tipo!=='escalera')pon(j, z + w, i, w); }
    d.campos.set(k, c); return c;
  }
  function frente(A, id, modo) { const d = der(A), k = id * 4 + modo; if (d.frentes.has(k)) return d.frentes.get(k); const m = d.ids.get(id); let f = null; if (m) { const { w, h } = medidas(m), cx = m.x + w / 2 - .5, cy = m.y + h / 2 - .5; let b = 1e9; for (const [x, y] of borde(m)) { const i = ix(x, y, m.n); if (enZona(d, i, modo) && !d.ocu[i]) { const z = Math.hypot(x - cx, y - cy) - (y > cy ? .1 : 0); if (z < b) { b = z; f = [x, y, m.n || 0]; } } } } d.frentes.set(k, f); return f; }

  // Camino andando hasta un objeto: lista de casillas [x, y, planta], de la actual a la de llegada
  function camino(A, id, modo, x, y, p = 0, accesible=false) {
    const c = campo(A, id, modo,accesible), d = der(A), L = [[x, y, p]]; let n = c[ix(x, y, p)]; if (n < 0) return L;
    while (n > 0) {
      let ok = false; const w1 = d.cinta.has(ix(x, y, p)) ? CRUZAR : 1; for (const [a, b] of VEC) { const X = x + a, Y = y + b; if (!hay(X, Y) || c[ix(X, Y, p)] !== n - w1) continue; x = X; y = Y; n -= w1; ok = true; L.push([x, y, p]); break; }
      if (!ok) for (const [j, w, id2] of d.nexos.get(ix(x, y, p)) || []) if (c[j] >= 0 && c[j] === n - w && (!accesible||d.ids.get(id2)?.tipo!=='escalera')) { const m = d.ids.get(id2), z = medidas(m), sig = xy(j)[2]; for (let i = 1; i < w; i++) L.push(m.tipo === 'acceso' ? [m.x, m.y, 99] : [m.x + z.w / 2 - .5, m.y + z.h / 2 - .5, i * 2 < w ? p : sig]); [x, y] = xy(j); p = sig; n -= w; ok = true; L.push([x, y, p]); break; }
      if (!ok) break;
    }
    return L;
  }

  // ---------- Construir ----------
  // El enlace va pegado a la calle: ahí está la glorieta. En Santander la autovía gira hacia el sur antes de la bahía
  const enlaceMal = (A, x) => D.BASE.id === 'SDR' && x > 45 ? 'Por ahí no pasa la autovía: ponlo más al oeste.' : A.objs.some(m => (m.tipo === 'entrada' || m.tipo === 'salida') && m.x > x - 3 && m.x < x + 8 || m.tipo === 'parada' && m.x > x - 7 && m.x < x + 9) ? 'La glorieta cortaría el paso a pie o la parada: ponlo un poco más a un lado.' : '';
  // Si la calle se mueve al comprar terreno, el enlace la sigue y se queda en el hueco más cercano
  function arrimaEnlace(A) { let n = 0; for (const m of A.objs) if (m.tipo === 'enlace') for (let i = 0; i < 2 * GW; i++) { const x = m.x + (i % 2 ? 1 : -1) * Math.ceil(i / 2), c = comprobar(A, 'enlace', x, 0, 0, m.id); if (!c.ok) continue; if (m.x !== c.x || m.y !== c.y) { m.x = c.x; m.y = c.y; A.rev++; n++; } break; } return n; }
  // Lo que hace el equipaje con cada viajero y cada vuelo. Lo rellena maletas.js
  const ELEVA = { banda: 1, escaner: 1, desvio: 1, bajante: 1 }, gancho = {}, NOP = () => 0, eq = k => gancho[k] || NOP;
  const NIVEL = { '-1': 'en el sótano', 0: 'en la planta 0', 1: 'en la planta 1', 2: 'en la planta 2' };
  function comprobar(A, tipo, x, y, r, ignora, n = 0, tam) {
    const T = TIPOS[tipo], d = der(A); if (!T) return mal('Elige qué construir.'); if (ignora == null && T.lab && !mej(A)[T.lab]) return mal('Antes tienes que investigarlo.'); if (ignora == null && T.si && !D.BASE[T.si]) return mal(T.si === 'viento' ? 'Aquí el viento no da problemas: no hace falta.' : 'Aquí casi nunca nieva: no hace falta.'); if (ignora == null && T.max && A.objs.filter(q => q.tipo === tipo).length >= T.max) return mal('Ya tienes el máximo.'); if (tipo === 'rodaje') { x &= ~1; y &= ~1; } if (tipo === 'enlace') { y = via(A) - 4; const e = enlaceMal(A, x); if (e) return mal(e); }
    if (T.fuera && n) return mal('Va en la planta 0, fuera del edificio.'); if (T.nivel && !T.nivel.includes(n)) return mal(`Va ${T.nivel.map(q => NIVEL[q]).join(' o ')}.`);
    const tl = talla(tipo, tam), m = Object.assign({ tipo, x, y, r: T.gira && r ? 1 : 0 }, tl && { tw: tl[0], th: tl[1] }), cs = celdas(m), B = borde(m), encima = ignora == null && (tipo === 'escaner' || tipo === 'desvio'), occ = (a, b, p = n) => { const q = d.ocu[ix(a, b, p)]; return q && q !== ignora && !(encima && d.ids.get(q).tipo === 'banda'); }, su = (a, b) => d.suelo[ix(a, b, n)];
    for (const [a, b] of cs) { if (!hay(a, b)) return mal('Ahí no se puede construir.'); const q = natural(A, a, b); if (q) return mal(q === 'ajeno' ? 'Ese terreno no es tuyo. Puedes comprar parcelas en Construir, Pista y terreno.' : 'Ahí no se puede construir.'); if (occ(a, b)) return mal('Ese sitio está ocupado.'); if (d.enFila.has(ix(a, b, n))) return mal('Ahí hay una fila. Quítala antes en Colas.'); if (T.dentro && !su(a, b) && !T.suelto) return mal('Va dentro del edificio.'); if (T.fuera && (su(a, b) || A.obras.some(q => q.celdas.includes(ix(a, b))))) return mal('Va fuera del edificio.'); if (T.fuera === 'aire' && b > (a < 0 || a >= 78 ? via(A) - 1 : via(A) - 12)) return mal('Ahí queda muy cerca de la carretera: ponlo más al norte.'); if (T.fuera === 'calle' && b < 35) return mal('Va junto a la carretera, al sur.'); }
    // El aparcamiento subterráneo también vale bajo terreno libre, sin sótano
    if (T.suelto) { const den = cs.filter(([a, b]) => su(a, b)).length; if (den && den < cs.length) return mal('Tiene que quedar entero dentro del sótano o entero fuera.'); if (!den) return cs.some(([a, b]) => A.obras.some(q => q.celdas.includes(ix(a, b, n)))) ? mal('Ahí hay una obra en marcha.') : { ok: true, x, y, n, r: m.r, coste: T.coste, dias: T.dias || 0, fuera: 1 }; }
    const zona = z => cs.every(([a, b]) => su(a, b) === z), junto = z => B.some(([a, b]) => su(a, b) === z && !occ(a, b));
    if (T.zona && !zona(T.zona)) return mal(T.zona === 1 ? 'Va en la zona pública.' : 'Va en la zona de embarque.');
    if (tipo === 'muelle') { const fuera = ([a, b]) => hay(a, b) && !su(a, b) && !occ(a, b) && !natural(A, a, b); if (![[0, 1], [1, 0]].some(([i, j]) => [-1, 1].some(k => celdas({ tipo, x, y, r }).every(([a, b]) => fuera([a + i * k, b + j * k]))))) return mal('Debe ir con el lado largo en la fachada, y con sitio fuera para los tractores.'); }
    if (tipo === 'puerta' && !B.some(([a, b]) => !su(a, b))) return mal('Debe estar junto a la fachada.');
    if ((tipo === 'entrada' || tipo === 'salida') && ![0, 1].every(i => hay(x + i, y + 1) && !su(x + i, y + 1))) return mal('Debe estar en la fachada sur, mirando a la carretera.');
    if ((tipo === 'control' || tipo === 'paso') && !(junto(1) && junto(2))) return mal('Debe tocar la zona pública y la de embarque.');
    if (T.dentro && !T.adorno && !junto(1) && !junto(2)) return mal('Nadie podría llegar hasta ahí.');
    if (tipo === 'escalera' && !cs.every(([a, b]) => d.suelo[ix(a, b, n + 1)] && !occ(a, b, n + 1))) return mal('Falta sitio libre justo encima, en la planta ' + (n + 1) + '.');
    if (tipo === 'ascensor' && plantasDe(Object.assign({ id: ignora || -1, n }, m), d.suelo, d.ocu).length < 2) return mal('Necesita edificio libre justo encima o debajo.');
    if (T.sube && !B.some(([a, b]) => [n + 1].concat(tipo === 'ascensor' ? n - 1 : []).some(p => p >= -1 && p <= 2 && [n, p].every(q => d.suelo[ix(a, b, q)] && !occ(a, b, q)) && d.suelo[ix(a, b, n)] === d.suelo[ix(a, b, p)]))) return mal('Debe unir la misma zona, pública o de embarque, en las dos plantas.');
    if (['puesto', 'puestoG', 'puestoX', 'hangar', 'carga'].includes(tipo) && !B.some(([a, b]) => { const q = d.ids.get(d.ocu[ix(a, b)]); return q && q.tipo === 'rodaje'; })) return mal('Debe tocar una calle de rodaje.');
    if (tipo === 'rodaje' && !(y === PISTA.y1 + 1 && x >= PISTA.x0 && x < PISTA.x1) && !VEC.some(([a, b]) => A.objs.some(q => q.tipo === 'rodaje' && q.x === x + 2 * a && q.y === y + 2 * b))) return mal('Debe unirse a la pista o a otra calle de rodaje.');
    return { ok: true, x, y, n, r: m.r, tl, coste: costeDe(m), dias: T.dias || 0 };
  }
  // Zonas: 'edificio' levanta suelo, 'embarque' y 'publica' cambian su uso, 'derribo' lo quita
  // 'acab0' a 'acab5' cambian el acabado del suelo
  const pisaDuty = (d, L) => L.reduce((n, c) => n + (d.duty.has(ix(c[0], c[1], c[2] || 0)) ? 1 : 0), 0);
  // Parte de los caminos del control a cada puerta que cruza la zona duty free
  function pasoDuty(A, mas) { const r = der(A), d = mas ? { duty: new Set([...r.duty, ...mas]), L: r.L } : r; let n = 0, si = 0; if (d.duty.size) for (const c of d.L('control')) { const f = frente(A, c.id, 2); if (f) for (const g of d.L('puerta')) { const L = camino(A, g.id, 2, f[0], f[1], f[2] || 0); if (!L || L.length < 2) continue; n++; if (pisaDuty(d, L) >= 3) si++; } } return n ? si / n : 0; }
  // Un edificio nuevo, separado de la terminal: rectángulo entero, en la planta 0
  function comprobarSatelite(A, x0, y0, x1, y1, n) {
    const d = der(A), a = Math.min(x0, x1), b = Math.max(x0, x1), c = Math.min(y0, y1), e = Math.max(y0, y1), L = [], obra = new Set(A.obras.flatMap(q => q.celdas)); if (n) return mal('El edificio satélite empieza en la planta 0.');
    for (let y = c; y <= e; y++) for (let x = a; x <= b; x++) { if (!hay(x, y)) return mal('El edificio no puede ocupar ese terreno.'); const nat = natural(A, x, y), i = ix(x, y); if (nat || y < 16 || y > via(A) - 3) return mal(nat === 'ajeno' ? 'Ese terreno no es tuyo. Puedes comprar parcelas en Construir, Pista y terreno.' : 'El edificio no puede ocupar ese terreno.'); if (d.suelo[i]) return mal('Ahí ya hay edificio.'); if (d.ocu[i]) return mal(`Ahí hay ${TIPOS[d.ids.get(d.ocu[i]).tipo].nombre.toLowerCase()}.`); if (obra.has(i)) return mal('Ahí hay una obra en marcha.'); L.push(i); }
    if (b - a < 5 || e - c < 3) return mal('Hazlo de 6 por 4 casillas como mínimo.');
    for (let y = c - 1; y <= e + 1; y++) for (let x = a - 1; x <= b + 1; x++) if (hay(x, y) && (d.suelo[ix(x, y)] || obra.has(ix(x, y)))) return mal('Tiene que quedar separado de la terminal. Para agrandarla usa Ampliar edificio.');
    const K = mej(A).obra || 1; return { ok: true, n: 0, celdas: L, coste: Math.round(L.length * SUELO[0][0] * SATELITE * K * (mej(A).sat || 1)), dias: 6 };
  }
  // Lo que impide separar esas casillas: el control debe dar a la zona común y ninguna fila puede cruzar el cristal
  function tapaIntl(A, Z) {
    const d = der(A); for (const c of d.L('control')) { const B = borde(c).map(([x, y]) => ix(x, y, c.n)).filter(i => d.suelo[i] === 2 && !d.ocu[i]); if (B.length && B.every(i => Z.has(i))) return 'Deja fuera el trozo que da al control de seguridad: por ahí entra todo el mundo.'; }
    for (const q of d.filas) { const C = q.celdas.map(([x, y]) => ix(x, y, q.f.n)); if (C.some(i => Z.has(i)) && !C.every(i => Z.has(i))) return 'El cristal partiría una fila. Quítala antes en Colas.'; } return '';
  }
  // Cabinas que unen las dos partes del embarque
  const cruces = A => { const d = der(A); return d.intl.size ? d.L('pasaporte').filter(m => frente(A, m.id, 2) && frente(A, m.id, 3)) : []; };
  function comprobarZona(A, modo, x0, y0, x1, y1, n = 0) {
    if (modo === 'satelite') return comprobarSatelite(A, x0, y0, x1, y1, n);
    const d = der(A), a = Math.min(x0, x1), b = Math.max(x0, x1), c = Math.min(y0, y1), e = Math.max(y0, y1), L = [], ac = /^acab\d$/.test(modo) ? +modo[4] : -1, z0 = modo === 'embarque' ? 2 : 1, pinta = A.acab && A.acab[n] || ''; let hayS = 0;
    if (!SUELO[n]) return mal('Esa planta no existe.'); if (ac >= ACABADOS.length) return mal('Ese acabado no existe.');
    for (let y = c; y <= e; y++) for (let x = a; x <= b; x++) {
      if (!hay(x, y)) return mal('El edificio no puede ocupar ese terreno.'); const i = ix(x, y, n), s = d.suelo[i], q = d.ids.get(d.ocu[i]);
      if (modo === 'edificio') { if (s) { hayS++; continue; } const nat = natural(A, x, y); if (nat || y < 16 || y > via(A) - 3) return mal(nat === 'ajeno' ? 'Ese terreno no es tuyo. Puedes comprar parcelas en Construir, Pista y terreno.' : 'El edificio no puede ocupar ese terreno.'); if (n > 0 && !d.suelo[ix(x, y, n - 1)]) return mal(`Necesita edificio debajo, en la planta ${n - 1}.`); if (q) return mal(`Ahí hay ${TIPOS[q.tipo].nombre.toLowerCase()}.`); if (A.obras.some(z => z.celdas.includes(i))) continue; L.push(i); }
      else if (modo === 'duty' || modo === 'noduty') { if (modo === 'duty' && s !== 2) return mal('La zona duty free va en la zona de embarque, pasado el control.'); if (d.duty.has(i) !== (modo === 'duty')) L.push(i); }
      else if (modo === 'intl' || modo === 'nointl') { if (modo === 'intl' && s !== 2) return mal('La zona internacional va dentro de la de embarque, pasado el control.'); if (d.intl.has(i) !== (modo === 'intl')) L.push(i); }
      else if (s && ac >= 0) { if (+(pinta[i % GN] || 0) !== ac) L.push(i); }
      else if (s && d.enFila.has(i) && (modo === 'derribo' || s !== z0)) return mal('Ahí hay una fila. Quítala antes en Colas.');
      else if (s) { if (modo === 'derribo' && q) return mal('Quita antes los objetos de esa zona.'); if (modo === 'derribo' && n >= 0 && n < 2 && (d.suelo[ix(x, y, n + 1)] || A.obras.some(z => z.celdas.includes(ix(x, y, n + 1))))) return mal(`Sostiene la planta ${n + 1}: derriba antes esa parte.`); if (modo !== 'derribo' && q && TIPOS[q.tipo].zona && s !== z0) return mal(`${TIPOS[q.tipo].nombre} no puede cambiar de zona. Muévelo antes.`); if (modo === 'derribo' || s !== z0) L.push(i); }
    }
    if (!L.length) return mal(modo === 'edificio' ? 'Ahí ya hay edificio.' : 'Aquí no hay nada que cambiar.');
    // La primera parte de un aeropuerto vacío puede ir en cualquier sitio de la finca
    if (modo === 'edificio' && !hayS && !(n === 0 && !A.obras.length && !/[12]/.test(A.suelo)) && !L.some(i => { const [x, y] = xy(i); return n < 0 && d.suelo[ix(x, y)] || n > 0 || VEC.some(([p, q]) => hay(x + p, y + q) && d.suelo[ix(x + p, y + q, n)]); })) return mal(n < 0 ? 'El sótano debe empezar bajo la terminal.' : 'Debe tocar la terminal.');
    if (modo === 'intl' || modo === 'nointl') { const t = tapaIntl(A, new Set(modo === 'intl' ? [...d.intl, ...L] : [...d.intl].filter(i => !L.includes(i)))); if (t) return mal(t); }
    const K = mej(A).obra || 1; return { ok: true, n, celdas: L, coste: Math.round(modo === 'edificio' ? L.length * SUELO[n][0] * K * (n < 0 ? mej(A).sat || 1 : 1) : ac >= 0 ? L.length * ACABADOS[ac][1] : modo === 'duty' ? L.length * DUTY.coste : modo === 'intl' ? L.length * INTL.coste : 0), dias: modo === 'edificio' ? K < 1 ? Math.max(1, SUELO[n][1] - 1) : SUELO[n][1] : 0 };
  }
  function poner(A, L, v) { if (!L.length) return; const k = Math.floor(L[0] / GN), S = ((k ? A.alto[k - 1] : A.suelo) || '0'.repeat(GN)).split(''); for (const i of L) S[i % GN] = v; const z = S.join(''); if (k) A.alto[k - 1] = /[12]/.test(z) ? z : ''; else A.suelo = z; A.rev++; }
  function acabar(A, L, v, n) { A.acab = Object.assign({}, A.acab); const S = (A.acab[n] || '0'.repeat(GN)).split(''); for (const i of L) S[i % GN] = v; const z = S.join(''); if (/[1-9]/.test(z)) A.acab[n] = z; else delete A.acab[n]; A.rev++; }
  const proxima = A => { A.prox = Math.min(NUNCA, ...A.objs.filter(m => m.listo > 0 && !m.hecho).map(m => m.listo), ...A.obras.map(q => q.listo), ...(A.compras || []).map(q => q.listo)); };
  function colocar(A, t, tipo, x, y, r, n, tam) { const c = comprobar(A, tipo, x, y, r, undefined, n, tam); if (!c.ok) return c; const m = { id: A.nid++, tipo, x: c.x, y: c.y, de: t, listo: c.dias ? t + c.dias * DIA : 0 }; if (c.r) m.r = 1; if (c.tl) [m.tw, m.th] = c.tl; if (n) m.n = n; A.objs.push(m); A.rev++; proxima(A); return Object.assign(c, { id: m.id }); }
  function zona(A, t, modo, ...q) { const c = comprobarZona(A, modo, ...q); if (!c.ok) return c; if (modo === 'edificio' || modo === 'satelite') { const D0 = der(A), emb = modo === 'satelite' || !c.n && c.celdas.some(i => { const [x, y] = xy(i); return VEC.some(([a, b]) => hay(x + a, y + b) && D0.edif[ix(x + a, y + b)]); }) && !c.celdas.some(i => { const [x, y] = xy(i); return VEC.some(([a, b]) => hay(x + a, y + b) && D0.suelo[ix(x + a, y + b)] && !D0.edif[ix(x + a, y + b)]); }); A.obras.push(Object.assign({ celdas: c.celdas, listo: t + c.dias * DIA }, emb ? { z: 2 } : {})); proxima(A); A.rev++; } else if (modo === 'duty' || modo === 'noduty') { const q = new Set(c.celdas); A.duty = modo === 'duty' ? (A.duty || []).concat(c.celdas) : (A.duty || []).filter(i => !q.has(i)); A.rev++; } else if (modo === 'intl' || modo === 'nointl') { const q = new Set(c.celdas); A.intl = modo === 'intl' ? (A.intl || []).concat(c.celdas) : (A.intl || []).filter(i => !q.has(i)); if (!A.intl.length) delete A.intl; A.rev++; } else if (modo.startsWith('acab')) acabar(A, c.celdas, modo[4], c.n); else poner(A, c.celdas, modo === 'derribo' ? '0' : modo === 'embarque' ? '2' : '1'); return c; }
  // Comprar una parcela: tarda en estar lista para construir
  const costeTierra = (A, k) => Math.round(TIERRAS[k].coste[D.BASE.tierra || D.BASE.id] * (mej(A).tierra || 1) * (D.BASE.caro || 1));
  // Hay aeropuertos sin terreno alrededor
  const seVende = k => !D.BASE.parcelas || D.BASE.parcelas.includes(k);
  function comprobarTierra(A, k) { const T = Object.prototype.hasOwnProperty.call(TIERRAS, k) && TIERRAS[k]; if (!T) return mal('Esa parcela no existe.'); if (A.tierra[k]) return mal('Ya es tuya.'); if (!seVende(k)) return mal('Ese terreno no está en venta.'); if (A.compras.some(q => q.k === k)) return mal('Ya la estás preparando.'); if (T.lab && !mej(A)[T.lab]) return mal('Antes tienes que investigarlo.'); const f = (T.req || []).find(q => !A.tierra[q]); if (f) return mal(`Antes necesitas: ${TIERRAS[f].nombre.toLowerCase()}.`); return { ok: true, coste: costeTierra(A, k), dias: T.dias }; }
  function comprarTierra(A, t, k) { const c = comprobarTierra(A, k); if (!c.ok) return c; A.compras.push({ k, listo: t + c.dias * DIA }); proxima(A); return c; }
  function moverObj(A, id, x, y, r, n) { const m = der(A).ids.get(id); if (!m) return mal('Ya no está.'); if (m.tipo === 'acceso' && hay(x, y) && der(A).edif[ix(x, y)] !== der(A).edif[ix(m.x, m.y)]) return mal('Cada acceso se queda en su edificio.'); const c = comprobar(A, m.tipo, x, y, r, id, n == null ? m.n || 0 : n, m.tw && [m.tw, m.th]); if (!c.ok) return c; m.x = c.x; m.y = c.y; if (c.n) m.n = c.n; else delete m.n; if (c.r) m.r = 1; else delete m.r; A.rev++; return c; }
  function terminarObras(A, t) { const L = []; for (const m of A.objs) if (m.listo && !m.hecho && m.listo <= t) { m.hecho = 1; L.push(m.tipo); } const f = A.obras.filter(q => q.listo <= t); if (f.length) { A.obras = A.obras.filter(q => q.listo > t); for (const q of f) poner(A, q.celdas, q.z === 2 ? '2' : '1'); L.push('edificio'); } for (const q of (A.compras || []).filter(q => q.listo <= t)) { A.tierra[q.k] = 1; A.compras = A.compras.filter(z => z !== q); L.push('tierra:' + q.k); } A.rev++; if (L.some(q => q.startsWith('tierra'))) arrimaEnlace(A); proxima(A); return L; }

  // ---------- Plantilla ----------
  const turno = t => { const m = t % DIA; return m < 240 ? -1 : m < 840 ? 0 : 1; };
  const nPersonal = (A, rol, t) => { const q = turno(t); return q < 0 ? A.noche ? A.personal[rol][1] : 0 : A.personal[rol][q]; };
  // El personal polivalente se reparte entre facturación y seguridad según la cola: A.rep = [facturación, seguridad, turno]
  const cuantos = (A, tipo, t) => { const c = tipo === 'control'; return A.flex && A.rep && A.rep[2] === turno(t) ? A.rep[c ? 1 : 0] : nPersonal(A, c ? 'seguridad' : 'facturacion', t); };
  const abiertos = (A, tipo, t) => { const d = der(A); let L = d.L(tipo).filter(m => !m.cerrado && !(m.roto > t)); if (tipo === 'control' && d.rapidas) { const r = m => d.fila.has(m.id) && d.fila.get(m.id).f.rapida ? 1 : 0; L = L.slice().sort((a, b) => r(a) - r(b)); } if (A.res && tipo === 'facturacion') return L.filter(m => !A.res[m.id]).slice(0, cuantos(A, tipo, t)).concat(L.filter(m => A.res[m.id])); return L.slice(0, cuantos(A, tipo, t)); };
  // Lo reservado a una aerolínea es solo para los suyos, y quien tiene sitio propio no usa el de todos. Si no queda otro, vale cualquiera
  const suyos = (A, L, aer, cede) => { if (!A.res) return L; const M = aer ? L.filter(m => A.res[m.id] === aer) : []; if (M.length) return M; const N = L.filter(m => !A.res[m.id]); return N.length || !cede ? N : L; };
  const vel = (A, d, m) => m.tipo === 'pasaporte' ? srvDe(m) : srvDe(m) * (m.tipo === 'control' ? mej(A).con : d.rapidez * (gancho.agil ? gancho.agil(A, m) : 1));
  function reparte(A, t) {
    const d = der(A), q = turno(t); if (q < 0) return; const F = d.L('facturacion').filter(m => !m.cerrado).length, C = d.L('control').filter(m => !m.cerrado).length, tot = A.personal.facturacion[q] + A.personal.seguridad[q]; let f = 0, c = 0;
    for (const p of A.gente) if (p.o && (p.e === 'col' || p.e === 'and') && p.d === 'S') { const m = d.ids.get(p.o); if (!m) continue; if (m.tipo === 'facturacion') f += vel(A, d, m); else if (m.tipo === 'control') c += vel(A, d, m); }
    if (!f && !c) { A.rep = [Math.min(F, A.personal.facturacion[q]), Math.min(C, A.personal.seguridad[q]), q]; return; } const min = tot > 1 && F && C ? 1 : 0; let a = cl(Math.round(tot * f / (f + c)), min, tot - min); a = Math.min(a, F); let b = Math.min(tot - a, C); a = Math.min(tot - b, F); A.rep = [a, b, q];
  }
  const sueldos = A => Object.values(A.personal).reduce((n, q) => n + q[0] + q[1], 0) * SUELDO * (A.salario || 1) + (A.flex ? costeFlex(A) : 0) + (gancho.sueldos ? gancho.sueldos(A) : 0);
  const costeFlex = A => ['facturacion', 'seguridad'].reduce((n, r) => n + A.personal[r][0] + A.personal[r][1], 0) * SUELDO * (A.salario || 1) * FILA.flex;
  // Durante una huelga todo va más despacio; con refuerzos, más rápido
  // Lo que cambian los sucesos de la terminal en este minuto
  const NADA = { ritmo: 1, h: 0, ventas: 1 }; function suceso(A, t) { const L = A.vt && A.vt.ef; if (!L || !L.length) return NADA; const r = { ritmo: 1, h: 0, ventas: 1 }; for (const e of L) if (t >= e.desde && t < e.hasta) { r.ritmo *= e.ritmo; r.h += e.h; r.ventas *= e.ventas; } return r; }
  const ritmo = (A, t) => (A.huelga && t >= A.huelga[0] && t < A.huelga[1] ? 1.8 : 1) * (A.apoyo > t ? .6 : 1) * suceso(A, t).ritmo, paro = (A, t) => A.huelga && t >= A.huelga[0] && t < A.huelga[1] ? 1.6 : 1;
  const equipos = (A, t) => Math.min(nPersonal(A, 'rampa', t), der(A).maxEquipos);

  // ---------- Pasajeros ----------
  // fut: aún no ha llegado · and: andando · col: en cola · srv: atendido · esp: esperando en la puerta · bor: yendo al avión · reune: reuniéndose tras el control · per: sin camino
  // Un ensayo de obras puede fijar la demanda por salida. El símbolo nunca se guarda.
  const ensayo = Symbol('trafico');
  function crearVuelo(s, az, v) {
    if(s[ensayo])az=s[ensayo]('llegadas/'+(v.key||v.pid)+'/'+v.dep);
    const A = s.apt, bolsa = v.pid && gancho.factor ? gancho.factor(s) : 1; v = Object.assign({ id: A.nid++, emb: 0, perd: 0 }, v); A.vuelos.push(v); { const Z = D.DESTINOS[v.dest]; if (Z) { const q = A.nq || (A.nq = [0, 0]); q[0] += v.pax * Z.neg; q[1] += v.pax; } } A.hoyP = (A.hoyP || 0) + v.pax;
    for (let i = 0; i < v.pax; i++) { const antes = 42 + 68 * (az() + az()) / 2, t1 = Math.max(s.t + az() * 12, v.dep - antes); A.gente.push({ id: A.nid++, v: v.id, d: 'S', e: 'fut', t1, h: 68, b: az() < .58 * bolsa ? 1 : 0, f: 0, x: 0, y: 0 }); }
    PX.repartir(A.gente,A.gente.length-v.pax,v.pax,(v.pid||v.id)+Math.floor(v.dep/DIA),true,D.DESTINOS[v.dest]?.neg);
    return v;
  }
  function anularVuelo(s, v) { eq('anula')(s, v); for (const p of s.apt.gente) if (p.v === v.id && p.c) pierde(s, p); s.apt.gente = s.apt.gente.filter(p => p.v !== v.id); s.apt.vuelos = s.apt.vuelos.filter(q => q !== v); }
  // cx: viajeros en conexión, [{ v: vuelo que toman después, n, h: enlazan entre dos vuelos de la alianza que tiene aquí su base }]. En la terminal llevan c: 1, o 2 si son de esos
  const pierde = (s, p) => { if (p.c === 2) eq('hub')(s, 0, 1); else s.semana.perdCon++; };
  function llegan(s, az, n, puesto, cx, origen) { const A = s.apt, i0 = A.gente.length; llegan0(s, az, n, puesto, cx, origen); if (A.gente.length > i0) eq('llegan')(s, A.gente.slice(i0), puesto); }
  function llegan0(s, az, n, puesto, cx = [], origen='') { const A = s.apt, d = der(A), P = d.puestos.find(q => q.id === puesto), nx = cx.reduce((k, x) => k + x.n, 0); s.semana.est.lle += n; A.hoyP = (A.hoyP || 0) + n; s.semana.est.cx += nx; if (!P || P.puerta == null) { fuera(s, { h: 30 }, n + nx); if (nx) { for (const x of cx) { if (x.h) eq('hub')(s, 0, x.n); else s.semana.perdCon += x.n; const v = A.vuelos.find(q => q.id === x.v); if (v) v.pax -= x.n; } } return; } const bus = P.viaje, anda = bus && d.cocheras ? 0 : P.dist / PASO; for (let i = 0; i < n; i++) A.gente.push({ id: A.nid++, v: 0, d: 'L', e: 'baj', t0: s.t + bus + i * .1, t1: s.t + bus + i * .1 + 1 + anda, h: bus ? (d.cocheras ? 68 : 62) + (P.asfalto >= .9 ? 2 : 0) : P.modo === 'pasarela' ? 76 : 70, b: az() < .5 ? 1 : 0, f: 10, origen, o: P.puerta, u: puesto, x: 0, y: 0 });
    PX.repartir(A.gente,A.gente.length-n,n,A.nid,false);
    let i = n; for (const x of cx) for (let j = 0, va = x.h && A.vuelos.find(z => z.id === x.v), prisa = va && va.dep - s.t < 50; j < x.n; j++, i++) { const q = []; if (!prisa) { if (az() < .4) q.push('aseos'); for (const k of ['restaurante', 'cafeteria', 'tienda', 'maquina']) if (az() < TIPOS[k].gana && d.L(k).length) q.push(k); } A.gente.push({ id: A.nid++, c: x.h ? 2 : 1, v: x.v, d: 'S', e: 'baj', t0: s.t + bus + i * .1, t1: s.t + bus + i * .1 + 1 + anda, h: bus && !d.cocheras ? 60 : 68, b: 0, f: 2, q, o: P.puerta, u: puesto, x: 0, y: 0 }); } }
  // Quien suele necesitar ayuda para moverse por la terminal
  const conAyuda = p => { const k = PX.tipo(p); return k === 'silla' || k === 'mayor'; };
  const fuera = (s, p, n = 1) => { if (p.id && conAyuda(p)) { const a = s.semana.ayu = s.semana.ayu || [0, 0]; a[0]++; a[1] += cl(p.h, 0, 100); } s.semana.satS += cl(p.h, 0, 100) * n; s.semana.satN += n; };
  // ---------- Ingresos fijos: oficinas, mirador, publicidad, hotel y carga ----------
  const CARGA = [0, 45, 110, 420];
  function despega(s, modelo) { const A = s.apt; A.hoyV = (A.hoyV || 0) + 1; A.hoyC = (A.hoyC || 0) + CARGA[TAM(modelo)]; }
  // Lo que ingresa en un día el objeto número i de su tipo, con un día medio q = { pax, vue, car }
  function renta(A, k, q, i = 0) { return k === 'oficina' ? i <= A.contratos.length ? 330 : 0 : k === 'mirador' ? 3 * (40 + 10 * q.vue) : k === 'cartel' ? Math.min(90, q.pax * .12) * (mej(A).cartel || 1) : k === 'hotel' ? 45 * 38 * cl(.2 + q.pax / 1500 - .25 * i, .1, .9) : k === 'carga' ? q.car : k === 'taxis' ? Math.min(150, q.pax * .08) : k === 'expres' ? Math.min(330, q.pax * .2) : 0; }
  const RENTAS = Object.keys(TIPOS).filter(k => TIPOS[k].renta);
  function rentas(s) {
    const A = s.apt, d = der(A), w = s.semana, q = { pax: A.hoyP || 0, vue: A.hoyV || 0, car: A.hoyC || 0 }, m0 = A.med; A.med = m0 ? { pax: m0.pax * .8 + q.pax * .2, vue: m0.vue * .8 + q.vue * .2, car: m0.car * .8 + q.car * .2 } : q; A.hoyP = A.hoyV = A.hoyC = 0;
    for (const k of RENTAS) (A.res && k === 'oficina' ? d.L(k).filter(m => !A.res[m.id]) : d.L(k)).forEach((m, i) => { if (k === 'cartel' && i < (A.insti || 0)) return; const g = renta(A, k, q, i); w.com += g; w.tiendas[k] = (w.tiendas[k] || 0) + g; m.venta = (m.venta || 0) + g; });
    for (const m of A.objs) { const g = canon(m) / 7; if (g) { w.com += g; w.tiendas[m.tipo] = (w.tiendas[m.tipo] || 0) + g; m.venta = (m.venta || 0) + g; } }
    if (A.nq) A.nq = [A.nq[0] * .8, A.nq[1] * .8];
  }
  const situa = (p, f) => { p.x = f[0]; p.y = f[1]; if (f[2]) p.n = f[2]; else if (p.n) delete p.n; };
  function tick(s, az) {
    const A = s.apt, t = s.t, w = s.semana; if (t >= A.prox) (s._obras = terminarObras(A, t)); if (t % DIA === 180) A.coches = 0; if (t % DIA === 1380 && !(A.ref && !A.ref.ab)) rentas(s);
    const d = der(A), G = A.gente, limp = nPersonal(A, 'limpieza', t) + d.robots; let dentro = 0;
    if (!G.length) { if (limp) A.limpio = Math.min(100, A.limpio + .35 * limp); return; }
    const n = new Map(), colas = new Map(), esp = new Map(), suma = (k, v = 1) => n.set(k, (n.get(k) || 0) + v);
    for (const p of G) { if (p.e === 'fut') continue; dentro++; if (p.o && p.e !== 'bor') suma(p.o); if (p.e === 'col') { const q = colas.get(p.o); q ? q.push(p) : colas.set(p.o, [p]); } else if (p.e === 'esp') { const q = esp.get(p.v); q ? q.push(p) : esp.set(p.v, [p]); } }
    const hr = Math.floor(t % DIA / 60); w.est.den[hr] = Math.max(w.est.den[hr], dentro);
    A.limpio = cl(A.limpio - dentro * .004 * d.sucio + limp * .35, 0, 100);
    if (A.flex && (t % 10 === 0 || !A.rep || A.rep[2] !== turno(t))) reparte(A, t);
    const abF = abiertos(A, 'facturacion', t).concat(d.L('quiosco')), abC = abiertos(A, 'control', t), abP = d.L('pasaporte').filter(m => !(m.roto > t)), vuelos = new Map(A.vuelos.map(v => [v.id, v]));
    const accesible=p=>PX.tipo(p)==='silla'||PX.tipo(p)==='mayor'&&d.L('ascensor').length>0;
    // Quien es mayor prefiere el ascensor, pero si no lleva hasta allí usa la escalera
    const puede=(p,id,modo)=>accesible(p)&&(PX.tipo(p)==='silla'||campo(A,id,modo,true)[ix(p.x,p.y,p.n)]>=0);
    const grupos=new Map();
    for(const p of G)if(p.gr){
      if(!grupos.has(p.gr))grupos.set(p.gr,[]);
      grupos.get(p.gr).push(p);
    }
    const ir = (p, m, modo) => {
      p.asc=accesible(p)&&campo(A,m.id,modo,true)[ix(p.x,p.y,p.n)]>=0;
      if(!p.ayuda&&A.asistencia&&PX.tipo(p)==='silla'){
        p.ayuda=1;p.h+=9;w.asistidos=(w.asistidos||0)+1;
      }
      const c = andando(campo(A, m.id, modo,p.asc), ix(p.x, p.y, p.n)); p.e = 'and'; if (p.pa) delete p.pa; p.o = m.id; p.m = modo; p.t0 = t; p.t1 = t + c / (d.andar*PX.marcha(p,vuelos.get(p.v),t,p.ayuda));
      // El tiempo de orientación solo afecta a trayectos largos.
      if(c>=14&&!p.orientado&&p.id%4===0){
        p.orientado=1;
        if(!d.L('panel').length&&!d.L('info').length&&!d.L('senal').length){p.t1+=1;p.h-=2}
        else p.h+=2;
      }
      if(c>=8&&!p.sen&&conAyuda(p)&&d.L('senal').length){p.sen=1;p.h+=AYUDA.senal*Math.min(6,d.L('senal').length)}
      PX.marca(p,m.tipo,t); suma(m.id); if (d.sats.length) viaja(p, m); if (d.duty.size && modo >= 2 && p.d === 'S') cruzaDuty(p, m, modo); };
    // Ir de un edificio a otro: se espera sitio en la conexión y gusta más o menos según cuál sea
    function viaja(p, m) { const a = d.edif[ix(p.x, p.y)], b = d.edif[ix(m.x, m.y)]; if (a === b) return; for (const k of [a, b]) { const c = k && d.sats[k - 1].con; if (!c) continue; const E = ENLACES[c.tipo], o = c.m; o.lt = Math.max(o.lt || 0, t) + 1 / c.cap; const w1 = o.lt - t; p.t1 += w1; p.h += E.h - Math.min(6, Math.max(0, w1 - 3)) - (c.tipo === 'pasillo' ? Math.min(4, Math.max(0, c.min - 3)) : 0); w.viaS = (w.viaS || 0) + 1; w.viaE = (w.viaE || 0) + w1; } }
    const lejos = v => { const g = v && d.ids.get(v.puerta), k = g && d.edif[ix(g.x, g.y)], c = k && d.sats[k - 1].con; return c ? Math.ceil(c.min + Math.max(0, (c.m.lt || 0) - t)) : 0; };
    // Zona duty free: quien la cruza de camino va más despacio, y parte compra. Cuanto más trecho, más ventas, hasta un tope
    function cruzaDuty(p, m, modo) {
      const k = pisaDuty(d, camino(A, m.id, modo, p.x, p.y, p.n,p.asc)); if (!k) return; p.t1 += k * .05; if (p.du || k < 3) return; p.du = 1; w.duty = (w.duty || 0) + 1; if (k > 14) p.h -= Math.min(4, (k - 14) * .3);
      const v = A.vuelos.find(q => q.id === p.v), para = z => { p.pa = z; p.t1 += z; }; if (!v || v.dep - t < 25 + lejos(v)) return; const u = az(), gana = Math.min(DUTY.gana, k * .04); if (u > gana) { if (u < gana + .25) para(1.5 + az() * 1.5); return; } para(3 + az() * 2); p.bo = 1; const g = DUTY.gasto * (.6 + az() * .8) * (modo === 3 ? INTL.gasto : 1); if (modo === 3) w.gInt = (w.gInt || 0) + g; PX.gasto(p,g);w.com += g; w.tiendas.duty = (w.tiendas.duty || 0) + g; p.h += 1; if (p.q) p.q = p.q.filter(x => x !== 'tienda' && x !== 'libre');
    }
    // Con locales ajustados, entra más o menos gente según el estilo, los precios y el tamaño
    const ganas = {}, gana = k => { if (ganas[k] != null) return ganas[k]; const L = d.L(k); if (!L.some(m => m.loc || m.tw)) return ganas[k] = TIPOS[k].gana; const O = L.filter(m => abiertoA(m, t)); return ganas[k] = O.length ? Math.min(.9, TIPOS[k].gana * O.reduce((q, m) => q + localDe(m, negocios(A)).gana, 0) / O.length) : 0; };
    const sv = m => vel(A, d, m), abre = d.filas.length ? new Set(abF.concat(abC, abP).map(m => m.id)) : null;
    // Minutos de cola que hay por delante de un mostrador; en una fila compartida cuentan todos los que atienden
    const carga = m => { const f = d.fila.get(m.id); if (f) { let g = 0, r = 0; for (const x of f.serv) { g += n.get(x.id) || 0; if (abre.has(x.id)) r += 1 / sv(x); } if (r) return g / r; } return (n.get(m.id) || 0) * sv(m); };
    const deRapida = m => d.fila.has(m.id) && !!d.fila.get(m.id).f.rapida;
    const elegir = (p, L, modo, srv) => { let b = null, z = 1e9; for (const m of L) { const c = andando(campo(A, m.id, modo,puede(p,m.id,modo)), ix(p.x, p.y, p.n)); if (c < 0) continue; const k = c / d.andar + (srv == null ? carga(m) : (n.get(m.id) || 0) * srv); if (k < z) { z = k; b = m; } } return b; };
    // Cabinas de su edificio o del de su puerta: nadie cambia de edificio solo por el pasaporte
    const cabinas = (p, g) => { const E = [d.edif[ix(p.x, p.y)]].concat(g ? d.edif[ix(g.x, g.y)] : []); return d.sats.length ? abP.filter(m => E.includes(d.edif[ix(m.x, m.y)])) : abP; };
    // Embarque separado: 3 es la parte internacional y 2 la común. Solo se cambia de una a otra por una cabina del cristal
    const I = d.intl.size, zi = p => I && d.intl.has(ix(p.x, p.y, p.n)) ? 3 : 2, cruce = I ? new Set(cruces(A).map(m => m.id)) : null, hayInt = I && d.L('puerta').some(g => frente(A, g.id, 3));
    const cab = (p, g, cr) => !I ? cabinas(p, g) : cr ? abP.filter(m => cruce.has(m.id)) : cabinas(p, g).filter(m => !cruce.has(m.id));
    const pasa2 = (p, m) => { const f = I && cruce.has(m.id) && frente(A, m.id, p.m === 3 ? 2 : 3); if (f) situa(p, f); return f && p.m !== 3; };
    const pierde = p => {
      // Si una obra cambió la zona donde estaba, vuelve al paso que le toca: el control o la puerta
      if (p.d === 'S' && !p.rv) { const z = d.suelo[ix(p.x, p.y, p.n)]; if (z === 2 && p.f < 2 || z === 1 && p.f >= 2 && d.L('control').length) { p.rv = 1; p.f = z === 2 ? 2 : 1; return sigue(p); } }
      p.z = (p.z || 0) + 1; if (p.d === 'L' && p.z > 8) { fuera(s, { h: 5 }); p.e = 'x'; return; } p.e = 'per'; p.o = 0; p.t0 = t; p.t1 = t + 4; p.h -= d.L('info').length ? 1 : 2; };
    // Una puerta automática ancha ahorra hasta un minuto a quien la cruza
    const cruza = (p, m) => { if (m.auto && p.e === 'and') { p.t1 = Math.max(t + (p.t1 - t) / 2, p.t1 - 1); p.h += 2; } };
    function sigue(p) {
      let m; const i0 = ix(p.x, p.y, p.n); if (!d.suelo[i0] || d.ocu[i0] && !d.pisa.has(i0)) { let z = 1e9, q = null; for (let y = Math.max(Y0, p.y - 6); y <= Math.min(Y1 - 1, p.y + 6); y++) for (let x = Math.max(X0, p.x - 6); x <= Math.min(X1 - 1, p.x + 6); x++) { const j = ix(x, y, p.n), k = Math.hypot(x - p.x, y - p.y); if (d.suelo[j] && !d.ocu[j] && k < z) { z = k; q = [x, y]; } } if (q) [p.x, p.y] = q; }
      // Quien aterriza desde el otro lado de una frontera pasa antes por pasaportes
      if (p.d === 'L' && !p.pp && abP.length) { p.pp = 1; const z = zi(p), fr = D.frontera(p.origen); if (d.suelo[ix(p.x, p.y, p.n)] === 2 && (fr || z === 3)) { m = elegir(p, cab(p, 0, z === 3), z); if (m) return ir(p, m, z); if (I) w.sinPas = (w.sinPas || 0) + 1; } }
      // Quien llega deja la zona de embarque por el paso de salida, si lo hay
      if (p.d === 'L' && !p.ps && d.L('paso').length) { p.ps = 1; if (d.suelo[ix(p.x, p.y, p.n)] === 2) { m = elegir(p, d.L('paso'), zi(p), .05); if (m) return ir(p, m, zi(p)); } }
      if (p.d === 'L') { if (p.f === 10 && p.b) { const suya = gancho.cinta && gancho.cinta(s, p); m = suya && elegir(p, d.L('cinta').filter(q => q.id === suya), 0, 0) || elegir(p, d.L('cinta').filter(q => !(q.roto > t)), 0, .02) || elegir(p, d.L('cinta'), 0, .02); p.f = 11; if (m) return ir(p, m, 0); p.h -= 25; } p.f = 11; if (p.pm === 1) { p.pm = 2; m = elegir(p, d.L('perdidas'), 0); if (m) { p.h += 14; return ir(p, m, 0); } } if (!p.vis) { p.vis = 1; if (az() < .12) { const T = Object.keys(TIPOS).filter(k => TIPOS[k].gasto && k !== 'plastifica' && d.L(k).some(q => d.suelo[ix(q.x, q.y, q.n)] === 1)); m = T.length && elegir(p, d.L(T[Math.floor(az() * T.length)]).filter(q => d.suelo[ix(q.x, q.y, q.n)] === 1), 0, 0); if (m) return ir(p, m, 0); } } if (!p.vis2 && d.L('alquiler').length) { p.vis2 = 1; if (az() < .07) { m = elegir(p, d.L('alquiler'), 0); if (m) return ir(p, m, 0); } } const otra = d.L('estacion').length && p.id % 10 < 3 ? d.L('estacion') : d.L('garaje').length && p.id % 10 > 7 ? d.L('garaje').filter(q => d.suelo[ix(q.x, q.y, q.n)]) : null; m = otra && elegir(p, otra, 0, 0) || elegir(p, d.L('salida'), 0, 0) || elegir(p, d.L('entrada'), 0, 0); if (!m) return pierde(p); ir(p, m, 0); if (m.tipo === 'salida') p.h += 2; return cruza(p, m); }
      // Al llegar, recoge a su acompañante en el punto de asistencia si va con tiempo
      if (p.f <= 1 && !p.as && conAyuda(p) && d.L('asiste').length) { p.as = 1; const v = vuelos.get(p.v); if (!p.ayuda && v && v.dep - t > 45) { m = elegir(p, d.L('asiste').filter(q => (n.get(q.id) || 0) < cabeDe(q)), 1, 0); if (m) return ir(p, m, 1); } }
      if (p.f === 0) { if (!p.b) p.f = 1; else { if (!p.pl && d.L('plastifica').length) { p.pl = 1; if (p.id * 7919 % 100 < 100 * TIPOS.plastifica.gana) { m = elegir(p, d.L('plastifica').filter(q => (n.get(q.id) || 0) < cabeDe(q)), 1, 0); if (m) return ir(p, m, 1); } } m = elegir(p, suyos(A, abF.length ? abF : d.L('facturacion'), (vuelos.get(p.v) || {}).aer, 1), 1); return m ? ir(p, m, 1) : pierde(p); } }
      if (p.f === 1) { let LC = abC.length ? abC : d.L('control'); if (d.rapidas) { const R = LC.filter(deRapida), N = LC.filter(q => !deRapida(q)); if (R.length && N.length) { if (p.pr == null) p.pr = az() < Math.min(.3, .05 + .025 * Math.min(...N.map(carga))) ? 1 : 0; LC = p.pr ? R : N; } } m = elegir(p, LC, 1); return m ? ir(p, m, 1) : pierde(p); }
      const v = vuelos.get(p.v); if (!v) { p.e = 'x'; return; }
      if(p.gr&&!p.juntos&&p.f===2&&v.dep-t>24&&!v.abierto){
        // El grupo se reúne tras el control, con un límite para no perder la salida.
        p.reunion??=t+3;
        if(t<p.reunion&&grupos.get(p.gr)?.some(x=>x.f<2&&x.e!=='x')){
          p.e='reune';p.t0=t;p.t1=t+1;return;
        }
        p.juntos=1;p.reunion=0;
      }
      while (p.q && p.q.length) { const tipo = p.q.shift(), T = TIPOS[tipo]; if (v.dep - t < T.srv + 22 + lejos(v)) continue; m = elegir(p, d.L(tipo).filter(q => (n.get(q.id) || 0) < cabeDe(q) && abiertoA(q, t)), zi(p), 0); if (m) return ir(p, m, zi(p)); if (tipo === 'aseos') p.h -= 10; }
      if (I) {
        const g0 = d.ids.get(v.puerta), z = zi(p), q = g0 ? frente(A, g0.id, 3) ? 3 : 2 : hayInt && D.frontera(v.dest) ? 3 : 2;
        // Con dos zonas sueltas, hay que salir de una y entrar por la cabina de la otra
        const llega = m => { const f = frente(A, m.id, 3); return !!f && campo(A, g0.id, 3, puede(p, g0.id, 3))[ix(f[0], f[1], f[2] || 0)] >= 0; }, suelta = g0 && q === 3 && z === 3 && campo(A, g0.id, 3, puede(p, g0.id, 3))[ix(p.x, p.y, p.n)] < 0;
        if (q !== z || suelta) { m = elegir(p, cab(p, 0, 1).filter(m => !g0 || q !== 3 || z === 3 || llega(m)), z); if (m) { p.pp = 1; return ir(p, m, z); } if (g0 && campo(A, g0.id, 0)[ix(p.x, p.y, p.n)] >= 0) { p.f = 3; p.h -= 6; w.sinPas = (w.sinPas || 0) + 1; return ir(p, g0, 0); } }
        else if (!p.pp && z === 2 && D.frontera(v.dest)) { p.pp = 1; m = v.dep - t > PASAP.sale + lejos(v) && elegir(p, cab(p, g0), 2); if (m) return ir(p, m, 2); w.sinPas = (w.sinPas || 0) + 1; }
      } else if (!p.pp && abP.length) { p.pp = 1; if (v.dep - t > PASAP.sale + lejos(v) && D.frontera(v.dest)) { m = elegir(p, cabinas(p, d.ids.get(v.puerta)), 2); if (m) return ir(p, m, 2); } }
      p.f = 3; const Zp = zi(p), g = d.ids.get(v.puerta) || elegir(p, d.L('puerta'), Zp, 0); if (!g || campo(A, g.id, Zp,puede(p,g.id,Zp))[ix(p.x, p.y, p.n)] < 0) return pierde(p); ir(p, g, Zp);
    }
    let borra = false, puestos = 0;
    for (const p of G) {
      if (p.e === 'x') { borra = true; continue; } if (p.e === 'col' || p.e === 'esp') continue; if (t < p.t1) continue;
      if (p.e === 'fut') { const L = d.L('entrada').filter(m => frente(A, m.id, 1)); if (!L.length) { p.t1 = t + 5; p.h -= 3; continue; } const m = L[(p.gr||p.id) % L.length], f0 = frente(A, m.id, 1); let f = f0; const E = d.L('estacion')[0]; let tren = 0; if (E && az() < .3 && !p.gr && frente(A, E.id, 1)) { tren = 1; f = frente(A, E.id, 1); p.h += 5; w.com += TREN; w.tiendas.estacion = (w.tiendas.estacion || 0) + TREN; E.venta = (E.venta || 0) + TREN; } if (d.parada) p.h += 3; p.h += d.bonito + suceso(A, t).h; eq('entraC')(s, p); if (A.limpio < 70) p.h -= (70 - A.limpio) / 4; if (!tren && az() < .22 && (!p.gr||!p.i)) { if (A.coches < d.plazasCoche) { const G2 = d.L('garaje'), g = G2.length && (A.coches % d.plazasCoche < d.plazasBajo) && G2[p.id % G2.length], fg = g && frente(A, g.id, 1); A.coches++; w.coches += fg ? COCHE_G : COCHE; if (fg) f = fg; } else p.h -= 4; } PX.marca(p,tren?'estacion':f===f0?'entrada':'garaje',t);
        if(tren)PX.gasto(p,TREN);
        if(f===f0)p.acceso=m.id;
        situa(p, f); sigue(p); if (f === f0) { cruza(p, m); if (d.L('salida').length) p.h += 1; } }
      else if (p.e === 'baj') { const f = I && frente(A, p.o, 3) || frente(A, p.o, 2); if (!f) { fuera(s, p); if (p.c) pierde(s, p); p.e = 'x'; borra = true; continue; } PX.marca(p,'puerta',t);situa(p, f); sigue(p); }
      else if (p.e === 'per'||p.e==='reune') sigue(p);
      else if (p.e === 'and') {
        const m = d.ids.get(p.o); if (!m) { sigue(p); continue; } if (campo(A, m.id, p.m,p.asc)[ix(p.x, p.y, p.n)] < 0) { sigue(p); continue; } situa(p, camino(A, m.id, p.m, p.x, p.y, p.n,p.asc).pop());
        if (m.tipo === 'facturacion' || m.tipo === 'quiosco' || m.tipo === 'control' || m.tipo === 'pasaporte') { p.e = 'col'; p.t0 = t; const f = p.m !== 3 && d.fila.get(m.id); if (f) { let g = 0; for (const x of f.serv) g += (colas.get(x.id) || []).length; p.tl = t + Math.max(0, f.celdas.length - g / FILA.porCasilla) / FILA.ritmo; } }
        else if (m.tipo === 'puerta') { p.e = 'esp'; p.t0 = t; if (d.duty.size) w.dutyN = (w.dutyN || 0) + 1; if (puestos++ + [...esp.values()].reduce((q, z) => q + z.length, 0) < d.asientos) {p.asiento=1;p.h += 4;} else {p.asiento=0;p.h -= 6;} eq('esperaC')(s, p, m.id); }
        else if (m.tipo === 'entrada' || m.tipo === 'salida' || m.tipo === 'estacion' || m.tipo === 'garaje') { fuera(s, p); p.e = 'x'; borra = true; }
        else if (m.tipo === 'paso') { p.e = 'srv'; p.t0 = t; m.lt = Math.max(m.lt || 0, t) + 1 / PASOS[m.auto ? 1 : 0]; p.t1 = m.lt; p.h += 3 - Math.min(8, Math.max(0, m.lt - t - 2)); }
        else { p.e = 'srv'; p.t0 = t; p.t1 = t + srvDe(m) * (.7 + az() * .6); if (m.roto > t) { p.t1 += 9; p.h -= 7; } }
      }
      else if (p.e === 'srv') {
        const m = d.ids.get(p.o), T = m && TIPOS[m.tipo]; if (!m) { sigue(p); continue; }
        if(m.tipo==='cinta'){if(eq('espera')(s,p)){p.t1=t+1;continue}if(!p.pm)p.recogida=1;eq('recogeC')(s,p)}
        if (T.gasto && !(A.res && A.res[m.id] && A.res[m.id] === (vuelos.get(p.v) || {}).aer)) { const Z = m.loc || m.tw ? localDe(m) : null, g = (PX.tipo(p)==='mochila'?.75:PX.tipo(p)==='turista'?1.13:1)*T.gasto * (.6 + az() * .8) * (mod(m) && mod(m).gasto || 1) * suceso(A, t).ventas * (Z ? Z.gasto * Z.parte : 1) * (p.m === 3 ? INTL.gasto : 1) * (gancho.compraC ? gancho.compraC(s, p) : 1); if (p.m === 3) w.gInt = (w.gInt || 0) + g; if (Z) p.h += Z.h; PX.gasto(p,Z&&Z.parte?g/Z.parte:g);if(['libre','tienda','prensa','farmacia'].includes(m.tipo))p.compra=1; m.cli = (m.cli || 0) + 1; w.com += g; w.tiendas[m.tipo] = (w.tiendas[m.tipo] || 0) + g; m.venta = (m.venta || 0) + g; p.h += 4; } if (m.tipo === 'aseos') p.h += 3; if (m.tipo === 'sala' || m.tipo === 'capsulas') p.h += 10; if (m.mod && mod(m).h) p.h += mod(m).h; if (m.tipo === 'infantil') p.h += 14; if (m.tipo === 'asiste') { p.ayuda = 1; p.h += AYUDA.asiste; w.asiste = (w.asiste || 0) + 1; } if (m.tipo === 'aseoada') p.h += AYUDA.aseoada; if (m.tipo === 'calma') p.h += AYUDA.calma; if (m.tipo === 'facturacion' || m.tipo === 'quiosco') { p.f = 1; if (p.b) eq('factura')(s, p, m); }
        if (m.tipo === 'paso') { const f = frente(A, m.id, 1); if (f) situa(p, f); }
        if (m.tipo === 'pasaporte' && I) {
          const va = vuelos.get(p.v); p.pp = 1; if (pasa2(p, m) && p.d === 'S' && !p.q2) { p.q2 = 1; w.nInt = (w.nInt || 0) + 1; p.q = []; if (az() < .5) for (const k of ['libre', 'tienda', 'cafeteria', 'restaurante', 'maquina']) if (p.q.length < 2 && d.L(k).some(q => frente(A, q.id, 3)) && az() < .45) p.q.push(k); }
          if (!p.c && !D.frontera(p.d === 'L' ? p.origen : va ? va.dest : '')) { sigue(p); continue; }
        }
        if (m.tipo === 'pasaporte') { w.com += PASAP.tasa; w.tiendas.pasaporte = (w.tiendas.pasaporte || 0) + PASAP.tasa; m.cli = (m.cli || 0) + 1; m.venta = (m.venta || 0) + PASAP.tasa; p.h += PASAP.h; }
        if (m.tipo === 'control') { p.f = 2; const f = frente(A, m.id, 2); if (f) situa(p, f); p.q = []; if (d.L('libre').length && az() < gana('libre')) p.q.push('libre'); if (d.L('infantil').length && (PX.tipo(p)==='familia'||PX.tipo(p)==='escolar')) p.q.push('infantil'); if (d.L('sala').length && az() < gana('sala')) p.q.push('sala'); if (d.L('capsulas').length && az() < TIPOS.capsulas.gana) p.q.push('capsulas'); if (az() < .4) p.q.push('aseos'); for (const k of az() < .5 ? ['restaurante', 'cafeteria', 'tienda', 'maquina'] : ['tienda', 'cafeteria', 'restaurante', 'maquina']) if (az() < gana(k) && d.L(k).length) p.q.push(k); for (const k of ['prensa', 'farmacia', 'cambio']) if (d.L(k).length && az() < gana(k)) p.q.push(k); if (!d.L('cafeteria').length && !d.L('restaurante').length && !d.L('maquina').length) p.h -= 5; }
        if(m.tipo==='control'&&p.gr){
          const grupo=grupos.get(p.gr);
          const primero=grupo.find(z=>z.planesGrupo);
          if(primero)p.q=primero.planesGrupo.slice();
          else {p.q=p.q.slice(0,2);p.planesGrupo=p.q.slice()}
        }
        if (m.tipo === 'control') {
          if (d.L('aseoada').length && (conAyuda(p) || PX.tipo(p) === 'familia' && !p.i)) p.q = ['aseoada'].concat(p.q.filter(k => k !== 'aseos'));
          if (d.L('calma').length && !p.gr && (conAyuda(p) || p.id % 12 === 0)) p.q.unshift('calma');
        }
        sigue(p);
      }
      else if (p.e === 'bor') { fuera(s, p); p.e = 'x'; borra = true; }
    }
    // Colas de facturación y seguridad
    const pena = (p, k, e, aguante) => { if (k === 'pasaporte' && !w.colas[k]) w.colas[k] = [0, 0, 0]; const z = k === 'pasaporte' ? Math.min(PASAP.tope, Math.max(0, e - aguante) * .5) : Math.max(0, e - aguante) * 1.1; p.h -= z; w.colas[k][0]++; w.colas[k][1] += e; w.colas[k][2] = (w.colas[k][2] || 0) + z; if (k === 'control') { w.est.segN[hr]++; w.est.segT[hr] += e; } };
    // Con fila: una sola cola, y el primero va al mostrador que antes quede libre
    // Los controles rápidos van primero y, cuando se quedan sin nadie, ayudan a las demás filas de su planta
    const ayuda = [], orden = d.rapidas ? d.filas.slice().sort((a, b) => (b.f.rapida || 0) - (a.f.rapida || 0)) : d.filas;
    // En pasaportes, quien ya va justo sigue hacia su puerta. Y si todas las cabinas están cerradas, nadie se queda parado
    if (d.L('pasaporte').length) for (const [id, q] of colas) { const m = d.ids.get(id); if (!m || m.tipo !== 'pasaporte') continue; const F = q.filter(p => { const v = p.d === 'S' && vuelos.get(p.v); return !abP.length || v && v.dep - t < PASAP.deja + lejos(v); }); if (F.length) { F.forEach(p => { pasa2(p, m); sigue(p); }); colas.set(id, q.filter(p => p.e === 'col')); } }
    for (const f of orden) {
      if (f.f.tipo === 'puerta') continue;
      const k = f.f.tipo, L = f.serv.filter(m => abre.has(m.id)), q = []; if (f.f.rapida) ayuda.push(...L); else if (k === 'control') L.push(...ayuda.filter(m => (m.n || 0) === (f.f.n || 0) && separa(f.f, m) <= 25)); for (const m of f.serv) if (colas.has(m.id)) q.push(...colas.get(m.id)); if (q.length > (f.f.pico || 0)) f.f.pico = q.length; if (!q.length || !L.length) continue;
      const urge = new Set(); if (f.f.prio) for (const p of q) { const v = vuelos.get(p.v); if (v && v.dep - t < FILA.urge) urge.add(p); } q.sort((a, b) => urge.has(b) - urge.has(a) || a.t0 - b.t0 || a.id - b.id);
      for (let i = f.cabe; i < q.length; i++) q[i].fu = 1; for (const m of L) m.lt = Math.max(m.lt || 0, t);
      for (const p of q) { const m = (A.res && k === 'facturacion' ? suyos(A, L, (vuelos.get(p.v) || {}).aer, 1) : L).reduce((a, b) => b.lt < a.lt ? b : a); if (m.lt >= t + 1) { if (A.res) continue; break; } if (p.tl > t) continue; pena(p, k, Math.max(0, m.lt - Math.max(p.t0, p.tl || 0)), p.fu ? (FILA.suelta+FILA.paciencia)/2 : FILA.paciencia); delete p.fu; delete p.tl; if (f.f.rapida && p.pr) { PX.gasto(p,FILA.pase);w.com += FILA.pase; w.tiendas.rapida = (w.tiendas.rapida || 0) + FILA.pase; p.h += 4; } p.e = 'srv'; p.o = m.id; const z = frente(A, m.id, p.m === 3 ? 3 : zonaFila(k)); if (z) situa(p, z); p.t0 = t; m.lt += sv(m) * ritmo(A, t); p.t1 = m.lt; }
    }
    for (const [L, k] of [[abF, 'facturacion'], [abC, 'control'], [abP, 'pasaporte']]) for (const m of L) { const q = colas.get(m.id); if (!q || d.fila.has(m.id)) continue; q.sort((a, b) => a.t0 - b.t0 || a.id - b.id); m.lt = Math.max(m.lt || 0, t); for (const p of q) { if (m.lt >= t + 1) break; const e = Math.max(0, m.lt - p.t0); pena(p, k, e, FILA.suelta); p.e = 'srv'; p.t0 = t; m.lt += sv(m) * ritmo(A, t); p.t1 = m.lt; } }
    // Si se cierra un mostrador, su cola busca otro
    for (const [id, q] of colas) { const m = d.ids.get(id); if (!m) { q.forEach(sigue); continue; } if (d.fila.has(id) && d.fila.get(id).serv.some(x => abre.has(x.id))) continue; const L = m.tipo === 'pasaporte' ? abP : m.tipo === 'control' ? abC : abF; if (L.length && !L.includes(m)) q.forEach(p => { p.h -= 3; sigue(p); }); }
    // Embarque
    for (const [id, q] of esp) { const v = vuelos.get(id); if (v && v.puerta) for (const p of q) if (p.o !== v.puerta) { p.q = []; sigue(p); } }
    let carril = 2 * d.cocheras; // vuelos en autobús con sus propios vehículos: no comparten el ritmo de la puerta
    for (const v of A.vuelos) { if (!v.abierto) continue; const q = esp.get(v.id), P = d.puestos.find(z => z.id === v.puesto), g = P && d.ids.get(P.puerta); if (!q || !g) continue; const fg = d.fila.get(g.id), prio = fg && fg.f.prio; q.sort((a, b) => prio && pagaPrio(b) - pagaPrio(a) || a.t0 - b.t0 || a.id - b.id); if (fg && q.length > (fg.f.pico || 0)) fg.f.pico = q.length; const R = P.modo === 'bus' && carril-- > 0 ? v : g; R.lt = Math.max(R.lt || 0, t); const rit = (P.modo === 'pasarela' ? .09 : .12) * (mej(A).emb || 1) * (mod(g) ? mod(g).emb : 1) * (fg ? FILA.embarca : 1); for (const p of q) { if (p.e !== 'esp') continue;
      if(p.gr&&t<v.dep-12&&t-p.t0<4&&grupos.get(p.gr)?.some(a=>a.e!=='esp'&&a.e!=='bor'&&a.e!=='x'))continue;
      if (R.lt >= t + 1) break; R.lt += rit; if (fg) { p.h += 1; if (prio) { if (pagaPrio(p)) { PX.gasto(p, FILA.prio); w.com += FILA.prio; w.tiendas.prioritario = (w.tiendas.prioritario || 0) + FILA.prio; p.h += 3; } else p.h -= 1; } } p.e = 'bor'; eq('embarcaC')(s, p); PX.marca(p,'embarque',t); p.o = g.id; p.u = P.id; p.t0 = t; p.turno = R.lt-rit; p.t1 = t + 1 + (P.modo === 'bus' ? P.viaje : P.dist / PASO); if (P.modo === 'pasarela') p.h += 8; else if (P.modo === 'bus') p.h -= (d.cocheras ? 1 : 5) - (P.asfalto >= .9 ? 2 : 0); if (t > v.dep + 10) p.h -= Math.min(15, (t - v.dep) / 3); v.emb++; if (p.c) v.embC = (v.embC || 0) + 1; v.ult = Math.max(v.ult || 0, p.t1); } }
    if (borra) A.gente = G.filter(p => p.e !== 'x');
  }
  // Cierra el embarque: quien no ha llegado pierde el vuelo
  function cerrarVuelo(s, v) { const A = s.apt; let n = 0; eq('cierra')(s, v); A.gente = A.gente.filter(p => { if (p.v !== v.id || p.e === 'bor') return true; if (p.c) pierde(s, p); else n++; fuera(s, { h: 5 }); return false; }); v.perd = n; A.vuelos = A.vuelos.filter(q => q !== v); return n; }
  const completo = v => v.emb >= v.pax;

  // ---------- Plataforma ----------
  function libres(s) { const u = new Set(); for (const a of s.aviones) if (a.puesto) u.add(a.puesto); for (const x of s.apt.visitas) if (x.puesto) u.add(x.puesto); const bloqueo=s.misionBN&&!s.misionBN.fin&&s.t>=s.misionBN.inicio?s.misionBN.puesto:null;
    return der(s.apt).puestos.filter(p => p.id!==bloqueo&&!u.has(p.id)); }
  // Puestos ya anunciados para otra salida: en el panel y a los viajeros
  const anunciados = (s, yo) => new Set(s.apt.vuelos.filter(v => v.anun && v.id !== yo).map(v => v.puesto));
  const enSat = (d, p) => { const g = p.puerta != null && d.ids.get(p.puerta); return g ? d.edif[ix(g.x, g.y)] : 0; };
  // Con edificio satélite, los vuelos van donde haya menos puestos ocupados. usoSat 1 llena antes el satélite y -1 la terminal
  function gustoSat(s) { const d = der(s.apt); if (!d.sats.some(q => q.con)) return null; const lib = new Set(libres(s).map(p => p.id)), n = [0, 0], o = [0, 0]; for (const p of d.puestos) { const k = enSat(d, p) ? 1 : 0; n[k]++; if (!lib.has(p.id)) o[k]++; } const u = s.apt.usoSat || 0, si = n[1] && (u > 0 || !u && o[1] / n[1] <= o[0] / Math.max(1, n[0])); return p => !!enSat(d, p) === !!si ? 0 : 90; }
  // Puerta prevista para un vuelo cuyo avión aún no está: así la gente va ya hacia ella
  function anuncia(s, v, modelo) { if (v.puesto || !der(s.apt).sats.some(q => q.con)) return; const p = elegirPuesto(s, modelo, anunciados(s, v.id), v); if (p && p.puerta != null) { v.puesto = p.id; v.puerta = p.puerta; v.anun = 1; } }
  function elegirPuesto(s, modelo, evita, v) { const T = libres(s).filter(p => p.tam >= TAM(modelo)), prev = v && v.anun && T.find(p => p.id === v.puesto); if (prev) return prev; const L1 = evita ? T.filter(p => !evita.has(p.id)) : T, L = L1.length ? L1 : T, gu = gustoSat(s), dI = der(s.apt), fuera1 = dI.intl.size && v && v.dest ? D.frontera(v.dest) : null, res = s.apt.res, nota = p => (gu ? gu(p) : 0) + (fuera1 != null && p.puerta != null && !!frente(s.apt, p.puerta, 3) !== fuera1 ? 130 : 0) + (res && res[p.id] ? v && v.aer === res[p.id] ? -150 : 150 : 0) + (p.tam - TAM(modelo)) * 100 + (p.modo === 'nada' ? 300 : p.modo === 'bus' ? der(s.apt).cocheras ? 25 : 60 : p.modo === 'pasarela' ? -20 : 0) + p.dist; return L.sort((a, b) => nota(a) - nota(b) || a.id - b.id)[0] || null; }
  const trabajando = s => s.aviones.concat(s.apt.visitas).filter(a => a.serv && a.serv.t1 && a.serv.t1 > s.t).length;
  // ---------- Nieve ----------
  // Solo en los aeropuertos donde nieva. Cada día sale siempre igual: 0 si no nieva y hasta 1 si nieva mucho
  const nevadas = new Map();
  function nieva(t) {
    if (!D.BASE.nieve) return 0; const d = Math.floor(t / DIA); if (nevadas.has(d)) return nevadas.get(d); const m = new Date(Date.UTC(2027, 2, 1) + d * 864e5).getUTCMonth(), p = [.48, .45, .3, 0, 0, 0, 0, 0, 0, 0, .28, .42][m], a = Math.sin(d * 12.9898 + 4.1) * 43758.5453, b = Math.sin(d * 78.233 + 1.7) * 24634.6345, r = a - Math.floor(a), v = r < p ? .6 + .4 * (b - Math.floor(b)) : 0;
    if (nevadas.size > 800) nevadas.clear(); nevadas.set(d, v); return v;
  }
  // ---------- Viento ----------
  // Días de rachas, solo donde las hay: 0 si no sopla y hasta 1 si sopla mucho. Los aviones tienen que volver a intentarlo
  function sopla(t) { if (!D.BASE.viento) return 0; const d = Math.floor(t / DIA), m = new Date(Date.UTC(2027, 2, 1) + d * 864e5).getUTCMonth(), p = [.45, .42, .38, .3, .2, .14, .1, .1, .22, .34, .42, .45][m], a = Math.sin(d * 15.731 + 2.3) * 43758.5453, b = Math.sin(d * 61.17 + .9) * 24634.6345; return a - Math.floor(a) < p ? .65 + .35 * (b - Math.floor(b)) : 0; }
  const abriga = A => (der(A).L('radarv').length ? .15 : 1) * (der(A).ils ? .55 : 1), racha = s => sopla(s.t) * (der(s.apt).L('radarv').length ? .2 : 1);
  const limpia = A => der(A).L('quitanieves').length > 0, deshiela = A => der(A).L('deshielo').length > 0;
  // Lo que pesa la nieve en los retrasos, como un temporal
  const helada = s => { if (D.BASE.viento) return racha(s); const n = D.BASE.nieve ? nieva(s.t) : 0; return n ? n * (1 - (limpia(s.apt) ? .45 : 0) - (deshiela(s.apt) ? .4 : 0)) : 0; };
  const hielo = s => { const n = D.BASE.nieve ? nieva(s.t) : 0; return n ? Math.round((deshiela(s.apt) ? 4 : 30) * n) : 0; };
  // Servicio en tierra: espera un equipo libre y luego trabaja
  function servir(s, a, dur) { if (!a.serv || a.serv.t1) return; if (D.BASE.nieve) dur += hielo(s); const ra = s.apt.ramp; if (ra && !ra[a.aer] && equipos(s.apt, s.t) - trabajando(s) <= 1 && s.apt.visitas.some(x => ra[x.aer] && x.serv && !x.serv.t1)) { a.serv.esp = (a.serv.esp || 0) + 1; return; } if (trabajando(s) < equipos(s.apt, s.t)) { const M = mod(der(s.apt).ids.get(a.puesto)); const gan = (M && M.giro || 0) + (asfaltado(s.apt, a.puesto) ? RONDA : 0); a.serv.t1 = s.t + Math.round((gan ? Math.max(12, dur - gan) : dur) * paro(s.apt, s.t)); a.serv.t0 = s.t; a.libre = a.serv.t1; } else a.serv.esp = (a.serv.esp || 0) + 1; }
  // Luz del puesto en lugar del motor auxiliar: se cobra o se ahorra en cada salida
  function corriente(s, id, modelo) { const m = der(s.apt).ids.get(id), M = mod(m); if (!M || !M.giro) return; const g = LUZ[TAM(modelo)], w = s.semana; s.caja += g; w.com += g; w.tiendas.toma = (w.tiendas.toma || 0) + g; m.venta = (m.venta || 0) + g; }
  const medio = (s, a) => !a.serv || (a.serv.t1 && s.t >= (a.serv.t0 + a.serv.t1) / 2);

  // ---------- Contratos con otras aerolíneas ----------
  const LEJOS = ['Bogotá', 'Ciudad de México', 'Miami', 'São Paulo', 'Doha', 'Toronto'];
  const TARIFA = { ATR: [450, 2.6], E190: [600, 2.8], A320: [900, 3], A339: [2300, 3.4] }, ESCALA = 50;
  const destinoAzar = (modelo, az) => { const B = D.BASE, L = B.libre ? (modelo === 'A339' && B.lejos.length ? B.lejos : B.ciudades.length ? B.ciudades : B.lejos) : modelo === 'A339' ? LEJOS : CIUDADES; return L[Math.floor(az() * L.length)]; };
  function ofertas(s, az) { const A = s.apt; A.ofertas = []; const n = 2 + (s.rep > 45 ? 1 : 0) + (s.rep > 65 ? 1 : 0); const largo = D.BASE.pista >= D.MODELOS.A339.pista && der(A).puestos.some(p => p.tam === 3); for (let i = 0; i < n; i++) { let modelo = largo && az() < .35 ? 'A339' : az() < .4 ? 'ATR' : az() < .5 ? 'E190' : 'A320'; if (D.MODELOS[modelo].pista > D.BASE.pista) modelo = 'E190'; const k = (.85 + az() * .3 + (s.sat - 55) / 200) * mej(A).marco; A.ofertas.push({ id: A.nid++, aer: AEROLINEAS[Math.floor(az() * AEROLINEAS.length)], ciudad: destinoAzar(modelo, az), modelo, hora: 480 + Math.floor(az() * 25) * 30, tarifa: Math.round(TARIFA[modelo][0] * k / 10) * 10, porPax: TARIFA[modelo][1], semanas: 12 }); } }
  // Un contrato sin días vuela a diario. Con ellos, solo esos días: 0 es lunes
  const vuela = (c, dia) => !c.dias || c.dias.includes(dia % 7), nd = c => c.dias ? c.dias.length : 7, semanales = A => A.contratos.reduce((n, c) => n + nd(c), 0);
  const DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábados', 'domingos'], txtDias = c => !c.dias || c.dias.length === 7 ? 'cada día' : 'los ' + c.dias.map(i => DIAS[i]).join(', ').replace(/, ([^,]*)$/, ' y $1');
  const topeRuido = (A, q) => !!D.BASE.maxVuelos && semanales(A) + (q ? nd(q) : 1) > D.BASE.maxVuelos * 7;
  function firmar(s, id) { const A = s.apt, q = A.ofertas.find(z => z.id === id); if (!q) return mal('La oferta ya no está disponible.'); if (topeRuido(A, q)) return mal(`El barrio no admite más de ${D.BASE.maxVuelos} vuelos diarios de otras aerolíneas. Termina antes el contrato que menos te pague.`); const d = der(A); if (!d.puestos.some(p => p.tam >= TAM(q.modelo))) return mal(['', 'Necesitas un puesto.', 'Necesitas un puesto grande.', 'Necesitas un puesto de largo radio.'][TAM(q.modelo)]); A.ofertas = A.ofertas.filter(z => z !== q); A.contratos.push(Object.assign(q, { desde: (Math.floor(s.t / DIA) + 1) * DIA, vuelos: 0, tarde: 0, gana: 0 }, A.ref && !A.ref.ab ? { desde: NUNCA, par: Math.round(s.t / 7 / DIA) } : {})); return { ok: true }; }
  function romper(s, id) { const A = s.apt; A.contratos = A.contratos.filter(z => z.id !== id); return { ok: true }; }
  // Horas reales de hoy, para el panel de vuelos. clave: vuelo propio o 'c' + contrato
  function apunta(s, clave, dato) { const hoy = Math.floor(s.t / DIA); if (!s.panel || s.panel.hoy !== hoy) s.panel = { hoy, r: {} }; s.panel.r[clave] = Object.assign(s.panel.r[clave] || {}, dato); }
  // Lo acordado en la pantalla Rutas: un descuento baja lo que cobras y una exclusiva lo sube
  const factor = c => (c.ay && c.ay.k === 'dto' ? .75 : 1) * (c.excl ? 1.12 : 1);
  function visitas(s, az, PLAZAS, usarPista, enlaza) {
    const A = s.apt, t = s.t, hoy = Math.floor(t / DIA), min = t % DIA, w = s.semana, hr = Math.floor(min / 60);
    // Un slot subastado no siempre se usa: esos días la compañía paga solo la reserva
    if (min === 240) for (const c of A.contratos) if (c.fia && t >= c.desde && vuela(c, hoy)) { const va = (s[ensayo]?s[ensayo]('visita/'+c.id+'/'+hoy):az)() < c.fia; c.reg = (c.reg || []).concat(va ? 1 : 0).slice(-28); if (va) continue; const n = c.tarifa * (c.pacto ? .7 : 1) * factor(c) * .4; c.hoy = c.nop = hoy; s.caja += n; w.contr += n; c.gana += n; w.est.no++; apunta(s, 'c' + c.id, { can: 'No opera' }); }
    for (const c of A.contratos) if (t >= c.desde && min === c.hora - 70 && c.hoy !== hoy && vuela(c, hoy)) { c.hoy = hoy; const muestra=s[ensayo]?s[ensayo]('pasaje/'+c.id+'/'+hoy):az, pl = PLAZAS[c.modelo], es0 = D.BASE.tempo ? D.BASE.tempo[new Date(Date.UTC(2027, 2, 1) + t * 6e4).getUTCMonth()] : 1, n = () => Math.min(pl, Math.round(pl * (c.oc ? c.oc * (.88 + muestra() * .24) : .68 + muestra() * .28) * es0)), reb = factor(c), dep = t + 70 + ESCALA, v = crearVuelo(s, az, { key: 'c' + c.id + '-' + hoy, dep, dest: c.ciudad, aer: c.aer, pax: n() }); anuncia(s, v, c.modelo); A.visitas.push({ id: A.nid++, c: c.id, modelo: c.modelo, fase: 'aire', t0: t, t1: t + 68 + (muestra() < .12 ? Math.round(muestra() * 30) : 0) + (D.BASE.nieve && !limpia(A) ? Math.round(nieva(t) * (12 + c.id * 7 % 22)) : 0) + (D.BASE.viento ? Math.round(sopla(t) * (30 + (c.id * 7 + hoy * 5) % 36) * abriga(A)) : 0), v: v.id, dep, pax: n(), esp: 0, aer: c.aer, rival: c.rival, tar: c.tarifa * (c.pacto ? .7 : 1) * reb, pp: c.porPax * reb }); }
    for (const x of A.visitas) {
      const v = A.vuelos.find(q => q.id === x.v), c = A.contratos.find(q => q.id === x.c);
      if (x.fase === 'aire') { if (t < x.t1) continue; const P = elegirPuesto(s, x.modelo, v && v.anun ? anunciados(s, v.id) : null, v); if (!P || (A.p2 ? A.pista2 || 0 : A.pista) > t) { x.esp++; if (!P) { if (x.esp > 45) { x.fase = 'fin'; apunta(s, 'c' + x.c, { can: 'Desviado' }); w.desvios++; s.rep = Math.max(5, s.rep - .5); if (v) cerrarVuelo(s, v); s._desvio = c ? c.aer : 'Un avión'; } } else w.est.espH[hr]++; continue; } usarPista(0); w.est.puN[P.id] = (w.est.puN[P.id] || 0) + 1; apunta(s, 'c' + x.c, { lle: t, pu: P.id }); x.puesto = P.id; x.fase = 'rodIn'; x.t0 = t; x.t1 = t + P.tx; }
      else if (x.fase === 'rodIn') { if (t < x.t1) continue; x.fase = 'puesto'; x.t0 = t; llegan(s, az, x.pax, x.puesto, enlaza ? enlaza('c' + x.c) : [],c?.ciudad); x.serv = {}; x.libre = NUNCA; if (v) { v.puesto = x.puesto; const P = der(A).puestos.find(q => q.id === x.puesto); v.puerta = P && P.puerta; } }
      else if (x.fase === 'puesto') { servir(s, x, 30); if (v && !v.abierto && medio(s, x)) v.abierto = 1; if (t < x.dep || t < x.libre || (v && (!completo(v) || t < v.ult) && t < Math.max(x.dep, x.t0 + 40) + 14)) continue; x.sale = v ? v.emb : 0; w.est.sal += x.sale; w.est.ajP += x.sale + x.pax; if (v) cerrarVuelo(s, v); const P = der(A).puestos.find(q => q.id === x.puesto); corriente(s, x.puesto, x.modelo); x.de = x.puesto; x.puesto = 0; x.serv = null; x.fase = 'rodOut'; x.t0 = t; x.t1 = t + (P ? P.tx : 3); }
      else if (x.fase === 'rodOut') { if (t < x.t1) continue; if (A.pista > t) { w.est.espH[hr]++; continue; } usarPista(1); despega(s, x.modelo); const tarde = t - x.dep > 30, cobro = (x.tar + x.pp * (x.pax + x.sale)) * (tarde ? .5 : 1); s.caja += cobro; w.contr += cobro; w.visitas++; if (tarde) w.visTarde++; const y = w.est.cia[x.aer] = w.est.cia[x.aer] || { v: 0, p: 0, e: 0, t: 0 }; y.v++; y.p += x.pax + x.sale; y.e += cobro; if (tarde) y.t++; if (c) { if(c.acuerdoBN){const o=(w.pactosBN||={})[c.id]||={aer:c.aer,n:0,total:0};o.n++;o.total+=cobro} c.vuelos++; c.gana += cobro; if (tarde) c.tarde++; } apunta(s, 'c' + x.c, { sal: t, pu: x.de }); x.fase = 'despega'; x.t0 = t; x.t1 = t + 4; }
      else if (x.fase === 'despega' && t >= x.t1) x.fase = 'fin';
    }
    if (A.visitas.some(x => x.fase === 'fin')) A.visitas = A.visitas.filter(x => x.fase !== 'fin');
  }

  // ---------- Por qué se pierde alguien ----------
  // Casillas a las que llega andando desde donde está. Sin escaleras si va en silla
  function alcanza(A, p, modo, silla) {
    const d = der(A), i0 = ix(p.x, p.y, p.n), V = new Set([i0]), Q = [i0], pasa = i => enZona(d, i, modo) && (!d.ocu[i] || d.pisa.has(i)), pon = i => { if (!V.has(i) && pasa(i)) { V.add(i); Q.push(i); } };
    for (let h = 0; h < Q.length; h++) { const i = Q[h], r = i % GN, x = r % GW; if (r + GW < GN) pon(i + GW); if (r >= GW) pon(i - GW); if (x < GW - 1) pon(i + 1); if (x) pon(i - 1); for (const [j, , id] of d.nexos.get(i) || []) if (!silla || d.ids.get(id)?.tipo !== 'escalera') pon(j); } return V;
  }
  // Mejor sitio para un ascensor que una lo que alcanza con su destino, sin cerrar el paso a nadie
  function sitioAscensor(s, V, metas, modo, cerca) {
    const A = s.apt, d = der(A), C = metas.map(m => campo(A, m.id, modo, true)), llega = i => C.some(c => c[i] >= 0), L = [];
    for (const n of PISOS) for (let y = Y0; y < Y1 - 1; y++) for (let x = X0; x < X1 - 1; x++) {
      if (!d.suelo[ix(x, y, n)] || d.ocu[ix(x, y, n)]) continue; const m = { id: -1, tipo: 'ascensor', x, y, r: 0, n }, P1 = plantasDe(m, d.suelo, d.ocu); if (P1.length < 2 || P1.some(q => q < n)) continue;
      const B = borde(m), une = P1.some(a => P1.some(b => a !== b && B.some(([i, j]) => V.has(ix(i, j, a)) && llega(ix(i, j, b))))); if (!une) continue; L.push([Math.hypot(x - cerca.x, y - cerca.y) + (d.suelo[ix(x, y, n)] === 2 ? 0 : .1), x, y, n]);
    }
    L.sort((a, b) => a[0] - b[0]); const graves = q => problemas(q).filter(z => /llega|lleva/.test(z.texto)).length, g0 = graves(s);
    const no = []; for (const [, x, y, n] of L) { if (no.length > 11) break; if (no.some(q => q[2] === n && Math.abs(q[0] - x) + Math.abs(q[1] - y) < 3)) continue; no.push([x, y, n]); const c = comprobar(A, 'ascensor', x, y, 0, undefined, n); if (!c.ok) continue; const q = { t: s.t, apt: Object.assign({}, A, { objs: A.objs.concat({ id: 1e9, tipo: 'ascensor', x, y, r: 0, n, listo: 0 }), rev: 'as' + x + ',' + y + ',' + n }) }; if (graves(q) <= g0) return { x, y, n, coste: c.coste }; } return null;
  }
  // Qué le falta a un viajero perdido, en palabras, y cómo se arregla. {k, texto, pon: {tipo, x, y, n, coste} | tipo | null, ver: id, terreno}
  // Solo depende del plano, de dónde está y de a dónde va: se guarda hasta la próxima obra para no repetirlo por cada persona
  const causas = { k: '', M: new Map(), sitios: new Map() };
  function porque(s, p, meta) {
    const A = s.apt, v = p.v && A.vuelos.find(q => q.id === p.v), base = A.rev + '/' + A.nid + '/' + A.objs.length + '/' + A.obras.length; if (causas.k !== base || causas.d !== A.objs) { if (causas.k !== base || !mismoPlano(causas.d, A.objs)) { causas.M.clear(); causas.sitios.clear(); } causas.k = base; causas.d = A.objs; }
    const k = [p.x, p.y, p.n || 0, p.d, p.f, PX.tipo(p) === 'silla' ? 1 : 0, meta ? meta.id : v ? v.puerta : ''].join(); let q = causas.M.get(k); if (!q) { if (causas.M.size > 4000) causas.M.clear(); causas.M.set(k, q = porque1(s, p, meta)); } return Object.assign({}, q);
  }
  const mismoPlano = (a, b) => !!a && a.length === b.length && a.every((m, i) => { const q = b[i]; return m.id === q.id && m.tipo === q.tipo && m.x === q.x && m.y === q.y && (m.n || 0) === (q.n || 0) && (m.r || 0) === (q.r || 0) && (m.listo || 0) === (q.listo || 0); });
  function porque1(s, p, meta) {
    // Si le han puesto algo encima, cuenta desde la casilla libre más cercana, que es a donde irá
    { const A = s.apt, d = der(A), i = ix(p.x, p.y, p.n); if (!d.suelo[i] || d.ocu[i] && !d.pisa.has(i)) { let z = 1e9, q = null; for (let y = Math.max(Y0, p.y - 6); y <= Math.min(Y1 - 1, p.y + 6); y++) for (let x = Math.max(X0, p.x - 6); x <= Math.min(X1 - 1, p.x + 6); x++) { const j = ix(x, y, p.n), k = Math.hypot(x - p.x, y - p.y); if (d.suelo[j] && !d.ocu[j] && k < z) { z = k; q = [x, y]; } } if (q) p = Object.assign({}, p, { x: q[0], y: q[1] }); } }
    const A = s.apt, d = der(A), silla = PX.tipo(p) === 'silla', v = p.v && A.vuelos.find(q => q.id === p.v), pl = n => (n || 0) < 0 ? 'el sótano' : 'la planta ' + (n || 0);
    let L, modo, que, falta; if (p.d === 'L') { L = d.L('salida').concat(d.L('entrada')); modo = 0; que = 'la salida'; falta = 'entrada'; } else if (p.f === 0) { L = d.L('facturacion').concat(d.L('quiosco')); modo = 1; que = 'facturación'; falta = 'facturacion'; } else if (p.f === 1) { L = d.L('control'); modo = 1; que = 'el control de seguridad'; falta = 'control'; } else { const g = v && d.ids.get(v.puerta); L = g ? [g] : d.L('puerta'); modo = 2; que = 'su puerta de embarque'; falta = 'puerta'; if (d.intl.size) { modo = d.intl.has(ix(p.x, p.y, p.n)) ? 3 : 2; if (g && (frente(A, g.id, 3) ? 3 : 2) !== modo) { L = cruces(A); que = 'el control de pasaportes'; falta = 'pasaporte'; } } } if (meta) L = [meta];
    const nombre = TIPOS[falta].nombre.toLowerCase(); if (!L.length) return { k: 'sin' + falta, texto: `Busca ${que}, pero no hay ninguna. Construye: ${nombre}.`, tipo: falta }; const i0 = ix(p.x, p.y, p.n);
    if (L.some(m => campo(A, m.id, modo, silla)[i0] >= 0)) return { k: 'ya', texto: `Ya tiene camino hasta ${que}. Se pondrá en marcha en unos minutos.`, ya: 1 };
    const ed = m => d.edif[ix(m.x, m.y)], solo = L.find(m => ed(m) && !d.sats[ed(m) - 1].con); if (solo && ed(solo) !== d.edif[ix(p.x, p.y)]) return { k: 'sat', texto: `${que[0].toUpperCase() + que.slice(1)} está en un edificio satélite sin conexión. Únelo con un pasillo, un tren o un autobús.`, terreno: 1 };
    const V = alcanza(A, p, modo, silla), pisos = new Set(L.map(m => m.n || 0)), aqui = p.n || 0, k = [falta, modo, L[0].id, aqui].join();
    const escal = silla && L.some(m => campo(A, m.id, modo)[i0] >= 0);
    if (escal || !pisos.has(aqui)) {
      const kS = [modo, silla ? 1 : 0, L.map(m => m.id).join('.'), Math.min(...V), V.size].join('/'); let pon = causas.sitios.get(kS); if (pon === undefined) causas.sitios.set(kS, pon = sitioAscensor(s, V, L, modo, p)); const donde = pl([...pisos][0]);
      return { k: (escal ? 'silla' : 'planta') + k, pon: pon && Object.assign({ tipo: 'ascensor' }, pon), tipo: 'ascensor', texto: escal ? `Va en silla de ruedas y para llegar a ${que} solo hay escaleras. Necesita un ascensor.` : `${que[0].toUpperCase() + que.slice(1)} está en ${donde} y desde aquí no hay ${silla ? 'ascensor' : 'escalera ni ascensor'} que lleve.`, nota: pon ? '' : 'No hay hueco para un ascensor que una las dos plantas. Hace falta un sitio libre de 2 × 2 en el mismo punto de ambas.' };
    }
    // En la misma planta: el objeto que toca los dos lados es el que tapa el paso
    const C = L.map(m => campo(A, m.id, modo, silla)), otro = i => C.some(c => c[i] >= 0) || L.some(m => d.ocu[i] === m.id); let tapa = null; for (const m of A.objs) { const T = TIPOS[m.tipo]; if (!T.dentro || T.sube || (m.n || 0) !== aqui || L.includes(m) || d.pisa.has(ix(m.x, m.y, aqui))) continue; const B = borde(m).map(([x, y]) => ix(x, y, aqui)); if (B.some(i => V.has(i)) && B.some(i => !V.has(i) && otro(i))) { const q = medidas(m), z = q.w * q.h; if (!tapa || z < tapa.z) tapa = { z, m }; } }
    if (tapa) return { k: 'tapa' + tapa.m.id, texto: `${TIPOS[tapa.m.tipo].nombre}: tapa el paso hasta ${que}. Muévelo o véndelo.`, ver: tapa.m.id };
    return { k: 'zona' + k, texto: `Desde aquí no hay camino hasta ${que}. Lo separan varios objetos o una zona cortada.`, ver: L[0].id };
  }
  // Lo que cada ayuda suma a la satisfacción de quien la usa
  const AYUDA = { senal: 1, asiste: 9, aseoada: 7, calma: 9 };
  // Cuánto subiría la satisfacción media con uno de estos objetos, según quién ha pasado de verdad por la terminal
  function preveAyuda(s, k) {
    const u = s.historial[s.historial.length - 1], w = s.semana.satN > 200 ? s.semana : u, parte = w && w.ayu && w.satN ? w.ayu[0] / w.satN : .12, n = der(s.apt).L(k).length;
    const pts = k === 'senal' ? n < 6 ? parte * AYUDA.senal : 0 : n ? 0 : (k === 'asiste' ? parte / 2 : k === 'aseoada' ? parte / 2 + .03 : parte / 2 + .04) * AYUDA[k];
    return { parte, pts, eur: u ? pts * .35 / 200 / (.75 + s.rep / 200) * (u.ing || 0) : null, n };
  }
  // Sitios a los que se llega por escaleras pero no en silla de ruedas, con su arreglo
  function sinRampa(s) {
    const A = s.apt, d = der(A), out = new Map(), mira = (de, a, modo, f) => { for (const o of de) { const z = frente(A, o.id, modo); if (!z) continue; const i = ix(z[0], z[1], z[2]); for (const m of a) if (campo(A, m.id, modo)[i] >= 0 && campo(A, m.id, modo, true)[i] < 0) { const q = porque(s, { perfil: 'silla', d: 'S', f, x: z[0], y: z[1], n: z[2] }, m), v = out.get(q.texto); if (v) v.n++; else out.set(q.texto, Object.assign(q, { n: 1 })); } } };
    mira(d.L('entrada'), d.L('facturacion').concat(d.L('control')), 1, 1); mira(d.L('control'), d.L('puerta'), 2, 3); return [...out.values()];
  }
  // Todos los que están perdidos ahora, juntos por causa
  function perdidos(s) { const M1 = new Map(); for (const p of s.apt.gente) if (p.e === 'per') { const q = porque(s, p); if (q.ya) continue; const c = q.texto + (q.ver || ''), x = M1.get(c); if (x) { x.n++; x.ids.push(p.id); } else M1.set(c, Object.assign(q, { n: 1, ids: [p.id] })); } return [...M1.values()].sort((a, b) => b.n - a.n); }

  // ---------- Diagnóstico ----------
  function problemas(s) {
    const A = s.apt, d = der(A), L = [], di = (texto, id) => L.push({ texto, id, tapado: /algo tapa/.test(texto) || undefined }), llega = (a, za, b, zb) => { const f = frente(A, a.id, za); return f && campo(A, b.id, zb)[ix(...f)] >= 0; };
    const E = d.accesos, F = d.L('facturacion').concat(d.L('quiosco')), C = d.L('control'), G = d.L('puerta');
    if (!d.L('entrada').length) di('No hay entrada: nadie puede acceder.'); if (!F.length) di('Falta un mostrador de facturación.'); if (!C.length) di('Falta un control de seguridad.'); if (!G.length) di('Falta una puerta de embarque.');
    for (const e of E) { if (F.length && !F.some(f => llega(e, 1, f, 1))) di(e.tipo === 'entrada' ? 'Desde una entrada no se llega a facturación.' : `${TIPOS[e.tipo].nombre}: desde ahí no se llega a facturación. Faltan escaleras o ascensor.`, e.id); if (C.length && !C.some(c => llega(e, 1, c, 1))) di('Desde una entrada no se llega al control.', e.id); }
    d.sats.forEach((q, i) => { if (!q.con && !A.objs.some(m => m.pri && m.listo > s.t)) di(`El edificio satélite${d.sats.length > 1 ? ' ' + (i + 1) : ''} no está conectado: elige pasillo, tren o autobús en Pista y terreno.`); }); const aislado = m => { const k = d.edif[ix(m.x, m.y)]; return k && !d.sats[k - 1].con; };
    // Con el embarque separado, a la parte internacional se llega por una cabina del cristal
    const X3 = cruces(A), llegaE = (c, m) => llega(c, 2, m, 2) || X3.some(p => llega(p, 3, m, 3) && llega(c, 2, p, 2));
    if (d.intl.size) { if (!X3.length) di('La zona internacional no tiene paso: pon un control de pasaportes tocando el cristal, con un lado en cada parte.'); if (!G.some(g => frente(A, g.id, 3))) di('La zona internacional no tiene ninguna puerta de embarque.'); }
    // Quien aterriza sale por la puerta de embarque: desde cada una tiene que haber camino hasta la calle
    { const X = d.L('salida').concat(d.L('entrada')); if (X.length) for (const g of G) { const f = !aislado(g) && (frente(A, g.id, 2) || frente(A, g.id, 3)); if (f && !X.some(m => campo(A, m.id, 0)[ix(...f)] >= 0)) di('Quien aterriza y sale por una puerta de embarque no puede llegar a la calle: algo tapa el paso.', g.id); } }
    // Todo objeto debe ser alcanzable andando: el público desde una entrada, el de embarque desde un control
    for (const m of A.objs) { const T = TIPOS[m.tipo]; if (T.sube && !(m.listo > s.t) && d.plantas.get(m.id).length < 2) di(`${T.nombre}: ya no une dos plantas.`, m.id); if (!T.dentro || T.adorno || T.sube || aislado(m) || ['acceso', 'entrada', 'control', 'paso', 'maletas', 'garaje', 'estacion'].includes(m.tipo)) continue; const emb = d.suelo[ix(m.x, m.y, m.n)] === 2, de = emb ? C : E; if (de.length && !de.some(c => emb ? llegaE(c, m) : llega(c, 1, m, 1))) di(`${T.nombre}: no se puede llegar ${emb ? 'desde el control' : 'desde la entrada'}.`, m.id); }
    if (C.length > 1) for (const c of C) if (E.length && E.some(e => C.some(q => llega(e, 1, q, 1))) && !E.some(e => llega(e, 1, c, 1))) di('A un control de seguridad no se puede llegar: algo tapa el paso. Pagas su personal y no atiende a nadie.', c.id);
    for (const c of C) if (G.length) { const si = G.filter(g => llegaE(c, g)); if (!si.length) di('Este control no lleva a ninguna puerta.', c.id); else { const no = G.find(g => !si.includes(g) && !aislado(g) && C.some(q => llegaE(q, g))); if (no) di('Desde un control no se llega a todas las puertas: algo tapa el paso en la zona de embarque y la gente se pierde.', no.id); } }
    { const n = d.L('oficina').length, k = A.contratos.length + 1; if (n > k) di(`Solo ${k === 1 ? 'se ocupa una oficina' : `se ocupan ${k} oficinas`}: firma más contratos con aerolíneas.`); }
    for (const g of G) if (!aislado(g) && !d.puestos.some(p => p.puerta === g.id) && !A.objs.some(m => m.listo > s.t && !m.hecho && m.tipo.startsWith('puesto') && Math.hypot(m.x + 3 - g.x, m.y + 3 - g.y) < 12)) di('Una puerta de embarque no atiende a ningún puesto. Puedes unirle un puesto satélite.', g.id);
    if (!d.cocheras) for (const p of d.puestos) if (p.modo === 'bus') di('Un puesto embarca en autobús y no tienes cochera: el viaje es más lento y menos cómodo.', p.id);
    for (const id of d.sueltos) di('Un puesto no llega a la pista.', id); if (!d.L('aseos').length) di('No hay aseos.'); if (!d.L('cinta').length) di('No hay cinta de equipaje.'); if (!d.L('rampa').length) di('Sin base de rampa no se preparan los aviones.');
    for (const [r, tipo] of [['facturacion', 'facturacion'], ['seguridad', 'control']]) { const m = Math.max(...A.personal[r]), n = d.L(tipo).filter(q => !q.cerrado).length; if (m > n) di(`Pagas a ${m} personas de ${ROLES[r].nombre.toLowerCase()} y solo hay ${n} ${n === 1 ? 'puesto' : 'puestos'}.`); if (!Math.min(...A.personal[r])) di(`Un turno no tiene personal de ${ROLES[r].nombre.toLowerCase()}.`); }
    for (const f of d.filas) if (!f.serv.length) di(zonaFila(f.f.tipo) === 2 ? 'Una fila de la zona de embarque no lleva a ninguna puerta ni control de pasaportes.' : 'Una fila no lleva a ningún mostrador ni control.'); if (d.rapidas && d.L('control').every(m => d.fila.has(m.id) && d.fila.get(m.id).f.rapida)) di('Todos los controles son de paso rápido: nadie pagará por él.');
    if (Math.max(...A.personal.rampa) > d.maxEquipos) di('Tienes más equipos de rampa de los que caben en la base.'); if (A.limpio < 60) di('La terminal está sucia: contrata limpieza.'); return L;
  }
  function valido(A) {
    const f = Number.isFinite, viejo = !!A && !A.alto, n0 = viejo ? 4000 : !!A && typeof A.suelo === 'string' && A.suelo.length === GN0 ? GN0 : GN, dig = (q, re, vacio) => typeof q === 'string' && (vacio && q === '' || q.length === n0 && re.test(q));
    return !!A && A.v === 3 && (A.ref == null || [A.ref.t0, A.ref.lim].every(f)) && typeof A.suelo === 'string' && A.suelo.length === n0 && /^[012]+$/.test(A.suelo) && [A.objs, A.obras, A.gente, A.vuelos, A.visitas, A.contratos, A.ofertas].every(Array.isArray) && [A.rev, A.nid, A.pista, A.limpio, A.prox].every(f) && (A.filas == null || Array.isArray(A.filas) && A.filas.every(q => q && [q.id, q.x, q.y, q.w, q.h].every(Number.isInteger) && q.w > 0 && q.h > 0 && q.w * q.h <= FILA.max && hay(q.x, q.y) && hay(q.x + q.w - 1, q.y + q.h - 1) && (q.n == null || PISOS.includes(q.n)) && Object.values(CLASE).includes(q.tipo))) && ['duty', 'intl'].every(k => !A[k] || Array.isArray(A[k]) && A[k].every(i => Number.isInteger(i) && i >= 0 && i < 4 * n0)) && (A.usoSat == null || [-1, 0, 1].includes(A.usoSat)) && (A.p2Obra == null || f(A.p2Obra)) && (A.pista2 == null || f(A.pista2)) && A.objs.every(m => !m || m.tipo !== 'acceso' || ENLACES[m.con] && Number.isInteger(m.par) && (!m.nuevo || ENLACES[m.nuevo.con] && f(m.nuevo.listo))) && (!A.pm || Object.keys(A.pm).every(k => PISTAS[k])) && (!A.pmObra || Object.keys(A.pmObra).every(k => PISTAS[k] && f(A.pmObra[k]))) && (A.rep == null || Array.isArray(A.rep) && A.rep.length === 3 && A.rep.every(f)) && Object.keys(ROLES).every(r => A.personal && Array.isArray(A.personal[r]) && A.personal[r].every(n => f(n) && n >= 0)) && A.objs.every(m => m && Object.prototype.hasOwnProperty.call(TIPOS, m.tipo) && [m.id, m.x, m.y, m.listo].every(f) && (m.n == null || PISOS.includes(m.n)) && (m.tw == null && m.th == null || (t => !!t && t[0] === m.tw && t[1] === m.th)(talla(m.tipo, [m.tw, m.th]))) && (!m.loc || ajustable(m) && [0, 1, 2, undefined].includes(m.loc.e) && [-1, 0, 1, undefined].includes(m.loc.p)) && (m.roto == null || f(m.roto)) && celdas(m).every(([x, y]) => viejo ? x >= 0 && y >= 0 && x < 80 && y < 50 : hay(x, y))) && A.obras.every(q => Array.isArray(q.celdas) && q.celdas.every(i => f(i) && i >= 0 && i < (viejo ? 4000 : 4 * n0))) && A.contratos.concat(A.ofertas).every(c => D.MODELOS[c.modelo] && [c.id, c.hora, c.tarifa, c.porPax].every(f) && (c.dias == null || Array.isArray(c.dias) && c.dias.length > 0 && c.dias.every(i => Number.isInteger(i) && i >= 0 && i < 7)) && (c.mat == null || [c.mat, c.oc, c.nac, c.cam].every(f) && c.oc > 0 && c.oc <= 1 && Array.isArray(c.H) && c.H.every(f)) && (c.excl == null || f(c.excl)) && (!c.ay || ['dto', 'publi'].includes(c.ay.k) && f(c.ay.fin)) && (!c.pide || f(c.pide.n) && f(c.pide.cad)))
      && (viejo || Array.isArray(A.alto) && A.alto.length === 3 && A.alto.every(q => dig(q, /^[012]+$/, 1)) && !!A.tierra && Object.keys(A.tierra).every(k => TIERRAS[k]) && Array.isArray(A.compras) && A.compras.every(q => TIERRAS[q.k] && f(q.listo)) && Array.isArray(A.planos) && A.planos.every(planoValido) && (!A.acab || Object.keys(A.acab).every(k => SUELO[k] && dig(A.acab[k], /^[0-5]+$/))) && A.gente.every(p => p.n == null || PISOS.includes(p.n)));
  }
  // ---------- Planos: conjuntos de objetos que se colocan de una vez ----------
  const planoValido = p => !!p && typeof p.nombre === 'string' && Array.isArray(p.L) && p.L.length > 0 && p.L.length <= 120 && p.L.every(q => Object.prototype.hasOwnProperty.call(TIPOS, q[0]) && Number.isInteger(q[1]) && Number.isInteger(q[2]) && (q[4] == null || !!talla(q[0], [q[4], q[5]])));
  const PLANOS = [
    { nombre: 'Sala de espera', L: [['asientos', 0, 0], ['asientos', 3, 0], ['asientos', 0, 2], ['asientos', 3, 2], ['maquina', 6, 0], ['papelera', 6, 1], ['planta', 6, 2]] },
    { nombre: 'Zona de comidas', L: [['cafeteria', 0, 0], ['prensa', 5, 0], ['mesas', 0, 3], ['mesas', 4, 3], ['papelera', 7, 3]] },
    { nombre: 'Fila de facturación', L: [['facturacion', 0, 0], ['facturacion', 3, 0], ['facturacion', 6, 0], ['facturacion', 9, 0]] },
    { nombre: 'Rincón de compras', L: [['tienda', 0, 0], ['farmacia', 4, 0], ['cambio', 8, 0], ['planta', 8, 1]] },
    { nombre: 'Planta de oficinas', L: [['oficina', 0, 0], ['oficina', 5, 0], ['oficina', 0, 4], ['oficina', 5, 4]] }
  ];
  const medidasPlano = p => { let w = 0, h = 0; for (const [tipo, x, y, r, tw, th] of p.L) { const q = medidas({ tipo, r, tw, th }); w = Math.max(w, x + q.w); h = Math.max(h, y + q.h); } return { w, h }; };
  // Objetos de una planta que quedan enteros dentro de un rectángulo
  function dentroDe(A, x0, y0, x1, y1, n = 0) { const a = Math.min(x0, x1), b = Math.max(x0, x1), c = Math.min(y0, y1), e = Math.max(y0, y1); return A.objs.filter(m => (m.n || 0) === n && celdas(m).every(([x, y]) => x >= a && x <= b && y >= c && y <= e)); }
  function copiar(A, ...z) { const L = dentroDe(A, ...z).filter(m => TIPOS[m.tipo].dentro && !TIPOS[m.tipo].sube && !TIPOS[m.tipo].unico); if (!L.length) return mal('Ahí no hay objetos de interior que copiar.'); if (L.length > 120) return mal('Son demasiados objetos: copia una zona más pequeña.'); const x = Math.min(...L.map(m => m.x)), y = Math.min(...L.map(m => m.y)); return { ok: true, L: L.map(m => [m.tipo, m.x - x, m.y - y].concat(m.tw ? [m.r ? 1 : 0, m.tw, m.th] : m.r ? 1 : [])) }; }

  const E = { INTL, cruces, enZona, tapaIntl, factor, vuela, nd, semanales, txtDias, topeRuido, nieva, sopla, helada, seVende, GN, PASAP, zonaFila, enPuerta, pagaPrio, bocas, hayTunel, viasServicio, asfaltado, RONDA, gancho, porque, perdidos, sinRampa, preveAyuda, conAyuda, ESTILOS, PRECIOS, COLORES, RENTA, PUNTA, ajustable, area, abiertoA, localDe, canon, mantDe, costeDe, cabeDe, negocios, talla, medible, ensayo, arrimaEnlace, terminarObras, rutaBus, viaPuesto, viaAcceso, MODERNO, mod, srvDe, sinModerno, vel, corriente, LUZ, anuncia, anunciados, enSat, ENLACES, PISTA2, lejosDe, PASOS, DUTY, pasoDuty, sitiosDuty, PUERTA, PISTAS, natural, proxima, ix, separarRapida, FILA, comprobarFila, ponerFila, quitarFila, proponerFilas, colasAhora, costeFlex, mej, X0, X1, Y0, Y1, GN, PISOS, NIVEL, capa, xy, hay, via, finca, rectTierra, planta, ampliar, TIERRAS, ACABADOS, costeTierra, comprobarTierra, comprarTierra, despega, renta, RENTAS, PLANOS, medidasPlano, dentroDe, copiar, planoValido, proxima, DIA, NUNCA, PISTA, TIPOS, SUELO, PASARELA, SUELDO, ROLES, ESCALA, TARIFA, destinoAzar, PASO, ix, medidas, celdas, borde, natural, nuevo, paraFlota, valorAnterior, calc, campo, frente, camino, comprobar, comprobarZona, colocar, zona, moverObj, turno, nPersonal, abiertos, sueldos, equipos, crearVuelo, anularVuelo, llegan, tick, cerrarVuelo, completo, libres, elegirPuesto, servir, medio, trabajando, ofertas, firmar, romper, visitas, problemas, valido, apunta };
  raiz.Aeropuerto = E; if (typeof module !== 'undefined') module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);
