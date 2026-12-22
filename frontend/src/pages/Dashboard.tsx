import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Package,
  DollarSign,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight,
  SlidersHorizontal,
  RefreshCw,
  ArrowRight,
  CheckCircle2,
  Clock,
  Plus,
} from 'lucide-react';
import { api, getErrorMessage } from '../services/api';
import { DashboardResumo } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { DashboardSkeleton } from '../components/Skeleton';
import { hapticTap } from '../utils/haptics';

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);

export function Dashboard() {
  const { isAdmin, empresa, usuario } = useAuth();
  const [resumo, setResumo] = useState<DashboardResumo | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const carregar = async (isRefresh = false) => {
    if (isRefresh) {
      hapticTap();
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);
    try {
      const { data } = await api.get<DashboardResumo>('/dashboard');
      setResumo(data);
    } catch (err) {
      setError(getErrorMessage(err, 'Erro ao carregar o dashboard.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    carregar();
  }, []);

  if (loading) {
    return <DashboardSkeleton />;
  }

  if (error || !resumo) {
    return (
      <div className="rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 p-5 text-red-700 dark:text-red-300">
        <p className="font-semibold">Erro ao carregar indicadores</p>
        <p className="text-sm mt-1">{error}</p>
        <button
          type="button"
          onClick={() => carregar()}
          className="mt-3 min-h-[44px] inline-flex items-center gap-1.5 text-sm font-medium underline"
        >
          <RefreshCw className="w-4 h-4" /> Tentar novamente
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Cabeçalho com ações rápidas */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Olá, {usuario?.nome.split(' ')[0]}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Resumo operacional ·{' '}
            <span className="font-medium text-slate-700 dark:text-slate-300">
              {empresa?.nome}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => carregar(true)}
            disabled={refreshing}
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 active:scale-[0.97] transition-all"
            title="Atualizar dados"
            aria-label="Atualizar dados"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          </button>

          <Link
            to="/produtos"
            onClick={hapticTap}
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 active:scale-[0.97] transition-all"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Produto</span>
          </Link>

          <Link
            to="/movimentacoes"
            onClick={hapticTap}
            className="flex-1 sm:flex-none min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 active:scale-[0.97] transition-all"
          >
            Movimentar
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* 3 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Link
          to="/produtos"
          onClick={hapticTap}
          className="group bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm hover:border-indigo-300 dark:hover:border-indigo-700 hover:shadow-md active:scale-[0.98] transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
              Total de Produtos
            </span>
            <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 flex items-center justify-center text-indigo-600 dark:text-indigo-400 group-hover:scale-105 transition-transform">
              <Package className="w-5 h-5" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
            {resumo.totalProdutos}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between">
            <span>Itens ativos no catálogo</span>
            <span className="text-indigo-600 dark:text-indigo-400 font-medium opacity-0 group-hover:opacity-100 transition-opacity">
              Abrir →
            </span>
          </p>
        </Link>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
              Valor Total em Estoque
            </span>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
            {isAdmin && resumo.valorTotalEstoque !== null
              ? formatCurrency(resumo.valorTotalEstoque)
              : 'Restrito'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {isAdmin ? 'Calculado pelo preço de custo' : 'Visível apenas para administradores'}
          </p>
        </div>

        <Link
          to="/produtos?estoqueBaixo=true"
          onClick={hapticTap}
          className="group bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm hover:border-amber-300 dark:hover:border-amber-700 hover:shadow-md active:scale-[0.98] transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500 dark:text-slate-400 flex items-center gap-2">
              Estoque Baixo
              {resumo.totalEstoqueBaixo > 0 && (
                <span className="w-2 h-2 rounded-full bg-orange-500 animate-pulse" />
              )}
            </span>
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center group-hover:scale-105 transition-transform ${
                resumo.totalEstoqueBaixo > 0
                  ? 'bg-orange-50 dark:bg-orange-950/60 text-orange-600 dark:text-orange-400'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
              }`}
            >
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <p
            className={`mt-3 text-3xl font-bold tabular-nums ${
              resumo.totalEstoqueBaixo > 0
                ? 'text-orange-600 dark:text-orange-400'
                : 'text-slate-900 dark:text-white'
            }`}
          >
            {resumo.totalEstoqueBaixo}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between">
            <span>Itens abaixo ou no mínimo</span>
            <span className="text-orange-600 dark:text-orange-400 font-medium opacity-0 group-hover:opacity-100 transition-opacity">
              Filtrar →
            </span>
          </p>
        </Link>
      </div>

      {/* Alertas e Últimas Movimentações */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-orange-500" />
              <h2 className="font-semibold text-slate-900 dark:text-white">
                Alertas de Estoque Baixo
              </h2>
            </div>
            <Link
              to="/produtos?estoqueBaixo=true"
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Ver todos
            </Link>
          </div>

          {resumo.alertasEstoqueBaixo.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400 flex flex-col items-center gap-2 my-auto">
              <CheckCircle2 className="w-9 h-9 text-emerald-500" />
              <p className="font-medium text-slate-700 dark:text-slate-300">Estoque saudável</p>
              <p className="text-xs">Nenhum produto atingiu o nível mínimo.</p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {resumo.alertasEstoqueBaixo.slice(0, 8).map((item) => {
                const zerado = item.estoqueAtual <= 0;
                const pct =
                  item.estoqueMinimo > 0
                    ? Math.min(100, Math.round((item.estoqueAtual / item.estoqueMinimo) * 100))
                    : 0;
                return (
                  <li
                    key={item.id}
                    className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {item.nome}
                      </p>
                      <div className="mt-1.5 flex items-center gap-2">
                        <div className="flex-1 max-w-[140px] h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              zerado ? 'bg-red-500' : 'bg-orange-500'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                          Mín: {item.estoqueMinimo} {item.unidadeMedida}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold tabular-nums ${
                          zerado
                            ? 'bg-red-50 dark:bg-red-950/70 text-red-800 dark:text-red-300'
                            : 'bg-orange-50 dark:bg-orange-950/70 text-orange-800 dark:text-orange-300'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full animate-pulse ${
                            zerado ? 'bg-red-500' : 'bg-orange-500'
                          }`}
                        />
                        {item.estoqueAtual} {item.unidadeMedida}
                      </span>
                      <Link
                        to={`/movimentacoes?produtoId=${item.id}`}
                        onClick={hapticTap}
                        className="min-h-[36px] inline-flex items-center px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 active:scale-[0.97] transition-all"
                      >
                        Repor
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-indigo-500" />
              <h2 className="font-semibold text-slate-900 dark:text-white">
                Últimas Movimentações
              </h2>
            </div>
            <Link
              to="/historico"
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Ver histórico
            </Link>
          </div>

          {resumo.ultimasMovimentacoes.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400 flex flex-col items-center gap-3 my-auto">
              <p>Nenhuma movimentação registrada ainda.</p>
              <Link
                to="/movimentacoes"
                className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-xs font-semibold"
              >
                Registrar primeira movimentação
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {resumo.ultimasMovimentacoes.map((mov) => (
                <li
                  key={mov.id}
                  className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        mov.tipo === 'ENTRADA'
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400'
                          : mov.tipo === 'SAIDA'
                          ? 'bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-400'
                          : 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {mov.tipo === 'ENTRADA' && <ArrowUpRight className="w-4 h-4" />}
                      {mov.tipo === 'SAIDA' && <ArrowDownRight className="w-4 h-4" />}
                      {mov.tipo === 'AJUSTE' && <SlidersHorizontal className="w-4 h-4" />}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {mov.produto.nome}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {mov.motivo} · {mov.usuario.nome}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p
                      className={`text-sm font-semibold tabular-nums ${
                        mov.tipo === 'ENTRADA'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : mov.tipo === 'SAIDA'
                          ? 'text-red-700 dark:text-red-400'
                          : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {mov.tipo === 'ENTRADA' ? '+' : mov.tipo === 'SAIDA' ? '-' : '='}
                      {mov.quantidade} {mov.produto.unidadeMedida}
                    </p>
                    <p className="text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
                      {new Date(mov.dataHora).toLocaleString('pt-BR', {
                        day: '2-digit',
                        month: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
