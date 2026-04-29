import { useNavigate } from 'react-router-dom';
import { useAuth, signOut } from '../../hooks/useAuth';
import toast from 'react-hot-toast';

export function Topbar() {
  const { profile } = useAuth();
  const navigate = useNavigate();

  async function handleSignOut() {
    await signOut();
    toast.success('Signed out');
    navigate('/login');
  }

  return (
    <header className="h-14 flex items-center justify-between px-6 border-b border-surface-3 bg-surface-1 flex-shrink-0">
      <div />

      <div className="flex items-center gap-3">
        {/* Avatar + name */}
        <button
          onClick={handleSignOut}
          className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg hover:bg-surface-2 transition-colors group"
          title="Sign out"
        >
          <div className="w-7 h-7 rounded-full bg-brand-700 flex items-center justify-center text-xs font-semibold text-white flex-shrink-0">
            {profile?.full_name?.charAt(0).toUpperCase() ?? '?'}
          </div>
          <span className="text-sm text-zinc-300 group-hover:text-white transition-colors max-w-[120px] truncate">
            {profile?.full_name ?? 'Account'}
          </span>
          <svg className="w-3.5 h-3.5 text-zinc-500 group-hover:text-zinc-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
          </svg>
        </button>
      </div>
    </header>
  );
}
