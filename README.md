# NINJACK · Portafolio

Portafolio interactivo de **Ninjack**: modelado 3D (high & low poly), texturizado,
mundos e historias y planos cinematográficos. Incluye visores 3D en tiempo real
de los modelos de la carpeta `Modelos 3d`.

---

## Cómo verlo

Los navegadores no permiten cargar los `.fbx` directamente desde el disco
(`file://`), así que se necesita un servidor local:

1. Doble clic en **`iniciar.bat`** (Windows).
2. Abre **http://localhost:8123** en tu navegador.

> Si prefieres otro puerto, edita `$port = 8123` en `server.ps1`.

---

## Estructura de la carpeta

```
Portafolio/
├── index.html          ← página principal (todo el contenido en español)
├── css/
│   └── styles.css      ← estilos. ARREGLA COLORES Y TAMAÑOS AQUÍ (variables :root)
├── js/
│   ├── main.js         ← menú, animaciones, typewriter, fondo, copiar correo
│   ├── viewer.js       ← visores 3D (three.js + FBXLoader)
│   └── vendor/         ← three.js local (funciona sin internet)
├── Modelos 3d/         ← tus modelos (no tocar nombres si no actualizas el código)
│   ├── RunnerLowPoly.fbx
│   ├── RunnerHighPoly.fbx
│   ├── Motosierra.fbx
│   └── Fusil.fbx
├── server.ps1          ← servidor local
├── iniciar.bat         ← atajo para arrancar el servidor
└── README.md
```

---

## Cómo modificar cosas

### Textos
Todo el texto está en `index.html`:
- **Hero**: bloque `<section class="hero">`. Las frases que escriben y borran
  están en `js/main.js` → arreglo `phrases`.
- **Sobre mí**: sección `#about` (Escuela Da Vinci, carrera y ubicación).
- **Lo que hago**: tarjetas dentro de `<div class="cards">`.
- **Herramientas**: bloques `<div class="tool">`. El ancho de la barra es el
  `style="--w:88%"`.
- **Modelos 3D**: bloques `<div class="viewer">`.
- **Contacto**: sección `#contact` (Instagram y Gmail).

### Colores
En `css/styles.css`, arriba de todo:

```css
:root {
  --accent: #ff4d2e;   /* naranja-rojo principal */
  --accent-2: #ffb01f; /* ámbar secundario */
  --bg: #08090d;       /* fondo */
}
```

### Agregar o cambiar modelos 3D
1. Copia el `.fbx` dentro de `Modelos 3d/`.
2. En `js/viewer.js` registra la ruta en el objeto `MODELS`:

```js
const MODELS = {
  runner:   { low: 'Modelos%203d/RunnerLowPoly.fbx', high: 'Modelos%203d/RunnerHighPoly.fbx' },
  motosierra: { low: 'Modelos%203d/Motosierra.fbx' },
  // nuevo:
  miModelo:   { low: 'Modelos%203d/MiModelo.fbx' },
};
```

3. Agrega el bloque del visor en `index.html` (copiar el de `motosierra` y
   cambiar `data-viewer="motosierra"` por `data-viewer="miModelo"` y
   `data-loader` / `data-stat` igual).

> Nota: los espacios en nombres de archivo se escriben como `%20`
> (`Modelos%203d/...`).

### Secciones nuevas
Copia un bloque `<section class="section">` completo en `index.html` y, si
quieres que aparezca en el menú, agrega un enlace en `<nav class="nav__links">`.

---

## Detalles técnicos

- **three.js** está guardado en `js/vendor/` → no necesita internet para el 3D
  (solo las tipografías de Google Fonts, con respaldo si no hay conexión).
- Los visores arrancan **solo cuando se acercan a la pantalla** (rendimiento).
- Estadísticas en vivo: triángulos y vértices reales de cada modelo
  (Runner: ~11.425 tris en low poly vs ~1.129.616 en high poly).
- Controles por visor: orbitar arrastrando, zoom con la rueda, **wireframe**,
  **rotación automática** y **reiniciar vista**.
- Diseño responsive (menú hamburguesa en móvil) y respeta
  `prefers-reduced-motion`.

## Publicarlo

Sube la carpeta a cualquier hosting estático (GitHub Pages, Netlify, Vercel,
itch.io, etc.). No hay build ni dependencias: es HTML/CSS/JS puro.
