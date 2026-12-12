<div align="center">

# ⚔️ Liga Imperium Fantasy

**Una liga fantasy entre amigos que se vive como una app de verdad.**
Clasificación en directo, simulador de jornada, proyección de la temporada y notificaciones push, todo en una PWA sin frameworks.

[![Demo](https://img.shields.io/badge/demo-en%20vivo-e3c876?style=for-the-badge&logo=githubpages&logoColor=black)](https://juancr21.github.io/liga-imperium/)
![PWA](https://img.shields.io/badge/PWA-instalable-0b2016?style=for-the-badge&logo=pwa&logoColor=white)
![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers%20%2B%20KV-f38020?style=for-the-badge&logo=cloudflare&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-vanilla-f7df1e?style=for-the-badge&logo=javascript&logoColor=black)

🔗 **[juancr21.github.io/liga-imperium](https://juancr21.github.io/liga-imperium/)**

</div>

---

## 📖 De qué va

**Liga Imperium** es una liga fantasy de fútbol con **10 participantes** y **38 jornadas**. Cada jornada, los puntos fantasy que suma cada equipo se convierten en **goles**, y esos goles deciden quién gana cada partido. Esta aplicación es el centro de toda la liga: se instala en la pantalla de inicio del móvil y funciona como una app nativa.

Está construida **sin frameworks, sin dependencias y sin paso de compilación**: HTML, CSS y JavaScript puro, más una API propia en Cloudflare Workers.

### Las reglas, en 30 segundos

| Puntos fantasy | 0–44 | 45–58 | 59–69 | 70–77 | 78–84 | 85–90 | 91–100 | 101+ |
|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| **Goles** | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 |

- Victoria **3 puntos**, empate **1**, derrota **0**.
- Desempate: diferencia de goles, goles a favor y victorias.
- **Jornadas 37 y 38, modo caos:** no hay rivales. Los puntos fantasy de cada equipo se dividen entre 10 y se suman directamente a la tabla, así que una sola jornada puede dar la vuelta a la liga.

---

## ✨ Funcionalidades

### 📊 Clasificación y equipos
- Tabla en tiempo real con podio, escudos y diseño adaptado a móvil y escritorio.
- **Ficha de equipo** con estadísticas y todos sus partidos, por temporada. Casi cualquier nombre de equipo de la app se puede tocar.
- **Celebración de nuevo líder** con confeti en canvas cuando alguien alcanza la cima.
- Soporte **multitemporada**: las temporadas anteriores se conservan y se pueden consultar.

### 🎮 Jornada en juego y simulador
- Introduce los puntos fantasy de cada equipo y la tabla se recalcula **al instante**, con el marcador de cada partido en directo.
- En las jornadas de caos, cada equipo muestra cuántos puntos reales sumaría.

### 🔮 Proyección de la liga
- **Trayectoria prevista** de las posiciones hasta la jornada 38, en un gráfico SVG con líneas continuas (lo ya jugado) y discontinuas (lo previsto).
- **Clasificación prevista** en varios hitos: ahora, jornada 36, caos y final.
- **«¿Qué necesita un equipo?»**: eliges un equipo y una posición objetivo, y la app calcula si ya la tiene, si es asumible o si es imposible, y lo traduce a algo tangible, por ejemplo cuántos empates tendría que convertir en victoria.

### 🎴 Curiosidades
**19 tarjetas** de récords calculados a partir del histórico: Artillería pesada, El muro, Imparables, Rey de la cima, Paliza del año, Robo del siglo, Matagigantes, Farolillo rojo, Jornada de leyenda… Cada una abre su **top 3** con gráficos de barras interactivos, y hay una tabla con todos los puntos fantasy acumulados.

### 🗓️ Calendario, histórico y comparador
- **Calendario** completo de la temporada, con filtro por equipo y las jornadas ya jugadas colapsables.
- **Histórico** en forma de línea de tiempo, jornada a jornada.
- **Comparador cara a cara**: barras comparativas, enfrentamientos directos, próxima vez que se cruzan y quién rindió mejor en cada jornada.
- **Evolución de posiciones** de toda la liga, con leyenda interactiva para seguir a un solo equipo.

### 🔔 Avisos y notificaciones push
- **Campana de avisos** dentro de la app, con contador de no leídos.
- **Notificaciones push reales**: llegan al móvil aunque la app esté cerrada o la pantalla apagada.
- Aviso automático cuando se publica una jornada nueva y avisos personalizados que escribe el administrador.

### 📲 Instalable y offline
- Se instala como app en Android (con el aviso de instalación nativo) y en iOS (con una guía paso a paso).
- Funciona **sin conexión** gracias al *service worker*.
- Respeta las zonas seguras del móvil (notch) y la preferencia de movimiento reducido del sistema.

---

## 🏗️ Arquitectura

```mermaid
flowchart LR
    A["📱 Navegador / PWA<br/>GitHub Pages"] -- "GET /liga" --> B["☁️ Cloudflare Worker<br/>API propia"]
    B --- C[("Workers KV<br/>datos de la liga")]
    B --- D[("Workers KV<br/>suscripciones push")]
    E["🔒 Panel de administración<br/>(privado, en local)"] -- "publica datos y envía push" --> B
    B -- "Web Push cifrado (VAPID)" --> F["Servicios push<br/>de Google / Apple / Mozilla"]
    F --> G["🔔 Móvil del usuario<br/>Service Worker"]
```

1. `loader.js` pide los datos de la liga a la API y los deja en memoria.
2. `calc.js` calcula clasificaciones, estadísticas, calendario y predicción con esos datos.
3. `index.html` lo pinta todo y el *service worker* guarda los archivos en caché.
4. El administrador actualiza los datos desde un **panel privado**. Al publicar, el panel detecta lo nuevo (una jornada o un aviso) y dispara las notificaciones push a los dispositivos suscritos.

### 📂 Estructura del repositorio

| Archivo | Función |
|---|---|
| `index.html` | Interfaz completa de la aplicación en un solo archivo |
| `loader.js` | Carga de los datos de la liga desde la API |
| `calc.js` | Lógica pura: clasificación, conversión de puntos a goles, calendario, estadísticas y modelo de predicción |
| `sw.js` | Service worker: estrategia de caché, uso sin conexión y recepción de notificaciones push |
| `manifest.json` | Configuración de la PWA: nombre, iconos y colores |
| `equipos/` | Escudos de los equipos |

> El panel de administración y el código del Worker **no están en este repositorio**.

---

## 🧠 Detalles técnicos

### Modelo de predicción
La proyección no es un simple «a este ritmo»: es un pequeño modelo estadístico escrito a mano en `calc.js`.

1. Para cada equipo se estima su **media de puntos fantasy**, combinando el histórico completo (60 %) con sus **últimas 6 jornadas** (40 %), para recoger la forma reciente.
2. Se calcula una **desviación típica** común a toda la liga, acotada a un rango razonable.
3. Con una **distribución normal** (función de error implementada a mano) se obtiene la **probabilidad de cada resultado en goles** de un equipo.
4. Combinando las distribuciones de dos rivales se calculan los **puntos de tabla esperados** de cada partido pendiente. En las jornadas caos se aplica la regla propia de ese modo.
5. La trayectoria resultante añade pequeñas variaciones **deterministas** con un generador pseudoaleatorio con semilla derivada del estado de la tabla, para que el gráfico sea realista pero estable: mismos datos, misma proyección.

### Calendario deducido
Los cruces que aún no se han fijado se **deducen automáticamente**: como se juega una liguilla de todos contra todos, los enfrentamientos se repiten en ciclos de `n − 1` jornadas (9 con 10 equipos). La app detecta el ciclo a partir de lo ya jugado y marca esos cruces como «previstos» hasta que se confirman.

### Service worker
- **Red primero** para la navegación, JS, JSON y HTML, con caché como respaldo si no hay conexión. Siempre se sirve la versión más reciente cuando hay red.
- **Caché primero con refresco en segundo plano** para imágenes y fuentes.
- Gestión de versiones de caché, con limpieza de las antiguas al activarse.

### Notificaciones push implementadas desde cero
El estándar **Web Push** (RFC 8030, 8291 y 8292) está implementado **sin librerías** dentro del Worker, usando únicamente la API Web Crypto:
- Firma **VAPID** con ES256 (JWT).
- Cifrado del mensaje con **ECDH + HKDF + AES-128-GCM** (`aes128gcm`).
- Envío de los mensajes con prioridad alta para que lleguen con el móvil en reposo.
- **Limpieza automática** de las suscripciones caducadas.
- Re-registro del dispositivo cada vez que se vuelve a abrir la app, y detección de cambios de clave del servidor.

### Seguridad
- La API solo acepta peticiones del **origen de la web desplegada** (CORS restringido).
- Los endpoints de administración exigen un **token** y lo comparan en tiempo constante.
- Las claves privadas y el token viven como **secretos** en Cloudflare, nunca en el código.
- El contenido que muestra la interfaz se escapa antes de insertarse en el HTML.

---

## 🛠️ Stack

| Capa | Tecnología |
|---|---|
| Interfaz | HTML5, CSS3 (Grid, Flexbox, *container queries*, variables CSS), JavaScript ES2020 |
| Gráficos | SVG generado por código y canvas, sin librerías |
| App instalable | Web App Manifest + Service Worker |
| Backend | Cloudflare Workers |
| Datos | Cloudflare Workers KV |
| Notificaciones | Web Push, VAPID y Web Crypto API |
| Despliegue | GitHub Pages |

---

## 🚀 Ejecutarlo

La aplicación consume una API privada que **solo responde a la web desplegada**, así que el código no arranca en local sin acceso a ella. Lo más sencillo es probar la [demo en vivo](https://juancr21.github.io/liga-imperium/) e instalarla desde el navegador del móvil.

---

## 👤 Autor

**Juan Chicharro Ruiz** · [GitHub](https://github.com/JuanCR21)

Proyecto personal creado para la liga fantasy de mi grupo de amigos.