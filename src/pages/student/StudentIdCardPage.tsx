import { Download, ShieldCheck } from 'lucide-react';
import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import { AdminLoadingSkeleton } from '../../components/admin/AdminPrimitives.tsx';
import { CornerstoneCrest } from '../../components/CornerstoneCrest.tsx';
import { useToast } from '../../components/ToastProvider.tsx';
import { WorkspaceShell } from '../../components/WorkspaceShell.tsx';
import { useAuth } from '../../lib/auth.tsx';
import { downloadStudentIdCardPdf } from '../../lib/phase3Pdfs.ts';

interface IdCardPayload {
  studentId: string;
  fullName: string;
  email: string;
  rollNumber: string;
  admissionNo: string;
  gradeName: string;
  sectionName: string;
  guardianName: string;
  guardianPhone: string;
  familyGroupId: string | null;
  sessionName: string;
  validThru: string;
  campusAddress: string;
  verificationToken: string;
}

export function StudentIdCardPage() {
  const { apiFetch } = useAuth();
  const { toast } = useToast();
  const [card, setCard] = useState<IdCardPayload | null>(null);
  const [qrUrl, setQrUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    let active = true;
    apiFetch('/api/student/id-card')
      .then((res) => (res.ok ? res.json() : null))
      .then(async (json: IdCardPayload | null) => {
        if (active && json) {
          setCard(json);
          const url = await QRCode.toDataURL(json.verificationToken, {
            width: 180,
            margin: 1,
            color: { dark: '#002157', light: '#FFFFFF' },
          });
          if (active) setQrUrl(url);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [apiFetch]);

  const handleDownloadPdf = async () => {
    if (!card) return;
    setDownloading(true);
    try {
      await downloadStudentIdCardPdf(card);
      toast('success', 'Printable Student ID Card PDF downloaded.');
    } catch {
      toast('error', 'Could not generate ID card PDF.');
    } finally {
      setDownloading(false);
    }
  };

  const initials = card
    ? card.fullName
        .split(' ')
        .map((p) => p[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'CS';

  return (
    <WorkspaceShell
      sectionTitle="Digital Student Identity Card"
      breadcrumb="Cornerstone School / Student / Digital ID Card"
    >
      {loading || !card ? (
        <AdminLoadingSkeleton rows={4} />
      ) : (
        <div className="space-y-6">
          <div className="bg-white border border-[#DCE3EC] rounded-md p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-serif text-lg font-semibold text-[#002157]">
                Official Campus Credential
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Present this digital ID at the library, laboratories, or campus gates, or export a print-ready front-and-back PDF.
              </p>
            </div>
            <button
              type="button"
              disabled={downloading}
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded text-xs font-semibold bg-[#002157] text-white hover:bg-[#0B2D6B] cursor-pointer shrink-0"
            >
              <Download className="w-4 h-4 text-[#F4B41A]" />
              <span>{downloading ? 'Preparing PDF...' : 'Download Printable ID Card (PDF)'}</span>
            </button>
          </div>

          {/* Front & Reverse Digital Cards Side-by-Side */}
          <div className="grid lg:grid-cols-2 gap-8 items-stretch max-w-4xl">
            {/* FRONT CARD */}
            <div className="bg-white rounded-xl border-2 border-[#002157] shadow-lg overflow-hidden flex flex-col justify-between">
              <div className="bg-[#002157] text-white px-5 py-4 border-b-4 border-[#F4B41A] flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <CornerstoneCrest className="w-7 h-8 shrink-0" />
                  <div>
                    <p className="font-serif text-base font-semibold leading-tight">
                      CORNERSTONE SCHOOL
                    </p>
                    <p className="text-[10px] font-mono text-[#F4B41A] uppercase tracking-wider">
                      Student Identity Card · {card.sessionName}
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-6 flex items-center gap-5">
                <div className="w-24 h-28 rounded-md bg-[#EEF2F7] border-2 border-[#002157]/20 flex items-center justify-center shrink-0">
                  <span className="font-serif text-3xl font-bold text-[#002157]">{initials}</span>
                </div>
                <div className="space-y-1.5 min-w-0">
                  <h3 className="font-serif text-xl font-semibold text-[#002157] truncate">
                    {card.fullName}
                  </h3>
                  <p className="font-mono text-xs font-bold text-[#8A6710]">{card.rollNumber}</p>
                  <p className="text-xs font-semibold text-[#0F172A]">{card.gradeName}</p>
                  <p className="text-xs text-[#475569]">Section {card.sectionName}</p>
                  <p className="text-[11px] font-mono text-[#64748B]">
                    Admission No: {card.admissionNo}
                  </p>
                </div>
              </div>

              <div className="bg-[#F6F8FB] border-t border-[#DCE3EC] px-5 py-3 flex items-center justify-between text-[11px]">
                <span className="text-[#64748B]">
                  Valid Through: <strong className="text-[#0F172A]">{card.validThru}</strong>
                </span>
                <span className="inline-flex items-center gap-1 font-mono font-semibold text-emerald-700">
                  <ShieldCheck className="w-3.5 h-3.5" /> ACTIVE SCHOLAR
                </span>
              </div>
            </div>

            {/* REVERSE CARD */}
            <div className="bg-white rounded-xl border-2 border-[#002157] shadow-lg overflow-hidden flex flex-col justify-between">
              <div className="h-2.5 bg-[#F4B41A]" />
              <div className="p-6 flex items-start gap-5">
                {qrUrl && (
                  <img
                    src={qrUrl}
                    alt="Student Verification QR Code"
                    className="w-28 h-28 rounded border border-[#DCE3EC] p-1 bg-white shrink-0"
                  />
                )}
                <div className="space-y-2 text-xs">
                  <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#002157]">
                    Emergency &amp; Guardian Contact
                  </p>
                  <div className="space-y-1 text-[#475569]">
                    <p>
                      <strong className="text-[#0F172A]">Guardian:</strong> {card.guardianName}
                    </p>
                    <p>
                      <strong className="text-[#0F172A]">Phone:</strong> {card.guardianPhone}
                    </p>
                    <p>
                      <strong className="text-[#0F172A]">Campus Desk:</strong> +1 (555) 210-4000
                    </p>
                    {card.familyGroupId && (
                      <p>
                        <strong className="text-[#0F172A]">Family Group:</strong>{' '}
                        <span className="font-mono">{card.familyGroupId}</span>
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="px-6 pb-5 space-y-3 text-[11px] text-[#64748B]">
                <p>
                  {card.campusAddress}. This credential remains the property of Cornerstone School
                  and must be presented upon request at campus checkpoints.
                </p>
                <div className="flex items-end justify-between pt-2 border-t border-[#EEF2F7]">
                  <span className="font-mono text-[10px] text-[#8A6710]">
                    QR Verified Credential
                  </span>
                  <div className="text-right">
                    <p className="font-serif italic text-xs text-[#002157]">Marcus Holloway</p>
                    <p className="text-[10px] text-[#64748B] border-t border-[#CBD5E1] pt-0.5">
                      Office of the Registrar
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </WorkspaceShell>
  );
}
