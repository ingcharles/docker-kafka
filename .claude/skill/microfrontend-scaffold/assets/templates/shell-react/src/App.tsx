import { useEffect, useState } from 'react';
import Layout from './Layout';
import Login from './Login';
import { restoreSession, type Session } from './session';

// undefined = comprobando sesión · null = sin sesión (pantalla de login) · Session = dentro
export default function App() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);

  useEffect(() => {
    restoreSession().then(setSession);
  }, []);

  if (session === undefined)
    return (
      <div className="login-page">
        <p className="loading" role="status">Cargando…</p>
      </div>
    );
  if (!session) return <Login onLogin={setSession} />;
  return <Layout session={session} onLogout={() => setSession(null)} />;
}
