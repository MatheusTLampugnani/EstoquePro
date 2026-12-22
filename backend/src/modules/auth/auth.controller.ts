import { NextFunction, Request, Response } from 'express';
import {
  createUsuarioSchema,
  loginSchema,
  registerEmpresaSchema,
  updateProfileSchema,
} from './auth.schema';
import { authService } from './auth.service';

export const authController = {
  async register(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = registerEmpresaSchema.parse(req.body);
      const result = await authService.registerEmpresa(data);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  },

  async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = loginSchema.parse(req.body);
      const result = await authService.login(data);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async me(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { usuarioId, empresaId } = req.auth!;
      const result = await authService.me(usuarioId, empresaId);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async criarUsuario(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { empresaId } = req.auth!;
      const data = createUsuarioSchema.parse(req.body);
      const usuario = await authService.criarUsuario(empresaId, data);
      res.status(201).json(usuario);
    } catch (err) {
      next(err);
    }
  },

  async listarUsuarios(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { empresaId } = req.auth!;
      const usuarios = await authService.listarUsuarios(empresaId);
      res.json(usuarios);
    } catch (err) {
      next(err);
    }
  },

  async updateMe(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { usuarioId, empresaId } = req.auth!;
      const data = updateProfileSchema.parse(req.body);
      const result = await authService.updateMe(usuarioId, empresaId, data);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },
};
