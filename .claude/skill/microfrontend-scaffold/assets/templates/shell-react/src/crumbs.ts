// Migas de pan: el shell pone "Inicio › Micro"; cada micro puede añadir niveles con el evento
//   window.dispatchEvent(new CustomEvent('mfe:breadcrumb', { detail: { mfe: 'orders', items: [{ label: 'Pedido #1' }] } }))
export interface Crumb {
  label: string;
  href?: string;
}

const MAX_ITEMS = 5;
const MAX_LABEL = 60;

// Solo se aceptan enlaces internos (#hash o /ruta), nunca URLs externas ni "javascript:".
function safeHref(href: unknown): string | undefined {
  return typeof href === 'string' && /^(#|\/(?!\/))/.test(href) ? href : undefined;
}

export function onCrumbs(listener: (mfe: string, items: Crumb[]) => void): () => void {
  const handler = (e: Event) => {
    const raw = (e as CustomEvent<{ mfe?: unknown; items?: unknown }>).detail;
    if (!raw || typeof raw.mfe !== 'string' || !Array.isArray(raw.items)) return;
    const items = (raw.items as Array<{ label?: unknown; href?: unknown }>)
      .filter((i) => i && typeof i.label === 'string' && i.label.trim() !== '')
      .slice(0, MAX_ITEMS)
      .map((i) => ({ label: String(i.label).trim().slice(0, MAX_LABEL), href: safeHref(i.href) }));
    listener(raw.mfe, items);
  };
  window.addEventListener('mfe:breadcrumb', handler);
  return () => window.removeEventListener('mfe:breadcrumb', handler);
}

// Al pulsar la miga del micro, el shell avisa para que el micro vuelva a su pantalla principal.
export function requestRoot(mfe: string): void {
  window.dispatchEvent(new CustomEvent('mfe:breadcrumb-root', { detail: { mfe } }));
}
