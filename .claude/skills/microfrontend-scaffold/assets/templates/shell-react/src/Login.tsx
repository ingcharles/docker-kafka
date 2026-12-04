import { useEffect, useState, type FormEvent } from 'react';
import { getConfig, login, type Session } from './session';

export default function Login({ onLogin }: { onLogin: (s: Session) => void }) {
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [hint, setHint] = useState<string>();

  useEffect(() => {
    getConfig().then((c) => setHint(c.loginHint)).catch(() => undefined);
  }, []);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setBusy(true);
    setError(undefined);
    try {
      onLogin(await login(String(data.get('username') ?? '').trim(), String(data.get('password') ?? '')));
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <main className="login-page">
      <form className="login-card" onSubmit={submit}>
        <div className="login-brand">
          <span className="brand-mark" aria-hidden="true">__INITIAL__</span>
          <h1>__PROJECT__</h1>
        </div>
        <p className="lead">Inicia sesión para continuar.</p>
        {error && <p className="alert" role="alert">{error}</p>}
        <div className="field">
          <label htmlFor="username">Usuario</label>
          <input id="username" name="username" autoComplete="username" required autoFocus />
        </div>
        <div className="field">
          <label htmlFor="password">Contraseña</label>
          <input id="password" name="password" type="password" autoComplete="current-password" required />
        </div>
        <button className="btn btn-block" type="submit" disabled={busy}>
          {busy ? 'Entrando…' : 'Entrar'}
        </button>
        {hint && <p className="hint">{hint}</p>}
      </form>
    </main>
  );
}
