// Migas de pan: el shell pone "Inicio › Módulo › Pantalla"; cada micro puede añadir niveles con el evento
//   window.dispatchEvent(new CustomEvent('mfe:breadcrumb', { detail: { mfe: 'ventas', items: [{ label: 'Pedido #1' }] } }))
export interface Miga {
  etiqueta: string;
  enlace?: string;
}

const MAXIMO_NIVELES = 5;
const MAXIMO_ETIQUETA = 60;

/** Solo enlaces internos (#hash o /ruta); nunca URLs externas ni "javascript:". */
function validarEnlace(enlace: unknown): string | undefined {
  return typeof enlace === 'string' && /^(#|\/(?!\/))/.test(enlace) ? enlace : undefined;
}

export function escucharMigas(alRecibir: (micro: string, migas: Miga[]) => void): () => void {
  const manejador = (e: Event): void => {
    const crudo = (e as CustomEvent<{ mfe?: unknown; items?: unknown }>).detail;
    if (!crudo || typeof crudo.mfe !== 'string' || !Array.isArray(crudo.items)) {
      return;
    }
    const migas = (crudo.items as { label?: unknown; href?: unknown }[])
      .filter((i) => i && typeof i.label === 'string' && i.label.trim() !== '')
      .slice(0, MAXIMO_NIVELES)
      .map((i) => ({ etiqueta: String(i.label).trim().slice(0, MAXIMO_ETIQUETA), enlace: validarEnlace(i.href) }));
    alRecibir(crudo.mfe, migas);
  };
  window.addEventListener('mfe:breadcrumb', manejador);
  return () => window.removeEventListener('mfe:breadcrumb', manejador);
}

/** Al pulsar la miga del micro, el shell le avisa para que vuelva a su pantalla principal. */
export function pedirVolverALaRaiz(micro: string): void {
  window.dispatchEvent(new CustomEvent('mfe:breadcrumb-root', { detail: { mfe: micro } }));
}
