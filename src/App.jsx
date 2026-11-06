import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { DataProvider } from './context/DataContext.jsx';
import { ADMIN } from './data/menu.js';
import PublicLayout from './components/PublicLayout.jsx';
import Layout from './components/Layout.jsx';
import RutaProtegida from './components/RutaProtegida.jsx';
import CandidatoDetallePage from './pages/CandidatoDetallePage.jsx';
import CatalogoPage from './pages/CatalogoPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import EntrevistasPage from './pages/EntrevistasPage.jsx';
import EvaluacionesPage from './pages/EvaluacionesPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import OfertaDetallePage from './pages/OfertaDetallePage.jsx';
import OfertasPage from './pages/OfertasPage.jsx';
import PersonasPage from './pages/PersonasPage.jsx';
import PostulacionDetallePage from './pages/PostulacionDetallePage.jsx';
import PostularPage from './pages/PostularPage.jsx';
import PostulacionesPage from './pages/PostulacionesPage.jsx';
import SolicitudesPage from './pages/SolicitudesPage.jsx';

// Mapa de rutas de la aplicación
export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<PublicLayout />}>
        <Route path="/ofertas" element={<OfertasPage />} />
        <Route path="/ofertas/:id" element={<OfertaDetallePage />} />
        <Route path="/ofertas/:id/postular" element={<PostularPage />} />
      </Route>
      <Route element={<RutaProtegida />}>
        <Route element={<Layout />}>
          <Route path="/" element={<Navigate to="/panel" replace />} />
          <Route path="/panel" element={<DashboardPage />} />
          <Route path="/candidatos" element={<PersonasPage key="candidatos" tipo="candidatos" />} />
          <Route path="/candidatos/:id" element={<CandidatoDetallePage />} />
          <Route path="/solicitudes" element={<SolicitudesPage />} />
          <Route path="/postulaciones" element={<PostulacionesPage />} />
          <Route path="/postulaciones/:id" element={<PostulacionDetallePage />} />
          <Route path="/entrevistas" element={<EntrevistasPage />} />
          <Route path="/evaluaciones" element={<EvaluacionesPage />} />
          <Route element={<RutaProtegida roles={[ADMIN]} />}>
            <Route path="/empleados" element={<PersonasPage key="empleados" tipo="empleados" />} />
            <Route path="/catalogos/roles" element={<CatalogoPage key="roles" tipo="roles" />} />
            <Route path="/catalogos/estados" element={<CatalogoPage key="estados" tipo="estados" />} />
            <Route path="/catalogos/cargos" element={<CatalogoPage key="cargos" tipo="cargos" />} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  );
}

// El Router (BrowserRouter / MemoryRouter) se pone afuera: en main.jsx o en las pruebas.
export default function App({ initialData, usuarioInicial, persist = true }) {
  return (
    <DataProvider initialData={initialData} persist={persist}>
      <AuthProvider usuarioInicial={usuarioInicial}>
        <AppRoutes />
      </AuthProvider>
    </DataProvider>
  );
}
