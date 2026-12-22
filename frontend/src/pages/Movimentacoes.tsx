import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  QrCode,
  ArrowUpCircle,
  ArrowDownCircle,
  SlidersHorizontal,
  Package,
  Search,
  Minus,
  Plus,
  ArrowRight,
  AlertTriangle,
} from 'lucide-react';
import { api, getErrorMessage } from '../services/api';
import { Produto, TipoMovimentacao } from '../types';
import { ScannerQR } from '../components/ScannerQR';
import { useToast } from '../contexts/ToastContext';
import { hapticError, hapticSuccess, hapticTap } from '../utils/haptics';

const MOTIVOS_SUGERIDOS: Record<TipoMovimentacao, string[]> = {
  ENTRADA: ['Compra', 'Devolução de Cliente', 'Produção'],
  SAIDA: ['Venda', 'Perda / Avaria', 'Consumo Interno'],
  AJUSTE: ['Inventário', 'Correção de Saldo'],
};

export function Movimentacoes() {
  const [searchParams] = useSearchParams();
  const initialProdutoId = searchParams.get('produtoId') || '';
  const { showToast } = useToast();

  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [filtroProduto, setFiltroProduto] = useState('');
  const [produtoId, setProdutoId] = useState(initialProdutoId);
  const [tipo, setTipo] = useState<TipoMovimentacao>('ENTRADA');
  const [quantidade, setQuantidade] = useState('1');
  const [motivo, setMotivo] = useState('Compra');
  const [observacao, setObservacao] = useState('');

  const [scannerOpen, setScannerOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api
      .get<Produto[]>('/produtos')
      .then(({ data }) => setProdutos(data))
      .catch((err) => showToast(getErrorMessage(err, 'Erro ao carregar produtos.'), 'error'));
  }, [showToast]);

  const produtosFiltrados = useMemo(() => {
    if (!filtroProduto.trim()) return produtos;
    const termo = filtroProduto.trim().toLowerCase();
    return produtos.filter(
      (p) =>
        p.nome.toLowerCase().includes(termo) ||
        (p.codigoBarras && p.codigoBarras.toLowerCase().includes(termo))
    );
  }, [produtos, filtroProduto]);

  const produtoSelecionado = useMemo(
    () => produtos.find((p) => p.id === produtoId) || null,
    [produtos, produtoId]
  );

  const handleTipoChange = (novoTipo: TipoMovimentacao) => {
    hapticTap();
    setTipo(novoTipo);
    setMotivo(MOTIVOS_SUGERIDOS[novoTipo][0]);
  };

  const ajustarQuantidade = (delta: number) => {
    hapticTap();
    const atual = Number(quantidade || 0);
    const min = tipo === 'AJUSTE' ? 0 : 1;
    const proximo = Math.max(min, Number((atual + delta).toFixed(3)));
    setQuantidade(String(proximo));
  };

  const handleBarcodeScan = async (codigo: string) => {
    setScannerOpen(false);
    try {
      const { data } = await api.get<Produto>(
        `/produtos/codigo/${encodeURIComponent(codigo.trim())}`
      );
      setProdutoId(data.id);
      setFiltroProduto('');
      setProdutos((prev) => (prev.some((p) => p.id === data.id) ? prev : [data, ...prev]));
      hapticSuccess();
      showToast(
        `Produto identificado: ${data.nome} (${data.estoqueAtual} ${data.unidadeMedida})`,
        'success'
      );
    } catch (err) {
      hapticError();
      showToast(
        getErrorMessage(err, `Nenhum produto encontrado para o código "${codigo}".`),
        'error'
      );
    }
  };

  const qtdNum = Number(quantidade || 0);
  const saldoProjetado = produtoSelecionado
    ? tipo === 'ENTRADA'
      ? produtoSelecionado.estoqueAtual + qtdNum
      : tipo === 'SAIDA'
      ? produtoSelecionado.estoqueAtual - qtdNum
      : qtdNum
    : null;

  const saldoInsuficiente =
    tipo === 'SAIDA' && produtoSelecionado !== null && qtdNum > produtoSelecionado.estoqueAtual;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!produtoId) {
      hapticError();
      showToast('Selecione ou escaneie um produto.', 'error');
      return;
    }
    if (saldoInsuficiente) {
      hapticError();
      showToast('Saldo insuficiente para esta saída.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post<{
        produto: { id: string; nome: string; estoqueAtual: number; unidadeMedida: string };
      }>('/movimentacoes', {
        produtoId,
        tipo,
        quantidade: Number(quantidade),
        motivo,
        observacao: observacao || null,
      });

      setProdutos((prev) =>
        prev.map((p) =>
          p.id === data.produto.id ? { ...p, estoqueAtual: data.produto.estoqueAtual } : p
        )
      );

      hapticSuccess();
      showToast(
        `Movimentação confirmada! Novo saldo de "${data.produto.nome}": ${data.produto.estoqueAtual} ${data.produto.unidadeMedida}.`,
        'success'
      );
      setQuantidade('1');
      setObservacao('');
    } catch (err) {
      hapticError();
      showToast(getErrorMessage(err, 'Não foi possível registrar a movimentação.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'w-full min-h-[46px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20';

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
          Movimentar Estoque
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Escaneie o código de barras ou filtre o item para registrar entrada, saída ou ajuste
        </p>
      </div>

      {/* Botão de Ação Rápida para Celular */}
      <button
        type="button"
        onClick={() => {
          hapticTap();
          setScannerOpen(true);
        }}
        className="w-full min-h-[54px] flex items-center justify-center gap-3 py-4 px-5 rounded-2xl bg-gradient-to-r from-slate-900 to-slate-800 dark:from-indigo-600 dark:to-indigo-700 text-white font-semibold shadow-md hover:opacity-95 active:scale-[0.97] transition-all"
      >
        <QrCode className="w-6 h-6 text-indigo-400 dark:text-indigo-100" />
        <span>Escanear Código de Barras / QR Code</span>
      </button>

      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-5"
      >
        {/* Filtro rápido + Seletor de Produto */}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
            Produto *
          </label>
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={filtroProduto}
              onChange={(e) => setFiltroProduto(e.target.value)}
              placeholder="Filtrar lista por nome ou SKU..."
              className={`${inputClass} pl-10 py-2 text-xs`}
            />
          </div>
          <select
            required
            value={produtoId}
            onChange={(e) => setProdutoId(e.target.value)}
            className={inputClass}
          >
            <option value="">
              {produtosFiltrados.length === 0
                ? 'Nenhum produto corresponde ao filtro'
                : 'Selecione um produto...'}
            </option>
            {produtosFiltrados.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nome} {p.codigoBarras ? `(${p.codigoBarras})` : ''} — Saldo: {p.estoqueAtual}{' '}
                {p.unidadeMedida}
              </option>
            ))}
          </select>
        </div>

        {/* Preview do Saldo */}
        {produtoSelecionado && (
          <div
            className={`rounded-xl border p-3.5 flex items-center justify-between gap-3 ${
              saldoInsuficiente
                ? 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-900/60'
                : 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Package
                className={`w-5 h-5 shrink-0 ${
                  saldoInsuficiente
                    ? 'text-red-600 dark:text-red-400'
                    : 'text-indigo-600 dark:text-indigo-400'
                }`}
              />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {produtoSelecionado.nome}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  Atual: {produtoSelecionado.estoqueAtual} {produtoSelecionado.unidadeMedida}
                </p>
              </div>
            </div>

            {saldoProjetado !== null && (
              <div className="flex items-center gap-2 shrink-0">
                <ArrowRight className="w-4 h-4 text-slate-400" />
                <div className="text-right">
                  <p className="text-[10px] uppercase tracking-wider text-slate-400 dark:text-slate-500 font-semibold">
                    Novo Saldo
                  </p>
                  <p
                    className={`text-sm font-bold tabular-nums ${
                      saldoInsuficiente
                        ? 'text-red-600 dark:text-red-400'
                        : 'text-indigo-600 dark:text-indigo-400'
                    }`}
                  >
                    {saldoProjetado} {produtoSelecionado.unidadeMedida}
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {saldoInsuficiente && (
          <div className="flex items-center gap-2 text-xs font-medium text-red-600 dark:text-red-400">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>A quantidade de saída excede o saldo disponível em estoque.</span>
          </div>
        )}

        {/* Tipo de Movimentação */}
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Tipo de Movimentação *
          </label>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => handleTipoChange('ENTRADA')}
              className={`min-h-[48px] flex flex-col sm:flex-row items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl border text-xs sm:text-sm font-semibold active:scale-[0.97] transition-all ${
                tipo === 'ENTRADA'
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-800 dark:text-emerald-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <ArrowUpCircle className="w-4 h-4" />
              Entrada
            </button>

            <button
              type="button"
              onClick={() => handleTipoChange('SAIDA')}
              className={`min-h-[48px] flex flex-col sm:flex-row items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl border text-xs sm:text-sm font-semibold active:scale-[0.97] transition-all ${
                tipo === 'SAIDA'
                  ? 'bg-red-50 dark:bg-red-950/60 border-red-500 text-red-800 dark:text-red-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <ArrowDownCircle className="w-4 h-4" />
              Saída
            </button>

            <button
              type="button"
              onClick={() => handleTipoChange('AJUSTE')}
              className={`min-h-[48px] flex flex-col sm:flex-row items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl border text-xs sm:text-sm font-semibold active:scale-[0.97] transition-all ${
                tipo === 'AJUSTE'
                  ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-500 text-amber-800 dark:text-amber-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              Ajuste
            </button>
          </div>
          {tipo === 'AJUSTE' && (
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              No modo Ajuste, a quantidade informada define o novo saldo total do produto.
            </p>
          )}
        </div>

        {/* Quantidade com botões rápidos + Motivo */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              {tipo === 'AJUSTE' ? 'Novo Saldo Total *' : 'Quantidade *'}
            </label>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => ajustarQuantidade(-1)}
                className="min-w-[46px] min-h-[46px] flex items-center justify-center rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 active:scale-95 transition-all"
                aria-label="Diminuir quantidade"
              >
                <Minus className="w-4 h-4" />
              </button>
              <input
                type="number"
                required
                step="any"
                min={tipo === 'AJUSTE' ? '0' : '0.001'}
                value={quantidade}
                onChange={(e) => setQuantidade(e.target.value)}
                className={`${inputClass} font-semibold text-center tabular-nums`}
              />
              <button
                type="button"
                onClick={() => ajustarQuantidade(1)}
                className="min-w-[46px] min-h-[46px] flex items-center justify-center rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 active:scale-95 transition-all"
                aria-label="Aumentar quantidade"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
            <div className="mt-2 flex gap-1.5">
              {[5, 10, 25].map((inc) => (
                <button
                  key={inc}
                  type="button"
                  onClick={() => ajustarQuantidade(inc)}
                  className="min-h-[34px] px-3 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 tabular-nums active:scale-95 transition-all"
                >
                  +{inc}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Motivo *
            </label>
            <input
              type="text"
              required
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              placeholder="Ex: Venda, Compra..."
              className={inputClass}
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {MOTIVOS_SUGERIDOS[tipo].map((sug) => (
                <button
                  key={sug}
                  type="button"
                  onClick={() => {
                    hapticTap();
                    setMotivo(sug);
                  }}
                  className="min-h-[32px] px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[11px] font-medium text-slate-600 dark:text-slate-300 active:scale-95 transition-all"
                >
                  {sug}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Observação (opcional)
          </label>
          <textarea
            rows={2}
            value={observacao}
            onChange={(e) => setObservacao(e.target.value)}
            placeholder="Nota fiscal, número do pedido ou detalhe adicional..."
            className={inputClass}
          />
        </div>

        <button
          type="submit"
          disabled={submitting || saldoInsuficiente}
          className="w-full min-h-[50px] py-3 px-4 rounded-xl bg-indigo-600 text-white font-semibold text-sm shadow-sm hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.97] transition-all"
        >
          {submitting ? 'Registrando...' : 'Confirmar Movimentação'}
        </button>
      </form>

      {scannerOpen && (
        <ScannerQR
          onScan={handleBarcodeScan}
          onClose={() => setScannerOpen(false)}
          title="Escanear Produto"
        />
      )}
    </div>
  );
}
