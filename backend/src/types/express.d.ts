import { Role } from '@prisma/client';

export interface AuthPayload {
  usuarioId: string;
  empresaId: string;
  role: Role;
  nome: string;
}

declare global {
  namespace Express {
    interface Request {
      auth?: AuthPayload;
    }
  }
}
