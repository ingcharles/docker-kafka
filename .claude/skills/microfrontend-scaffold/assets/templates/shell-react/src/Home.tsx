import { Link } from 'react-router-dom';
import type { MenuGroup } from './menu';

export default function Home({ groups, name }: { groups: MenuGroup[] | null; name: string }) {
  return (
    <>
      <h1>Hola, {name}</h1>
      <p className="lead">Estos son tus módulos. Elige uno para abrirlo.</p>
      {groups?.length === 0 && <p>No tienes módulos asignados. Pide acceso al administrador.</p>}
      <div className="cards">
        {groups?.map((g) => (
          <Link key={g.name} to={`/${g.name}${g.items[0] ? `/${g.items[0].path}` : ''}`} className="card">
            <span className="card-title">{g.label}</span>
            <span className="card-tag">{g.items.length ? `${g.items.length} pantallas` : 'Abrir módulo'}</span>
          </Link>
        ))}
      </div>
    </>
  );
}
