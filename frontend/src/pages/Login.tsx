import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { LogIn, AlertCircle, User, Lock, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { getErrorMessage } from '../services/api';
import { ThemeToggle } from '../components/ThemeToggle';
import { AuthArtwork } from '../components/AuthArtwork';

export function Login() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email, senha);
      navigate('/');
    } catch (err) {
      setError(getErrorMessage(err, 'Não foi possível fazer login.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white dark:bg-slate-950 flex flex-col justify-center relative overflow-hidden transition-colors duration-200">
      <AuthArtwork />

      <div className="absolute top-4 right-4 sm:top-6 sm:right-6 z-20">
        <ThemeToggle compact />
      </div>

      {/* Área do Formulário posicionada mais à direita no desktop e centralizada no mobile */}
      <div className="relative z-10 w-full px-6 md:px-14 lg:px-24 xl:px-32 py-12 flex justify-center md:justify-end">
        <div className="w-full max-w-[420px]">
          {/* Logo */}
          <div className="flex justify-center mb-8">
            <div className="dark:bg-white dark:px-4 dark:py-2 dark:rounded-2xl dark:shadow-sm">
              <img
                src="/logo.png"
                alt="EstoquePro — Gestão de Estoque"
                className="h-14 sm:h-16 w-auto object-contain"
              />
            </div>
          </div>

          {error && (
            <div className="mb-4 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900/60 p-3.5 text-sm text-red-700 dark:text-red-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Bloco de inputs empilhados estilo minimalista */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm overflow-hidden shadow-sm">
              <div className="relative flex items-center border-b border-slate-200 dark:border-slate-800">
                <User className="w-5 h-5 text-slate-400 absolute left-4 pointer-events-none" />
                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e-mail"
                  className="w-full min-h-[54px] bg-transparent pl-12 pr-4 py-3 text-base text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:bg-slate-50/70 dark:focus:bg-slate-800/40"
                />
              </div>

              <div className="relative flex items-center">
                <Lock className="w-5 h-5 text-slate-400 absolute left-4 pointer-events-none" />
                <input
                  id="senha"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  placeholder="senha"
                  className="w-full min-h-[54px] bg-transparent pl-12 pr-12 py-3 text-base text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:bg-slate-50/70 dark:focus:bg-slate-800/40"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-2"
                  aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[52px] flex items-center justify-center gap-2 rounded-2xl bg-slate-800 hover:bg-slate-900 dark:bg-indigo-600 dark:hover:bg-indigo-500 px-5 py-3 text-base font-semibold text-white shadow-sm disabled:opacity-60 active:scale-[0.98] transition-all"
            >
              <LogIn className="w-5 h-5" />
              {submitting ? 'entrando...' : 'entrar'}
            </button>
          </form>

          <div className="mt-5 text-center text-sm text-slate-500 dark:text-slate-400">
            <Link
              to="/register"
              className="underline underline-offset-4 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
            >
              Cadastrar nova empresa
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
