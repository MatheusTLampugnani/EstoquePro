import { z } from 'zod';

const optionalBarcode = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((v) => (v && v.length > 0 ? v : null));

const optionalText = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((v) => (v && v.length > 0 ? v : null));

const optionalDecimal = z.preprocess(
  (val) => (val === '' || val === undefined || val === null ? null : Number(val)),
  z.number().min(0, 'Valor não pode ser negativo').nullable().optional()
);

export const createProdutoSchema = z.object({
  codigoBarras: optionalBarcode,
  nome: z.string().trim().min(2, 'Nome do produto deve ter ao menos 2 caracteres'),
  categoria: optionalText,
  unidadeMedida: z.string().trim().min(1).max(10).default('UN'),
  estoqueAtual: z.coerce.number().min(0, 'Estoque atual não pode ser negativo').default(0),
  estoqueMinimo: z.coerce.number().min(0, 'Estoque mínimo não pode ser negativo').default(0),
  precoCusto: optionalDecimal,
  precoVenda: optionalDecimal,
});

export const updateProdutoSchema = z.object({
  codigoBarras: optionalBarcode,
  nome: z.string().trim().min(2, 'Nome do produto deve ter ao menos 2 caracteres').optional(),
  categoria: optionalText,
  unidadeMedida: z.string().trim().min(1).max(10).optional(),
  estoqueMinimo: z.coerce.number().min(0, 'Estoque mínimo não pode ser negativo').optional(),
  precoCusto: optionalDecimal,
  precoVenda: optionalDecimal,
  ativo: z.boolean().optional(),
});

export const importProdutosSchema = z.object({
  produtos: z
    .array(createProdutoSchema)
    .min(1, 'Envie ao menos um produto para importar.')
    .max(1000, 'Limite máximo de 1000 produtos por importação.'),
});

export type CreateProdutoInput = z.infer<typeof createProdutoSchema>;
export type UpdateProdutoInput = z.infer<typeof updateProdutoSchema>;
export type ImportProdutosInput = z.infer<typeof importProdutosSchema>;
