// El archivo del worker de PDF.js no trae tipos: se carga como módulo y se entrega a la librería (ver dibujar-paginas.ts).
declare module 'pdfjs-dist/build/pdf.worker.min.mjs' {
  export const WorkerMessageHandler: unknown;
}
