# Equilibrio

App personal para seguir cinco hábitos de alimentación al día y la evolución del peso.
Funciona en el móvil como PWA instalable, guarda todo en el propio dispositivo y está
pensada con un tono positivo: **si un día no sale, mañana hay una nueva oportunidad**.

- **Cinco hábitos diarios**: desayuno correcto, comida moderada, no picotear, cena ligera y no beber alcohol.
- **Puntuación 0–100** por día, con porcentajes configurables (la cena y el no picotear pesan más).
- **Comida libre semanal** que se desbloquea al cumplir el objetivo de lunes a viernes.
- **Comida libre mensual** extra, sin condiciones.
- **Seguimiento del peso** con gráfica, línea de objetivo y recordatorio cada 7 días.
- **Sin servidores**: los datos viven en IndexedDB, con exportación e importación.

## Puesta en marcha

Necesitas Node.js 18 o superior.

```bash
npm install
npm run dev
```

Abre la dirección que indique la terminal (por defecto `http://localhost:5173`).

### Otros comandos

| Comando            | Qué hace                                            |
| ------------------ | --------------------------------------------------- |
| `npm run dev`      | Servidor de desarrollo con recarga en caliente       |
| `npm run build`    | Comprueba los tipos y genera la versión de producción |
| `npm run preview`  | Sirve en local lo que hay en `dist/`                  |
| `npm test`         | Tests unitarios (Vitest)                             |
| `npm run test:e2e` | Tests de extremo a extremo (Playwright)              |
| `npm run lint`     | ESLint                                               |

Para los tests e2e hace falta descargar el navegador una vez:

```bash
npx playwright install chromium
npm run test:e2e
```

Si prefieres usar un Chromium ya instalado en el sistema:

```bash
CHROMIUM_PATH=/usr/bin/chromium npm run test:e2e
```

## Publicar en GitHub Pages

El repositorio incluye un workflow en `.github/workflows/deploy.yml` que construye y
publica en cada `push` a `main`.

1. Sube el proyecto a un repositorio de GitHub.
2. En **Settings → Pages**, elige **GitHub Actions** como origen.
3. Haz `push` a `main`. El workflow se encarga del resto.

La ruta base se ajusta sola al nombre del repositorio mediante la variable `BASE_PATH`.
Si publicas en un dominio propio o en un repositorio `<usuario>.github.io`, cambia esa
variable del workflow a `/`.

Para construir en local con la misma ruta que en Pages:

```bash
BASE_PATH=/equilibrio/ npm run build && npm run preview
```

### Instalarla en el móvil

Abre la web publicada y usa **Añadir a pantalla de inicio**. A partir de ahí se abre a
pantalla completa y funciona sin conexión.

## Cómo funciona

### Puntuación del día

Cada hábito aporta su porcentaje cuando se marca como conseguido. Los porcentajes por
defecto suman 100:

| Hábito       | Peso |
| ------------ | ---- |
| Cena ligera  | 30 % |
| No picotear  | 25 % |
| Comida       | 18 % |
| Sin alcohol  | 15 % |
| Desayuno     | 12 % |

Mientras el día está abierto, lo que queda pendiente no penaliza: simplemente aún no
suma. Al cerrarlo, los pendientes pasan a contar como no conseguidos.

Según la puntuación, la app responde con «Excelente día» (≥ 90), «Objetivo conseguido»
(≥ 80), «Buen progreso» (≥ 60) o «Mañana tienes una nueva oportunidad». Un día que
todavía no has tocado no recibe veredicto: dice «Tu día empieza aquí».

### Histórico inmutable

Cada día guarda una copia de los porcentajes vigentes cuando se registró. Si más
adelante los cambias en Ajustes, **el pasado no se recalcula**: un 85 % de marzo sigue
siendo un 85 % en junio.

### Comidas libres

La semanal se desbloquea al completar de lunes a viernes **y** alcanzar la media
mínima (80 % por defecto). Se puede mover dentro de la semana —o de todo el mes, si lo
activas en Ajustes— y recuperar su fecha original. La mensual no tiene condiciones y se
coloca en cualquier día del mes.

Una comida libre afecta solo a una comida (comida o cena): ese hábito no penaliza y el
resto del día se evalúa con normalidad.

### Tus datos

Todo se guarda en IndexedDB, en tu dispositivo. Desde **Ajustes** puedes exportar una
copia en JSON, exportar CSV de puntuaciones y de peso, importar una copia anterior
(se valida antes de reemplazar nada), cargar datos de ejemplo o borrarlo todo.

Si borras los datos del navegador, la app se vacía: exporta de vez en cuando.

## Estructura del proyecto

```
src/
  domain/      Lógica pura y testeable: puntuación, comidas libres, fechas, peso, estadísticas
  data/        IndexedDB, exportación/importación, datos de ejemplo
  store/       Estado global (contexto de React) y persistencia
  components/  Piezas de interfaz reutilizables
  screens/     Las cinco pantallas y el onboarding
  hooks/       Hooks propios (tema)
  pwa/         Notificaciones locales
  types/       Tipos compartidos
tests/
  unit/        Vitest sobre la lógica de dominio
  e2e/         Playwright sobre el recorrido real
```

La lógica de negocio vive en `src/domain` y no depende de React, así que se puede
probar de forma aislada: ahí están los tests que más valor aportan.

## Decisiones de diseño

- **Fechas locales, no UTC.** Las claves son `YYYY-MM-DD` en la hora del dispositivo y
  se convierten a mediodía, para que un registro nocturno no salte de día ni se rompa
  con el cambio de hora.
- **El peso se guarda siempre en kilogramos.** Las libras son solo presentación, así
  cambiar de unidad no altera el historial.
- **El anillo de puntuación** es el elemento central: se ve de un vistazo cómo va el día.
- **Nunca solo color.** Los estados llevan icono y texto además de color, y hay foco
  visible en todo lo interactivo, áreas táctiles de 44 px o más y respeto por
  `prefers-reduced-motion` y `prefers-color-scheme`.

## Limitaciones conocidas

- **Las notificaciones son un refuerzo, no una garantía.** Sin servidor push, solo
  llegan con la app abierta; en iOS requieren instalarla en la pantalla de inicio
  (iOS 16.4+) y no aseguran avisos en segundo plano. Por eso el recordatorio de peso
  también aparece siempre como tarjeta dentro de la app.
- **Los datos no se sincronizan entre dispositivos.** Es una app local a propósito; el
  puente entre dispositivos es exportar e importar el JSON.

## Licencia

MIT. Ver [LICENSE](./LICENSE).
