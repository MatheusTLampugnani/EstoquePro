import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Building2, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { getErrorMessage } from '../services/api';
import { ThemeToggle } from '../components/ThemeToggle';
import { AuthArtwork } from '../components/AuthArtwork';

export function RegisterEmpresa() {
  const { registerEmpresa, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [empresaNome, setEmpresaNome] = useState('');
  const [cnpj, setCnpj] = useState('');
  const [nome, setNome] = useState('');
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
      await registerEmpresa({ empresaNome, cnpj, nome, email, senha });
      navigate('/');
    } catch (err) {
      setError(getErrorMessage(err, 'Não foi possível concluir o cadastro.'));
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20';

  return (
    <div className="min-h-screen bg-white dark:bg-slate-950 flex flex-col justify-center relative overflow-hidden transition-colors duration-200">
      <AuthArtwork />

      <div className="absolute top-4 right-4 sm:top-6 sm:right-6 z-20">
        <ThemeToggle compact />
      </div>

      <div className="relative z-10 w-full px-6 md:px-14 lg:px-24 xl:px-32 py-10 flex justify-center md:justify-end">
        <div className="w-full max-w-[440px]">
          <div className="flex justify-center mb-6">
            <div className="dark:bg-white dark:px-4 dark:py-2 dark:rounded-2xl dark:shadow-sm">
              <img
                src="/logo.png"
                alt="EstoquePro — Gestão de Estoque"
                className="h-12 sm:h-14 w-auto object-contain"
              />
            </div>
          </div>

          {error && (
            <div className="mb-4 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900/60 p-3 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <input
                id="empresaNome"
                type="text"
                required
                value={empresaNome}
                onChange={(e) => setEmpresaNome(e.target.value)}
                placeholder="Nome da empresa *"
                className={inputClass}
              />
            </div>

            <div>
              <input
                id="cnpj"
                type="text"
                value={cnpj}
                onChange={(e) => setCnpj(e.target.value)}
                placeholder="CNPJ (opcional)"
                className={inputClass}
              />
            </div>

            <div className="pt-1">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                Administrador
              </p>
              <div className="space-y-3">
                <input
                  id="nome"
                  type="text"
                  required
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Seu nome *"
                  className={inputClass}
                />

                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="E-mail *"
                  className={inputClass}
                />

                <div className="relative">
                  <input
                    id="senha"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={senha}
                    onChange={(e) => setSenha(e.target.value)}
                    placeholder="Senha (mínimo 6 caracteres) *"
                    className={`${inputClass} pr-10`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1.5"
                    aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[46px] flex items-center justify-center gap-2 rounded-xl bg-slate-800 hover:bg-slate-900 dark:bg-indigo-600 dark:hover:bg-indigo-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm disabled:opacity-60 active:scale-[0.98] transition-all"
            >
              <Building2 className="w-4 h-4" />
              {submitting ? 'criando conta...' : 'cadastrar empresa'}
            </button>
          </form>

          <div className="mt-4 text-center text-xs text-slate-500 dark:text-slate-400">
            Já possui cadastro?{' '}
            <Link
              to="/login"
              className="underline underline-offset-4 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
            >
              Fazer login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
