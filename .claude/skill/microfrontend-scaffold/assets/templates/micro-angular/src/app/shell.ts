// Puente con el shell (sesión, navegación, migas de pan). Todo funciona también sin shell (modo solo).
export interface Crumb {
  label: string;
  href?: string; // solo enlaces internos: '#/ruta' o '/ruta'
}

const MFE = '__NAME__';
const emit = (type: string, detail?: unknown): void => {
  window.dispatchEvent(new CustomEvent(type, { detail }));
};

/** JWT de la sesión (solo lo guarda el shell). null si el micro corre solo. Úsalo en el header Authorization de tus llamadas a la API. */
export function getToken(): Promise<string | null> {
  return new Promise((resolve) => {
    let answered = false;
    emit('mfe:token-request', {
      respond: (t: string | null) => {
        answered = true;
        resolve(t);
      },
    });
    if (!answered) resolve(null);
  });
}

/** Nombre del usuario según el JWT (solo para mostrar; quien valida es la API). */
export async function userName(): Promise<string | null> {
  const token = await getToken();
  if (!token) return null;
  try {
    const b64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))));
    return String(payload.name ?? payload.sub ?? '') || null;
  } catch {
    return null;
  }
}

/** Ir a otra pantalla de este micro: navigate('nuevo') abre /__NAME__/nuevo */
export const navigate = (path: string): void => emit('mfe:navigate', { mfe: MFE, path });

/** Avisar al shell de que tu API respondió 401 (el shell cierra la sesión). */
export const unauthorized = (): void => emit('mfe:unauthorized');

/** Migas de pan: setBreadcrumb([{ label: 'Pedido #1' }]) añade un nivel; setBreadcrumb([]) lo quita. */
export const setBreadcrumb = (items: Crumb[]): void => emit('mfe:breadcrumb', { mfe: MFE, items });

/** El shell avisa cuando el usuario pulsa la miga de esta pantalla (para volver a la vista principal). */
export function onBreadcrumbRoot(handler: () => void): () => void {
  const listener = (e: Event) => {
    if ((e as CustomEvent<{ mfe?: string }>).detail?.mfe === MFE) handler();
  };
  window.addEventListener('mfe:breadcrumb-root', listener);
  return () => window.removeEventListener('mfe:breadcrumb-root', listener);
}
