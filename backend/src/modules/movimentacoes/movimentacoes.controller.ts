import { NextFunction, Request, Response } from 'express';
import { TipoMovimentacao } from '@prisma/client';
import { createMovimentacaoSchema } from './movimentacoes.schema';
import { movimentacoesService } from './movimentacoes.service';

export const movimentacoesController = {
  async registrar(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { empresaId, usuarioId } = req.auth!;
      const data = createMovimentacaoSchema.parse(req.body);
      const resultado = await movimentacoesService.registrar(empresaId, usuarioId, data);
      res.status(201).json(resultado);
    } catch (err) {
      next(err);
    }
  },

  async listar(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { empresaId } = req.auth!;
      const tipoParam = typeof req.query.tipo === 'string' ? req.query.tipo : undefined;
      const tipo =
        tipoParam === 'ENTRADA' || tipoParam === 'SAIDA' || tipoParam === 'AJUSTE'
          ? (tipoParam as TipoMovimentacao)
          : undefined;
      const produtoId = typeof req.query.produtoId === 'string' ? req.query.produtoId : undefined;
      const limit = req.query.limit ? Number(req.query.limit) : 100;

      const lista = await movimentacoesService.listar({
        empresaId,
        tipo,
        produtoId,
        limit: Number.isFinite(limit) ? limit : 100,
      });
      res.json(lista);
    } catch (err) {
      next(err);
    }
  },
};
