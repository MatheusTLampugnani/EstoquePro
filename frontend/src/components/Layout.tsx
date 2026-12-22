import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  LayoutDashboard,
  Package,
  ArrowLeftRight,
  History,
  LogOut,
  QrCode,
  UserCog,
  ClipboardCheck,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { ThemeToggle } from './ThemeToggle';
import { BottomNav } from './BottomNav';
import { hapticTap } from '../utils/haptics';

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/produtos', label: 'Produtos', icon: Package },
  { to: '/movimentacoes', label: 'Movimentar', icon: ArrowLeftRight },
  { to: '/inventario', label: 'Inventário', icon: ClipboardCheck },
  { to: '/historico', label: 'Histórico', icon: History },
];

export function Layout() {
  const { usuario, empresa, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    hapticTap();
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col md:flex-row transition-colors duration-200">
      {/* Sidebar Desktop */}
      <aside className="hidden md:flex md:w-64 lg:w-72 md:flex-col md:fixed md:inset-y-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 transition-colors duration-200">
        <div className="flex items-center gap-3 px-5 h-16 border-b border-slate-200 dark:border-slate-800">
          <img
            src="/icon.png"
            alt="EstoquePro"
            className="w-9 h-9 rounded-xl object-cover shadow-sm shrink-0"
          />
          <div className="min-w-0">
            <p className="font-bold text-sm tracking-tight text-slate-900 dark:text-white truncate">
              Estoque<span className="text-emerald-500 dark:text-emerald-400">Pro</span>
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {empresa?.nome || 'Minha Empresa'}
            </p>
          </div>
        </div>

        {/* Atalho rápido na Sidebar */}
        <div className="px-3 pt-4 pb-2">
          <button
            type="button"
            onClick={() => navigate('/movimentacoes')}
            className="w-full min-h-[44px] flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm active:scale-[0.97] transition-all"
          >
            <QrCode className="w-4 h-4" />
            Movimentação Rápida
          </button>
        </div>

        <nav className="flex-1 px-3 py-2 space-y-1">
          <p className="px-3 pt-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Navegação
          </p>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 min-h-[44px] rounded-xl text-sm font-medium active:scale-[0.98] transition-all ${
                    isActive
                      ? 'bg-indigo-50 dark:bg-slate-800 text-indigo-700 dark:text-white border border-indigo-100 dark:border-slate-700 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={`w-5 h-5 shrink-0 ${
                        isActive
                          ? 'text-indigo-600 dark:text-indigo-400'
                          : 'text-slate-400 dark:text-slate-500'
                      }`}
                    />
                    <span className="flex-1">{item.label}</span>
                    {isActive && (
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 dark:bg-indigo-400" />
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full min-h-[44px] flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 active:scale-[0.97] transition-all"
          >
            <LogOut className="w-4 h-4" />
            Sair da conta
          </button>
        </div>
      </aside>

      {/* Topbar Mobile */}
      <header className="md:hidden sticky top-0 z-30 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white px-4 h-14 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/icon.png"
            alt="EstoquePro"
            className="w-8 h-8 rounded-lg object-cover shrink-0"
          />
          <div className="min-w-0">
            <p className="text-sm font-bold leading-tight truncate">
              {empresa?.nome || 'EstoquePro'}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {usuario?.nome} · {usuario?.role}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <ThemeToggle compact />
          <NavLink
            to="/perfil"
            onClick={hapticTap}
            className={({ isActive }) =>
              `min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl active:scale-95 transition-all ${
                isActive
                  ? 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60'
                  : 'text-slate-500 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`
            }
            aria-label="Meu Perfil"
          >
            <UserCog className="w-5 h-5" />
          </NavLink>
          <button
            type="button"
            onClick={handleLogout}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-slate-500 dark:text-slate-300 hover:text-red-600 dark:hover:text-red-400 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-all"
            aria-label="Sair"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Área Principal com Topbar Desktop */}
      <div className="flex-1 md:pl-64 lg:pl-72 flex flex-col min-w-0">
        <header className="hidden md:flex sticky top-0 z-20 h-16 px-6 lg:px-8 bg-white/80 dark:bg-slate-950/80 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80 items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              {empresa?.nome}
            </span>
            {empresa?.cnpj && <span>· CNPJ {empresa.cnpj}</span>}
          </div>

          <div className="flex items-center gap-3">
            <ThemeToggle />
            <NavLink
              to="/perfil"
              className={({ isActive }) =>
                `inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-semibold active:scale-[0.97] transition-all ${
                  isActive
                    ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`
              }
            >
              <UserCog className="w-4 h-4" />
              Meu Perfil
            </NavLink>
          </div>
        </header>

        <main className="flex-1 pb-24 md:pb-10">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="max-w-6xl mx-auto p-4 sm:p-6 lg:p-8"
          >
            <Outlet />
          </motion.div>
        </main>
      </div>

      {/* BottomNav exclusivo Mobile */}
      <BottomNav />
    </div>
  );
}
