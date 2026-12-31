# Cómo colaborar

- **Fallos e ideas:** abre una *issue*. Si es un fallo, cuenta qué hacías, qué esperabas y qué pasó.
- **Cambios:** haz un *fork*, crea una rama y abre una *pull request* pequeña, con una sola cosa.

## Cómo está hecho

JavaScript sin dependencias ni compilación. `index.html` carga los archivos en orden; los del motor también funcionan en Node.

| Archivos | Qué hacen |
|---|---|
| `motor.js` | Simulación: tiempo, vuelos, dinero y semanas |
| `aeropuerto.js`, `obras.js`, `pista.js` | Terminal, viajeros, construcción y pista |
| `maletas.js`, `puntualidad.js`, `investigacion.js`, `socios.js`, `acciones.js` | Un sistema cada uno |
| `plano.js`, `personas.js`, `mapa.js` | Dibujo |
| `interfaz.js`, `taller.js` y el resto | Pantallas y paneles |

El código y los textos están en español.

## Pruebas

Con Node 22:

```
node --test pruebas/*.test.js
```

## Criterios del juego

- Construir debe ser creativo y rentable, nunca un gasto obligatorio.
- Cada novedad explica qué efecto tiene y cuánto cuesta antes de pagar.
- Lo nuevo es opcional y no castiga a quien no lo usa.
- Las partidas guardadas tienen que seguir valiendo.
- Lo que se ve en el plano tiene que cumplir lo que dice: caminos unidos, gente que llega y vehículos que no cruzan edificios.
