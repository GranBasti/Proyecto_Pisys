import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { useData } from './DataContext.jsx';
import { CLAVE_DEMO } from '../data/seed.js';
import { normalizar } from '../services/rules.js';

const AuthContext = createContext(null);
const CLAVE_SESION = 'pisys-sesion';

const leerSesion = () => {
  try { const v = sessionStorage.getItem(CLAVE_SESION); return v ? Number(v) : null; } catch { return null; }
};

// Inicio de sesión SIMULADO (primera entrega): no hay backend todavía.
export function AuthProvider({ usuarioInicial = null, children }) {
  const { datos } = useData();
  const [idUsuario, setIdUsuario] = useState(() => usuarioInicial ?? leerSesion());

  const usuario = useMemo(() => {
    const emp = datos.empleados.find((e) => e.id_empleado === idUsuario);
    if (!emp) return null;
    const rol = datos.roles.find((r) => r.id_rol === emp.id_rol);
    return { ...emp, nombre_rol: rol ? rol.nombre_rol : '' };
  }, [datos, idUsuario]);

  const login = useCallback((email, clave) => {
    if (!String(email ?? '').trim() || !clave) return { ok: false, error: 'Ingresa tu correo y tu contraseña.' };
    const emp = datos.empleados.find((e) => normalizar(e.email) === normalizar(email));
    // Mensaje genérico: no revela si falló el correo o la contraseña
    if (!emp || clave !== CLAVE_DEMO) return { ok: false, error: 'Correo o contraseña incorrectos.' };
    setIdUsuario(emp.id_empleado);
    try { sessionStorage.setItem(CLAVE_SESION, String(emp.id_empleado)); } catch { /* sin storage */ }
    return { ok: true };
  }, [datos]);

  const logout = useCallback(() => {
    setIdUsuario(null);
    try { sessionStorage.removeItem(CLAVE_SESION); } catch { /* sin storage */ }
  }, []);

  const valor = useMemo(() => ({ usuario, login, logout }), [usuario, login, logout]);
  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>');
  return ctx;
}
