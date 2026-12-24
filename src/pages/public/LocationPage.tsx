import { CheckCircle2, Clock, Mail, MapPin, MessageSquare, Phone } from 'lucide-react';
import React, { useState } from 'react';
import { PageBanner } from '../../components/PageBanner.tsx';
import { PublicLayout } from '../../components/PublicLayout.tsx';
import { useAuth, usePageMeta } from '../../lib/auth.tsx';
import { CAMPUS_MEDIA } from '../../lib/media.ts';
import { contactInquirySchema } from '../../shared/types.ts';

const DEPARTMENTS = [
  'General Office',
  'Admissions Office',
  'Academics & Curriculum',
  'Finance & Scholarships',
  'Transport & Campus Safety',
] as const;

export function LocationPage() {
  usePageMeta(
    'Location & Contact | Cornerstone School',
    'Visit Cornerstone School at 420 Heritage Quadrangle, view office hours, call or WhatsApp our desk, or submit an inquiry directly.',
  );

  const { apiFetch } = useAuth();
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    department: 'Admissions Office' as (typeof DEPARTMENTS)[number],
    subject: '',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<{ id: string; message: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const check = contactInquirySchema.safeParse(form);
    if (!check.success) {
      setError(check.error.issues[0]?.message || 'Please check the form fields.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch('/api/contact', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      const data = (await res.json()) as {
        inquiry?: { id: string };
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.inquiry) {
        throw new Error(data.error || 'Could not submit inquiry.');
      }
      setConfirmation({
        id: data.inquiry.id,
        message: data.message || 'Your message has been received.',
      });
      setForm({
        fullName: '',
        email: '',
        phone: '',
        department: 'Admissions Office',
        subject: '',
        message: '',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send inquiry right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <PageBanner
        eyebrow="Location & Campus Contact"
        title="Visit the Oakridge Campus or message our administrative office."
        description="Every inquiry submitted below is stored directly in our campus registry and routed to the relevant department desk."
        backgroundImage={CAMPUS_MEDIA.heroCourtyard}
      />

      <section className="max-w-7xl mx-auto px-6 py-16 grid grid-cols-1 lg:grid-cols-12 gap-12">
        {/* Left: Campus Directory, Hours, Quick Links & Embedded Map */}
        <div className="lg:col-span-5 space-y-8">
          <div className="bg-white border border-[#DCE3EC] border-t-4 border-t-[#0B1F3A] rounded-md p-7 space-y-6">
            <h2 className="font-serif text-2xl font-medium text-[#0B1F3A]">Campus Directory</h2>

            <div className="space-y-4 text-sm text-[#475569]">
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#8A6710] mt-1 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[#0B1F3A]">Main Oakridge Campus</p>
                  <p>420 Heritage Quadrangle, Oakridge Academic District, CA 94301</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="w-4 h-4 text-[#8A6710] mt-1 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[#0B1F3A]">Office &amp; Visiting Hours</p>
                  <p className="font-mono text-xs mt-1 tabular-nums">
                    Mon – Fri: 07:45 – 16:00
                    <br />
                    Saturday (Admissions Desk): 09:00 – 13:00
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-[#8A6710] mt-1 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[#0B1F3A]">Electronic Mail</p>
                  <p>office@cornerstoneschool.edu · admissions@cornerstoneschool.edu</p>
                </div>
              </div>
            </div>

            <div className="pt-5 border-t border-[#EEF2F7] flex flex-wrap gap-3">
              <a
                href="tel:+15552104000"
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded bg-[#0B1F3A] text-white hover:bg-[#132E54]"
              >
                <Phone className="w-3.5 h-3.5 text-[#D8B041]" aria-hidden="true" />
                <span>Call +1 (555) 210-4000</span>
              </a>
              <a
                href="https://wa.me/15552104000?text=Hello%20Cornerstone%20School%20Admissions"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded border border-[#DCE3EC] bg-[#F6F8FB] text-[#0B1F3A] hover:border-[#0B1F3A]"
              >
                <MessageSquare className="w-3.5 h-3.5 text-[#8A6710]" aria-hidden="true" />
                <span>WhatsApp Admissions</span>
              </a>
            </div>
          </div>

          {/* Campus Map Embed */}
          <div className="bg-white border border-[#DCE3EC] rounded-md overflow-hidden">
            <div className="aspect-[16/10] bg-[#EEF2F7] relative">
              <iframe
                title="Cornerstone School Campus Location Map"
                src="https://www.openstreetmap.org/export/embed.html?bbox=-122.178%2C37.422%2C-122.156%2C37.438&layer=mapnik&marker=37.430%2C-122.167"
                className="w-full h-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
            <div className="px-5 py-3.5 text-xs text-[#475569] flex items-center justify-between">
              <span>Visitor parking via East Gate (Colonnade Entrance).</span>
              <span className="font-mono text-[#0B1F3A] tabular-nums">37.430°N, 122.167°W</span>
            </div>
          </div>
        </div>

        {/* Right: Contact Inquiry Form */}
        <div className="lg:col-span-7">
          <div className="bg-white border border-[#DCE3EC] border-t-4 border-t-[#C59B27] rounded-md p-7 sm:p-10">
            <div className="space-y-2 mb-8">
              <p className="text-xs font-mono text-[#8A6710] uppercase tracking-wider">
                Direct Inquiry Desk
              </p>
              <h2 className="font-serif text-3xl font-medium text-[#0B1F3A]">
                Send a Message to Cornerstone School
              </h2>
            </div>

            {confirmation && (
              <div
                role="status"
                className="mb-6 p-5 rounded-md bg-[#EEF6F2] border border-[#166534]/25 text-[#14532D] flex items-start gap-3"
              >
                <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="text-sm space-y-1">
                  <p className="font-semibold">{confirmation.message}</p>
                  <p className="font-mono text-xs">Inquiry Ticket: {confirmation.id}</p>
                </div>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="mb-6 p-4 rounded-md bg-[#FEF2F2] border border-[#DC2626]/30 text-sm text-[#991B1B]"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5" noValidate>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <label htmlFor="inq-name" className="block text-xs font-medium text-[#0B1F3A]">
                    Full Name *
                  </label>
                  <input
                    id="inq-name"
                    type="text"
                    required
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    placeholder="e.g., Sarah Al-Mansoor"
                    className="w-full px-3.5 py-2.5 text-sm rounded border border-[#CBD5E1] bg-[#F8FAFC] text-[#0F172A]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="inq-email" className="block text-xs font-medium text-[#0B1F3A]">
                    Email Address *
                  </label>
                  <input
                    id="inq-email"
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="you@example.com"
                    className="w-full px-3.5 py-2.5 text-sm rounded border border-[#CBD5E1] bg-[#F8FAFC] text-[#0F172A]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <label htmlFor="inq-phone" className="block text-xs font-medium text-[#0B1F3A]">
                    Phone / WhatsApp (Optional)
                  </label>
                  <input
                    id="inq-phone"
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="+1 (555) 000-0000"
                    className="w-full px-3.5 py-2.5 text-sm rounded border border-[#CBD5E1] bg-[#F8FAFC] text-[#0F172A]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="inq-dept" className="block text-xs font-medium text-[#0B1F3A]">
                    Department *
                  </label>
                  <select
                    id="inq-dept"
                    value={form.department}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        department: e.target.value as (typeof DEPARTMENTS)[number],
                      })
                    }
                    className="w-full px-3.5 py-2.5 text-sm rounded border border-[#CBD5E1] bg-[#F8FAFC] text-[#0F172A]"
                  >
                    {DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="inq-subject" className="block text-xs font-medium text-[#0B1F3A]">
                  Subject *
                </label>
                <input
                  id="inq-subject"
                  type="text"
                  required
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  placeholder="Campus tour, transfer credit, scholarship inquiry..."
                  className="w-full px-3.5 py-2.5 text-sm rounded border border-[#CBD5E1] bg-[#F8FAFC] text-[#0F172A]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="inq-msg" className="block text-xs font-medium text-[#0B1F3A]">
                  Message *
                </label>
                <textarea
                  id="inq-msg"
                  required
                  rows={5}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="Share details of your question or preferred visiting dates..."
                  className="w-full px-3.5 py-2.5 text-sm rounded border border-[#CBD5E1] bg-[#F8FAFC] text-[#0F172A]"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-3 text-sm font-semibold rounded bg-[#0B1F3A] text-white hover:bg-[#132E54] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {submitting ? 'Submitting Inquiry...' : 'Submit Inquiry'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
