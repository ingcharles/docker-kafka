// Puente shell ↔ micros por eventos del navegador (los micros no dependen del framework del shell).
//   mfe:token-request  { respond(token) }        el micro pide el JWT (solo el shell lo guarda)
//   mfe:navigate       { mfe, path }             el micro pide ir a otra pantalla: /<mfe>/<path>
//   mfe:unauthorized                             el micro recibió un 401 de la API: cerrar sesión
export interface BridgeHandlers {
  getToken(): string | null;
  navigate(mfe: string, path: string): void;
  unauthorized(): void;
}

const NAME = /^[\w-]+$/;
const PATH = /^([\w-]+(\/[\w-]+)*)?$/;

export function startBridge(h: BridgeHandlers): () => void {
  const onToken = (e: Event) => {
    const d = (e as CustomEvent<{ respond?: (t: string | null) => void }>).detail;
    if (typeof d?.respond === 'function') d.respond(h.getToken());
  };
  const onNavigate = (e: Event) => {
    const d = (e as CustomEvent<{ mfe?: unknown; path?: unknown }>).detail;
    if (typeof d?.mfe === 'string' && typeof d.path === 'string' && NAME.test(d.mfe) && PATH.test(d.path)) h.navigate(d.mfe, d.path);
  };
  const onUnauthorized = () => h.unauthorized();
  window.addEventListener('mfe:token-request', onToken);
  window.addEventListener('mfe:navigate', onNavigate);
  window.addEventListener('mfe:unauthorized', onUnauthorized);
  return () => {
    window.removeEventListener('mfe:token-request', onToken);
    window.removeEventListener('mfe:navigate', onNavigate);
    window.removeEventListener('mfe:unauthorized', onUnauthorized);
  };
}
