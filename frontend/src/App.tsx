import { Navigate, Route, Routes } from 'react-router';

import { AdminLayout } from './components/layout/AdminLayout';
import { PublicLayout } from './components/layout/PublicLayout';
import { ProtectedRoute } from './components/routing/ProtectedRoute';
import { CadasturPage } from './features/cadastur/CadasturPage';
import { PitPage } from './features/pit/PitPage';
import { AccessRequestsPage } from './features/admin/AccessRequestsPage';
import { AdminHomePage } from './features/admin/AdminHomePage';
import { AdminReportsPage } from './features/admin/reports/AdminReportsPage';
import { ColetaPage } from './pages/ColetaPage';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { CityPage } from './features/city/CityPage';
import { RegisterPage } from './pages/RegisterPage';
import {
  AdminSectorsPage,
  AdminIndicatorsPage,
  AdminSourcesPage,
  AdminRecordsPage,
  AdminEstablishmentsPage,
} from './features/admin/CatalogPages';
import { AdminPitPage } from './features/admin/AdminPitPage';
import { AdminCollectionsPage } from './features/admin/AdminCollectionsPage';

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<HomePage />} />
        <Route path="cidade" element={<CityPage />} />
        <Route path="indicadores" element={<HomePage />} />
        <Route path="relatorios" element={<HomePage />} />
        <Route path="inventario" element={<PitPage />} />
        <Route path="cadastur" element={<CadasturPage />} />
        <Route path="coleta" element={<ColetaPage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="solicitar-acesso" element={<RegisterPage />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['ADMIN', 'SUPER_ADMIN']} />}>
        <Route path="admin" element={<AdminLayout />}>
          <Route index element={<AdminHomePage />} />
          <Route path="relatorios" element={<AdminReportsPage />} />
          <Route path="setores" element={<AdminSectorsPage />} />
          <Route path="indicadores" element={<AdminIndicatorsPage />} />
          <Route path="fontes" element={<AdminSourcesPage />} />
          <Route path="registros" element={<AdminRecordsPage />} />
          <Route path="estabelecimentos" element={<AdminEstablishmentsPage />} />
          <Route path="coletas" element={<AdminCollectionsPage />} />
          <Route path="inventario" element={<AdminPitPage />} />
          <Route element={<ProtectedRoute allowedRoles={['SUPER_ADMIN']} />}>
            <Route path="solicitacoes" element={<AccessRequestsPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
