// =====================================================================
// db.js
// Persistencia simple basada en un archivo JSON.
// Suficiente para arrancar; si el catálogo crece mucho, se puede
// migrar a una base real (Postgres/SQLite) sin cambiar el resto del código,
// porque la API de arriba (listar/agregar/eliminar/actualizar) se mantiene igual.
// =====================================================================

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ARCHIVO = path.join(__dirname, 'data', 'productos.json');

function asegurarArchivo() {
  const carpeta = path.dirname(ARCHIVO);
  if (!fs.existsSync(carpeta)) fs.mkdirSync(carpeta, { recursive: true });
  if (!fs.existsSync(ARCHIVO)) fs.writeFileSync(ARCHIVO, '[]', 'utf-8');
}

function leerTodo() {
  asegurarArchivo();
  const contenido = fs.readFileSync(ARCHIVO, 'utf-8');
  try {
    return JSON.parse(contenido);
  } catch {
    return [];
  }
}

function guardarTodo(productos) {
  fs.writeFileSync(ARCHIVO, JSON.stringify(productos, null, 2), 'utf-8');
}

function listar() {
  return leerTodo().sort((a, b) => new Date(b.creadoEn) - new Date(a.creadoEn));
}

function agregar(producto) {
  const productos = leerTodo();
  const nuevo = {
    id: crypto.randomUUID(),
    creadoEn: new Date().toISOString(),
    ...producto,
  };
  productos.push(nuevo);
  guardarTodo(productos);
  return nuevo;
}

function eliminar(id) {
  const productos = leerTodo();
  const restantes = productos.filter((p) => p.id !== id);
  if (restantes.length === productos.length) return false;
  guardarTodo(restantes);
  return true;
}

function actualizar(id, cambios) {
  const productos = leerTodo();
  const idx = productos.findIndex((p) => p.id === id);
  if (idx === -1) return null;
  productos[idx] = { ...productos[idx], ...cambios };
  guardarTodo(productos);
  return productos[idx];
}

module.exports = { listar, agregar, eliminar, actualizar };
