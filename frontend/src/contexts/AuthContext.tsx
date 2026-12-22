import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, EMPRESA_KEY, TOKEN_KEY, USER_KEY } from '../services/api';
import { AuthResponse, Empresa, Usuario } from '../types';

interface RegisterEmpresaPayload {
  empresaNome: string;
  cnpj?: string;
  nome: string;
  email: string;
  senha: string;
}

interface UpdateProfilePayload {
  nome?: string;
  email?: string;
  senhaAtual?: string;
  novaSenha?: string;
}

interface AuthContextValue {
  usuario: Usuario | null;
  empresa: Empresa | null;
  token: string | null;
  loading: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (email: string, senha: string) => Promise<void>;
  registerEmpresa: (payload: RegisterEmpresaPayload) => Promise<void>;
  updateProfile: (payload: UpdateProfilePayload) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(() => {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as Usuario) : null;
  });
  const [empresa, setEmpresa] = useState<Empresa | null>(() => {
    const raw = localStorage.getItem(EMPRESA_KEY);
    return raw ? (JSON.parse(raw) as Empresa) : null;
  });
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));
  const [loading, setLoading] = useState<boolean>(true);

  const persistAuth = useCallback((data: AuthResponse) => {
    localStorage.setItem(TOKEN_KEY, data.token);
    localStorage.setItem(USER_KEY, JSON.stringify(data.usuario));
    localStorage.setItem(EMPRESA_KEY, JSON.stringify(data.empresa));
    setToken(data.token);
    setUsuario(data.usuario);
    setEmpresa(data.empresa);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(EMPRESA_KEY);
    setToken(null);
    setUsuario(null);
    setEmpresa(null);
  }, []);

  useEffect(() => {
    async function validateSession() {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const { data } = await api.get<{ usuario: Usuario; empresa: Empresa }>('/auth/me');
        setUsuario(data.usuario);
        setEmpresa(data.empresa);
        localStorage.setItem(USER_KEY, JSON.stringify(data.usuario));
        localStorage.setItem(EMPRESA_KEY, JSON.stringify(data.empresa));
      } catch {
        logout();
      } finally {
        setLoading(false);
      }
    }
    validateSession();
  }, [token, logout]);

  const login = useCallback(
    async (email: string, senha: string) => {
      const { data } = await api.post<AuthResponse>('/auth/login', { email, senha });
      persistAuth(data);
    },
    [persistAuth]
  );

  const registerEmpresa = useCallback(
    async (payload: RegisterEmpresaPayload) => {
      const { data } = await api.post<AuthResponse>('/auth/register', payload);
      persistAuth(data);
    },
    [persistAuth]
  );

  const updateProfile = useCallback(async (payload: UpdateProfilePayload) => {
    const { data } = await api.put<{ usuario: Usuario; empresa: Empresa }>('/auth/me', payload);
    setUsuario(data.usuario);
    setEmpresa(data.empresa);
    localStorage.setItem(USER_KEY, JSON.stringify(data.usuario));
    localStorage.setItem(EMPRESA_KEY, JSON.stringify(data.empresa));
  }, []);

  return (
    <AuthContext.Provider
      value={{
        usuario,
        empresa,
        token,
        loading,
        isAuthenticated: Boolean(token && usuario),
        isAdmin: usuario?.role === 'ADMIN',
        login,
        registerEmpresa,
        updateProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth deve ser usado dentro de um AuthProvider');
  }
  return ctx;
}
