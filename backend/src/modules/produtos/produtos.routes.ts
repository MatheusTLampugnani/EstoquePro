import { Router } from 'express';
import { authenticate, authorize } from '../../middlewares/auth.middleware';
import { produtosController } from './produtos.controller';

export const produtosRoutes = Router();

produtosRoutes.use(authenticate);

produtosRoutes.get('/', produtosController.listar);
produtosRoutes.get('/codigo/:codigoBarras', produtosController.buscarPorCodigo);
produtosRoutes.get('/:id', produtosController.buscarPorId);
produtosRoutes.post('/', produtosController.criar);
produtosRoutes.post('/importar', authorize('ADMIN'), produtosController.importar);
produtosRoutes.put('/:id', produtosController.atualizar);
produtosRoutes.delete('/:id', authorize('ADMIN'), produtosController.excluir);
