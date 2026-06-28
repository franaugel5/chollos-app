# ChollOS

Vitrina de ofertas de Mercado Libre con panel de administración: pegás el link de un producto de ML, el sistema busca automáticamente título, precio e imagen, y lo agrega a tu vitrina pública con tu link de afiliado.

No tiene dependencias externas (no usa Express, ni base de datos externa) — corre con Node.js puro, así que no hay nada que pueda fallar al instalar.

---

## 1. Probarlo en tu computadora (opcional, antes de subirlo)

Necesitás tener [Node.js](https://nodejs.org) instalado (versión 18 o más nueva).

1. Abrí una terminal en esta carpeta.
2. Corré:
   ```
   npm start
   ```
3. Abrí en el navegador: `http://localhost:3000` (vitrina) y `http://localhost:3000/admin.html` (panel admin).

---

## 2. Subirlo a internet gratis con Render (paso a paso)

### Paso 1 — Subí esta carpeta a GitHub
1. Creá una cuenta en [github.com](https://github.com) si no tenés.
2. Creá un repositorio nuevo (botón verde "New").
3. Subí todos los archivos de esta carpeta a ese repositorio (podés arrastrar los archivos directo desde la web de GitHub si es tu primera vez, usando "uploading an existing file").

### Paso 2 — Conectá Render
1. Creá una cuenta gratis en [render.com](https://render.com) (podés entrar con tu cuenta de GitHub directamente).
2. Click en **"New +"** → **"Web Service"**.
3. Elegí el repositorio que subiste.
4. Configurá:
   - **Build Command:** dejalo vacío (no hace falta, no hay dependencias)
   - **Start Command:** `node server.js`
   - **Plan:** Free
5. Click en **"Create Web Service"**.

A los pocos minutos Render te da una URL pública (algo como `https://chollos-app.onrender.com`). Esa es tu página, visible para cualquiera.

> ⚠️ **Importante sobre el plan gratis de Render:** los servicios gratuitos "se duermen" tras un rato sin visitas y tardan unos segundos en reactivarse con la primera visita del día. Para un proyecto que recién arranca está bien; si más adelante crece, conviene pasar a un plan pago para que esté siempre activo.

> ⚠️ **Sobre los datos guardados:** este proyecto guarda los productos en un archivo (`data/productos.json`). En el plan gratis de Render, ese archivo **se puede borrar cada vez que el servicio se reinicia** (no tiene almacenamiento permanente). Para empezar y probar está perfecto. Si tu catálogo crece y no querés perder productos, avisame y migramos esto a una base de datos persistente (es un cambio chico).

---

## 3. Cómo usarlo día a día

1. Entrá a `tu-url.onrender.com/admin.html`.
2. Pegá el link del producto de Mercado Libre (el de la publicación normal).
3. Pegá tu link de afiliado de ese mismo producto (el que generás desde la barra de afiliados de ML, una vez aprobado en el programa).
4. Click en **"Buscar y agregar producto"** — el título, precio e imagen se completan solos.
5. El producto ya aparece en tu vitrina pública (`tu-url.onrender.com`).

Para borrar un producto, lo hacés desde el mismo panel de admin, en la lista de abajo.

---

## 4. Estructura del proyecto

```
chollos-app/
├── server.js          → servidor (rutas API + archivos estáticos)
├── mercadolibre.js     → lógica para extraer ID y consultar la API de ML
├── db.js               → guardado/lectura de productos (archivo JSON)
├── data/
│   └── productos.json  → "base de datos" de productos
├── public/
│   ├── index.html      → vitrina pública
│   └── admin.html       → panel de administración
└── package.json
```

---

## 5. Seguridad: el panel de admin no tiene contraseña

Tal como está, cualquiera que conozca la URL `/admin.html` puede agregar o borrar productos. Para un proyecto chico y de prueba esto puede ser aceptable, pero antes de compartir la URL públicamente en redes, conviene agregarle una contraseña simple. Si querés, te ayudo a agregar eso después.
