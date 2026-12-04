import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { onCrumbs, requestRoot, type Crumb } from './crumbs';
import type { MenuGroup } from './menu';

const NONE = { mfe: '', items: [] as Crumb[] };
interface Level { label: string; to: string }

// Inicio › Módulo › Pantalla (del menú) › niveles extra que añada el micro
export default function Breadcrumbs({ groups }: { groups: MenuGroup[] | null }) {
  const { pathname } = useLocation();
  const [, mfe = '', ...rest] = pathname.split('/');
  const sub = rest.filter(Boolean).join('/');
  const [extra, setExtra] = useState(NONE);

  useEffect(() => setExtra(NONE), [mfe, sub]); // al cambiar de pantalla se reinician
  useEffect(() => onCrumbs((name, items) => setExtra({ mfe: name, items })), []);

  const group = groups?.find((g) => g.name === mfe);
  if (!mfe || !group) return null;

  const item = group.items.find((i) => i.path === sub);
  const levels: Level[] = [
    { label: 'Inicio', to: '/' },
    { label: group.label, to: `/${mfe}` },
    ...(item ? [{ label: item.label, to: `/${mfe}/${item.path}` }] : []),
  ];
  const extras = extra.mfe === mfe ? extra.items : [];
  const total = levels.length + extras.length;

  return (
    <nav className="breadcrumb" aria-label="Migas de pan">
      <ol>
        {Array.from({ length: total }, (_, i) => {
          const last = i === total - 1;
          const mid = i > 0 && !last;
          let content;
          if (last) content = <span aria-current="page">{i < levels.length ? levels[i].label : extras[i - levels.length].label}</span>;
          else if (i < levels.length) {
            const lv = levels[i];
            const isRoot = i === levels.length - 1; // último nivel que conoce el shell
            content = (
              <Link to={lv.to} onClick={isRoot ? () => { requestRoot(mfe); setExtra(NONE); } : undefined}>{lv.label}</Link>
            );
          } else {
            const c = extras[i - levels.length];
            content = c.href ? <a href={c.href}>{c.label}</a> : <span>{c.label}</span>;
          }
          return <li key={i} className={mid ? 'crumb-mid' : undefined}>{content}</li>;
        })}
      </ol>
    </nav>
  );
}
