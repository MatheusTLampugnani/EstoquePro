import { Role } from '@prisma/client';
import { prisma } from '../../config/prisma';

export const dashboardService = {
  async obterResumo(empresaId: string, role: Role) {
    const [produtos, ultimasMovimentacoes] = await Promise.all([
      prisma.produto.findMany({
        where: { empresaId, ativo: true },
        orderBy: { nome: 'asc' },
      }),
      prisma.movimentacao.findMany({
        where: { empresaId },
        take: 5,
        orderBy: { dataHora: 'desc' },
        include: {
          produto: {
            select: { id: true, nome: true, unidadeMedida: true },
          },
          usuario: {
            select: { id: true, nome: true },
          },
        },
      }),
    ]);

    let valorTotalEstoque = 0;
    const alertasEstoqueBaixo: Array<{
      id: string;
      nome: string;
      codigoBarras: string | null;
      unidadeMedida: string;
      estoqueAtual: number;
      estoqueMinimo: number;
    }> = [];

    for (const p of produtos) {
      const atual = Number(p.estoqueAtual);
      const minimo = Number(p.estoqueMinimo);
      const custo = p.precoCusto !== null ? Number(p.precoCusto) : 0;

      valorTotalEstoque += atual * custo;

      if (atual <= minimo) {
        alertasEstoqueBaixo.push({
          id: p.id,
          nome: p.nome,
          codigoBarras: p.codigoBarras,
          unidadeMedida: p.unidadeMedida,
          estoqueAtual: atual,
          estoqueMinimo: minimo,
        });
      }
    }

    alertasEstoqueBaixo.sort((a, b) => a.estoqueAtual - b.estoqueAtual);

    return {
      totalProdutos: produtos.length,
      valorTotalEstoque: role === 'ADMIN' ? Number(valorTotalEstoque.toFixed(2)) : null,
      totalEstoqueBaixo: alertasEstoqueBaixo.length,
      alertasEstoqueBaixo,
      ultimasMovimentacoes: ultimasMovimentacoes.map((m) => ({
        ...m,
        quantidade: Number(m.quantidade),
      })),
    };
  },
};
