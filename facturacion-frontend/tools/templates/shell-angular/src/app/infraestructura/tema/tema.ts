import { derivarPaleta, type TonosMarca } from '../../dominio/color-marca/color-marca';

// Tema claro/oscuro: respeta el sistema, recuerda la elección del usuario y avisa a los micros (mfe:theme).
// El valor del atributo data-theme ('light' | 'dark') es parte del contrato con los estilos y los micros.
export type Tema = 'light' | 'dark';

const CLAVE = 'mfe-theme';
const ID_ESTILO_MARCA = 'color-marca';

function leerTemaGuardado(): Tema | null {
  try {
    const valor = localStorage.getItem(CLAVE);
    return valor === 'light' || valor === 'dark' ? valor : null;
  } catch {
    return null;
  }
}

export function obtenerTemaActual(): Tema {
  return leerTemaGuardado() ?? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
}

export function aplicarTema(tema: Tema, recordar = true): void {
  document.documentElement.setAttribute('data-theme', tema);
  document.documentElement.style.colorScheme = tema;
  if (recordar) {
    try {
      localStorage.setItem(CLAVE, tema);
    } catch {
      // modo privado
    }
  }
  window.dispatchEvent(new CustomEvent('mfe:theme', { detail: tema }));
}

export function iniciarTema(): void {
  aplicarTema(obtenerTemaActual(), false);
}

export function alternarTema(): Tema {
  const siguiente: Tema = obtenerTemaActual() === 'dark' ? 'light' : 'dark';
  aplicarTema(siguiente);
  return siguiente;
}

/**
 * Cambia el color de marca en tiempo de ejecución (p. ej. el de la empresa). Se derivan el tono suave,
 * el texto legible y la versión del tema oscuro. Un color inválido deja la paleta por defecto.
 */
export function aplicarColorMarca(colorHexadecimal: string | undefined): void {
  document.getElementById(ID_ESTILO_MARCA)?.remove();
  const paleta = colorHexadecimal ? derivarPaleta(colorHexadecimal) : null;
  if (!paleta) {
    return;
  }
  const estilo = document.createElement('style');
  estilo.id = ID_ESTILO_MARCA;
  estilo.textContent = [
    `:root { ${declarar(paleta.claro)} }`,
    `@media (prefers-color-scheme: dark) { :root:not([data-theme]) { ${declarar(paleta.oscuro)} } }`,
    `:root[data-theme='dark'] { ${declarar(paleta.oscuro)} }`,
  ].join('\n');
  document.head.appendChild(estilo);
}

function declarar(tonos: TonosMarca): string {
  return `--brand: ${tonos.marca}; --brand-contrast: ${tonos.contraste}; --brand-soft: ${tonos.suave};`;
}
