import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import Breadcrumbs from './Breadcrumbs';
import Home from './Home';
import MfeHost from './MfeHost';
import { startBridge } from './bridge';
import { loadMenu, type MenuGroup } from './menu';
import { getManifest } from './mfe-loader';
import { getConfig, getToken, logout, watchExpiry, type Session } from './session';
import { currentTheme, toggleTheme, type Theme } from './theme';

export default function Layout({ session, onLogout }: { session: Session; onLogout: () => void }) {
  const [groups, setGroups] = useState<MenuGroup[] | null>(null);
  const [menuError, setMenuError] = useState<string>();
  const [open, setOpen] = useState(false); // menú deslizable en móvil
  const [expanded, setExpanded] = useState<Set<string>>(new Set()); // módulos desplegados
  const [theme, setTheme] = useState<Theme>(currentTheme);
  const landed = useRef(false);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const current = pathname.split('/')[1] ?? '';

  const signOut = useCallback(() => {
    logout();
    onLogout();
  }, [onLogout]);

  // Menú = módulos permitidos + submenú de cada micro
  useEffect(() => {
    let cancelled = false;
    getManifest()
      .then((m) => loadMenu(m, session.permissions))
      .then((g) => !cancelled && setGroups(g))
      .catch((e: Error) => !cancelled && setMenuError(e.message));
    return () => { cancelled = true; };
  }, [session]);

  // Puente con los micros (token, navegación, 401) y cierre de sesión al vencer el token
  useEffect(
    () => startBridge({
      getToken,
      navigate: (mfe, path) => navigate(`/${mfe}${path ? `/${path}` : ''}`),
      unauthorized: signOut,
    }),
    [navigate, signOut],
  );
  useEffect(() => watchExpiry(signOut), [signOut]);

  // El módulo abierto se despliega solo
  useEffect(() => {
    if (current) setExpanded((s) => (s.has(current) ? s : new Set(s).add(current)));
  }, [current]);

  // landing: "first" → al entrar abre la primera pantalla permitida
  useEffect(() => {
    if (!groups || landed.current) return;
    landed.current = true;
    if (pathname !== '/') return;
    getConfig().then((c) => {
      const g = groups[0];
      if (c.landing === 'first' && g) navigate(`/${g.name}${g.items[0] ? `/${g.items[0].path}` : ''}`, { replace: true });
    });
  }, [groups, pathname, navigate]);

  // Escape cierra el menú en móvil
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const toggle = (name: string) =>
    setExpanded((s) => {
      const next = new Set(s);
      if (!next.delete(name)) next.add(name);
      return next;
    });
  const close = () => setOpen(false);

  return (
    <div className={`app${open ? ' nav-open' : ''}`}>
      <header className="topbar">
        <button
          className="icon-btn menu-btn"
          type="button"
          aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
          aria-expanded={open}
          aria-controls="sidebar"
          onClick={() => setOpen((o) => !o)}
        >
          <span className="bars" aria-hidden="true" />
        </button>
        <Link to="/" className="brand" onClick={close}>
          <span className="brand-mark" aria-hidden="true">__INITIAL__</span>
          <span className="brand-name">__PROJECT__</span>
        </Link>
        <div className="user">
          <span className="avatar" aria-hidden="true">{session.user.name.charAt(0).toUpperCase()}</span>
          <span className="user-name">{session.user.name}</span>
        </div>
        <button
          className="icon-btn theme-btn"
          type="button"
          aria-label={theme === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
          onClick={() => setTheme(toggleTheme())}
        >
          <span className="theme-icon" aria-hidden="true" />
        </button>
        <button className="btn-ghost logout-btn" type="button" onClick={signOut}>Salir</button>
      </header>

      <div className="scrim" onClick={close} aria-hidden="true" />

      <aside id="sidebar" className="sidebar" aria-label="Módulos">
        <p className="nav-title">Módulos</p>
        <nav>
          {groups === null && !menuError && <p className="menu-note loading" role="status">Cargando menú…</p>}
          {menuError && <p className="alert" role="alert">{menuError}</p>}
          {groups?.length === 0 && <p className="menu-note">No tienes módulos asignados.</p>}
          {groups?.map((g) => {
            if (g.items.length === 0)
              return (
                <NavLink key={g.name} to={`/${g.name}`} onClick={close} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
                  <span className="dot" aria-hidden="true" />
                  {g.label}
                </NavLink>
              );
            const isOpen = expanded.has(g.name);
            return (
              <div key={g.name} className={`nav-group${isOpen ? ' open' : ''}`}>
                <button
                  type="button"
                  className={`nav-link nav-group-btn${current === g.name ? ' active-group' : ''}`}
                  aria-expanded={isOpen}
                  aria-controls={`grp-${g.name}`}
                  onClick={() => toggle(g.name)}
                >
                  <span className="dot" aria-hidden="true" />
                  {g.label}
                  <span className="chev" aria-hidden="true" />
                </button>
                <ul id={`grp-${g.name}`} className="nav-sub" hidden={!isOpen}>
                  {g.items.map((i) => (
                    <li key={i.path}>
                      <NavLink
                        to={`/${g.name}/${i.path}`}
                        onClick={close}
                        className={({ isActive }) => `nav-link nav-sub-link${isActive ? ' active' : ''}`}
                      >
                        {i.label}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </nav>
      </aside>

      <main className="content">
        <Breadcrumbs groups={groups} />
        <div className="surface">
          <Routes>
            <Route path="/" element={<Home groups={groups} name={session.user.name} />} />
            <Route path="/:mfe/*" element={<MfeHost groups={groups} />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}
