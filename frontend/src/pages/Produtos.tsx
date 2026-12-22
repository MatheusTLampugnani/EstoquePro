import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import * as XLSX from 'xlsx';
import {
  Search,
  Plus,
  QrCode,
  Pencil,
  Trash2,
  AlertTriangle,
  Package,
  X,
  ArrowLeftRight,
  Printer,
  Download,
  Upload,
} from 'lucide-react';
import { api, getErrorMessage } from '../services/api';
import { Produto } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { Modal } from '../components/Modal';
import { ScannerQR } from '../components/ScannerQR';
import { EtiquetasModal } from '../components/EtiquetasModal';
import { ImportarModal } from '../components/ImportarModal';
import { ListSkeleton } from '../components/Skeleton';
import { hapticError, hapticSuccess, hapticTap } from '../utils/haptics';

interface ProdutoFormState {
  nome: string;
  codigoBarras: string;
  categoria: string;
  unidadeMedida: string;
  estoqueAtual: string;
  estoqueMinimo: string;
  precoCusto: string;
  precoVenda: string;
}

const emptyForm: ProdutoFormState = {
  nome: '',
  codigoBarras: '',
  categoria: '',
  unidadeMedida: 'UN',
  estoqueAtual: '0',
  estoqueMinimo: '5',
  precoCusto: '',
  precoVenda: '',
};

const formatCurrency = (value: number | null) =>
  value !== null
    ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)
    : '—';

