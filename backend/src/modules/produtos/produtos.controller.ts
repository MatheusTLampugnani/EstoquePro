import { NextFunction, Request, Response } from 'express';
import { createProdutoSchema, importProdutosSchema, updateProdutoSchema } from './produtos.schema';
import { produtosService } from './produtos.service';

export const produtosController = {
  async listar(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { empresaId, role } = req.auth!;
      const busca = typeof req.query.busca === 'string' ? req.query.busca : undefined;
      const estoqueBaixo = req.query.estoqueBaixo === 'true';

      const produtos = await produtosService.listar({
        empresaId,
        role,
        busca,
        estoqueBaixo,
      });
      res.json(produtos);
    } catch (err) {
      next(err);
    }
  },

  async buscarPorId(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { empresaId, role } = req.auth!;
      const id = String(req.params.id);
      const produto = await produtosService.buscarPorId(empresaId, id, role);
      res.json(produto);
    } catch (err) {
      next(err);
    }
  },

  async buscarPorCodigo(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { empresaId, role } = req.auth!;
      const codigoBarras = String(req.params.codigoBarras);
      const produto = await produtosService.buscarPorCodigo(empresaId, codigoBarras, role);
      res.json(produto);
    } catch (err) {
      next(err);
    }
  },

  async criar(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { empresaId, role } = req.auth!;
      const data = createProdutoSchema.parse(req.body);
      const produto = await produtosService.criar(empresaId, role, data);
      res.status(201).json(produto);
    } catch (err) {
      next(err);
    }
  },

  async atualizar(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { empresaId, role } = req.auth!;
      const id = String(req.params.id);
      const data = updateProdutoSchema.parse(req.body);
      const produto = await produtosService.atualizar(empresaId, id, role, data);
      res.json(produto);
    } catch (err) {
      next(err);
    }
  },

  async excluir(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { empresaId } = req.auth!;
      const id = String(req.params.id);
      const result = await produtosService.excluir(empresaId, id);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async importar(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { empresaId } = req.auth!;
      const data = importProdutosSchema.parse(req.body);
      const result = await produtosService.importar(empresaId, data);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },
};
