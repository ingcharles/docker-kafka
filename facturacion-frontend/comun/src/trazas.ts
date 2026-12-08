// Encabezado W3C `traceparent` para que el backend enlace la petición del navegador con su traza.
const VERSION = '00';
const MUESTREADO = '01';
const BYTES_ID_TRAZA = 16;
const BYTES_ID_TRAMO = 8;
const BASE_HEXADECIMAL = 16;
const DIGITOS_POR_BYTE = 2;

export type GeneradorBytes = (cantidad: number) => Uint8Array;

const generarBytesAleatorios: GeneradorBytes = (cantidad) => crypto.getRandomValues(new Uint8Array(cantidad));

export function crearTraceparent(generar: GeneradorBytes = generarBytesAleatorios): string {
  return `${VERSION}-${convertirAHexadecimal(generar(BYTES_ID_TRAZA))}-${convertirAHexadecimal(generar(BYTES_ID_TRAMO))}-${MUESTREADO}`;
}

function convertirAHexadecimal(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(BASE_HEXADECIMAL).padStart(DIGITOS_POR_BYTE, '0')).join('');
}
