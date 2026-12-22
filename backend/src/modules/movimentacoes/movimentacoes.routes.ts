import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware';
import { movimentacoesController } from './movimentacoes.controller';

export const movimentacoesRoutes = Router();

movimentacoesRoutes.use(authenticate);

movimentacoesRoutes.get('/', movimentacoesController.listar);
movimentacoesRoutes.post('/', movimentacoesController.registrar);
