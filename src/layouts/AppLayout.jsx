import { Link, Outlet, useNavigate } from 'react-router-dom';
import { Layers, LogOut, Plus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4">
          <Link to="/" className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="h-9 w-9 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
              <Layers className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <span className="text-base sm:text-lg font-bold tracking-tight text-slate-900 block leading-none truncate">
                ClientDeck
              </span>
              <span className="hidden md:block text-[11px] text-slate-500 mt-0.5">
                Workspace · Client Management
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <Link
              to="/clients/new"
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 sm:px-4 min-h-[40px] text-xs sm:text-sm font-semibold text-white hover:bg-slate-800 active:scale-[0.98] transition-all whitespace-nowrap"
            >
              <Plus className="h-4 w-4 shrink-0" />
              <span>Create Client</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              title={`Sign out (${user?.email})`}
              aria-label="Logout"
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 sm:px-3 min-h-[40px] text-xs sm:text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 active:scale-[0.98] transition-all"
            >
              <LogOut className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8">
        <Outlet />
      </main>
    </div>
  );
}
