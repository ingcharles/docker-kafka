import { useEffect, useState } from 'react';
import { navigate, onBreadcrumbRoot, setBreadcrumb, userName } from './shell';

export default function App({ path }: { path: string }) {
  const [count, setCount] = useState(0);
  const [detail, setDetail] = useState<number | null>(null);
  const [user, setUser] = useState<string | null>(null);

  useEffect(() => {
    userName().then(setUser);
  }, []);

  const open = () => {
    setDetail(count);
    setBreadcrumb([{ label: `Detalle #${count}` }]); // añade un nivel a las migas de pan del shell
  };
  const back = () => {
    setDetail(null);
    setBreadcrumb([]);
  };
  useEffect(() => onBreadcrumbRoot(back), []); // el usuario pulsó la miga de la pantalla

  return (
    <section className="mfe-__NAME__">
      <h2>Micro «__NAME__» (React)</h2>
      <p>
        Pantalla: <strong>{path || 'inicio'}</strong> · Usuario: <strong>{user ?? 'sin sesión (modo solo)'}</strong>
      </p>
      {detail !== null && <p>Estás viendo el detalle #{detail}.</p>}
      <div className="actions">
        <button onClick={() => setCount((c) => c + 1)}>Clicks: {count}</button>
        {detail === null ? (
          <button className="secondary" onClick={open}>Ver detalle</button>
        ) : (
          <button className="secondary" onClick={back}>Volver</button>
        )}
        <button className="secondary" onClick={() => navigate('nuevo')}>Ir a «nuevo»</button>
      </div>
    </section>
  );
}
