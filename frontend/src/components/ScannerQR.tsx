import { useEffect, useId, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { motion } from 'framer-motion';
import { Camera, AlertCircle, X } from 'lucide-react';
import { hapticSuccess, hapticTap } from '../utils/haptics';

interface ScannerQRProps {
  onScan: (decodedText: string) => void;
  onClose: () => void;
  title?: string;
}

export function ScannerQR({
  onScan,
  onClose,
  title = 'Escanear Código de Barras / QR',
}: ScannerQRProps) {
  const regionId = useId().replace(/:/g, '');
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const handledRef = useRef(false);
  const onScanRef = useRef(onScan);
  onScanRef.current = onScan;

  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(true);

  useEffect(() => {
    let active = true;
    const html5QrCode = new Html5Qrcode(regionId);
    scannerRef.current = html5QrCode;

    async function startScanner() {
      try {
        await html5QrCode.start(
          { facingMode: 'environment' },
          {
            fps: 10,
            qrbox: { width: 250, height: 150 },
            aspectRatio: 1.333,
          },
          (decodedText) => {
            if (!active || handledRef.current) return;
            handledRef.current = true;
            hapticSuccess();
            html5QrCode
              .stop()
              .catch(() => undefined)
              .finally(() => {
                try {
                  html5QrCode.clear();
                } catch {
                  // Ignora se já limpo
                }
                onScanRef.current(decodedText);
              });
          },
          () => {
            // Ignora frames sem leitura válida
          }
        );

        if (!active) {
          html5QrCode.stop().catch(() => undefined);
          return;
        }

        setStarting(false);
      } catch (err) {
        if (!active) return;
        setStarting(false);
        const msg =
          err instanceof Error
            ? err.message
            : 'Não foi possível acessar a câmera.';
        setError(
          `Erro ao iniciar a câmera. Verifique as permissões do navegador ou use HTTPS. (${msg})`
        );
      }
    }

    startScanner();

    return () => {
      active = false;
      const instance = scannerRef.current;
      if (instance?.isScanning) {
        instance
          .stop()
          .then(() => {
            try {
              instance.clear();
            } catch {
              // Ignora se já limpo
            }
          })
          .catch(() => undefined);
      }
    };
  }, [regionId]);

  const handleClose = () => {
    hapticTap();
    onClose();
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/80 backdrop-blur-sm p-0 sm:p-4"
    >
      <motion.div
        initial={{ y: 40, opacity: 0, scale: 0.97 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={{ y: 40, opacity: 0, scale: 0.97 }}
        transition={{ type: 'spring', damping: 26, stiffness: 300 }}
        className="w-full max-w-md bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-800 pb-safe sm:pb-0"
      >
        <div className="flex items-center justify-between px-4 py-3.5 bg-slate-900 text-white border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Camera className="w-5 h-5 text-indigo-400" />
            <h3 className="font-semibold text-sm sm:text-base">{title}</h3>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 active:scale-95 transition-all"
            aria-label="Fechar scanner"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4">
          {error ? (
            <div className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 p-4 text-sm text-red-700 dark:text-red-300 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <div>
                <p className="font-medium">Câmera indisponível</p>
                <p className="mt-1 text-xs text-red-600 dark:text-red-400">{error}</p>
              </div>
            </div>
          ) : (
            <div className="relative rounded-2xl overflow-hidden bg-slate-950 min-h-[260px] flex items-center justify-center border border-slate-800">
              <div id={regionId} className="w-full" />

              {/* Linha de leitura animada (laser scan line) */}
              {!starting && (
                <div className="pointer-events-none absolute inset-x-8 inset-y-10 border-2 border-indigo-400/50 rounded-xl overflow-hidden">
                  <motion.div
                    initial={{ y: '0%' }}
                    animate={{ y: ['0%', '92%', '0%'] }}
                    transition={{
                      duration: 2.2,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }}
                    className="h-0.5 w-full bg-gradient-to-r from-transparent via-indigo-400 to-transparent shadow-[0_0_12px_2px_rgba(96,165,250,0.85)]"
                  />
                </div>
              )}

              {starting && (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-white gap-2 bg-slate-950/75">
                  <div className="h-7 w-7 animate-spin rounded-full border-2 border-indigo-400 border-t-transparent" />
                  <span className="text-xs text-slate-300">Iniciando câmera...</span>
                </div>
              )}
            </div>
          )}

          <p className="mt-3 text-center text-xs text-slate-500 dark:text-slate-400">
            Aponte a câmera para o código de barras (EAN/SKU) ou QR Code do produto.
          </p>

          <button
            type="button"
            onClick={handleClose}
            className="mt-4 w-full min-h-[46px] py-2.5 px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-medium text-sm hover:bg-slate-50 dark:hover:bg-slate-800 active:scale-[0.97] transition-all"
          >
            Cancelar
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
