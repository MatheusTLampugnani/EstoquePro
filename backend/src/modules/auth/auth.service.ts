import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../../config/prisma';
import { env } from '../../config/env';
import { AppError } from '../../middlewares/error.middleware';
import {
  CreateUsuarioInput,
  LoginInput,
  RegisterEmpresaInput,
  UpdateProfileInput,
} from './auth.schema';
import { AuthPayload } from '../../types/express';

function signToken(payload: AuthPayload): string {
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
}

export const authService = {
  async registerEmpresa(input: RegisterEmpresaInput) {
    const emailExistente = await prisma.usuario.findUnique({
      where: { email: input.email },
    });

    if (emailExistente) {
      throw new AppError(409, 'Este e-mail já está cadastrado.');
    }

    const senhaHash = await bcrypt.hash(input.senha, 10);

    const resultado = await prisma.$transaction(async (tx) => {
      const empresa = await tx.empresa.create({
        data: {
          nome: input.empresaNome,
          cnpj: input.cnpj,
        },
      });

      const usuario = await tx.usuario.create({
        data: {
          empresaId: empresa.id,
          nome: input.nome,
          email: input.email,
          senhaHash,
          role: 'ADMIN',
        },
      });

      return { empresa, usuario };
    });

    const token = signToken({
      usuarioId: resultado.usuario.id,
      empresaId: resultado.empresa.id,
      role: resultado.usuario.role,
      nome: resultado.usuario.nome,
    });

    return {
      token,
      usuario: {
        id: resultado.usuario.id,
        nome: resultado.usuario.nome,
        email: resultado.usuario.email,
        role: resultado.usuario.role,
        empresaId: resultado.usuario.empresaId,
      },
      empresa: {
        id: resultado.empresa.id,
        nome: resultado.empresa.nome,
        cnpj: resultado.empresa.cnpj,
      },
    };
  },

  async login(input: LoginInput) {
    const usuario = await prisma.usuario.findUnique({
      where: { email: input.email },
      include: { empresa: true },
    });

    if (!usuario) {
      throw new AppError(401, 'E-mail ou senha inválidos.');
    }

    const senhaValida = await bcrypt.compare(input.senha, usuario.senhaHash);

    if (!senhaValida) {
      throw new AppError(401, 'E-mail ou senha inválidos.');
    }

    const token = signToken({
      usuarioId: usuario.id,
      empresaId: usuario.empresaId,
      role: usuario.role,
      nome: usuario.nome,
    });

    return {
      token,
      usuario: {
        id: usuario.id,
        nome: usuario.nome,
        email: usuario.email,
        role: usuario.role,
        empresaId: usuario.empresaId,
      },
      empresa: {
        id: usuario.empresa.id,
        nome: usuario.empresa.nome,
        cnpj: usuario.empresa.cnpj,
      },
    };
  },

  async me(usuarioId: string, empresaId: string) {
    const usuario = await prisma.usuario.findFirst({
      where: { id: usuarioId, empresaId },
      include: { empresa: true },
    });

    if (!usuario) {
      throw new AppError(404, 'Usuário não encontrado.');
    }

    return {
      usuario: {
        id: usuario.id,
        nome: usuario.nome,
        email: usuario.email,
        role: usuario.role,
        empresaId: usuario.empresaId,
      },
      empresa: {
        id: usuario.empresa.id,
        nome: usuario.empresa.nome,
        cnpj: usuario.empresa.cnpj,
      },
    };
  },

  async criarUsuario(empresaId: string, input: CreateUsuarioInput) {
    const emailExistente = await prisma.usuario.findUnique({
      where: { email: input.email },
    });

    if (emailExistente) {
      throw new AppError(409, 'Este e-mail já está cadastrado.');
    }

    const senhaHash = await bcrypt.hash(input.senha, 10);

    const usuario = await prisma.usuario.create({
      data: {
        empresaId,
        nome: input.nome,
        email: input.email,
        senhaHash,
        role: input.role,
      },
      select: {
        id: true,
        nome: true,
        email: true,
        role: true,
        empresaId: true,
        criadoEm: true,
      },
    });

    return usuario;
  },

  async listarUsuarios(empresaId: string) {
    return prisma.usuario.findMany({
      where: { empresaId },
      select: {
        id: true,
        nome: true,
        email: true,
        role: true,
        criadoEm: true,
      },
      orderBy: { criadoEm: 'asc' },
    });
  },

  async updateMe(usuarioId: string, empresaId: string, input: UpdateProfileInput) {
    const usuario = await prisma.usuario.findFirst({
      where: { id: usuarioId, empresaId },
      include: { empresa: true },
    });

    if (!usuario) {
      throw new AppError(404, 'Usuário não encontrado.');
    }

    if (input.email && input.email !== usuario.email) {
      const emailEmUso = await prisma.usuario.findUnique({
        where: { email: input.email },
      });
      if (emailEmUso) {
        throw new AppError(409, 'Este e-mail já está em uso por outro usuário.');
      }
    }

    let senhaHash: string | undefined;
    if (input.novaSenha) {
      const senhaConfere = await bcrypt.compare(input.senhaAtual || '', usuario.senhaHash);
      if (!senhaConfere) {
        throw new AppError(400, 'Senha atual incorreta.');
      }
      senhaHash = await bcrypt.hash(input.novaSenha, 10);
    }

    const atualizado = await prisma.usuario.update({
      where: { id: usuario.id },
      data: {
        ...(input.nome !== undefined ? { nome: input.nome } : {}),
        ...(input.email !== undefined ? { email: input.email } : {}),
        ...(senhaHash ? { senhaHash } : {}),
      },
      include: { empresa: true },
    });

    return {
      usuario: {
        id: atualizado.id,
        nome: atualizado.nome,
        email: atualizado.email,
        role: atualizado.role,
        empresaId: atualizado.empresaId,
      },
      empresa: {
        id: atualizado.empresa.id,
        nome: atualizado.empresa.nome,
        cnpj: atualizado.empresa.cnpj,
      },
    };
  },
};
