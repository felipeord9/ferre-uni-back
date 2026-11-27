
const fs = require("fs/promises");
const path = require("path");

const SalesService = require("./salesService");

// Rutas de los archivos
const CACHE_DIR = path.join(__dirname, "../../cache");
const CACHE_FILE = path.join(CACHE_DIR, "sales.json");
const TEMP_FILE = path.join(CACHE_DIR, "sales.tmp.json");

// Caché en memoria
let saleCache = null;

// Evitar dos actualizaciones simultáneas
let actualizando = false;

// 1. Cargar archivo JSON a memoria
const cargarCache = async () => {
  try {
    const contenido = await fs.readFile(CACHE_FILE, "utf8");

    if (!contenido || !contenido.trim()) {
      console.warn("El archivo de caché de ventas está vacío.");
      return null;
    }

    saleCache = JSON.parse(contenido);

    console.log(
      `Ventas cargadas desde archivo: ${saleCache.tama} registros`
    );

    return saleCache;

  } catch (error) {
    if (error.code === "ENOENT") {
      console.log("No existe archivo de caché de ventas.");
    } else if (error instanceof SyntaxError) {
      console.error(
        "El archivo sales.json está incompleto o tiene JSON inválido."
      );
    } else {
      console.error("Error leyendo archivo de ventas:", error);
    }

    saleCache = null;
    return null;
  }
};

// 2. Ejecutar consulta SQL y actualizar archivo
const actualizarCache = async () => {

  if (actualizando) {
    console.log("Ya existe una actualización en ejecución.");
    return saleCache;
  }

  actualizando = true;

  try {
    console.log("==================================");
    console.log("INICIANDO ACTUALIZACIÓN VENTAS");
    console.log("==================================");

    // Ejecutar consulta SQL
    const data = await SalesService.find();

    // Validar respuesta
    if (!Array.isArray(data)) {
      throw new Error("La consulta no devolvió un arreglo válido.");
    }

    // Construir resultado
    const resultado = {
      status: "OK",
      tama: data.length,
      data,
      updatedAt: new Date().toISOString()
    };

    // Crear carpeta si no existe
    await fs.mkdir(CACHE_DIR, {
      recursive: true
    });

    // Guardar archivo temporal
    await fs.writeFile(
      TEMP_FILE,
      JSON.stringify(resultado),
      "utf8"
    );

    // Reemplazar archivo anterior
    await fs.rename(TEMP_FILE, CACHE_FILE);

    // Actualizar memoria
    saleCache = resultado;

    console.log("VENTAS ACTUALIZADO CORRECTAMENTE");
    console.log(`Total registros: ${resultado.tama}`);
    console.log(`Fecha: ${resultado.updatedAt}`);

    return resultado;

  } catch (error) {
    console.error("ERROR ACTUALIZANDO VENTAS:", error);

    // Conservar la última caché válida
    throw error;

  } finally {
    actualizando = false;
  }
};

// 3. Obtener ventas para los usuarios
const obtenerVentas = async () => {

  // Si ya está en memoria, devolver inmediatamente
  if (saleCache) {
    return saleCache;
  }

  // Si no está en memoria, leer archivo
  return await cargarCache();
};

// 4. Inicializar caché al arrancar backend
const inicializarCache = async () => {

  await fs.mkdir(CACHE_DIR, {
    recursive: true
  });

  const cache = await cargarCache();

  // Si existe archivo, no consultar SQL
  if (cache) {
    console.log("Caché de ventas disponible.");
    return cache;
  }

  // Si no existe, generar primera caché
  console.log("No existe caché. Generando primera carga...");

  return await actualizarCache();
};

// 5. Funcion para Guardar caché 
const guardarCache = async (resultado) => {
  await fs.mkdir(CACHE_DIR, {
    recursive: true
  });

  await fs.writeFile(
    TEMP_FILE,
    JSON.stringify(resultado),
    "utf8"
  );

  await fs.rename(TEMP_FILE, CACHE_FILE);

  // Actualizar también la caché en memoria
  saleCache = resultado;

  return resultado;
};

// 6. Agregar ventas nuevas a la cache
const agregarVentasCache = async (nuevasVentas) => {
  if (!Array.isArray(nuevasVentas) || nuevasVentas.length === 0) {
    return saleCache;
  }

  // Si no está cargada en memoria, intentar cargarla
  if (!saleCache) {
    await cargarCache();
  }

  // Si no existe caché, consultar la base de datos completa
  if (!saleCache || !Array.isArray(saleCache.data)) {
    return await actualizarCache();
  }

  if (actualizando) {
    throw new Error(
      "La caché de ventas se está actualizando. Intenta nuevamente."
    );
  }

  actualizando = true;

  try {
    const resultado = {
      status: "OK",
      tama: saleCache.data.length + nuevasVentas.length,
      data: [
        ...saleCache.data,
        ...nuevasVentas
      ],
      updatedAt: new Date().toISOString()
    };

    await guardarCache(resultado);

    console.log("Nuevas ventas agregadas a la caché.");
    console.log(`Total registros: ${resultado.tama}`);

    return resultado;

  } finally {
    actualizando = false;
  }
};

module.exports = {
  cargarCache,
  actualizarCache,
  obtenerVentas,
  inicializarCache,
  guardarCache,
  agregarVentasCache,
};
