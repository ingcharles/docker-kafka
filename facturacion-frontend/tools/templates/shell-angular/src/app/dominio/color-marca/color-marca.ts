// Paleta derivada de un solo color de marca (por ejemplo, el de la empresa guardado en la base).
// Del color se calculan el fondo suave, el texto que va encima (contraste AA) y la versión del tema oscuro.
export interface TonosMarca {
  marca: string;
  contraste: string;
  suave: string;
}

export interface PaletaMarca {
  claro: TonosMarca;
  oscuro: TonosMarca;
}

type Rgb = readonly [number, number, number];

const COLOR_HEXADECIMAL = /^#?([0-9a-f]{6})$/i;
const BLANCO: Rgb = [255, 255, 255];
const NEGRO: Rgb = [0, 0, 0];
const SUPERFICIE_OSCURA: Rgb = [22, 26, 46];
const PROPORCION_SUAVE_CLARO = 0.88;
const PROPORCION_CLARA_OSCURO = 0.35;
const PROPORCION_SUAVE_OSCURO = 0.75;
const MAXIMO_CANAL = 255;
const BASE_HEXADECIMAL = 16;
const UMBRAL_LINEAL = 0.03928;
const DIVISOR_LINEAL = 12.92;
const DESPLAZAMIENTO_GAMMA = 0.055;
const DIVISOR_GAMMA = 1.055;
const EXPONENTE_GAMMA = 2.4;
const PESOS_LUMINANCIA: Rgb = [0.2126, 0.7152, 0.0722];
const AJUSTE_CONTRASTE = 0.05;

/** `null` si el texto no es un color `#rrggbb` (con o sin `#`). */
export function derivarPaleta(colorHexadecimal: string): PaletaMarca | null {
  const coincidencia = COLOR_HEXADECIMAL.exec(colorHexadecimal.trim());
  if (!coincidencia) {
    return null;
  }
  const marca = convertirARgb(coincidencia[1]);
  const marcaOscuro = mezclar(marca, BLANCO, PROPORCION_CLARA_OSCURO);
  return {
    claro: {
      marca: convertirAHexadecimal(marca),
      contraste: elegirTextoLegible(marca),
      suave: convertirAHexadecimal(mezclar(marca, BLANCO, PROPORCION_SUAVE_CLARO)),
    },
    oscuro: {
      marca: convertirAHexadecimal(marcaOscuro),
      contraste: elegirTextoLegible(marcaOscuro),
      suave: convertirAHexadecimal(mezclar(marca, SUPERFICIE_OSCURA, PROPORCION_SUAVE_OSCURO)),
    },
  };
}

/** Razón de contraste WCAG entre dos colores (1 a 21). */
export function calcularContraste(a: string, b: string): number {
  const [claro, oscuro] = [calcularLuminancia(convertirARgb(a)), calcularLuminancia(convertirARgb(b))].sort((x, y) => y - x);
  return (claro + AJUSTE_CONTRASTE) / (oscuro + AJUSTE_CONTRASTE);
}

function elegirTextoLegible(fondo: Rgb): string {
  const hexadecimal = convertirAHexadecimal(fondo);
  const blanco = convertirAHexadecimal(BLANCO);
  const negro = convertirAHexadecimal(NEGRO);
  return calcularContraste(hexadecimal, blanco) >= calcularContraste(hexadecimal, negro) ? blanco : negro;
}

function mezclar(color: Rgb, con: Rgb, proporcionDelOtro: number): Rgb {
  const mezclarCanal = (i: 0 | 1 | 2): number => Math.round(color[i] * (1 - proporcionDelOtro) + con[i] * proporcionDelOtro);
  return [mezclarCanal(0), mezclarCanal(1), mezclarCanal(2)];
}

function calcularLuminancia(color: Rgb): number {
  return color
    .map((canal) => {
      const c = canal / MAXIMO_CANAL;
      return c <= UMBRAL_LINEAL ? c / DIVISOR_LINEAL : ((c + DESPLAZAMIENTO_GAMMA) / DIVISOR_GAMMA) ** EXPONENTE_GAMMA;
    })
    .reduce((suma, c, i) => suma + c * PESOS_LUMINANCIA[i], 0);
}

function convertirARgb(hexadecimal: string): Rgb {
  const limpio = hexadecimal.replace('#', '');
  const leerCanal = (inicio: number): number => parseInt(limpio.slice(inicio, inicio + 2), BASE_HEXADECIMAL);
  return [leerCanal(0), leerCanal(2), leerCanal(4)];
}

function convertirAHexadecimal(color: Rgb): string {
  return `#${color.map((c) => c.toString(BASE_HEXADECIMAL).padStart(2, '0')).join('')}`;
}
