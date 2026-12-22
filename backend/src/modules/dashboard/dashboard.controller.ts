import { NextFunction, Request, Response } from 'express';
import { dashboardService } from './dashboard.service';

export const dashboardController = {
  async resumo(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { empresaId, role } = req.auth!;
      const data = await dashboardService.obterResumo(empresaId, role);
      res.json(data);
    } catch (err) {
      next(err);
    }
  },
};
