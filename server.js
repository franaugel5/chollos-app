// =====================================================================
// ChollOS — servidor backend (sin dependencias externas)
// Usa solo módulos nativos de Node.js (http, fs, path) para que
// funcione en cualquier hosting sin pasos extra de instalación.
// =====================================================================

const http = require('http');
const fs = require('fs');
const path = require('path');
const productosDB = require('./db');
const { extraerItemId, obtenerDatosDeML } = require('./mercadolibre');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
};

function enviarJSON(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

function leerBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 1e6) req.destroy(); // límite simple anti-abuso
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch {
        reject(new Error('JSON inválido'));
      }
    });
    req.on('error', reject);
  });
}

function servirArchivoEstatico(req, res) {
  let rutaSolicitada = req.url.split('?')[0];
  if (rutaSolicitada === '/') rutaSolicitada = '/index.html';

  const rutaCompleta = path.join(PUBLIC_DIR, rutaSolicitada);

  // Evitar path traversal fuera de /public
  if (!rutaCompleta.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    return res.end('Prohibido');
  }

  fs.readFile(rutaCompleta, (err, contenido) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      return res.end('No encontrado');
    }
    const ext = path.extname(rutaCompleta);
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    res.end(contenido);
  });
}

const server = http.createServer(async (req, res) => {
  const { method, url } = req;

  try {
    // ---------- GET /api/productos ----------
    if (method === 'GET' && url === '/api/productos') {
      return enviarJSON(res, 200, productosDB.listar());
    }

    // ---------- POST /api/productos ----------
    if (method === 'POST' && url === '/api/productos') {
      const body = await leerBody(req);
      const { link, linkAfiliado } = body;

      if (!link || typeof link !== 'string') {
        return enviarJSON(res, 400, { error: 'Falta el link de Mercado Libre.' });
      }

      const itemId = await extraerItemId(link);
      if (!itemId) {
        return enviarJSON(res, 400, {
          error: 'No pude identificar el ID del producto en ese link. Verificá que sea un link de un producto de Mercado Libre.'
        });
      }

      let datos;
      try {
        datos = await obtenerDatosDeML(itemId);
      } catch (errML) {
        if (errML.codigo === 'ML_REQUIERE_AUTENTICACION') {
          return enviarJSON(res, 502, {
            error: 'Mercado Libre está pidiendo autenticación para consultar este producto (ya no alcanza con un link público). Esto pasa con algunos tipos de publicación. Para seguir necesitamos conectar tu cuenta de ML con un token de la API — avisame y lo configuramos juntos.'
          });
        }
        throw errML;
      }

      if (!datos) {
        return enviarJSON(res, 404, { error: 'Mercado Libre no devolvió datos para ese producto. Puede que ya no esté activo.' });
      }

      const producto = productosDB.agregar({
        itemId,
        titulo: datos.titulo,
        precio: datos.precio,
        precioAnterior: datos.precioAnterior,
        imagen: datos.imagen,
        permalink: datos.permalink,
        vendidos: datos.vendidos,
        linkAfiliado: linkAfiliado && linkAfiliado.trim() ? linkAfiliado.trim() : datos.permalink,
      });

      return enviarJSON(res, 201, producto);
    }

    // ---------- DELETE /api/productos/:id ----------
    if (method === 'DELETE' && url.startsWith('/api/productos/')) {
      const id = url.split('/').pop();
      const eliminado = productosDB.eliminar(id);
      if (!eliminado) return enviarJSON(res, 404, { error: 'Producto no encontrado.' });
      return enviarJSON(res, 200, { ok: true });
    }

    // ---------- PATCH /api/productos/:id ----------
    if (method === 'PATCH' && url.startsWith('/api/productos/')) {
      const id = url.split('/').pop();
      const cambios = await leerBody(req);
      const actualizado = productosDB.actualizar(id, cambios);
      if (!actualizado) return enviarJSON(res, 404, { error: 'Producto no encontrado.' });
      return enviarJSON(res, 200, actualizado);
    }

    // ---------- Archivos estáticos (frontend) ----------
    if (method === 'GET') {
      return servirArchivoEstatico(req, res);
    }

    enviarJSON(res, 404, { error: 'Ruta no encontrada.' });
  } catch (err) {
    console.error('Error en request:', err.message);
    enviarJSON(res, 500, {
      error: 'No pudimos procesar ese link. Probá pegando el link normal de la publicación (el que aparece en la barra del navegador al ver el producto), en lugar de un link corto.'
    });
  }
});

server.listen(PORT, () => {
  console.log(`ChollOS corriendo en http://localhost:${PORT}`);
});
