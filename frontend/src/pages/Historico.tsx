import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  History,
  ArrowUpRight,
  ArrowDownRight,
  SlidersHorizontal,
  Search,
  RefreshCw,
  X,
  Plus,
} from 'lucide-react';
import { api, getErrorMessage } from '../services/api';
import { Movimentacao, TipoMovimentacao } from '../types';
import { useToast } from '../contexts/ToastContext';
import { ListSkeleton } from '../components/Skeleton';
import { hapticTap } from '../utils/haptics';

export function Historico() {
  const { showToast } = useToast();
  const [movimentacoes, setMovimentacoes] = useState<Movimentacao[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filtroTipo, setFiltroTipo] = useState<TipoMovimentacao | ''>('');
  const [busca, setBusca] = useState('');

  const carregar = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) {
        hapticTap();
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      try {
        const { data } = await api.get<Movimentacao[]>('/movimentacoes', {
          params: filtroTipo ? { tipo: filtroTipo } : undefined,
        });
        setMovimentacoes(data);
      } catch (err) {
        showToast(getErrorMessage(err, 'Erro ao carregar histórico.'), 'error');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [filtroTipo, showToast]
  );

  useEffect(() => {
    carregar();
  }, [carregar]);

  const movimentacoesFiltradas = useMemo(() => {
    if (!busca.trim()) return movimentacoes;
    const termo = busca.trim().toLowerCase();
    return movimentacoes.filter(
      (m) =>
        m.produto.nome.toLowerCase().includes(termo) ||
        m.motivo.toLowerCase().includes(termo) ||
        m.usuario.nome.toLowerCase().includes(termo)
    );
  }, [movimentacoes, busca]);

  const badgeStyle = (tipo: TipoMovimentacao) => {
    if (tipo === 'ENTRADA')
      return 'bg-emerald-50 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-900/60';
    if (tipo === 'SAIDA')
      return 'bg-red-50 dark:bg-red-950/70 text-red-800 dark:text-red-300 border border-red-200/70 dark:border-red-900/60';
    return 'bg-amber-50 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-200/70 dark:border-amber-900/60';
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Histórico
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 tabular-nums">
            {movimentacoesFiltradas.length}{' '}
            {movimentacoesFiltradas.length === 1 ? 'registro' : 'registros'} de movimentação
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto w-full sm:w-auto overflow-x-auto">
          <button
            type="button"
            onClick={() => carregar(true)}
            disabled={refreshing}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 active:scale-[0.97] transition-all shrink-0"
            title="Atualizar histórico"
            aria-label="Atualizar histórico"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          </button>

          <div className="flex items-center gap-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-1 flex-1 sm:flex-none justify-between">
            {(['', 'ENTRADA', 'SAIDA', 'AJUSTE'] as const).map((t) => (
              <button
                key={t || 'TODOS'}
                type="button"
                onClick={() => {
                  hapticTap();
                  setFiltroTipo(t);
                }}
                className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold active:scale-[0.97] transition-all ${filtroTipo === t
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
              >
                {t === '' ? 'Todos' : t}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Busca no Histórico */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Filtrar por produto, motivo ou responsável..."
          className="w-full min-h-[46px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-10 pr-10 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
        {busca && (
          <button
            type="button"
            onClick={() => setBusca('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            aria-label="Limpar busca"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {loading ? (
        <ListSkeleton rows={5} />
      ) : movimentacoesFiltradas.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-10 text-center flex flex-col items-center">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 dark:text-slate-500">
            <History className="w-6 h-6" />
          </div>
          <p className="mt-3 font-semibold text-slate-800 dark:text-slate-200">
            Nenhuma movimentação encontrada
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-xs">
            Registre entradas, saídas ou ajustes de estoque para acompanhar o histórico de auditoria.
          </p>
          <Link
            to="/movimentacoes"
            className="mt-4 min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 active:scale-[0.97] transition-all"
          >
            <Plus className="w-4 h-4" />
            Nova Movimentação
          </Link>
        </div>
      ) : (
        <>
          {/* Tabela Desktop */}
          <div className="hidden md:block bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <th className="py-3.5 px-4">Data / Hora</th>
                    <th className="py-3.5 px-4">Produto</th>
                    <th className="py-3.5 px-4">Tipo</th>
                    <th className="py-3.5 px-4">Quantidade</th>
                    <th className="py-3.5 px-4">Motivo</th>
                    <th className="py-3.5 px-4">Responsável</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                  {movimentacoesFiltradas.map((m) => (
                    <tr
                      key={m.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3.5 px-4 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap tabular-nums">
                        {new Date(m.dataHora).toLocaleString('pt-BR')}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-medium text-slate-900 dark:text-slate-100">
                          {m.produto.nome}
                        </p>
                        {m.observacao && (
                          <p className="text-xs text-slate-400 dark:text-slate-500 truncate max-w-xs">
                            {m.observacao}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${badgeStyle(
                            m.tipo
                          )}`}
                        >
                          {m.tipo === 'ENTRADA' && <ArrowUpRight className="w-3.5 h-3.5" />}
                          {m.tipo === 'SAIDA' && <ArrowDownRight className="w-3.5 h-3.5" />}
                          {m.tipo === 'AJUSTE' && <SlidersHorizontal className="w-3.5 h-3.5" />}
                          {m.tipo}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                        {m.quantidade} {m.produto.unidadeMedida}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 dark:text-slate-400">{m.motivo}</td>
                      <td className="py-3.5 px-4 text-slate-600 dark:text-slate-400">
                        {m.usuario.nome}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Cards Mobile */}
          <div className="md:hidden space-y-3">
            {movimentacoesFiltradas.map((m) => (
              <div
                key={m.id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {m.produto.nome}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {new Date(m.dataHora).toLocaleString('pt-BR')}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${badgeStyle(
                      m.tipo
                    )}`}
                  >
                    {m.tipo === 'ENTRADA' && <ArrowUpRight className="w-3 h-3" />}
                    {m.tipo === 'SAIDA' && <ArrowDownRight className="w-3 h-3" />}
                    {m.tipo === 'AJUSTE' && <SlidersHorizontal className="w-3 h-3" />}
                    {m.tipo}
                  </span>
                </div>
                {m.observacao && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 italic">
                    {m.observacao}
                  </p>
                )}
                <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-100 dark:border-slate-800">
                  <span className="text-slate-600 dark:text-slate-400">
                    {m.motivo} ·{' '}
                    <strong className="text-slate-800 dark:text-slate-200">
                      {m.usuario.nome}
                    </strong>
                  </span>
                  <span className="font-bold text-slate-900 dark:text-slate-100 text-sm tabular-nums">
                    {m.quantidade} {m.produto.unidadeMedida}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
