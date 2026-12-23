// Dibuja en canvas cada página de un PDF con PDF.js. La librería se carga solo al abrir el primer PDF y se usa sin hilo
// aparte (el RIDE pesa pocos KB): así no hay que servir un archivo de worker en cada micro ni en el contenedor.

const ANCHO_BASE_MAXIMO = 900;

export async function dibujarPaginas(contenido: Blob, zoom: number, lienzo: HTMLElement, fueCancelado: () => boolean): Promise<number> {
  const [pdfjs, trabajador] = await Promise.all([import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs')]);
  Object.assign(globalThis, { pdfjsWorker: trabajador });
  const tarea = pdfjs.getDocument({ data: new Uint8Array(await contenido.arrayBuffer()) });
  const documento = await tarea.promise;
  const anchoDisponible = Math.min(lienzo.clientWidth || ANCHO_BASE_MAXIMO, ANCHO_BASE_MAXIMO);
  const hojas: HTMLCanvasElement[] = [];
  for (let numero = 1; numero <= documento.numPages; numero++) {
    const pagina = await documento.getPage(numero);
    const escala = (anchoDisponible / pagina.getViewport({ scale: 1 }).width) * zoom;
    const vista = pagina.getViewport({ scale: escala * (window.devicePixelRatio || 1) });
    const hoja = document.createElement('canvas');
    hoja.width = Math.floor(vista.width);
    hoja.height = Math.floor(vista.height);
    hoja.style.width = `${Math.floor(vista.width / (window.devicePixelRatio || 1))}px`;
    hoja.setAttribute('role', 'img');
    hoja.setAttribute('aria-label', `Página ${numero} de ${documento.numPages}`);
    await pagina.render({ canvas: hoja, viewport: vista }).promise;
    if (fueCancelado()) {
      void tarea.destroy();
      return 0;
    }
    hojas.push(hoja);
  }
  lienzo.replaceChildren(...hojas);
  void tarea.destroy();
  return hojas.length;
}
