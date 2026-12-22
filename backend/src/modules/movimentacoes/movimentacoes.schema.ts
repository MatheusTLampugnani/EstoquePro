import { z } from 'zod';

export const createMovimentacaoSchema = z
  .object({
    produtoId: z.string().uuid('ID do produto inválido'),
    tipo: z.enum(['ENTRADA', 'SAIDA', 'AJUSTE']),
    quantidade: z.coerce.number().min(0, 'Quantidade não pode ser negativa'),
    motivo: z.string().trim().min(2, 'Informe o motivo da movimentação').max(120),
    observacao: z
      .string()
      .trim()
      .max(500)
      .optional()
      .nullable()
      .transform((v) => (v && v.length > 0 ? v : null)),
  })
  .refine(
    (data) => {
      if (data.tipo === 'AJUSTE') return data.quantidade >= 0;
      return data.quantidade > 0;
    },
    {
      message: 'Para entrada ou saída, a quantidade deve ser maior que zero.',
      path: ['quantidade'],
    }
  );

export type CreateMovimentacaoInput = z.infer<typeof createMovimentacaoSchema>;
