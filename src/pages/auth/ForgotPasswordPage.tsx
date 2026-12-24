import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CornerstoneCrest } from '../../components/CornerstoneCrest.tsx';
import { useAuth, usePageMeta } from '../../lib/auth.tsx';
import { forgotPasswordSchema } from '../../shared/types.ts';

export function ForgotPasswordPage() {
  usePageMeta('Account Recovery | Cornerstone School', 'Request a password reset link for your Cornerstone School account.');

  const { apiFetch } = useAuth();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentMessage, setSentMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Enter a valid email address.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email: parsed.data.email }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Could not process recovery request.');
      }
      setSentMessage(
        data.message ||
          'If an active account matches that email, recovery instructions will be sent.',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send recovery email.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B1F3A] flex flex-col justify-between px-6 py-8">
      <div className="max-w-7xl w-full mx-auto flex items-center justify-between">
        <Link to="/" className="inline-flex items-center gap-2.5 font-serif text-xl font-semibold text-white">
          <CornerstoneCrest className="w-7 h-8" />
          <span>Cornerstone School</span>
        </Link>
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Back to Login</span>
        </Link>
      </div>

      <main className="max-w-md w-full mx-auto my-12">
        <div className="bg-white border-t-4 border-[#C59B27] rounded-md p-8 shadow-xl space-y-6">
          <div className="space-y-2">
            <p className="text-xs font-mono text-[#8A6710] uppercase tracking-wider">
              IT Help Desk &amp; Recovery
            </p>
            <h1 className="font-serif text-3xl font-medium text-[#0B1F3A]">Password Recovery</h1>
            <p className="text-sm text-[#475569]">
              Enter your institutional email address to initiate a secure reset via SMTP / Stalwart
              campus mail.
            </p>
          </div>

          {sentMessage ? (
            <div
              role="status"
              className="p-4 rounded bg-[#EEF6F2] border border-[#166534]/25 text-sm text-[#14532D] flex items-start gap-3"
            >
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-2">
                <p>{sentMessage}</p>
                <p className="text-xs text-[#475569]">
                  Need immediate assistance? Contact the Registrar Office at{' '}
                  <span className="font-mono">+1 (555) 210-4000</span>.
                </p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {error && (
                <div
                  role="alert"
                  className="p-3.5 rounded bg-[#FEF2F2] border border-[#DC2626]/30 text-xs text-[#991B1B]"
                >
                  {error}
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="forgot-email" className="block text-xs font-medium text-[#0B1F3A]">
                  School Email Address
                </label>
                <input
                  id="forgot-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@cornerstoneschool.edu"
                  className="w-full px-3.5 py-2.5 text-sm rounded border border-[#CBD5E1] bg-[#F8FAFC] text-[#0F172A]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 text-sm font-semibold rounded bg-[#0B1F3A] text-white hover:bg-[#132E54] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {submitting ? 'Sending Instructions...' : 'Request Reset Link'}
              </button>
            </form>
          )}
        </div>
      </main>

      <footer className="text-center text-xs text-slate-400">
        Cornerstone School Identity &amp; Access Desk
      </footer>
    </div>
  );
}
