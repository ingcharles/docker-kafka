// Sesión con JWT contra TU API. El token vive solo en el shell (sessionStorage: se borra al cerrar la pestaña).
// Ajusta la conexión en public/config.json y, si tu API usa otros nombres de campos, edita `toSession`.
export interface User { name: string; email?: string }
export interface Session { token: string; user: User; permissions: string[] }
export interface ShellConfig {
  apiUrl: string;
  loginPath: string;
  mePath: string;
  landing: 'home' | 'first'; // 'first' abre la primera pantalla permitida al entrar
  loginHint?: string;
}

const KEY = 'mfe-token';
let configPromise: Promise<ShellConfig> | undefined;

export function getConfig(): Promise<ShellConfig> {
  configPromise ??= fetch('/config.json', { cache: 'no-store' })
    .then((r) => {
      if (!r.ok) throw new Error('No se pudo leer /config.json');
      return r.json() as Promise<Partial<ShellConfig>>;
    })
    .then((c) => ({ apiUrl: '', loginPath: '/auth/login', mePath: '/auth/me', landing: 'home' as const, ...c }))
    .catch((e) => {
      configPromise = undefined;
      throw e;
    });
  return configPromise;
}

// ---------- JWT (solo lectura del payload para saber cuándo vence; la API es quien valida) ----------
export function decodeJwt(token: string): Record<string, unknown> | null {
  try {
    const b64 = (token.split('.')[1] ?? '').replace(/-/g, '+').replace(/_/g, '/');
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes)) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function expiresAt(token: string): number | null {
  const exp = decodeJwt(token)?.['exp'];
  return typeof exp === 'number' ? exp * 1000 : null;
}

// ---------- Token ----------
function readToken(): string | null {
  try { return sessionStorage.getItem(KEY); } catch { return null; }
}
let token: string | null = readToken();

function setToken(t: string | null): void {
  token = t;
  try {
    if (t) sessionStorage.setItem(KEY, t);
    else sessionStorage.removeItem(KEY);
  } catch { /* modo privado */ }
}

export const getToken = (): string | null => token;

export class AuthError extends Error {}

// ⚠️ Adaptador: si tu API devuelve otros nombres, cámbialos aquí.
// Espera: { user: { name, email }, permissions: string[] }   (también acepta name/email/permissions/roles en la raíz)
function toSession(t: string, data: Record<string, unknown>): Session {
  const u = (data['user'] ?? data) as Record<string, unknown>;
  const claims = decodeJwt(t) ?? {};
  const raw = data['permissions'] ?? data['roles'] ?? claims['permissions'] ?? [];
  return {
    token: t,
    user: {
      name: String(u['name'] ?? claims['name'] ?? claims['sub'] ?? 'Usuario'),
      email: typeof u['email'] === 'string' ? u['email'] : undefined,
    },
    permissions: Array.isArray(raw) ? raw.map(String) : [],
  };
}

async function fetchMe(cfg: ShellConfig, t: string): Promise<Session> {
  const r = await fetch(cfg.apiUrl + cfg.mePath, { headers: { Authorization: `Bearer ${t}` } });
  if (r.status === 401 || r.status === 403) throw new AuthError('Sesión no válida');
  if (!r.ok) throw new Error('No se pudo obtener el perfil del usuario.');
  return toSession(t, (await r.json()) as Record<string, unknown>);
}

export async function login(username: string, password: string): Promise<Session> {
  const cfg = await getConfig();
  let r: Response;
  try {
    r = await fetch(cfg.apiUrl + cfg.loginPath, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
  } catch {
    throw new Error('No se pudo conectar con el servidor.');
  }
  if (r.status === 400 || r.status === 401 || r.status === 403) throw new AuthError('Usuario o contraseña incorrectos.');
  if (!r.ok) throw new Error('Error del servidor. Inténtalo de nuevo.');
  const data = (await r.json()) as Record<string, unknown>;
  const t = String(data['accessToken'] ?? data['token'] ?? '');
  if (!t) throw new Error('La API no devolvió un token.');
  const session = await fetchMe(cfg, t);
  setToken(t);
  return session;
}

// Al recargar la página: recupera la sesión si el token sigue vigente.
export async function restoreSession(): Promise<Session | null> {
  if (!token) return null;
  const exp = expiresAt(token);
  if (exp !== null && exp <= Date.now()) {
    setToken(null);
    return null;
  }
  try {
    return await fetchMe(await getConfig(), token);
  } catch (e) {
    if (e instanceof AuthError) setToken(null);
    return null;
  }
}

export function logout(): void {
  setToken(null);
}

// Cierra la sesión sola cuando el token vence.
export function watchExpiry(onExpire: () => void): () => void {
  const exp = token ? expiresAt(token) : null;
  if (exp === null) return () => undefined;
  const id = setTimeout(onExpire, Math.min(Math.max(exp - Date.now(), 0), 2_000_000_000));
  return () => clearTimeout(id);
}
