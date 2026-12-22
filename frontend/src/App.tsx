import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { ToastProvider } from './contexts/ToastContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Layout } from './components/Layout';
import { Login } from './pages/Login';
import { RegisterEmpresa } from './pages/RegisterEmpresa';
import { Dashboard } from './pages/Dashboard';
import { Produtos } from './pages/Produtos';
import { Movimentacoes } from './pages/Movimentacoes';
import { Historico } from './pages/Historico';
import { Inventario } from './pages/Inventario';
import { Perfil } from './pages/Perfil';

export function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<RegisterEmpresa />} />

              <Route element={<ProtectedRoute />}>
                <Route element={<Layout />}>
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/produtos" element={<Produtos />} />
                  <Route path="/movimentacoes" element={<Movimentacoes />} />
                  <Route path="/historico" element={<Historico />} />
              <Route path="/inventario" element={<Inventario />} />
              <Route path="/perfil" element={<Perfil />} />
                </Route>
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

export default App;
