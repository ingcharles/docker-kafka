import type { TamanoTexto } from './tipos/tamano-texto';

const CLAVE = 'mfe-tamano';
const TAMANO_INICIAL: TamanoTexto = 'normal';
/** Orden en que el botón recorre los tamaños: de lo normal a lo más pequeño y vuelta. */
const CICLO: readonly TamanoTexto[] = ['normal', 'mediano', 'pequeno'];
const ETIQUETAS: Readonly<Record<TamanoTexto, string>> = { pequeno: 'Fuente pequeña', mediano: 'Fuente mediana', normal: 'Fuente normal' };

function esTamano(valor: string | null): valor is TamanoTexto {
  return CICLO.some((tamano) => tamano === valor);
}

export function obtenerTamanoActual(): TamanoTexto {
  try {
    const valor = localStorage.getItem(CLAVE);
    return esTamano(valor) ? valor : TAMANO_INICIAL;
  } catch {
    return TAMANO_INICIAL;
  }
}

export function describirTamano(tamano: TamanoTexto): string {
  return ETIQUETAS[tamano];
}

export function obtenerSiguienteTamano(tamano: TamanoTexto): TamanoTexto {
  return CICLO[(CICLO.indexOf(tamano) + 1) % CICLO.length];
}

/** Escala la raíz (`html`): como los estilos van en `rem`, fuente, campos, botones y espacios cambian juntos, también dentro de los micros. */
export function aplicarTamano(tamano: TamanoTexto, recordar = true): void {
  document.documentElement.setAttribute('data-tamano', tamano);
  if (recordar) {
    try {
      localStorage.setItem(CLAVE, tamano);
    } catch {
      // modo privado
    }
  }
  window.dispatchEvent(new CustomEvent('mfe:tamano', { detail: tamano }));
}

export function iniciarTamano(): void {
  aplicarTamano(obtenerTamanoActual(), false);
}

export function alternarTamano(): TamanoTexto {
  const siguiente = obtenerSiguienteTamano(obtenerTamanoActual());
  aplicarTamano(siguiente);
  return siguiente;
}
