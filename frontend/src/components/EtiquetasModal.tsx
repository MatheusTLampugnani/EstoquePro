import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { jsPDF } from 'jspdf';
import { Printer, QrCode, Minus, Plus } from 'lucide-react';
import { Modal } from './Modal';
import { Produto } from '../types';
import { useToast } from '../contexts/ToastContext';
import { hapticSuccess, hapticTap } from '../utils/haptics';

interface EtiquetasModalProps {
  isOpen: boolean;
  onClose: () => void;
  produtos: Produto[];
}

type FormatoEtiqueta = 'a4' | 'termica';

function truncateText(text: string, maxLen: number): string {
  if (text.length <= maxLen) return text;
  return `${text.slice(0, maxLen - 1)}…`;
}

export function EtiquetasModal({ isOpen, onClose, produtos }: EtiquetasModalProps) {
  const { showToast } = useToast();
  const [formato, setFormato] = useState<FormatoEtiqueta>('a4');
  const [copias, setCopias] = useState<Record<string, number>>({});
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const initial: Record<string, number> = {};
    produtos.forEach((p) => {
      initial[p.id] = 1;
    });
    setCopias(initial);

    if (produtos[0]) {
      const code = produtos[0].codigoBarras || produtos[0].id;
      QRCode.toDataURL(code, { width: 160, margin: 1 })
        .then(setPreviewUrl)
        .catch(() => setPreviewUrl(''));
    }
  }, [isOpen, produtos]);

  const totalEtiquetas = produtos.reduce((acc, p) => acc + (copias[p.id] || 0), 0);

  const ajustarCopias = (id: string, delta: number) => {
    hapticTap();
    setCopias((prev) => ({
      ...prev,
      [id]: Math.max(0, Math.min(200, (prev[id] ?? 1) + delta)),
    }));
  };

  const gerarPdf = async () => {
    if (totalEtiquetas === 0) {
      showToast('Selecione ao menos 1 etiqueta para gerar.', 'error');
      return;
    }

    setGenerating(true);
    try {
      const queue: Array<{ produto: Produto; qrDataUrl: string }> = [];
      for (const p of produtos) {
        const qty = copias[p.id] || 0;
        if (qty <= 0) continue;
        const payload = p.codigoBarras || p.id;
        const qrDataUrl = await QRCode.toDataURL(payload, { width: 220, margin: 1 });
        for (let i = 0; i < qty; i++) {
          queue.push({ produto: p, qrDataUrl });
        }
      }

      if (formato === 'a4') {
        const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
        const cols = 3;
        const rows = 8;
        const marginX = 8;
        const marginY = 10;
        const gapX = 3;
        const gapY = 2.5;
        const labelW = (210 - marginX * 2 - gapX * (cols - 1)) / cols; // ~62.6mm
        const labelH = (297 - marginY * 2 - gapY * (rows - 1)) / rows; // ~32.4mm
        const perPage = cols * rows;

        queue.forEach((item, idx) => {
          if (idx > 0 && idx % perPage === 0) {
            doc.addPage();
          }
          const posInPage = idx % perPage;
          const col = posInPage % cols;
          const row = Math.floor(posInPage / cols);
          const x = marginX + col * (labelW + gapX);
          const y = marginY + row * (labelH + gapY);

          // Borda pontilhada sutil para corte
          doc.setDrawColor(210, 214, 220);
          doc.setLineWidth(0.2);
          doc.roundedRect(x, y, labelW, labelH, 1.5, 1.5);

          // QR Code à esquerda
          const qrSize = 22;
          doc.addImage(item.qrDataUrl, 'PNG', x + 2.5, y + (labelH - qrSize) / 2, qrSize, qrSize);

          // Textos à direita
          const textX = x + 26.5;
          doc.setTextColor(15, 23, 42);
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(8.5);
          const nomeLines = doc.splitTextToSize(truncateText(item.produto.nome, 36), labelW - 28.5);
          doc.text(nomeLines.slice(0, 2), textX, y + 9);

          doc.setFont('courier', 'normal');
          doc.setFontSize(7.2);
          doc.setTextColor(71, 85, 105);
          const sku = item.produto.codigoBarras || item.produto.id.slice(0, 8);
          doc.text(`SKU: ${truncateText(sku, 16)}`, textX, y + 21);

          doc.setFont('helvetica', 'bold');
          doc.setFontSize(7.5);
          doc.setTextColor(30, 58, 138);
          doc.text(`UN: ${item.produto.unidadeMedida}`, textX, y + 26.5);
        });

        doc.save(`etiquetas-a4-estoquepro.pdf`);
      } else {
        // Etiqueta térmica 50x30mm
        const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: [50, 30] });

        queue.forEach((item, idx) => {
          if (idx > 0) {
            doc.addPage([50, 30], 'landscape');
          }
          const qrSize = 20;
          doc.addImage(item.qrDataUrl, 'PNG', 2, 5, qrSize, qrSize);

          doc.setTextColor(15, 23, 42);
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(7.5);
          const nomeLines = doc.splitTextToSize(truncateText(item.produto.nome, 32), 25);
          doc.text(nomeLines.slice(0, 2), 23.5, 8.5);

          doc.setFont('courier', 'normal');
          doc.setFontSize(6.5);
          doc.setTextColor(71, 85, 105);
          const sku = item.produto.codigoBarras || item.produto.id.slice(0, 8);
          doc.text(truncateText(sku, 15), 23.5, 19.5);

          doc.setFont('helvetica', 'bold');
          doc.setFontSize(7);
          doc.setTextColor(15, 23, 42);
          doc.text(`UN: ${item.produto.unidadeMedida}`, 23.5, 24.5);
        });

        doc.save(`etiquetas-termica-estoquepro.pdf`);
      }

      hapticSuccess();
      showToast(`PDF com ${totalEtiquetas} etiqueta(s) gerado com sucesso!`, 'success');
      onClose();
    } catch (err) {
      console.error(err);
      showToast('Erro ao gerar o PDF de etiquetas.', 'error');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Gerar Etiquetas com QR Code">
      <div className="space-y-5">
        {/* Formato da etiqueta */}
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
            Formato de Impressão
          </label>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                hapticTap();
                setFormato('a4');
              }}
              className={`min-h-[54px] p-3 rounded-xl border text-left active:scale-[0.98] transition-all ${
                formato === 'a4'
                  ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-500 text-indigo-800 dark:text-indigo-200'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <p className="text-sm font-semibold">Grade A4 (3x8)</p>
              <p className="text-[11px] opacity-75">24 etiquetas por folha</p>
            </button>

            <button
              type="button"
              onClick={() => {
                hapticTap();
                setFormato('termica');
              }}
              className={`min-h-[54px] p-3 rounded-xl border text-left active:scale-[0.98] transition-all ${
                formato === 'termica'
                  ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-500 text-indigo-800 dark:text-indigo-200'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <p className="text-sm font-semibold">Etiqueta Térmica</p>
              <p className="text-[11px] opacity-75">Compacta 50×30 mm</p>
            </button>
          </div>
        </div>

        {/* Preview da primeira etiqueta */}
        {produtos[0] && (
          <div className="rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2.5">
              Pré-visualização da Etiqueta
            </p>
            <div className="bg-white text-slate-900 rounded-xl border border-dashed border-slate-300 p-3 flex items-center gap-3 max-w-[270px] mx-auto shadow-sm">
              {previewUrl ? (
                <img src={previewUrl} alt="QR Code Preview" className="w-16 h-16 shrink-0" />
              ) : (
                <div className="w-16 h-16 bg-slate-100 rounded-lg flex items-center justify-center shrink-0">
                  <QrCode className="w-8 h-8 text-slate-400" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold leading-tight line-clamp-2">
                  {produtos[0].nome}
                </p>
                <p className="text-[10px] font-mono text-slate-500 mt-1 truncate">
                  SKU: {produtos[0].codigoBarras || produtos[0].id.slice(0, 8)}
                </p>
                <p className="text-[10px] font-bold text-indigo-700 mt-0.5">
                  UN: {produtos[0].unidadeMedida}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Quantidade de cópias por produto */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Cópias por produto
            </label>
            <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 tabular-nums">
              Total: {totalEtiquetas} etiqueta(s)
            </span>
          </div>

          <ul className="divide-y divide-slate-100 dark:divide-slate-800 max-h-48 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800">
            {produtos.map((p) => (
              <li key={p.id} className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                    {p.nome}
                  </p>
                  <p className="text-[11px] font-mono text-slate-400 truncate">
                    {p.codigoBarras || `ID: ${p.id.slice(0, 8)}`}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => ajustarCopias(p.id, -1)}
                    className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95"
                    aria-label="Menos cópias"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-8 text-center text-sm font-semibold tabular-nums">
                    {copias[p.id] ?? 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => ajustarCopias(p.id, 1)}
                    className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95"
                    aria-label="Mais cópias"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="pt-2 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[46px] px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={gerarPdf}
            disabled={generating || totalEtiquetas === 0}
            className="min-h-[46px] flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-5 py-2 rounded-xl bg-indigo-600 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 active:scale-[0.97] transition-all"
          >
            <Printer className="w-4 h-4" />
            {generating ? 'Gerando PDF...' : 'Baixar / Imprimir PDF'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
