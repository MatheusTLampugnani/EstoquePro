import { Prisma, Role } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../middlewares/error.middleware';
import { CreateProdutoInput, ImportProdutosInput, UpdateProdutoInput } from './produtos.schema';

function serializeProduto(
  produto: Prisma.ProdutoGetPayload<Record<string, never>>,
  role: Role
) {
  return {
    id: produto.id,
    empresaId: produto.empresaId,
    codigoBarras: produto.codigoBarras,
    nome: produto.nome,
    categoria: produto.categoria,
    unidadeMedida: produto.unidadeMedida,
    estoqueAtual: Number(produto.estoqueAtual),
    estoqueMinimo: Number(produto.estoqueMinimo),
    precoCusto: role === 'ADMIN' && produto.precoCusto !== null ? Number(produto.precoCusto) : null,
    precoVenda: produto.precoVenda !== null ? Number(produto.precoVenda) : null,
    ativo: produto.ativo,
    atualizadoEm: produto.atualizadoEm,
  };
}

export const produtosService = {
  async listar(params: {
    empresaId: string;
    role: Role;
    busca?: string;
    estoqueBaixo?: boolean;
  }) {
    const { empresaId, role, busca, estoqueBaixo } = params;

    const where: Prisma.ProdutoWhereInput = {
      empresaId,
      ativo: true,
    };

    if (busca && busca.trim().length > 0) {
      const termo = busca.trim();
      where.OR = [
        { nome: { contains: termo, mode: 'insensitive' } },
        { codigoBarras: { contains: termo, mode: 'insensitive' } },
        { categoria: { contains: termo, mode: 'insensitive' } },
      ];
    }

    const produtos = await prisma.produto.findMany({
      where,
      orderBy: { nome: 'asc' },
    });

    const filtrados = estoqueBaixo
      ? produtos.filter((p) => Number(p.estoqueAtual) <= Number(p.estoqueMinimo))
      : produtos;

    return filtrados.map((p) => serializeProduto(p, role));
  },

  async buscarPorId(empresaId: string, id: string, role: Role) {
    const produto = await prisma.produto.findFirst({
      where: { id, empresaId },
    });

    if (!produto) {
      throw new AppError(404, 'Produto não encontrado.');
    }

    return serializeProduto(produto, role);
  },

  async buscarPorCodigo(empresaId: string, codigoBarras: string, role: Role) {
    const produto = await prisma.produto.findFirst({
      where: {
        empresaId,
        codigoBarras: codigoBarras.trim(),
        ativo: true,
      },
    });

    if (!produto) {
      throw new AppError(404, 'Nenhum produto encontrado com este código de barras.');
    }

    return serializeProduto(produto, role);
  },

  async criar(empresaId: string, role: Role, input: CreateProdutoInput) {
    if (role === 'OPERADOR' && input.precoCusto !== undefined && input.precoCusto !== null) {
      throw new AppError(403, 'Operadores não têm permissão para definir preço de custo.');
    }

    const produto = await prisma.produto.create({
      data: {
        empresaId,
        codigoBarras: input.codigoBarras ?? null,
        nome: input.nome,
        categoria: input.categoria ?? null,
        unidadeMedida: input.unidadeMedida,
        estoqueAtual: input.estoqueAtual,
        estoqueMinimo: input.estoqueMinimo,
        precoCusto: input.precoCusto ?? null,
        precoVenda: input.precoVenda ?? null,
      },
    });

    return serializeProduto(produto, role);
  },

  async atualizar(empresaId: string, id: string, role: Role, input: UpdateProdutoInput) {
    if (role === 'OPERADOR' && input.precoCusto !== undefined) {
      throw new AppError(403, 'Operadores não têm permissão para editar preço de custo.');
    }

    const existente = await prisma.produto.findFirst({
      where: { id, empresaId },
    });

    if (!existente) {
      throw new AppError(404, 'Produto não encontrado.');
    }

    const data: Prisma.ProdutoUpdateInput = {};
    if (input.codigoBarras !== undefined) data.codigoBarras = input.codigoBarras;
    if (input.nome !== undefined) data.nome = input.nome;
    if (input.categoria !== undefined) data.categoria = input.categoria;
    if (input.unidadeMedida !== undefined) data.unidadeMedida = input.unidadeMedida;
    if (input.estoqueMinimo !== undefined) data.estoqueMinimo = input.estoqueMinimo;
    if (input.precoCusto !== undefined) data.precoCusto = input.precoCusto;
    if (input.precoVenda !== undefined) data.precoVenda = input.precoVenda;
    if (input.ativo !== undefined) data.ativo = input.ativo;

    const atualizado = await prisma.produto.update({
      where: { id: existente.id },
      data,
    });

    return serializeProduto(atualizado, role);
  },

  async excluir(empresaId: string, id: string) {
    const existente = await prisma.produto.findFirst({
      where: { id, empresaId },
      include: { _count: { select: { movimentacoes: true } } },
    });

    if (!existente) {
      throw new AppError(404, 'Produto não encontrado.');
    }

    if (existente._count.movimentacoes > 0) {
      await prisma.produto.update({
        where: { id: existente.id },
        data: { ativo: false },
      });
      return { message: 'Produto desativado para preservar o histórico de movimentações.' };
    }

    await prisma.produto.delete({
      where: { id: existente.id },
    });

    return { message: 'Produto excluído com sucesso.' };
  },

  async importar(empresaId: string, input: ImportProdutosInput) {
    let criados = 0;
    let atualizados = 0;
    const erros: Array<{ linha: number; nome: string; erro: string }> = [];

    await prisma.$transaction(async (tx) => {
      for (let i = 0; i < input.produtos.length; i++) {
        const item = input.produtos[i];
        try {
          if (item.codigoBarras) {
            const existente = await tx.produto.findFirst({
              where: { empresaId, codigoBarras: item.codigoBarras },
            });

            if (existente) {
              await tx.produto.update({
                where: { id: existente.id },
                data: {
                  nome: item.nome,
                  categoria: item.categoria ?? null,
                  unidadeMedida: item.unidadeMedida,
                  estoqueAtual: item.estoqueAtual,
                  estoqueMinimo: item.estoqueMinimo,
                  precoCusto: item.precoCusto ?? null,
                  precoVenda: item.precoVenda ?? null,
                  ativo: true,
                },
              });
              atualizados++;
              continue;
            }
          }

          await tx.produto.create({
            data: {
              empresaId,
              codigoBarras: item.codigoBarras ?? null,
              nome: item.nome,
              categoria: item.categoria ?? null,
              unidadeMedida: item.unidadeMedida,
              estoqueAtual: item.estoqueAtual,
              estoqueMinimo: item.estoqueMinimo,
              precoCusto: item.precoCusto ?? null,
              precoVenda: item.precoVenda ?? null,
            },
          });
          criados++;
        } catch (err) {
          erros.push({
            linha: i + 1,
            nome: item.nome,
            erro: err instanceof Error ? err.message : 'Erro ao processar linha.',
          });
        }
      }
    });

    return { criados, atualizados, erros };
  },
};
