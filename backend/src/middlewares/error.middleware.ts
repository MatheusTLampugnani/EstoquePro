import { NextFunction, Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly details?: unknown;

  constructor(statusCode: number, message: string, details?: unknown) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      message: err.message,
      ...(err.details ? { details: err.details } : {}),
    });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      message: 'Dados inválidos.',
      details: err.flatten().fieldErrors,
    });
    return;
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      const target = (err.meta?.target as string[] | undefined)?.join(', ') || 'campo único';
      res.status(409).json({
        message: `Já existe um registro com este valor (${target}).`,
      });
      return;
    }
    if (err.code === 'P2025') {
      res.status(404).json({
        message: 'Registro não encontrado.',
      });
      return;
    }
    if (err.code === 'P2023') {
      res.status(400).json({
        message: 'Identificador inválido.',
      });
      return;
    }
    if (err.code === 'P2003') {
      res.status(400).json({
        message: 'Referência inválida para registro relacionado.',
      });
      return;
    }
  }

  console.error('Erro interno não tratado:', err);
  res.status(500).json({
    message: 'Erro interno no servidor.',
  });
}