export function Produtos() {
  const { isAdmin } = useAuth();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [loading, setLoading] = useState(true);
  const [busca, setBusca] = useState('');
  const [categoriaFiltro, setCategoriaFiltro] = useState('');
  const [somenteEstoqueBaixo, setSomenteEstoqueBaixo] = useState(
    searchParams.get('estoqueBaixo') === 'true'
  );

  // Seleção múltipla para Etiquetas PDF
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [etiquetasModalProdutos, setEtiquetasModalProdutos] = useState<Produto[] | null>(null);
  const [importModalOpen, setImportModalOpen] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [scannerMode, setScannerMode] = useState<'form' | 'search' | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ProdutoFormState>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [produtoParaExcluir, setProdutoParaExcluir] = useState<Produto | null>(null);
  const [deleting, setDeleting] = useState(false);

  const carregarProdutos = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get<Produto[]>('/produtos', {
        params: {
          ...(busca.trim() ? { busca: busca.trim() } : {}),
          ...(somenteEstoqueBaixo ? { estoqueBaixo: 'true' } : {}),
        },
      });
      setProdutos(data);
    } catch (err) {
      showToast(getErrorMessage(err, 'Erro ao carregar produtos.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [busca, somenteEstoqueBaixo, showToast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      carregarProdutos();
    }, 220);
    return () => clearTimeout(timer);
  }, [carregarProdutos]);

  const categorias = useMemo(() => {
    const set = new Set<string>();
    produtos.forEach((p) => {
      if (p.categoria) set.add(p.categoria);
    });
    return Array.from(set).sort();
  }, [produtos]);

  const produtosFiltrados = useMemo(() => {
    if (!categoriaFiltro) return produtos;
    return produtos.filter((p) => p.categoria === categoriaFiltro);
  }, [produtos, categoriaFiltro]);

  const selectedProdutos = useMemo(
    () => produtosFiltrados.filter((p) => selectedIds.includes(p.id)),
    [produtosFiltrados, selectedIds]
  );

  const toggleSelect = (id: string) => {
    hapticTap();
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    hapticTap();
    if (selectedProdutos.length === produtosFiltrados.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(produtosFiltrados.map((p) => p.id));
    }
  };

  const exportarExcel = () => {
    if (produtosFiltrados.length === 0) {
      showToast('Nenhum produto para exportar.', 'info');
      return;
    }
    hapticTap();
    const dados = produtosFiltrados.map((p) => ({
      Codigo: p.codigoBarras || '',
      Nome: p.nome,
      Categoria: p.categoria || '',
      Unidade: p.unidadeMedida,
      EstoqueAtual: p.estoqueAtual,
      EstoqueMinimo: p.estoqueMinimo,
      ...(isAdmin ? { PrecoCusto: p.precoCusto ?? '' } : {}),
      PrecoVenda: p.precoVenda ?? '',
    }));

    const ws = XLSX.utils.json_to_sheet(dados);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Produtos');
    XLSX.writeFile(wb, 'produtos-estoquepro.xlsx');
    hapticSuccess();
    showToast(`${produtosFiltrados.length} produto(s) exportados em Excel.`, 'success');
  };

  const toggleEstoqueBaixo = () => {
    hapticTap();
    setSomenteEstoqueBaixo((prev) => {
      const next = !prev;
      if (next) setSearchParams({ estoqueBaixo: 'true' });
      else setSearchParams({});
      return next;
    });
  };

  const abrirNovo = () => {
    hapticTap();
    setEditingId(null);
    setForm(emptyForm);
    setFormError(null);
    setModalOpen(true);
  };

  const abrirEdicao = (p: Produto) => {
    hapticTap();
    setEditingId(p.id);
    setForm({
      nome: p.nome,
      codigoBarras: p.codigoBarras || '',
      categoria: p.categoria || '',
      unidadeMedida: p.unidadeMedida,
      estoqueAtual: String(p.estoqueAtual),
      estoqueMinimo: String(p.estoqueMinimo),
      precoCusto: p.precoCusto !== null ? String(p.precoCusto) : '',
      precoVenda: p.precoVenda !== null ? String(p.precoVenda) : '',
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSaving(true);

    try {
      const payload: Record<string, unknown> = {
        nome: form.nome,
        codigoBarras: form.codigoBarras || null,
        categoria: form.categoria || null,
        unidadeMedida: form.unidadeMedida || 'UN',
        estoqueMinimo: Number(form.estoqueMinimo || 0),
        precoVenda: form.precoVenda !== '' ? Number(form.precoVenda) : null,
      };

      if (!editingId) {
        payload.estoqueAtual = Number(form.estoqueAtual || 0);
      }

      if (isAdmin) {
        payload.precoCusto = form.precoCusto !== '' ? Number(form.precoCusto) : null;
      }

      if (editingId) {
        await api.put(`/produtos/${editingId}`, payload);
        hapticSuccess();
        showToast('Produto atualizado com sucesso.', 'success');
      } else {
        await api.post('/produtos', payload);
        hapticSuccess();
        showToast('Produto cadastrado com sucesso.', 'success');
      }

      setModalOpen(false);
      carregarProdutos();
    } catch (err) {
      hapticError();
      setFormError(getErrorMessage(err, 'Erro ao salvar produto.'));
    } finally {
      setSaving(false);
    }
  };

  const confirmarExclusao = async () => {
    if (!produtoParaExcluir) return;
    setDeleting(true);
    try {
      const { data } = await api.delete<{ message: string }>(`/produtos/${produtoParaExcluir.id}`);
      hapticSuccess();
      showToast(data.message || 'Produto removido.', 'success');
      setProdutoParaExcluir(null);
      carregarProdutos();
    } catch (err) {
      hapticError();
      showToast(getErrorMessage(err, 'Erro ao excluir produto.'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const inputClass =
    'w-full min-h-[46px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20';

  return (
    <div className="space-y-5">
      {/* Cabeçalho e Ações */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Produtos
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 tabular-nums">
            {produtosFiltrados.length}{' '}
            {produtosFiltrados.length === 1 ? 'item exibido' : 'itens exibidos'} no catálogo
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              hapticTap();
              const alvo = selectedProdutos.length > 0 ? selectedProdutos : produtosFiltrados;
              if (alvo.length === 0) {
                showToast('Selecione ao menos um produto.', 'info');
                return;
              }
              setEtiquetasModalProdutos(alvo);
            }}
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 active:scale-[0.97] transition-all"
          >
            <Printer className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <span>
              Etiquetas PDF{selectedProdutos.length > 0 ? ` (${selectedProdutos.length})` : ''}
            </span>
          </button>

          <button
            type="button"
            onClick={exportarExcel}
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 active:scale-[0.97] transition-all"
          >
            <Download className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span className="hidden sm:inline">Exportar Excel</span>
            <span className="sm:hidden">Exportar</span>
          </button>

          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                hapticTap();
                setImportModalOpen(true);
              }}
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 active:scale-[0.97] transition-all"
            >
              <Upload className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span className="hidden sm:inline">Importar Planilha</span>
              <span className="sm:hidden">Importar</span>
            </button>
          )}

          <button
            type="button"
            onClick={abrirNovo}
            className="flex-1 sm:flex-none min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 active:scale-[0.97] transition-all"
          >
            <Plus className="w-4 h-4" />
            Novo Produto
          </button>
        </div>
      </div>

      {/* Barra de Busca e Filtros */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1 flex items-center">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
            <input
              type="text"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar por nome, categoria ou código de barras..."
              className="w-full min-h-[46px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-10 pr-20 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            <div className="absolute right-2 flex items-center gap-1">
              {busca && (
                <button
                  type="button"
                  onClick={() => setBusca('')}
                  className="p-2 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  aria-label="Limpar busca"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  hapticTap();
                  setScannerMode('search');
                }}
                className="p-2 rounded-lg text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 active:scale-95 transition-all"
                title="Buscar por código de barras"
                aria-label="Buscar por código de barras"
              >
                <QrCode className="w-4 h-4" />
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={toggleEstoqueBaixo}
            className={`min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-medium active:scale-[0.97] transition-all ${somenteEstoqueBaixo
                ? 'bg-orange-50 dark:bg-orange-950/60 border-orange-300 dark:border-orange-700 text-orange-800 dark:text-orange-300'
                : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
          >
            <AlertTriangle className="w-4 h-4" />
            Estoque Baixo
          </button>
        </div>

        {categorias.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => {
                hapticTap();
                setCategoriaFiltro('');
              }}
              className={`shrink-0 min-h-[34px] px-3 py-1 rounded-full text-xs font-medium active:scale-95 transition-all ${categoriaFiltro === ''
                  ? 'bg-slate-900 dark:bg-indigo-600 text-white'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
            >
              Todas categorias
            </button>
            {categorias.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  hapticTap();
                  setCategoriaFiltro(cat);
                }}
                className={`shrink-0 min-h-[34px] px-3 py-1 rounded-full text-xs font-medium active:scale-95 transition-all ${categoriaFiltro === cat
                    ? 'bg-slate-900 dark:bg-indigo-600 text-white'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Listagem */}
      {loading ? (
        <ListSkeleton rows={5} />
      ) : produtosFiltrados.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-10 text-center flex flex-col items-center">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 dark:text-slate-500">
            <Package className="w-6 h-6" />
          </div>
          <p className="mt-3 font-semibold text-slate-800 dark:text-slate-200">
            Nenhum produto encontrado
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-xs">
            {busca || somenteEstoqueBaixo || categoriaFiltro
              ? 'Nenhum item corresponde aos filtros aplicados.'
              : 'Comece cadastrando seu primeiro produto ou importando uma planilha.'}
          </p>
          {!busca && !somenteEstoqueBaixo && !categoriaFiltro && (
            <button
              type="button"
              onClick={abrirNovo}
              className="mt-4 min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 active:scale-[0.97] transition-all"
            >
              <Plus className="w-4 h-4" />
              Cadastrar Produto
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Tabela Desktop */}
          <div className="hidden md:block bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <th className="py-3.5 pl-4 pr-2 w-10">
                      <input
                        type="checkbox"
                        checked={
                          produtosFiltrados.length > 0 &&
                          selectedProdutos.length === produtosFiltrados.length
                        }
                        onChange={toggleSelectAll}
                        className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                        aria-label="Selecionar todos os produtos"
                      />
                    </th>
                    <th className="py-3.5 px-4">Produto</th>
                    <th className="py-3.5 px-4">Código / SKU</th>
                    <th className="py-3.5 px-4">Estoque</th>
                    {isAdmin && <th className="py-3.5 px-4">Custo</th>}
                    <th className="py-3.5 px-4">Venda</th>
                    <th className="py-3.5 px-4 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                  {produtosFiltrados.map((p) => {
                    const baixo = p.estoqueAtual <= p.estoqueMinimo;
                    const zerado = p.estoqueAtual <= 0;
                    const isSelected = selectedIds.includes(p.id);
                    return (
                      <tr
                        key={p.id}
                        className={`transition-colors ${isSelected
                            ? 'bg-indigo-50/40 dark:bg-indigo-950/20'
                            : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/40'
                          }`}
                      >
                        <td className="py-3.5 pl-4 pr-2">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelect(p.id)}
                            className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                            aria-label={`Selecionar ${p.nome}`}
                          />
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="font-medium text-slate-900 dark:text-slate-100">{p.nome}</p>
                          {p.categoria && (
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {p.categoria}
                            </p>
                          )}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs text-slate-600 dark:text-slate-400">
                          {p.codigoBarras ? (
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800">
                              {p.codigoBarras}
                            </span>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="py-3.5 px-4 tabular-nums">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${zerado
                                ? 'bg-red-50 dark:bg-red-950/70 text-red-800 dark:text-red-300'
                                : baixo
                                  ? 'bg-orange-50 dark:bg-orange-950/70 text-orange-800 dark:text-orange-300'
                                  : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                              }`}
                          >
                            {baixo && (
                              <span
                                className={`w-1.5 h-1.5 rounded-full animate-pulse ${zerado ? 'bg-red-500' : 'bg-orange-500'
                                  }`}
                              />
                            )}
                            {p.estoqueAtual} {p.unidadeMedida}
                          </span>
                          <span className="ml-2 text-xs text-slate-400 dark:text-slate-500">
                            (mín. {p.estoqueMinimo})
                          </span>
                        </td>
                        {isAdmin && (
                          <td className="py-3.5 px-4 text-slate-600 dark:text-slate-400 tabular-nums">
                            {formatCurrency(p.precoCusto)}
                          </td>
                        )}
                        <td className="py-3.5 px-4 text-slate-700 dark:text-slate-200 font-medium tabular-nums">
                          {formatCurrency(p.precoVenda)}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                hapticTap();
                                setEtiquetasModalProdutos([p]);
                              }}
                              className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 transition-colors"
                              title="Gerar etiqueta QR"
                            >
                              <Printer className="w-4 h-4" />
                            </button>
                            <Link
                              to={`/movimentacoes?produtoId=${p.id}`}
                              className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 transition-colors"
                              title="Movimentar estoque"
                            >
                              <ArrowLeftRight className="w-4 h-4" />
                            </Link>
                            <button
                              type="button"
                              onClick={() => abrirEdicao(p)}
                              className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 transition-colors"
                              title="Editar produto"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            {isAdmin && (
                              <button
                                type="button"
                                onClick={() => setProdutoParaExcluir(p)}
                                className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors"
                                title="Excluir produto"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Cards Mobile */}
          <div className="md:hidden space-y-3">
            {produtosFiltrados.map((p) => {
              const baixo = p.estoqueAtual <= p.estoqueMinimo;
              const zerado = p.estoqueAtual <= 0;
              const isSelected = selectedIds.includes(p.id);
              return (
                <div
                  key={p.id}
                  className={`bg-white dark:bg-slate-900 rounded-2xl border p-4 shadow-sm space-y-3 transition-colors ${isSelected
                      ? 'border-indigo-400 dark:border-indigo-600 bg-indigo-50/30 dark:bg-indigo-950/20'
                      : 'border-slate-200 dark:border-slate-800'
                    }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelect(p.id)}
                        className="mt-1 w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 shrink-0"
                        aria-label={`Selecionar ${p.nome}`}
                      />
                      <div className="min-w-0">
                        <h3 className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {p.nome}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {p.categoria || 'Sem categoria'} · SKU: {p.codigoBarras || '—'}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold tabular-nums ${zerado
                          ? 'bg-red-50 dark:bg-red-950/70 text-red-800 dark:text-red-300'
                          : baixo
                            ? 'bg-orange-50 dark:bg-orange-950/70 text-orange-800 dark:text-orange-300'
                            : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                        }`}
                    >
                      {baixo && (
                        <span
                          className={`w-1.5 h-1.5 rounded-full animate-pulse ${zerado ? 'bg-red-500' : 'bg-orange-500'
                            }`}
                        />
                      )}
                      {p.estoqueAtual} {p.unidadeMedida}
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-2.5 border-t border-slate-100 dark:border-slate-800 text-xs">
                    <div className="text-slate-600 dark:text-slate-400 tabular-nums">
                      <span>Venda: </span>
                      <strong className="text-slate-900 dark:text-slate-100">
                        {formatCurrency(p.precoVenda)}
                      </strong>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          hapticTap();
                          setEtiquetasModalProdutos([p]);
                        }}
                        className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 active:scale-95 transition-transform"
                        aria-label="Etiqueta QR"
                      >
                        <Printer className="w-4 h-4" />
                      </button>
                      <Link
                        to={`/movimentacoes?produtoId=${p.id}`}
                        onClick={hapticTap}
                        className="min-h-[40px] inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-medium active:scale-95 transition-transform"
                      >
                        <ArrowLeftRight className="w-3.5 h-3.5" />
                        Mov.
                      </Link>
                      <button
                        type="button"
                        onClick={() => abrirEdicao(p)}
                        className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 active:scale-95 transition-transform"
                        aria-label="Editar"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => {
                            hapticTap();
                            setProdutoParaExcluir(p);
                          }}
                          className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 active:scale-95 transition-transform"
                          aria-label="Excluir"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Modal Cadastro / Edição (Bottom Sheet no Mobile) */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Editar Produto' : 'Novo Produto'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 p-3 text-sm text-red-700 dark:text-red-300">
              {formError}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Nome *
            </label>
            <input
              type="text"
              required
              value={form.nome}
              onChange={(e) => setForm({ ...form, nome: e.target.value })}
              placeholder="Ex: Café Torrado 500g"
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Código de Barras / SKU
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={form.codigoBarras}
                onChange={(e) => setForm({ ...form, codigoBarras: e.target.value })}
                placeholder="7891234567890"
                className={`${inputClass} flex-1 font-mono`}
              />
              <button
                type="button"
                onClick={() => {
                  hapticTap();
                  setScannerMode('form');
                }}
                className="min-h-[46px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 dark:bg-indigo-600 text-white text-sm font-medium hover:bg-slate-800 dark:hover:bg-indigo-700 active:scale-[0.97] transition-all"
                title="Escanear código de barras"
              >
                <QrCode className="w-4 h-4" />
                <span className="hidden sm:inline">Escanear</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Categoria
              </label>
              <input
                type="text"
                value={form.categoria}
                onChange={(e) => setForm({ ...form, categoria: e.target.value })}
                placeholder="Bebidas"
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Unidade *
              </label>
              <select
                value={form.unidadeMedida}
                onChange={(e) => setForm({ ...form, unidadeMedida: e.target.value })}
                className={inputClass}
              >
                <option value="UN">UN (Unidade)</option>
                <option value="CX">CX (Caixa)</option>
                <option value="KG">KG (Quilo)</option>
                <option value="LT">LT (Litro)</option>
                <option value="PCT">PCT (Pacote)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {!editingId && (
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Estoque Inicial
                </label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={form.estoqueAtual}
                  onChange={(e) => setForm({ ...form, estoqueAtual: e.target.value })}
                  className={inputClass}
                />
              </div>
            )}

            <div className={editingId ? 'col-span-2' : ''}>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Estoque Mínimo
              </label>
              <input
                type="number"
                step="any"
                min="0"
                value={form.estoqueMinimo}
                onChange={(e) => setForm({ ...form, estoqueMinimo: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {isAdmin && (
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Preço de Custo (R$)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.precoCusto}
                  onChange={(e) => setForm({ ...form, precoCusto: e.target.value })}
                  placeholder="0,00"
                  className={inputClass}
                />
              </div>
            )}

            <div className={!isAdmin ? 'col-span-2' : ''}>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Preço de Venda (R$)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={form.precoVenda}
                onChange={(e) => setForm({ ...form, precoVenda: e.target.value })}
                placeholder="0,00"
                className={inputClass}
              />
            </div>
          </div>

          <div className="pt-3 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="min-h-[46px] px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 active:scale-[0.97] transition-all"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[46px] flex-1 sm:flex-none px-5 py-2 rounded-xl bg-indigo-600 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 active:scale-[0.97] transition-all"
            >
              {saving ? 'Salvando...' : 'Salvar Produto'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Confirmação de Exclusão */}
      <Modal
        isOpen={Boolean(produtoParaExcluir)}
        onClose={() => setProdutoParaExcluir(null)}
        title="Excluir Produto"
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Tem certeza que deseja excluir{' '}
            <strong className="text-slate-900 dark:text-white">
              {produtoParaExcluir?.nome}
            </strong>
            ? Se o produto já possuir movimentações, ele será desativado para preservar o histórico de auditoria.
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setProdutoParaExcluir(null)}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 active:scale-[0.97] transition-all"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={confirmarExclusao}
              disabled={deleting}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-red-600 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60 active:scale-[0.97] transition-all"
            >
              {deleting ? 'Excluindo...' : 'Confirmar Exclusão'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Modal Etiquetas PDF */}
      <EtiquetasModal
        isOpen={Boolean(etiquetasModalProdutos)}
        onClose={() => setEtiquetasModalProdutos(null)}
        produtos={etiquetasModalProdutos || []}
      />

      {/* Modal Importação Planilha */}
      <ImportarModal
        isOpen={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        onSuccess={carregarProdutos}
      />

      {scannerMode && (
        <ScannerQR
          onScan={(codigo) => {
            if (scannerMode === 'form') {
              setForm((prev) => ({ ...prev, codigoBarras: codigo }));
            } else {
              setBusca(codigo);
            }
            setScannerMode(null);
          }}
          onClose={() => setScannerMode(null)}
          title={scannerMode === 'form' ? 'Escanear Código do Produto' : 'Buscar por Código'}
        />
      )}
    </div>
  );
}
