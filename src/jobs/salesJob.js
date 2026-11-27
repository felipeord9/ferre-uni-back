const {
  actualizarCache,
  inicializarCache
} = require("../services/salesCacheService");

const iniciarVentasJob = async () => {

  console.log("Iniciando servicio de ventas...");

  // Cargar archivo existente o generar primera caché
  try {
    await inicializarCache();
  } catch (error) {
    console.error(
      "Error inicializando caché de ventas:",
      error
    );
  }

};

module.exports = iniciarVentasJob;
