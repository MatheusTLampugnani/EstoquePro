import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { authenticate, authorize } from '../../middlewares/auth.middleware';
import { authController } from './auth.controller';

export const authRoutes = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: 'Muitas tentativas de acesso. Aguarde alguns minutos e tente novamente.',
  },
});

authRoutes.post('/register', authLimiter, authController.register);
authRoutes.post('/login', authLimiter, authController.login);
authRoutes.get('/me', authenticate, authController.me);
authRoutes.put('/me', authenticate, authController.updateMe);
authRoutes.get('/usuarios', authenticate, authorize('ADMIN'), authController.listarUsuarios);
authRoutes.post('/usuarios', authenticate, authorize('ADMIN'), authController.criarUsuario);
