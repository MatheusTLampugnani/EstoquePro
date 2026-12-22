import { NextFunction, Request, Response } from 'express';
import { contarItemSchema, createInventarioSchema } from './inventario.schema';
import { inventarioService } from './inventario.service';

export const inventarioController = {
  async listar(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { empresaId } = req.auth!;
      const lista = await inventarioService.listar(empresaId);
      res.json(lista);
    } catch (err) {
      next(err);
    }
  },

  async buscarPorId(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { empresaId } = req.auth!;
      const id = String(req.params.id);
      const inv = await inventarioService.buscarPorId(empresaId, id);
      res.json(inv);
    } catch (err) {
      next(err);
    }
  },

  async criar(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { empresaId, usuarioId } = req.auth!;
      const data = createInventarioSchema.parse(req.body);
      const inv = await inventarioService.criar(empresaId, usuarioId, data);
      res.status(201).json(inv);
    } catch (err) {
      next(err);
    }
  },

  async contar(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { empresaId } = req.auth!;
      const id = String(req.params.id);
      const data = contarItemSchema.parse(req.body);
      const item = await inventarioService.contar(empresaId, id, data);
      res.json(item);
    } catch (err) {
      next(err);
    }
  },

  async finalizar(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { empresaId, usuarioId } = req.auth!;
      const id = String(req.params.id);
      const resultado = await inventarioService.finalizar(empresaId, usuarioId, id);
      res.json(resultado);
    } catch (err) {
      next(err);
    }
  },

  async cancelar(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { empresaId } = req.auth!;
      const id = String(req.params.id);
      const resultado = await inventarioService.cancelar(empresaId, id);
      res.json(resultado);
    } catch (err) {
      next(err);
    }
  },
};
