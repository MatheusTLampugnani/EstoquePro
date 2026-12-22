import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const WEAK_SECRETS = new Set([
  'dev-secret-change-in-production',
  'troque-por-uma-chave-secreta-segura-em-producao',
]);

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    PORT: z.coerce.number().default(3333),
    DATABASE_URL: z.string().min(1, 'DATABASE_URL é obrigatória'),
    JWT_SECRET: z
      .string()
      .min(8, 'JWT_SECRET deve ter ao menos 8 caracteres')
      .default('dev-secret-change-in-production'),
    JWT_EXPIRES_IN: z.string().default('7d'),
    CORS_ORIGIN: z.string().default('http://localhost:5173'),
  })
  .superRefine((data, ctx) => {
    if (data.NODE_ENV === 'production') {
      if (WEAK_SECRETS.has(data.JWT_SECRET) || data.JWT_SECRET.length < 16) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['JWT_SECRET'],
          message:
            'Em produção, JWT_SECRET deve ser definido com uma chave forte (mínimo 16 caracteres).',
        });
      }
    }
  });

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('[ENV] Erro nas variáveis de ambiente:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
