// =====================================================================
// mercadolibre.js
// Funciones para extraer el ID de un producto desde su URL y
// consultar la API pública de Mercado Libre.
// =====================================================================

/**
 * Busca un ID de ítem (ej: "MLA1234567890") dentro de un string de URL,
 * sin seguir redirecciones. Soporta los formatos:
 *  - https://www.mercadolibre.com.ar/p/MLA12345678
 *  - https://articulo.mercadolibre.com.ar/MLA-1234567890-titulo-del-producto-_JM
 *  - https://www.mercadolibre.com.mx/producto-x/p/MLM987654
 */
function buscarIdEnTexto(url) {
  // Formato /p/MLA12345678 (página de "producto" agrupado/catálogo)
  let match = url.match(/\/p\/(ML[A-Z]+\d+)/i);
  if (match) return match[1].toUpperCase();

  // Formato /up/MLAU141277299 (user product, común al entrar desde
  // buscador, recomendaciones, o el feed principal de ML)
  match = url.match(/\/up\/(ML[A-Z]+\d+)/i);
  if (match) return match[1].toUpperCase();

  // Formato MLA-1234567890-... (publicación clásica)
  match = url.match(/(ML[A-Z])-(\d{6,})/i);
  if (match) return `${match[1].toUpperCase()}${match[2]}`;

  return null;
}

/**
 * Extrae el ID de un ítem a partir de cualquier link de Mercado Libre,
 * incluyendo links cortos de afiliado que no muestran el ID directamente
 * en la URL (ej: https://meli.la/XXXXXXX, https://mercadolibre.com.ar/sec/XXXXXXX).
 * Para esos casos, sigue la redirección hasta encontrar la URL final.
 */
async function extraerItemId(url) {
  try {
    const limpio = url.trim();

    // 1. Intentar encontrar el ID directo en el link tal como vino
    const idDirecto = buscarIdEnTexto(limpio);
    if (idDirecto) return idDirecto;

    // 2. Si no se encontró (típico de links cortos como meli.la o /sec/XXXX),
    //    seguimos la cadena de redirecciones hasta la URL final.
    if (/^https?:\/\//i.test(limpio)) {
      const idDesdeRedireccion = await seguirRedireccionYBuscarId(limpio);
      if (idDesdeRedireccion) return idDesdeRedireccion;
    }

    return null;
  } catch {
    return null;
  }
}

/**
 * Sigue manualmente la cadena de redirects (hasta un máximo) para
 * encontrar el ID de producto en la URL final, sin descargar el body
 * completo de la página en cada salto.
 */
async function seguirRedireccionYBuscarId(urlInicial, maxSaltos = 5) {
  let urlActual = urlInicial;

  for (let i = 0; i < maxSaltos; i++) {
    const resp = await fetch(urlActual, { redirect: 'manual' });

    // Si esta URL ya trae el ID, lo devolvemos
    const idEnUrlActual = buscarIdEnTexto(urlActual);
    if (idEnUrlActual) return idEnUrlActual;

    const siguiente = resp.headers.get('location');
    if (!siguiente) break;

    // El header "location" puede ser relativo; lo resolvemos contra la URL actual
    urlActual = new URL(siguiente, urlActual).toString();
  }

  // Última chance: revisar la URL final a la que llegamos
  return buscarIdEnTexto(urlActual);
}

/**
 * Determina el site_id (país) a partir del prefijo del item ID,
 * por si lo necesitamos para armar el link público de respaldo.
 */
const SITIOS = {
  MLA: 'mercadolibre.com.ar',
  MLM: 'mercadolibre.com.mx',
  MLB: 'mercadolivre.com.br',
  MLC: 'mercadolibre.cl',
  MLU: 'mercadolibre.com.uy',
  MCO: 'mercadolibre.com.co',
  MPE: 'mercadolibre.com.pe',
};

/**
 * Consulta la API pública de Mercado Libre para un item ID
 * y devuelve los campos que nos interesan, normalizados.
 */
async function obtenerDatosDeML(itemId) {
  const resp = await fetch(`https://api.mercadolibre.com/items/${itemId}`);

  if (!resp.ok) {
    if (resp.status === 404) return null;
    if (resp.status === 403 || resp.status === 401) {
      const err = new Error('ML_REQUIERE_AUTENTICACION');
      err.codigo = 'ML_REQUIERE_AUTENTICACION';
      throw err;
    }
    throw new Error(`Mercado Libre respondió con status ${resp.status}`);
  }

  const data = await resp.json();

  const imagen =
    (data.pictures && data.pictures[0] && data.pictures[0].secure_url) ||
    data.thumbnail ||
    null;

  // ML no siempre expone "precio original" en este endpoint público;
  // si existe un descuento lo tomamos de original_price, sino lo dejamos null
  const precioAnterior = data.original_price && data.original_price > data.price
    ? data.original_price
    : null;

  const prefijo = itemId.slice(0, 3);
  const dominio = SITIOS[prefijo] || 'mercadolibre.com';

  return {
    titulo: data.title,
    precio: data.price,
    precioAnterior,
    imagen,
    permalink: data.permalink || `https://www.${dominio}/p/${itemId}`,
    vendidos: data.sold_quantity != null ? `+${data.sold_quantity} vendidos` : null,
  };
}

module.exports = { extraerItemId, obtenerDatosDeML };
