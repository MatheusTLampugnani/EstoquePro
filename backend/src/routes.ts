import { Router } from 'express';
import { authRoutes } from './modules/auth/auth.routes';
import { produtosRoutes } from './modules/produtos/produtos.routes';
import { movimentacoesRoutes } from './modules/movimentacoes/movimentacoes.routes';
import { dashboardRoutes } from './modules/dashboard/dashboard.routes';
import { inventarioRoutes } from './modules/inventario/inventario.routes';

export const routes = Router();

routes.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

routes.use('/auth', authRoutes);
routes.use('/produtos', produtosRoutes);
routes.use('/movimentacoes', movimentacoesRoutes);
routes.use('/dashboard', dashboardRoutes);
routes.use('/inventarios', inventarioRoutes);
