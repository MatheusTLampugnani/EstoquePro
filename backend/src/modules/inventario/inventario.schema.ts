import { z } from 'zod';

export const createInventarioSchema = z.object({
  observacao: z
    .string()
    .trim()
    .max(500)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
});

export const contarItemSchema = z.object({
  produtoId: z.string().uuid('ID do produto inválido'),
  quantidadeContada: z.coerce.number().min(0, 'Quantidade contada não pode ser negativa'),
  somar: z.boolean().default(false),
});

export type CreateInventarioInput = z.infer<typeof createInventarioSchema>;
export type ContarItemInput = z.infer<typeof contarItemSchema>;
