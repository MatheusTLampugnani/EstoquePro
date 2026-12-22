import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Package, QrCode, ClipboardCheck, History } from 'lucide-react';
import { hapticTap } from '../utils/haptics';

export function BottomNav() {
  const itemClass = ({ isActive }: { isActive: boolean }) =>
    `flex flex-col items-center justify-center gap-0.5 min-w-[54px] min-h-[48px] px-1.5 py-1 rounded-xl text-[10px] font-medium active:scale-[0.97] transition-all ${
      isActive
        ? 'text-indigo-600 dark:text-indigo-400'
        : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
    }`;

  return (
    <nav
      aria-label="Navegação inferior mobile"
      className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-t border-slate-200/80 dark:border-slate-800/80 px-2 pt-1.5 pb-safe flex items-end justify-around shadow-[0_-6px_24px_rgba(15,23,42,0.08)]"
    >
      <NavLink to="/" end onClick={hapticTap} className={itemClass}>
        {({ isActive }) => (
          <>
            <LayoutDashboard className={`w-5 h-5 ${isActive ? 'stroke-[2.4]' : ''}`} />
            <span>Início</span>
          </>
        )}
      </NavLink>

      <NavLink to="/produtos" onClick={hapticTap} className={itemClass}>
        {({ isActive }) => (
          <>
            <Package className={`w-5 h-5 ${isActive ? 'stroke-[2.4]' : ''}`} />
            <span>Produtos</span>
          </>
        )}
      </NavLink>

      {/* FAB Central Elevado: Bipar / Movimentar */}
      <NavLink
        to="/movimentacoes"
        onClick={hapticTap}
        className="flex flex-col items-center -mt-5 active:scale-[0.95] transition-transform"
      >
        {({ isActive }) => (
          <>
            <div
              className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg transition-colors ${
                isActive
                  ? 'bg-indigo-700 text-white shadow-indigo-600/40 ring-4 ring-indigo-100 dark:ring-indigo-950'
                  : 'bg-gradient-to-br from-indigo-500 to-indigo-700 text-white shadow-indigo-600/30 ring-4 ring-white dark:ring-slate-900'
              }`}
            >
              <QrCode className="w-6 h-6" />
            </div>
            <span
              className={`mt-1 text-[10px] font-semibold ${
                isActive
                  ? 'text-indigo-600 dark:text-indigo-400'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Movimentar
            </span>
          </>
        )}
      </NavLink>

      <NavLink to="/inventario" onClick={hapticTap} className={itemClass}>
        {({ isActive }) => (
          <>
            <ClipboardCheck className={`w-5 h-5 ${isActive ? 'stroke-[2.4]' : ''}`} />
            <span>Inventário</span>
          </>
        )}
      </NavLink>

      <NavLink to="/historico" onClick={hapticTap} className={itemClass}>
        {({ isActive }) => (
          <>
            <History className={`w-5 h-5 ${isActive ? 'stroke-[2.4]' : ''}`} />
            <span>Histórico</span>
          </>
        )}
      </NavLink>
    </nav>
  );
}
