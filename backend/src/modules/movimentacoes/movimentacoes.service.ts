import { Prisma, TipoMovimentacao } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../middlewares/error.middleware';
import { CreateMovimentacaoInput } from './movimentacoes.schema';

export const movimentacoesService = {
  async registrar(empresaId: string, usuarioId: string, input: CreateMovimentacaoInput) {
    return prisma.$transaction(async (tx) => {
      const produto = await tx.produto.findFirst({
        where: {
          id: input.produtoId,
          empresaId,
          ativo: true,
        },
      });

      if (!produto) {
        throw new AppError(404, 'Produto não encontrado ou inativo.');
      }

      let produtoAtualizado;

      if (input.tipo === 'ENTRADA') {
        produtoAtualizado = await tx.produto.update({
          where: { id: produto.id },
          data: { estoqueAtual: { increment: input.quantidade } },
        });
      } else if (input.tipo === 'SAIDA') {
        // Atualização condicional atômica evita saldo negativo em requisições concorrentes (race condition)
        const result = await tx.produto.updateMany({
          where: {
            id: produto.id,
            empresaId,
            ativo: true,
            estoqueAtual: { gte: input.quantidade },
          },
          data: { estoqueAtual: { decrement: input.quantidade } },
        });

        if (result.count === 0) {
          const atual = await tx.produto.findUnique({ where: { id: produto.id } });
          const saldo = atual ? Number(atual.estoqueAtual) : Number(produto.estoqueAtual);
          throw new AppError(
            400,
            `Saldo insuficiente para "${produto.nome}". Disponível: ${saldo} ${produto.unidadeMedida}.`
          );
        }

        produtoAtualizado = await tx.produto.findUniqueOrThrow({
          where: { id: produto.id },
        });
      } else {
        produtoAtualizado = await tx.produto.update({
          where: { id: produto.id },
          data: { estoqueAtual: input.quantidade },
        });
      }

      const movimentacao = await tx.movimentacao.create({
        data: {
          empresaId,
          produtoId: produto.id,
          usuarioId,
          tipo: input.tipo,
          quantidade: input.quantidade,
          motivo: input.motivo,
          observacao: input.observacao ?? null,
        },
        include: {
          produto: {
            select: {
              id: true,
              nome: true,
              codigoBarras: true,
              unidadeMedida: true,
            },
          },
          usuario: {
            select: {
              id: true,
              nome: true,
              role: true,
            },
          },
        },
      });

      return {
        movimentacao: {
          ...movimentacao,
          quantidade: Number(movimentacao.quantidade),
        },
        produto: {
          id: produtoAtualizado.id,
          nome: produtoAtualizado.nome,
          estoqueAtual: Number(produtoAtualizado.estoqueAtual),
          unidadeMedida: produtoAtualizado.unidadeMedida,
        },
      };
    });
  },

  async listar(params: {
    empresaId: string;
    tipo?: TipoMovimentacao;
    produtoId?: string;
    limit?: number;
  }) {
    const { empresaId, tipo, produtoId, limit = 100 } = params;

    const where: Prisma.MovimentacaoWhereInput = {
      empresaId,
    };

    if (tipo) where.tipo = tipo;
    if (produtoId) where.produtoId = produtoId;

    const movimentacoes = await prisma.movimentacao.findMany({
      where,
      take: Math.min(limit, 500),
      orderBy: { dataHora: 'desc' },
      include: {
        produto: {
          select: {
            id: true,
            nome: true,
            codigoBarras: true,
            unidadeMedida: true,
          },
        },
        usuario: {
          select: {
            id: true,
            nome: true,
            role: true,
          },
        },
      },
    });

    return movimentacoes.map((m) => ({
      ...m,
      quantidade: Number(m.quantidade),
    }));
  },
};
