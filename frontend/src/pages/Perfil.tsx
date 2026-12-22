import React, { useCallback, useEffect, useState } from 'react';
import {
  User,
  Lock,
  Building2,
  ShieldCheck,
  Save,
  Sun,
  Moon,
  Users,
  UserPlus,
  Eye,
  EyeOff,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useToast } from '../contexts/ToastContext';
import { api, getErrorMessage } from '../services/api';
import { Modal } from '../components/Modal';
import { Role } from '../types';

interface EquipeUsuario {
  id: string;
  nome: string;
  email: string;
  role: Role;
  criadoEm: string;
}

export function Perfil() {
  const { usuario, empresa, isAdmin, updateProfile } = useAuth();
  const { isDark, setTheme } = useTheme();
  const { showToast } = useToast();

  // Dados pessoais
  const [nome, setNome] = useState(usuario?.nome || '');
  const [email, setEmail] = useState(usuario?.email || '');
  const [savingProfile, setSavingProfile] = useState(false);

  // Senha
  const [senhaAtual, setSenhaAtual] = useState('');
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  // Equipe (ADMIN)
  const [equipe, setEquipe] = useState<EquipeUsuario[]>([]);
  const [loadingEquipe, setLoadingEquipe] = useState(false);
  const [modalUserOpen, setModalUserOpen] = useState(false);
  const [novoNome, setNovoNome] = useState('');
  const [novoEmail, setNovoEmail] = useState('');
  const [novaUserSenha, setNovaUserSenha] = useState('');
  const [novoRole, setNovoRole] = useState<Role>('OPERADOR');
  const [creatingUser, setCreatingUser] = useState(false);

  const carregarEquipe = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingEquipe(true);
    try {
      const { data } = await api.get<EquipeUsuario[]>('/auth/usuarios');
      setEquipe(data);
    } catch (err) {
      showToast(getErrorMessage(err, 'Erro ao carregar equipe.'), 'error');
    } finally {
      setLoadingEquipe(false);
    }
  }, [isAdmin, showToast]);

  useEffect(() => {
    carregarEquipe();
  }, [carregarEquipe]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await updateProfile({ nome, email });
      showToast('Dados do perfil atualizados com sucesso.', 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'Não foi possível atualizar o perfil.'), 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (novaSenha !== confirmarSenha) {
      showToast('A confirmação da nova senha não confere.', 'error');
      return;
    }
    setSavingPassword(true);
    try {
      await updateProfile({ senhaAtual, novaSenha });
      showToast('Senha alterada com sucesso.', 'success');
      setSenhaAtual('');
      setNovaSenha('');
      setConfirmarSenha('');
    } catch (err) {
      showToast(getErrorMessage(err, 'Erro ao alterar senha.'), 'error');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingUser(true);
    try {
      await api.post('/auth/usuarios', {
        nome: novoNome,
        email: novoEmail,
        senha: novaUserSenha,
        role: novoRole,
      });
      showToast('Usuário adicionado à empresa.', 'success');
      setModalUserOpen(false);
      setNovoNome('');
      setNovoEmail('');
      setNovaUserSenha('');
      setNovoRole('OPERADOR');
      carregarEquipe();
    } catch (err) {
      showToast(getErrorMessage(err, 'Erro ao criar usuário.'), 'error');
    } finally {
      setCreatingUser(false);
    }
  };

  const inputClass =
    'w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20';

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Meu Perfil
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Gerencie seus dados pessoais, senha, aparência e equipe
          </p>
        </div>

        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 self-start">
          <Building2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
            {empresa?.nome}
          </span>
          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300">
            {usuario?.role}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Dados Pessoais */}
        <form
          onSubmit={handleSaveProfile}
          className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-4"
        >
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-semibold text-slate-900 dark:text-white">Dados Pessoais</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Atualize seu nome e e-mail de acesso
              </p>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Nome completo
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              E-mail
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
            />
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 transition-colors"
          >
            <Save className="w-4 h-4" />
            {savingProfile ? 'Salvando...' : 'Salvar Alterações'}
          </button>
        </form>

        {/* Alterar Senha */}
        <form
          onSubmit={handleSavePassword}
          className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-4"
        >
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/60 flex items-center justify-center text-amber-600 dark:text-amber-400">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-semibold text-slate-900 dark:text-white">Segurança</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">Altere sua senha</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowPasswords((p) => !p)}
              className="p-2 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              aria-label="Mostrar ou ocultar senhas"
            >
              {showPasswords ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Senha atual
            </label>
            <input
              type={showPasswords ? 'text' : 'password'}
              required
              value={senhaAtual}
              onChange={(e) => setSenhaAtual(e.target.value)}
              placeholder="••••••••"
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Nova senha
              </label>
              <input
                type={showPasswords ? 'text' : 'password'}
                required
                minLength={6}
                value={novaSenha}
                onChange={(e) => setNovaSenha(e.target.value)}
                placeholder="Mínimo 6 caracteres"
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Confirmar senha
              </label>
              <input
                type={showPasswords ? 'text' : 'password'}
                required
                minLength={6}
                value={confirmarSenha}
                onChange={(e) => setConfirmarSenha(e.target.value)}
                placeholder="Repita a senha"
                className={inputClass}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={savingPassword}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 dark:bg-slate-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-60 transition-colors"
          >
            <Lock className="w-4 h-4" />
            {savingPassword ? 'Atualizando...' : 'Atualizar Senha'}
          </button>
        </form>
      </div>

      {/* Preferência de Tema */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-semibold text-slate-900 dark:text-white">Aparência do Sistema</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Escolha entre o tema claro e o tema escuro para trabalhar com mais conforto
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:w-64">
          <button
            type="button"
            onClick={() => setTheme('light')}
            className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-semibold transition-all ${
              !isDark
                ? 'bg-indigo-50 border-indigo-500 text-indigo-700 shadow-sm'
                : 'border-slate-700 text-slate-400 hover:bg-slate-800'
            }`}
          >
            <Sun className="w-4 h-4 text-amber-500" />
            Claro
          </button>
          <button
            type="button"
            onClick={() => setTheme('dark')}
            className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-semibold transition-all ${
              isDark
                ? 'bg-indigo-950/60 border-indigo-500 text-indigo-300 shadow-sm'
                : 'border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Moon className="w-4 h-4 text-indigo-400" />
            Escuro
          </button>
        </div>
      </div>

      {/* Equipe da Empresa (visível apenas para ADMIN) */}
      {isAdmin && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Users className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              <div>
                <h2 className="font-semibold text-slate-900 dark:text-white">
                  Equipe da Empresa
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Adicione operadores ou administradores na sua conta
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setModalUserOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs sm:text-sm font-semibold hover:bg-indigo-700 transition-colors"
            >
              <UserPlus className="w-4 h-4" />
              Novo Usuário
            </button>
          </div>

          {loadingEquipe ? (
            <div className="p-6 text-center text-sm text-slate-500 dark:text-slate-400">
              Carregando equipe...
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {equipe.map((membro) => (
                <li
                  key={membro.id}
                  className="px-5 py-3.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0">
                      {membro.role === 'ADMIN' ? (
                        <ShieldCheck className="w-4 h-4" />
                      ) : (
                        <User className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {membro.nome}
                        {membro.id === usuario?.id && (
                          <span className="ml-2 text-xs text-slate-400">(você)</span>
                        )}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {membro.email}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase ${
                      membro.role === 'ADMIN'
                        ? 'bg-indigo-100 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {membro.role}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Modal Novo Usuário */}
      <Modal
        isOpen={modalUserOpen}
        onClose={() => setModalUserOpen(false)}
        title="Adicionar Usuário à Empresa"
      >
        <form onSubmit={handleCreateUser} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Nome *
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={novoNome}
              onChange={(e) => setNovoNome(e.target.value)}
              placeholder="Maria Operadora"
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              E-mail *
            </label>
            <input
              type="email"
              required
              value={novoEmail}
              onChange={(e) => setNovoEmail(e.target.value)}
              placeholder="maria@empresa.com"
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Senha inicial *
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={novaUserSenha}
                onChange={(e) => setNovaUserSenha(e.target.value)}
                placeholder="Mínimo 6 caracteres"
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Perfil de acesso *
              </label>
              <select
                value={novoRole}
                onChange={(e) => setNovoRole(e.target.value as Role)}
                className={inputClass}
              >
                <option value="OPERADOR">OPERADOR</option>
                <option value="ADMIN">ADMIN</option>
              </select>
            </div>
          </div>

          <div className="pt-3 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setModalUserOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={creatingUser}
              className="px-5 py-2 rounded-xl bg-indigo-600 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {creatingUser ? 'Criando...' : 'Criar Usuário'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
