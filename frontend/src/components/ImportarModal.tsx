import React, { useState } from 'react';
import * as XLSX from 'xlsx';
import {
  FileSpreadsheet,
  Upload,
  Download,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { Modal } from './Modal';
import { api, getErrorMessage } from '../services/api';
import { ImportResult } from '../types';
import { useToast } from '../contexts/ToastContext';
import { hapticError, hapticSuccess, hapticTap } from '../utils/haptics';

interface ImportarModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

interface ParsedRow {
  linha: number;
  codigoBarras: string | null;
  nome: string;
  categoria: string | null;
  unidadeMedida: string;
  estoqueAtual: number;
  estoqueMinimo: number;
  precoCusto: number | null;
  precoVenda: number | null;
  erro?: string;
}

function toNumberOrNull(val: unknown): number | null {
  if (val === undefined || val === null || String(val).trim() === '') return null;
  const normalized = Number(String(val).replace(',', '.'));
  return Number.isFinite(normalized) ? normalized : NaN;
}

export function ImportarModal({ isOpen, onClose, onSuccess }: ImportarModalProps) {
  const { showToast } = useToast();
  const [rows, setRows] = useState<ParsedRow[]>([]);
  const [fileName, setFileName] = useState('');
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);

  const reset = () => {
    setRows([]);
    setFileName('');
    setResult(null);
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const baixarModelo = () => {
    hapticTap();
    const modelo = [
      {
        codigoBarras: '7891000100103',
        nome: 'Café Torrado 500g',
        categoria: 'Bebidas',
        unidadeMedida: 'UN',
        estoqueAtual: 20,
        estoqueMinimo: 5,
        precoCusto: 12.5,
        precoVenda: 18.9,
      },
      {
        codigoBarras: '7891000200209',
        nome: 'Açúcar Cristal 1kg',
        categoria: 'Mercearia',
        unidadeMedida: 'UN',
        estoqueAtual: 15,
        estoqueMinimo: 5,
        precoCusto: 3.8,
        precoVenda: 5.9,
      },
    ];
    const ws = XLSX.utils.json_to_sheet(modelo);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Produtos');
    XLSX.writeFile(wb, 'modelo-produtos-estoquepro.xlsx');
    showToast('Planilha modelo baixada.', 'info');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setResult(null);
    setFileName(file.name);

    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: 'array' });
      const sheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[sheetName];
      const rawJson = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });

      const parsed: ParsedRow[] = rawJson.map((r, idx) => {
        const nome = String(r.nome ?? r.Nome ?? r.PRODUTO ?? '').trim();
        const codigoRaw = String(r.codigoBarras ?? r.Codigo ?? r.SKU ?? r.codigo ?? '').trim();
        const categoriaRaw = String(r.categoria ?? r.Categoria ?? '').trim();
        const unidade = String(r.unidadeMedida ?? r.Unidade ?? 'UN').trim().toUpperCase() || 'UN';

        const estAtual = toNumberOrNull(r.estoqueAtual ?? r.EstoqueAtual ?? 0) ?? 0;
        const estMin = toNumberOrNull(r.estoqueMinimo ?? r.EstoqueMinimo ?? 0) ?? 0;
        const custo = toNumberOrNull(r.precoCusto ?? r.PrecoCusto);
        const venda = toNumberOrNull(r.precoVenda ?? r.PrecoVenda);

        let erro: string | undefined;
        if (nome.length < 2) {
          erro = 'Nome inválido ou vazio';
        } else if (
          Number.isNaN(estAtual) ||
          estAtual < 0 ||
          Number.isNaN(estMin) ||
          estMin < 0 ||
          (custo !== null && (Number.isNaN(custo) || custo < 0)) ||
          (venda !== null && (Number.isNaN(venda) || venda < 0))
        ) {
          erro = 'Número negativo ou inválido';
        }

        return {
          linha: idx + 2,
          codigoBarras: codigoRaw || null,
          nome,
          categoria: categoriaRaw || null,
          unidadeMedida: unidade.slice(0, 10),
          estoqueAtual: Number.isNaN(estAtual) ? 0 : estAtual,
          estoqueMinimo: Number.isNaN(estMin) ? 0 : estMin,
          precoCusto: custo !== null && Number.isNaN(custo) ? null : custo,
          precoVenda: venda !== null && Number.isNaN(venda) ? null : venda,
          erro,
        };
      });

      setRows(parsed);
      if (parsed.length === 0) {
        showToast('A planilha está vazia.', 'error');
      }
    } catch {
      hapticError();
      showToast('Não foi possível ler o arquivo. Use .xlsx ou .csv válido.', 'error');
    }
  };

  const validRows = rows.filter((r) => !r.erro);
  const invalidCount = rows.length - validRows.length;

  const confirmarImportacao = async () => {
    if (validRows.length === 0) {
      hapticError();
      showToast('Nenhuma linha válida para importar.', 'error');
      return;
    }

    setImporting(true);
    try {
      const { data } = await api.post<ImportResult>('/produtos/importar', {
        produtos: validRows.map(({ erro: _e, linha: _l, ...rest }) => rest),
      });
      setResult(data);
      hapticSuccess();
      showToast(
        `Importação concluída: ${data.criados} criado(s), ${data.atualizados} atualizado(s).`,
        'success'
      );
      onSuccess();
    } catch (err) {
      hapticError();
      showToast(getErrorMessage(err, 'Erro ao importar planilha.'), 'error');
    } finally {
      setImporting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Importar Planilha (Excel / CSV)"
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-4">
        {/* Passo 1: Modelo */}
        <div className="rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <FileSpreadsheet className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Planilha Modelo (.xlsx)
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Colunas: codigoBarras, nome, categoria, unidadeMedida, estoqueAtual, estoqueMinimo, precoCusto, precoVenda
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={baixarModelo}
            className="min-h-[40px] shrink-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-all"
          >
            <Download className="w-4 h-4" />
            Baixar Modelo
          </button>
        </div>

        {/* Passo 2: Upload */}
        <label className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950/40 p-6 cursor-pointer hover:border-indigo-400 dark:hover:border-indigo-500 transition-colors">
          <Upload className="w-7 h-7 text-indigo-600 dark:text-indigo-400" />
          <span className="text-sm font-medium text-slate-700 dark:text-slate-200 text-center">
            {fileName ? `Arquivo: ${fileName}` : 'Clique para selecionar arquivo .xlsx ou .csv'}
          </span>
          <span className="text-xs text-slate-400">Máximo de 1.000 produtos por envio</span>
          <input
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleFileChange}
            className="hidden"
          />
        </label>

        {/* Passo 3: Preview */}
        {rows.length > 0 && !result && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                Pré-visualização ({Math.min(8, rows.length)} de {rows.length} linhas)
              </span>
              {invalidCount > 0 && (
                <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-semibold">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  {invalidCount} linha(s) com erro serão ignoradas
                </span>
              )}
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 max-h-56">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 dark:bg-slate-950 text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="py-2 px-3">Linha</th>
                    <th className="py-2 px-3">Nome</th>
                    <th className="py-2 px-3">Código</th>
                    <th className="py-2 px-3">Estoque</th>
                    <th className="py-2 px-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {rows.slice(0, 8).map((r) => (
                    <tr key={r.linha} className={r.erro ? 'bg-red-50/60 dark:bg-red-950/20' : ''}>
                      <td className="py-2 px-3 tabular-nums text-slate-400">{r.linha}</td>
                      <td className="py-2 px-3 font-medium text-slate-900 dark:text-slate-100">
                        {r.nome || '—'}
                      </td>
                      <td className="py-2 px-3 font-mono text-slate-500">{r.codigoBarras || '—'}</td>
                      <td className="py-2 px-3 tabular-nums">
                        {r.estoqueAtual} {r.unidadeMedida}
                      </td>
                      <td className="py-2 px-3">
                        {r.erro ? (
                          <span className="text-red-600 dark:text-red-400 font-semibold">
                            {r.erro}
                          </span>
                        ) : (
                          <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                            OK
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Passo 4: Resumo final */}
        {result && (
          <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 p-4 space-y-2">
            <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 font-semibold text-sm">
              <CheckCircle2 className="w-5 h-5" />
              <span>Importação Finalizada</span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center pt-1">
              <div className="rounded-xl bg-white/80 dark:bg-slate-900/80 p-2.5">
                <p className="text-lg font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                  {result.criados}
                </p>
                <p className="text-[11px] text-slate-500">Criados</p>
              </div>
              <div className="rounded-xl bg-white/80 dark:bg-slate-900/80 p-2.5">
                <p className="text-lg font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
                  {result.atualizados}
                </p>
                <p className="text-[11px] text-slate-500">Atualizados</p>
              </div>
              <div className="rounded-xl bg-white/80 dark:bg-slate-900/80 p-2.5">
                <p className="text-lg font-bold text-red-600 dark:text-red-400 tabular-nums">
                  {result.erros.length}
                </p>
                <p className="text-[11px] text-slate-500">Erros</p>
              </div>
            </div>
          </div>
        )}

        <div className="pt-2 flex justify-end gap-2">
          <button
            type="button"
            onClick={handleClose}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            {result ? 'Fechar' : 'Cancelar'}
          </button>
          {!result && (
            <button
              type="button"
              onClick={confirmarImportacao}
              disabled={importing || validRows.length === 0}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-indigo-600 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 active:scale-[0.97] transition-all"
            >
              {importing ? 'Importando...' : `Importar ${validRows.length} Produto(s)`}
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
}
