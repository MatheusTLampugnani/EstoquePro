import { z } from 'zod';

export const registerEmpresaSchema = z.object({
  empresaNome: z.string().trim().min(2, 'Nome da empresa deve ter ao menos 2 caracteres'),
  cnpj: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  nome: z.string().trim().min(2, 'Seu nome deve ter ao menos 2 caracteres'),
  email: z.string().trim().email('E-mail inválido').toLowerCase(),
  senha: z
    .string()
    .min(6, 'A senha deve ter ao menos 6 caracteres')
    .max(128, 'A senha deve ter no máximo 128 caracteres'),
});

export const loginSchema = z.object({
  email: z.string().trim().email('E-mail inválido').toLowerCase(),
  senha: z.string().min(1, 'Senha é obrigatória').max(128, 'Senha inválida'),
});

export const createUsuarioSchema = z.object({
  nome: z.string().trim().min(2, 'Nome deve ter ao menos 2 caracteres').max(120),
  email: z.string().trim().email('E-mail inválido').toLowerCase().max(180),
  senha: z
    .string()
    .min(6, 'A senha deve ter ao menos 6 caracteres')
    .max(128, 'A senha deve ter no máximo 128 caracteres'),
  role: z.enum(['ADMIN', 'OPERADOR']).default('OPERADOR'),
});

export const updateProfileSchema = z
  .object({
    nome: z.string().trim().min(2, 'Nome deve ter ao menos 2 caracteres').optional(),
    email: z.string().trim().email('E-mail inválido').toLowerCase().optional(),
    senhaAtual: z.string().optional(),
    novaSenha: z
      .string()
      .min(6, 'A nova senha deve ter ao menos 6 caracteres')
      .max(128, 'A nova senha deve ter no máximo 128 caracteres')
      .optional(),
  })
  .refine(
    (data) => {
      if (data.novaSenha && !data.senhaAtual) return false;
      return true;
    },
    {
      message: 'Informe a senha atual para definir uma nova senha.',
      path: ['senhaAtual'],
    }
  );

export type RegisterEmpresaInput = z.infer<typeof registerEmpresaSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type CreateUsuarioInput = z.infer<typeof createUsuarioSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
