import type { ConfiguracionTelemetria } from '../../aplicacion/interfaces/configuracion-telemetria';

// Telemetría del navegador (factor XIV) con Grafana Faro → Alloy → Loki/Tempo.
// - Solo se activa si config.json trae telemetria.url; el SDK se descarga aparte (import dinámico).
// - Sin datos personales: no se identifica al usuario y se quita la consulta (?…) y el fragmento (#…) de las URLs.
// - Los micros reportan sus errores con el evento mfe:error { mfe, mensaje }.
export async function iniciarTelemetria(configuracion: ConfiguracionTelemetria | undefined): Promise<void> {
  if (!configuracion?.url) {
    return;
  }
  const { initializeFaro, getWebInstrumentations } = await import('@grafana/faro-web-sdk');
  const faro = initializeFaro({
    url: configuracion.url,
    app: { name: configuracion.aplicacion, version: configuracion.version, environment: configuracion.ambiente },
    instrumentations: getWebInstrumentations({ captureConsole: false }),
    beforeSend: (item) => {
      const pagina = item.meta.page;
      if (pagina?.url) {
        pagina.url = quitarConsulta(pagina.url);
      }
      return item;
    },
  });
  window.addEventListener('mfe:error', (e) => {
    const detalle = (e as CustomEvent<{ mfe?: unknown; mensaje?: unknown }>).detail;
    faro.api.pushError(new Error(String(detalle?.mensaje ?? 'Error en un micro')), { context: { micro: String(detalle?.mfe ?? '') } });
  });
}

function quitarConsulta(url: string): string {
  return url.split(/[?#]/)[0];
}
