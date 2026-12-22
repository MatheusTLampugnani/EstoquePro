import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { Role } from '@prisma/client';
import { env } from '../config/env';
import { AuthPayload } from '../types/express';

export function authenticate(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ message: 'Token de autenticação não fornecido.' });
    return;
  }

  const token = authHeader.slice(7).trim();

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET, {
      algorithms: ['HS256'],
    }) as AuthPayload;

    if (
      !decoded.usuarioId ||
      !decoded.empresaId ||
      (decoded.role !== 'ADMIN' && decoded.role !== 'OPERADOR')
    ) {
      res.status(401).json({ message: 'Token inválido.' });
      return;
    }

    req.auth = {
      usuarioId: decoded.usuarioId,
      empresaId: decoded.empresaId,
      role: decoded.role,
      nome: decoded.nome,
    };

    next();
  } catch {
    res.status(401).json({ message: 'Token inválido ou expirado.' });
  }
}

export function authorize(...allowedRoles: Role[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.auth) {
      res.status(401).json({ message: 'Não autenticado.' });
      return;
    }

    if (!allowedRoles.includes(req.auth.role)) {
      res.status(403).json({
        message: 'Acesso negado. Você não tem permissão para realizar esta ação.',
      });
      return;
    }

    next();
  };
}
