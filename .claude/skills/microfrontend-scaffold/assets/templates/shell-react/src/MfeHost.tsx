import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import type { MenuGroup } from './menu';
import { getManifest, loadMfe } from './mfe-loader';

// Abre el micro de la URL (/:mfe/<pantalla>) si el usuario tiene permiso. La pantalla llega al micro en el atributo "path".
export default function MfeHost({ groups }: { groups: MenuGroup[] | null }) {
  const params = useParams();
  const mfe = params.mfe ?? '';
  const sub = params['*'] ?? '';
  const box = useRef<HTMLDivElement>(null);
  const subRef = useRef(sub);
  subRef.current = sub;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();
  const allowed = groups === null ? undefined : groups.some((g) => g.name === mfe);

  useEffect(() => {
    const host = box.current;
    if (!host || allowed !== true) return;
    let cancelled = false;
    setError(undefined);
    setLoading(true);
    getManifest()
      .then(async (manifest) => {
        const entry = manifest[mfe];
        if (!entry) throw new Error(`El micro «${mfe}» no existe en mfes.json`);
        await loadMfe(entry);
        if (cancelled) return;
        const el = document.createElement(entry.tag);
        el.setAttribute('path', subRef.current);
        host.replaceChildren(el);
        setLoading(false);
      })
      .catch((e: Error) => {
        if (cancelled) return;
        setError(e.message);
        setLoading(false);
      });
    return () => {
      cancelled = true;
      host.replaceChildren();
    };
  }, [mfe, allowed]);

  // Cambiar de pantalla dentro del mismo micro no lo vuelve a montar
  useEffect(() => {
    box.current?.firstElementChild?.setAttribute('path', sub);
  }, [sub]);

  if (allowed === false) return <p className="alert" role="alert">No tienes acceso al módulo «{mfe}» o no existe.</p>;
  return (
    <>
      {(loading || allowed === undefined) && <p className="loading" role="status">Cargando…</p>}
      {error && <p className="alert" role="alert">{error}</p>}
      <div ref={box} />
    </>
  );
}
