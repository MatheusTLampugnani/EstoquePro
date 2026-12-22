/**
 * Utilitário seguro de feedback háptico (vibração) para dispositivos móveis.
 * Ignora silenciosamente em navegadores sem suporte (ex.: Safari iOS ou desktop).
 */
function vibrate(pattern: number | number[]): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignora falhas de permissão ou suporte
  }
}

/** Toque leve (20ms) para ações comuns e alternância de abas/tipos */
export function hapticTap(): void {
  vibrate(20);
}

/** Padrão de sucesso ao ler QR Code / código de barras ou confirmar operação */
export function hapticSuccess(): void {
  vibrate([30, 50, 30]);
}

/** Padrão de alerta para erros de validação ou saldo insuficiente */
export function hapticError(): void {
  vibrate([80, 40, 80]);
}
