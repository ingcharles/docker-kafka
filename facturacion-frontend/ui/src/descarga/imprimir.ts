const MARCO_OCULTO = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
const ESTILO_TICKET = (anchoMm: number): string =>
  `@page{size:${anchoMm}mm auto;margin:2mm}body{margin:0}pre{margin:0;font:12px/1.25 monospace;white-space:pre-wrap;width:${anchoMm - 4}mm}`;
/** Tiempo para que el visor del navegador cargue el PDF antes de pedir la impresión. */
const ESPERA_CARGA_MS = 500;
/** Tiempo que el marco sigue en la página: el diálogo de impresión puede tardar en leerlo. */
const ESPERA_RETIRO_MS = 60_000;

function crearMarco(): HTMLIFrameElement {
  const marco = document.createElement('iframe');
  marco.setAttribute('style', MARCO_OCULTO);
  marco.setAttribute('aria-hidden', 'true');
  document.body.appendChild(marco);
  return marco;
}

function retirarMasTarde(marco: HTMLIFrameElement, url?: string): void {
  setTimeout(() => {
    marco.remove();
    if (url) {
      URL.revokeObjectURL(url);
    }
  }, ESPERA_RETIRO_MS);
}

/** Imprime un texto plano (el ticket) ajustado al ancho del papel de la impresora de recibos. */
export function imprimirTexto(texto: string, anchoMm: number): void {
  const marco = crearMarco();
  const documento = marco.contentDocument;
  if (!documento) {
    marco.remove();
    return;
  }
  documento.open();
  documento.write('<!doctype html><html><head><meta charset="utf-8"><style></style></head><body><pre></pre></body></html>');
  documento.close();
  documento.querySelector('style')!.textContent = ESTILO_TICKET(anchoMm);
  documento.querySelector('pre')!.textContent = texto;
  marco.contentWindow?.focus();
  marco.contentWindow?.print();
  retirarMasTarde(marco);
}

/** Imprime un PDF (el RIDE) con el diálogo de impresión del navegador. */
export function imprimirPdf(contenido: Blob): void {
  const url = URL.createObjectURL(contenido);
  const marco = crearMarco();
  marco.addEventListener('load', () => {
    setTimeout(() => {
      marco.contentWindow?.focus();
      marco.contentWindow?.print();
    }, ESPERA_CARGA_MS);
  });
  marco.src = url;
  retirarMasTarde(marco, url);
}
