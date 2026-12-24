import { ArrowLeft } from 'lucide-react';
import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { CornerstoneCrest } from '../../components/CornerstoneCrest.tsx';
import { roleHomePath, useAuth, usePageMeta } from '../../lib/auth.tsx';
import { loginSchema } from '../../shared/types.ts';

const DEMO_ACCOUNTS = [
  { label: 'Super Admin', name: 'Dr. Eleanor Vance', email: 'admin@cornerstoneschool.edu', pw: 'Admin@Cornerstone2026' },
  { label: 'Sub-Admin', name: 'Marcus Holloway', email: 'registrar@cornerstoneschool.edu', pw: 'Registrar@2026' },
  { label: 'Teacher', name: 'Dr. Hannah Brooks', email: 'dr.hannah.brooks@cornerstoneschool.edu', pw: 'Teacher@2026' },
  { label: 'Student (Sibling)', name: 'Amina Farooq', email: 'amina.farooq@student.cornerstoneschool.edu', pw: 'Student@2026' },
];

export function LoginPage() {
  usePageMeta('My Cornerstone Portal Login | Cornerstone School', 'Sign in to the Cornerstone School Administrative, Faculty, or Student portal.');

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath = (location.state as { from?: string } | null)?.from;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Enter a valid email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await login(parsed.data.email, parsed.data.password);
      navigate(fromPath || roleHomePath(user.role), { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async (accEmail: string, accPw: string) => {
    setEmail(accEmail);
    setPassword(accPw);
    setError(null);
    setSubmitting(true);
    try {
      const user = await login(accEmail, accPw);
      navigate(roleHomePath(user.role), { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B1F3A] flex flex-col justify-between px-6 py-8">
      <div className="max-w-7xl w-full mx-auto flex items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-2.5 font-serif text-xl font-semibold tracking-tight text-white hover:text-[#D8B041]"
        >
          <CornerstoneCrest className="w-7 h-8" />
          <span>Cornerstone School</span>
        </Link>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Back to Website</span>
        </Link>
      </div>

      <main className="max-w-md w-full mx-auto my-8 space-y-5">
        <div className="bg-white border-t-4 border-[#C59B27] rounded-md p-8 shadow-xl space-y-6">
          <div className="space-y-2">
            <p className="text-xs font-mono text-[#8A6710] uppercase tracking-wider">
              My Cornerstone Portal
            </p>
            <h1 className="font-serif text-3xl font-medium text-[#0B1F3A]">Portal Sign In</h1>
            <p className="text-sm text-[#475569]">
              Access your Cornerstone School administrative, faculty, or scholar workspace.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="p-3.5 rounded bg-[#FEF2F2] border border-[#DC2626]/30 text-xs text-[#991B1B]"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <label htmlFor="login-email" className="block text-xs font-medium text-[#0B1F3A]">
                School Email Address
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@cornerstoneschool.edu"
                className="w-full px-3.5 py-2.5 text-sm rounded border border-[#CBD5E1] bg-[#F8FAFC] text-[#0F172A]"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="login-pw" className="block text-xs font-medium text-[#0B1F3A]">
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-medium text-[#0B1F3A] hover:text-[#8A6710] hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <input
                id="login-pw"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full px-3.5 py-2.5 text-sm rounded border border-[#CBD5E1] bg-[#F8FAFC] text-[#0F172A]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 text-sm font-semibold rounded bg-[#0B1F3A] text-white hover:bg-[#132E54] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {submitting ? 'Verifying Credentials...' : 'Sign In to Workspace'}
            </button>
          </form>
        </div>

        {/* Seeded Demo Quick-Fill & Instant Sign In Helper */}
        <div className="bg-[#132E54] border border-white/15 rounded-md p-5 space-y-3 text-white">
          <p className="text-xs font-mono text-[#D8B041]">Seeded Demo Accounts (Click to Sign In Instantly)</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                disabled={submitting}
                onClick={() => handleDemoLogin(acc.email, acc.pw)}
                className="text-left p-2.5 rounded border border-white/15 bg-[#0B1F3A]/60 hover:border-[#C59B27] disabled:opacity-50 transition-colors cursor-pointer"
              >
                <span className="block text-xs font-semibold text-white">{acc.label}</span>
                <span className="block text-[11px] text-slate-300 truncate">{acc.name}</span>
              </button>
            ))}
          </div>
        </div>
      </main>

      <footer className="text-center text-xs text-slate-400">
        Protected by HTTP-only signed session cookies &amp; role-based access control.
      </footer>
    </div>
  );
}
