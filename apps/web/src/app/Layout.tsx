import { Bot, LogOut, Menu } from 'lucide-react';
import { useState } from 'react';
import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { session } from '../shared/api/session';
import type { ModuleRoute, Role } from '../shared/lib/module';
import { Button } from '../shared/ui';
import styles from './Layout.module.css';

const ROLE_NAMES: Record<Role, string> = { super_admin: 'Super Admin', business_admin: 'Business admin', agent: 'Support agent' };

export function Layout({ routes, role }: { routes: ModuleRoute[]; role: Role }) {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const current = routes.find((r) => r.path === pathname) ?? routes[0];
  return (
    <div className={styles.shell}>
      <nav className={`${styles.side} ${open ? styles.open : ''}`}>
        <span className={styles.brand}>
          <span className={styles.logo}><Bot size={20} /></span>
          <span>AI Reply<small>{ROLE_NAMES[role]}</small></span>
        </span>
        {routes.map((route, i) => (
          <div key={route.path} style={{ display: 'contents' }}>
            {route.group !== routes[i - 1]?.group && <span className={styles.group}>{route.group}</span>}
            <NavLink to={route.path} end onClick={() => setOpen(false)}
              className={({ isActive }) => `${styles.link} ${isActive ? styles.active : ''}`}>
              <route.icon size={17} aria-hidden />{route.label}
            </NavLink>
          </div>
        ))}
        <div className={styles.signout}><Button onClick={session.end}><LogOut size={15} aria-hidden />Sign out</Button></div>
      </nav>
      {open && <button type="button" className={styles.scrim} aria-label="Close menu" onClick={() => setOpen(false)} />}
      <div className={styles.main}>
        <header className={styles.header}>
          <button type="button" className={styles.menu} aria-label="Open menu" onClick={() => setOpen(true)}><Menu size={18} /></button>
          <div>
            <h1>{current.label}</h1>
            <p>{current.description}</p>
          </div>
        </header>
        <main className={styles.content}>
          <Routes>
            {routes.map((r) => <Route key={r.path} path={r.path} element={<r.page />} />)}
            <Route path="*" element={<Navigate to={routes[0].path} replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}
