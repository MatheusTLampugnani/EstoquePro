import { prisma } from '../../config/prisma';
import { AppError } from '../../middlewares/error.middleware';
import { ContarItemInput, CreateInventarioInput } from './inventario.schema';

function serializeInventario(inv: {
  id: string;
  empresaId: string;
  usuarioId: string;
  status: string;
  observacao: string | null;
  criadoEm: Date;
  concluidoEm: Date | null;
  usuario?: { id: string; nome: string };
  _count?: { itens: number };
  itens?: Array<{
    id: string;
    inventarioId: string;
    produtoId: string;
    estoqueSistema: unknown;
    quantidadeContada: unknown;
    diferenca: unknown;
    produto: {
      id: string;
      nome: string;
      codigoBarras: string | null;
      unidadeMedida: string;
      estoqueAtual: unknown;
    };
  }>;
}) {
  return {
    ...inv,
    ...(inv.itens
      ? {
          itens: inv.itens.map((item) => ({
            ...item,
            estoqueSistema: Number(item.estoqueSistema),
            quantidadeContada: Number(item.quantidadeContada),
            diferenca: Number(item.diferenca),
            produto: {
              ...item.produto,
              estoqueAtual: Number(item.produto.estoqueAtual),
            },
          })),
        }
      : {}),
  };
}

export const inventarioService = {
  async listar(empresaId: string) {
    const lista = await prisma.inventario.findMany({
      where: { empresaId },
      orderBy: { criadoEm: 'desc' },
      take: 30,
      include: {
        usuario: { select: { id: true, nome: true } },
        _count: { select: { itens: true } },
      },
    });
    return lista.map(serializeInventario);
  },

  async buscarPorId(empresaId: string, id: string) {
    const inv = await prisma.inventario.findFirst({
      where: { id, empresaId },
      include: {
        usuario: { select: { id: true, nome: true } },
        itens: {
          orderBy: { produto: { nome: 'asc' } },
          include: {
            produto: {
              select: {
                id: true,
                nome: true,
                codigoBarras: true,
                unidadeMedida: true,
                estoqueAtual: true,
              },
            },
          },
        },
      },
    });

    if (!inv) {
      throw new AppError(404, 'Inventário não encontrado.');
    }

    return serializeInventario(inv);
  },

  async criar(empresaId: string, usuarioId: string, input: CreateInventarioInput) {
    const inv = await prisma.inventario.create({
      data: {
        empresaId,
        usuarioId,
        observacao: input.observacao ?? null,
      },
      include: {
        usuario: { select: { id: true, nome: true } },
        itens: {
          include: {
            produto: {
              select: {
                id: true,
                nome: true,
                codigoBarras: true,
                unidadeMedida: true,
                estoqueAtual: true,
              },
            },
          },
        },
      },
    });

    return serializeInventario(inv);
  },

  async contar(empresaId: string, inventarioId: string, input: ContarItemInput) {
    return prisma.$transaction(async (tx) => {
      const inv = await tx.inventario.findFirst({
        where: { id: inventarioId, empresaId },
      });

      if (!inv) {
        throw new AppError(404, 'Inventário não encontrado.');
      }

      if (inv.status !== 'EM_ANDAMENTO') {
        throw new AppError(400, 'Este inventário já foi finalizado ou cancelado.');
      }

      const produto = await tx.produto.findFirst({
        where: { id: input.produtoId, empresaId, ativo: true },
      });

      if (!produto) {
        throw new AppError(404, 'Produto não encontrado ou inativo.');
      }

      const existente = await tx.inventarioItem.findUnique({
        where: {
          inventarioId_produtoId: {
            inventarioId: inv.id,
            produtoId: produto.id,
          },
        },
      });

      const estoqueSistema = existente
        ? Number(existente.estoqueSistema)
        : Number(produto.estoqueAtual);

      const novaContagem =
        input.somar && existente
          ? Number(existente.quantidadeContada) + input.quantidadeContada
          : input.quantidadeContada;

      const diferenca = Number((novaContagem - estoqueSistema).toFixed(3));

      const item = await tx.inventarioItem.upsert({
        where: {
          inventarioId_produtoId: {
            inventarioId: inv.id,
            produtoId: produto.id,
          },
        },
        update: {
          quantidadeContada: novaContagem,
          diferenca,
        },
        create: {
          inventarioId: inv.id,
          produtoId: produto.id,
          estoqueSistema,
          quantidadeContada: novaContagem,
          diferenca,
        },
        include: {
          produto: {
            select: {
              id: true,
              nome: true,
              codigoBarras: true,
              unidadeMedida: true,
              estoqueAtual: true,
            },
          },
        },
      });

      return {
        ...item,
        estoqueSistema: Number(item.estoqueSistema),
        quantidadeContada: Number(item.quantidadeContada),
        diferenca: Number(item.diferenca),
        produto: {
          ...item.produto,
          estoqueAtual: Number(item.produto.estoqueAtual),
        },
      };
    });
  },

  async finalizar(empresaId: string, usuarioId: string, inventarioId: string) {
    return prisma.$transaction(async (tx) => {
      const inv = await tx.inventario.findFirst({
        where: { id: inventarioId, empresaId },
        include: {
          itens: {
            include: {
              produto: { select: { id: true, nome: true, unidadeMedida: true } },
            },
          },
        },
      });

      if (!inv) {
        throw new AppError(404, 'Inventário não encontrado.');
      }

      if (inv.status !== 'EM_ANDAMENTO') {
        throw new AppError(400, 'Este inventário já foi finalizado ou cancelado.');
      }

      let ajustesAplicados = 0;

      for (const item of inv.itens) {
        const diff = Number(item.diferenca);
        if (diff !== 0) {
          const sistema = Number(item.estoqueSistema);
          const contado = Number(item.quantidadeContada);

          await tx.movimentacao.create({
            data: {
              empresaId,
              produtoId: item.produtoId,
              usuarioId,
              tipo: 'AJUSTE',
              quantidade: contado,
              motivo: 'Inventário / Contagem Física',
              observacao: `Sistema: ${sistema} | Contado: ${contado}`,
            },
          });

          await tx.produto.update({
            where: { id: item.produtoId },
            data: { estoqueAtual: contado },
          });

          ajustesAplicados++;
        }
      }

      const finalizado = await tx.inventario.update({
        where: { id: inv.id },
        data: {
          status: 'CONCLUIDO',
          concluidoEm: new Date(),
        },
        include: {
          usuario: { select: { id: true, nome: true } },
          itens: {
            orderBy: { produto: { nome: 'asc' } },
            include: {
              produto: {
                select: {
                  id: true,
                  nome: true,
                  codigoBarras: true,
                  unidadeMedida: true,
                  estoqueAtual: true,
                },
              },
            },
          },
        },
      });

      return {
        inventario: serializeInventario(finalizado),
        ajustesAplicados,
      };
    });
  },

  async cancelar(empresaId: string, inventarioId: string) {
    const inv = await prisma.inventario.findFirst({
      where: { id: inventarioId, empresaId },
    });

    if (!inv) {
      throw new AppError(404, 'Inventário não encontrado.');
    }

    if (inv.status !== 'EM_ANDAMENTO') {
      throw new AppError(400, 'Apenas inventários em andamento podem ser cancelados.');
    }

    return prisma.inventario.update({
      where: { id: inv.id },
      data: { status: 'CANCELADO' },
    });
  },
};
