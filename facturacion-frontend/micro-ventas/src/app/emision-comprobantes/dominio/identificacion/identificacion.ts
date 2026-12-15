// La regla vive en comun (la comparten emisión y clientes); este archivo la expone al dominio de la factura.
export {
  armarErrorLongitud,
  ERROR_CONSUMIDOR_FINAL,
  ERROR_IDENTIFICACION_VACIA,
  ERROR_NUMERO_CONSUMIDOR_FINAL,
  ERROR_TIPO_IDENTIFICACION,
  esConsumidorFinal,
  IDENTIFICACION_CONSUMIDOR_FINAL,
  RAZON_SOCIAL_CONSUMIDOR_FINAL,
  TIPO_CEDULA,
  TIPO_CONSUMIDOR_FINAL,
  TIPO_IDENTIFICACION_EXTERIOR,
  TIPO_PASAPORTE,
  TIPO_RUC,
  validarIdentificacion,
} from '@facturacion-frontend/comun';
