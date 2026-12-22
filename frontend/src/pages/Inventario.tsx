import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ClipboardCheck,
  QrCode,
  Plus,
  CheckCircle2,
  XCircle,
  Eye,
  EyeOff,
  Minus,
  ClipboardList,
} from 'lucide-react';
import { api, getErrorMessage } from '../services/api';
import { Inventario as InventarioType, Produto } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { ScannerQR } from '../components/ScannerQR';
import { Modal } from '../components/Modal';
import { ListSkeleton } from '../components/Skeleton';
import { hapticError, hapticSuccess, hapticTap } from '../utils/haptics';

export function Inventario() {
  const { isAdmin } = useAuth();
  const { showToast } = useToast();

  const [inventarios, setInventarios] = useState<InventarioType[]>([]);
  const [ativo, setAtivo] = useState<InventarioType | null>(null);
  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [loading, setLoading] = useState(true);

  // Contagem
  const [produtoId, setProdutoId] = useState('');
  const [quantidadeContada, setQuantidadeContada] = useState('1');
  const [contagemCega, setContagemCega] = useState(false);
  const [somarContagem, setSomarContagem] = useState(true);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [submittingCount, setSubmittingCount] = useState(false);

  // Modais
  const [novaObs, setNovaObs] = useState('');
  const [confirmFinalizarOpen, setConfirmFinalizarOpen] = useState(false);
  const [finalizing, setFinalizing] = useState(false);

  const carregarDetalhes = useCallback(
    async (id: string) => {
      const { data } = await api.get<InventarioType>(`/inventarios/${id}`);
      setAtivo(data);
    },
    []
  );

  const carregarTudo = useCallback(async () => {
    setLoading(true);
    try {
      const [invRes, prodRes] = await Promise.all([
        api.get<InventarioType[]>('/inventarios'),
        api.get<Produto[]>('/produtos'),
      ]);
      setInventarios(invRes.data);
      setProdutos(prodRes.data);

      const emAndamento = invRes.data.find((i) => i.status === 'EM_ANDAMENTO');
      if (emAndamento) {
        await carregarDetalhes(emAndamento.id);
      } else {
        setAtivo(null);
      }
    } catch (err) {
      showToast(getErrorMessage(err, 'Erro ao carregar inventários.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [carregarDetalhes, showToast]);

  useEffect(() => {
    carregarTudo();
  }, [carregarTudo]);

  const produtoSelecionado = useMemo(
    () => produtos.find((p) => p.id === produtoId) || null,
    [produtos, produtoId]
  );

  const iniciarInventario = async () => {
    hapticTap();
    try {
      const { data } = await api.post<InventarioType>('/inventarios', {
        observacao: novaObs.trim() || null,
      });
      setNovaObs('');
      setAtivo(data);
      setInventarios((prev) => [data, ...prev]);
      hapticSuccess();
      showToast('Sessão de inventário iniciada!', 'success');
    } catch (err) {
      hapticError();
      showToast(getErrorMessage(err, 'Erro ao iniciar inventário.'), 'error');
    }
  };

  const handleBarcodeScan = async (codigo: string) => {
    setScannerOpen(false);
    try {
      const { data } = await api.get<Produto>(
        `/produtos/codigo/${encodeURIComponent(codigo.trim())}`
      );
      setProdutoId(data.id);
      hapticSuccess();
      showToast(`Produto bipado: ${data.nome}`, 'success');
    } catch (err) {
      hapticError();
      showToast(getErrorMessage(err, `Código "${codigo}" não encontrado.`), 'error');
    }
  };

  const registrarContagem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ativo || !produtoId) {
      hapticError();
      showToast('Selecione ou bipe um produto.', 'error');
      return;
    }

    setSubmittingCount(true);
    try {
      await api.post(`/inventarios/${ativo.id}/contar`, {
        produtoId,
        quantidadeContada: Number(quantidadeContada),
        somar: somarContagem,
      });
      await carregarDetalhes(ativo.id);
      hapticSuccess();
      showToast('Contagem registrada!', 'success');
      setQuantidadeContada('1');
    } catch (err) {
      hapticError();
      showToast(getErrorMessage(err, 'Erro ao registrar contagem.'), 'error');
    } finally {
      setSubmittingCount(false);
    }
  };

  const finalizarInventario = async () => {
    if (!ativo) return;
    setFinalizing(true);
    try {
      const { data } = await api.post<{ ajustesAplicados: number }>(
        `/inventarios/${ativo.id}/finalizar`
      );
      hapticSuccess();
      showToast(
        `Inventário concluído! ${data.ajustesAplicados} ajuste(s) de estoque aplicado(s).`,
        'success'
      );
      setConfirmFinalizarOpen(false);
      await carregarTudo();
    } catch (err) {
      hapticError();
      showToast(getErrorMessage(err, 'Erro ao finalizar inventário.'), 'error');
    } finally {
      setFinalizing(false);
    }
  };

  const cancelarInventario = async () => {
    if (!ativo) return;
    try {
      await api.post(`/inventarios/${ativo.id}/cancelar`);
      showToast('Inventário cancelado.', 'info');
      await carregarTudo();
    } catch (err) {
      showToast(getErrorMessage(err, 'Erro ao cancelar inventário.'), 'error');
    }
  };

  const itensComDiferenca = useMemo(
    () => (ativo?.itens || []).filter((i) => i.diferenca !== 0),
    [ativo]
  );

  const inputClass =
    'w-full min-h-[46px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20';

  if (loading) {
    return <ListSkeleton rows={5} />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Inventário / Contagem Física
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Bipe as prateleiras, compare com o sistema e aplique ajustes automáticos
          </p>
        </div>

        {ativo && ativo.status === 'EM_ANDAMENTO' && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                hapticTap();
                setContagemCega((prev) => !prev);
              }}
              className={`min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold active:scale-[0.97] transition-all ${
                contagemCega
                  ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-400 text-indigo-700 dark:text-indigo-300'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
              }`}
            >
              {contagemCega ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              Contagem Cega
            </button>
          </div>
        )}
      </div>

      {/* Sessão Ativa */}
      {ativo && ativo.status === 'EM_ANDAMENTO' ? (
        <div className="space-y-5">
          {/* Botão Bipar Produto */}
          <button
            type="button"
            onClick={() => {
              hapticTap();
              setScannerOpen(true);
            }}
            className="w-full min-h-[54px] flex items-center justify-center gap-3 py-4 px-5 rounded-2xl bg-gradient-to-r from-slate-900 to-slate-800 dark:from-indigo-600 dark:to-indigo-700 text-white font-semibold shadow-md hover:opacity-95 active:scale-[0.97] transition-all"
          >
            <QrCode className="w-6 h-6 text-indigo-400 dark:text-indigo-100" />
            <span>Bipar Produto pela Câmera</span>
          </button>

          {/* Formulário de Contagem */}
          <form
            onSubmit={registrarContagem}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Produto *
                </label>
                <select
                  required
                  value={produtoId}
                  onChange={(e) => setProdutoId(e.target.value)}
                  className={inputClass}
                >
                  <option value="">Selecione ou bipe um item...</option>
                  {produtos.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nome} {p.codigoBarras ? `(${p.codigoBarras})` : ''}
                    </option>
                  ))}
                </select>
                {produtoSelecionado && !contagemCega && (
                  <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    Saldo no sistema:{' '}
                    <strong className="text-slate-800 dark:text-slate-200">
                      {produtoSelecionado.estoqueAtual} {produtoSelecionado.unidadeMedida}
                    </strong>
                  </p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    Quantidade Encontrada *
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      hapticTap();
                      setSomarContagem((prev) => !prev);
                    }}
                    className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    Modo: {somarContagem ? 'Somar à contagem' : 'Substituir'}
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      hapticTap();
                      setQuantidadeContada((v) => String(Math.max(0, Number(v || 0) - 1)));
                    }}
                    className="min-w-[46px] min-h-[46px] flex items-center justify-center rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 active:scale-95"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <input
                    type="number"
                    required
                    step="any"
                    min="0"
                    value={quantidadeContada}
                    onChange={(e) => setQuantidadeContada(e.target.value)}
                    className={`${inputClass} text-center text-lg font-bold tabular-nums`}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      hapticTap();
                      setQuantidadeContada((v) => String(Number(v || 0) + 1));
                    }}
                    className="min-w-[46px] min-h-[46px] flex items-center justify-center rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 active:scale-95"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={submittingCount}
              className="w-full min-h-[48px] rounded-xl bg-indigo-600 text-white font-semibold text-sm hover:bg-indigo-700 disabled:opacity-60 active:scale-[0.97] transition-all"
            >
              {submittingCount ? 'Registrando...' : 'Registrar Contagem'}
            </button>
          </form>

          {/* Tabela / Cards de Conferência */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-semibold text-slate-900 dark:text-white">
                  Conferência ({ativo.itens?.length || 0} item(ns) contado(s))
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {itensComDiferenca.length} divergência(s) encontrada(s)
                </p>
              </div>

              {isAdmin && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={cancelarInventario}
                    className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 active:scale-95 transition-all"
                  >
                    <XCircle className="w-4 h-4 text-red-500" />
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      hapticTap();
                      setConfirmFinalizarOpen(true);
                    }}
                    className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs sm:text-sm font-semibold hover:bg-emerald-700 active:scale-[0.97] transition-all"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Concluir e Ajustar Estoque
                  </button>
                </div>
              )}
            </div>

            {!ativo.itens || ativo.itens.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                Nenhum item bipado nesta sessão ainda.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      <th className="py-3 px-4">Produto</th>
                      <th className="py-3 px-4 text-right">Sistema</th>
                      <th className="py-3 px-4 text-right">Contado</th>
                      <th className="py-3 px-4 text-right">Diferença</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {ativo.itens.map((item) => {
                      const diff = item.diferenca;
                      const badge =
                        diff > 0
                          ? 'bg-emerald-50 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300'
                          : diff < 0
                          ? 'bg-red-50 dark:bg-red-950/70 text-red-800 dark:text-red-300'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300';

                      return (
                        <tr key={item.id}>
                          <td className="py-3 px-4">
                            <p className="font-medium text-slate-900 dark:text-slate-100">
                              {item.produto.nome}
                            </p>
                            <p className="text-[11px] font-mono text-slate-400">
                              {item.produto.codigoBarras || 'Sem código'}
                            </p>
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums text-slate-600 dark:text-slate-400">
                            {contagemCega ? '•••' : `${item.estoqueSistema} ${item.produto.unidadeMedida}`}
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums font-semibold text-slate-900 dark:text-white">
                            {item.quantidadeContada} {item.produto.unidadeMedida}
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums">
                            {contagemCega ? (
                              <span className="text-xs text-slate-400">Oculto</span>
                            ) : (
                              <span
                                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${badge}`}
                              >
                                {diff > 0 ? `+${diff}` : diff} {item.produto.unidadeMedida}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Iniciar Nova Sessão */
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 text-center shadow-sm space-y-4">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
            <ClipboardCheck className="w-7 h-7" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Nenhum inventário em andamento
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
              Inicie uma nova sessão de contagem física para bipar os itens da loja e reconciliar o estoque automaticamente.
            </p>
          </div>
          <div className="max-w-md mx-auto flex flex-col sm:flex-row gap-2.5 pt-2">
            <input
              type="text"
              value={novaObs}
              onChange={(e) => setNovaObs(e.target.value)}
              placeholder="Observação opcional (ex.: Balanço Mensal)"
              className={inputClass}
            />
            <button
              type="button"
              onClick={iniciarInventario}
              className="min-h-[46px] shrink-0 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 active:scale-[0.97] transition-all"
            >
              <Plus className="w-4 h-4" />
              Iniciar Contagem
            </button>
          </div>
        </div>
      )}

      {/* Histórico de Inventários Anteriores */}
      {inventarios.filter((i) => i.status !== 'EM_ANDAMENTO').length > 0 && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2">
            <ClipboardList className="w-5 h-5 text-slate-400" />
            <h3 className="font-semibold text-slate-900 dark:text-white">
              Inventários Anteriores
            </h3>
          </div>
          <ul className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
            {inventarios
              .filter((i) => i.status !== 'EM_ANDAMENTO')
              .map((inv) => (
                <li key={inv.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-medium text-slate-900 dark:text-slate-100">
                      {inv.observacao || 'Contagem Física'}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {new Date(inv.criadoEm).toLocaleString('pt-BR')} · {inv.usuario?.nome} ·{' '}
                      {inv._count?.itens || 0} item(ns)
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                      inv.status === 'CONCLUIDO'
                        ? 'bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {inv.status}
                  </span>
                </li>
              ))}
          </ul>
        </div>
      )}

      {/* Modal Confirmação de Conclusão */}
      <Modal
        isOpen={confirmFinalizarOpen}
        onClose={() => setConfirmFinalizarOpen(false)}
        title="Concluir e Ajustar Estoque"
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Foram contados <strong>{ativo?.itens?.length || 0} produto(s)</strong>, sendo{' '}
            <strong>{itensComDiferenca.length} com divergência</strong> de saldo.
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Ao confirmar, o sistema criará automaticamente movimentações do tipo{' '}
            <strong>AJUSTE</strong> para cada item divergente e atualizará o estoque atual.
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setConfirmFinalizarOpen(false)}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Voltar
            </button>
            <button
              type="button"
              onClick={finalizarInventario}
              disabled={finalizing}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-emerald-600 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 active:scale-[0.97]"
            >
              {finalizing ? 'Aplicando ajustes...' : 'Confirmar Ajustes'}
            </button>
          </div>
        </div>
      </Modal>

      {scannerOpen && (
        <ScannerQR
          onScan={handleBarcodeScan}
          onClose={() => setScannerOpen(false)}
          title="Bipar Produto para Inventário"
        />
      )}
    </div>
  );
}
