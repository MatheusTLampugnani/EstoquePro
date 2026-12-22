import { Router } from 'express';
import { authenticate, authorize } from '../../middlewares/auth.middleware';
import { inventarioController } from './inventario.controller';

export const inventarioRoutes = Router();

inventarioRoutes.use(authenticate);

inventarioRoutes.get('/', inventarioController.listar);
inventarioRoutes.get('/:id', inventarioController.buscarPorId);
inventarioRoutes.post('/', inventarioController.criar);
inventarioRoutes.post('/:id/contar', inventarioController.contar);
inventarioRoutes.post('/:id/finalizar', authorize('ADMIN'), inventarioController.finalizar);
inventarioRoutes.post('/:id/cancelar', authorize('ADMIN'), inventarioController.cancelar);
