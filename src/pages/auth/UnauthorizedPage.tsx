import { ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { roleHomePath, useAuth, usePageMeta } from '../../lib/auth.tsx';

export function UnauthorizedPage() {
  usePageMeta('Access Restricted | Cornerstone School');
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-[#0B1F3A] flex items-center justify-center px-6 py-12">
      <div className="max-w-md w-full bg-white border-t-4 border-[#C59B27] rounded-md p-8 text-center shadow-xl space-y-5">
        <div className="w-12 h-12 rounded-full bg-[#FEF2F2] text-[#991B1B] flex items-center justify-center mx-auto">
          <ShieldAlert className="w-6 h-6" aria-hidden="true" />
        </div>
        <div className="space-y-2">
          <p className="text-xs font-mono text-[#991B1B]">HTTP 403 · Restricted Route</p>
          <h1 className="font-serif text-3xl font-medium text-[#0B1F3A]">
            Workspace Access Denied
          </h1>
          <p className="text-sm text-[#475569] leading-relaxed">
            {user
              ? `Your account (${user.role.replace('_', ' ')}) does not hold permission to view this portal section.`
              : 'You must sign in with an authorized Cornerstone School role to access this route.'}
          </p>
        </div>

        <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
          {user ? (
            <Link
              to={roleHomePath(user.role)}
              className="px-5 py-2.5 text-sm font-semibold rounded bg-[#0B1F3A] text-white hover:bg-[#132E54]"
            >
              Go to My Workspace
            </Link>
          ) : (
            <Link
              to="/login"
              className="px-5 py-2.5 text-sm font-semibold rounded bg-[#0B1F3A] text-white hover:bg-[#132E54]"
            >
              Portal Login
            </Link>
          )}
          <Link
            to="/"
            className="px-5 py-2.5 text-sm font-semibold rounded border border-[#CBD5E1] text-[#0B1F3A] hover:bg-[#F6F8FB]"
          >
            Public Website
          </Link>
        </div>
      </div>
    </div>
  );
}
