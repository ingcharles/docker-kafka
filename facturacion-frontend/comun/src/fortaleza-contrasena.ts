// Fortaleza de una contraseña, para orientar a la persona mientras escribe. La API solo exige la longitud
// (LONGITUD_MINIMA a LONGITUD_MAXIMA); el resto son recomendaciones que suben el nivel.

export const LONGITUD_MINIMA_CONTRASENA = 8;
export const LONGITUD_MAXIMA_CONTRASENA = 72;
export const LONGITUD_RECOMENDADA_CONTRASENA = 12;

/** Caracteres especiales que se sugieren (cualquier símbolo imprimible cuenta, estos son los más fáciles de teclear). */
export const CARACTERES_ESPECIALES = '! @ # $ % & * ( ) _ - + = . , ? ¿ ¡ /';

export type NivelFortaleza = 'vacia' | 'baja' | 'media' | 'alta';

export interface RequisitoContrasena {
  texto: string;
  cumplido: boolean;
  /** Obligatorio: sin él la API rechaza la contraseña. Los demás son recomendaciones. */
  obligatorio: boolean;
}

export interface FortalezaContrasena {
  nivel: NivelFortaleza;
  etiqueta: string;
  /** De 0 a 4, para dibujar la barra. */
  segmentos: number;
  requisitos: readonly RequisitoContrasena[];
  /** Una frase con lo más útil que falta, o vacía si ya es alta. */
  sugerencia: string;
}

const ETIQUETAS: Record<NivelFortaleza, string> = { vacia: '', baja: 'Baja', media: 'Media', alta: 'Alta' };
const SEGMENTOS: Record<NivelFortaleza, number> = { vacia: 0, baja: 1, media: 2, alta: 4 };

const TIPOS_PARA_MEDIA = 2;
const TIPOS_PARA_ALTA = 4;
const MINIMO_CARACTERES_DISTINTOS = 5;
const REPETICION_MAXIMA = 3;
const PATRON_MINUSCULA = /\p{Ll}/u;
const PATRON_MAYUSCULA = /\p{Lu}/u;
const PATRON_NUMERO = /\p{Nd}/u;
const PATRON_ESPECIAL = /[^\p{L}\p{Nd}\s]/u;
const PATRON_REPETIDOS = new RegExp(`(.)\\1{${REPETICION_MAXIMA},}`, 'u');
const SECUENCIAS = ['0123456789', 'abcdefghijklmnopqrstuvwxyz', 'qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
const LARGO_SECUENCIA = 4;
const COMUNES = ['password', 'contrasena', 'contraseña', 'admin', 'qwerty', 'letmein', 'clave', 'ecuador', 'facturacion', 'welcome'];

/** Una contraseña con repeticiones (aaaa), secuencias (1234, abcd, qwer) o palabras comunes no puede ser "alta". */
export function esPrevisible(contrasena: string): boolean {
  const minusculas = contrasena.toLowerCase();
  if (PATRON_REPETIDOS.test(minusculas) || COMUNES.some((comun) => minusculas.includes(comun))) {
    return true;
  }
  if (new Set(minusculas).size < MINIMO_CARACTERES_DISTINTOS) {
    return true;
  }
  return SECUENCIAS.some((secuencia) => {
    for (let i = 0; i + LARGO_SECUENCIA <= secuencia.length; i++) {
      const tramo = secuencia.slice(i, i + LARGO_SECUENCIA);
      if (minusculas.includes(tramo) || minusculas.includes([...tramo].reverse().join(''))) {
        return true;
      }
    }
    return false;
  });
}

export function evaluarFortaleza(contrasena: string): FortalezaContrasena {
  const longitud = [...contrasena].length;
  const tieneLongitud = longitud >= LONGITUD_MINIMA_CONTRASENA && longitud <= LONGITUD_MAXIMA_CONTRASENA;
  const requisitos: RequisitoContrasena[] = [
    { texto: `Entre ${LONGITUD_MINIMA_CONTRASENA} y ${LONGITUD_MAXIMA_CONTRASENA} caracteres`, cumplido: tieneLongitud, obligatorio: true },
    { texto: 'Una letra minúscula (a-z)', cumplido: PATRON_MINUSCULA.test(contrasena), obligatorio: false },
    { texto: 'Una letra mayúscula (A-Z)', cumplido: PATRON_MAYUSCULA.test(contrasena), obligatorio: false },
    { texto: 'Un número (0-9)', cumplido: PATRON_NUMERO.test(contrasena), obligatorio: false },
    { texto: `Un carácter especial, por ejemplo ${CARACTERES_ESPECIALES}`, cumplido: PATRON_ESPECIAL.test(contrasena), obligatorio: false },
    { texto: `Mejor con ${LONGITUD_RECOMENDADA_CONTRASENA} o más caracteres`, cumplido: longitud >= LONGITUD_RECOMENDADA_CONTRASENA, obligatorio: false },
  ];
  const tipos = requisitos.filter((requisito) => !requisito.obligatorio && requisito.cumplido && !requisito.texto.startsWith('Mejor')).length;
  const previsible = contrasena !== '' && esPrevisible(contrasena);
  const nivel = calcularNivel(contrasena, tieneLongitud, tipos, longitud, previsible);
  return { nivel, etiqueta: ETIQUETAS[nivel], segmentos: SEGMENTOS[nivel], requisitos, sugerencia: sugerir(nivel, requisitos, previsible) };
}

function calcularNivel(contrasena: string, tieneLongitud: boolean, tipos: number, longitud: number, previsible: boolean): NivelFortaleza {
  if (contrasena === '') {
    return 'vacia';
  }
  if (!tieneLongitud || tipos < TIPOS_PARA_MEDIA) {
    return 'baja';
  }
  if (tipos >= TIPOS_PARA_ALTA && longitud >= LONGITUD_RECOMENDADA_CONTRASENA && !previsible) {
    return 'alta';
  }
  return 'media';
}

function sugerir(nivel: NivelFortaleza, requisitos: readonly RequisitoContrasena[], previsible: boolean): string {
  if (nivel === 'vacia') {
    return 'Usa una frase larga con mayúsculas, números y símbolos.';
  }
  const pendiente = requisitos.find((requisito) => !requisito.cumplido);
  if (pendiente) {
    return `Te falta: ${pendiente.texto.charAt(0).toLowerCase()}${pendiente.texto.slice(1)}.`;
  }
  return previsible ? 'Evita repeticiones, secuencias (1234, abcd) y palabras comunes.' : '';
}
