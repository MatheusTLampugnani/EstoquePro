import { Router } from 'express';
import { authenticate, authorize } from '../../middlewares/auth.middleware';
import { authController } from './auth.controller';

export const authRoutes = Router();

authRoutes.post('/register', authController.register);
authRoutes.post('/login', authController.login);
authRoutes.get('/me', authenticate, authController.me);
authRoutes.put('/me', authenticate, authController.updateMe);
authRoutes.get('/usuarios', authenticate, authorize('ADMIN'), authController.listarUsuarios);
authRoutes.post('/usuarios', authenticate, authorize('ADMIN'), authController.criarUsuario);
