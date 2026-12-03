import React, { useEffect } from 'react';
import { Mail, ShieldCheck, X } from 'lucide-react';

export type LegalModalType = 'privacy' | 'terms' | 'contact' | null;

interface FooterModalsProps {
  activeModal: LegalModalType;
  onOpenModal: (modal: LegalModalType) => void;
}

export const FooterWithModals: React.FC<FooterModalsProps> = ({
  activeModal,
  onOpenModal,
}) => {
  useEffect(() => {
    if (!activeModal) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onOpenModal(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeModal, onOpenModal]);

  const currentYear = new Date().getFullYear();

  return (
    <>
      <footer className="mt-16 border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-slate-600 sm:flex-row sm:px-6">
          <div className="flex flex-col items-center gap-1 sm:items-start">
            <div className="flex items-center gap-2">
              <img
                src="/logo.png"
                alt="FormPhoto logo"
                className="h-6 w-6 rounded-md shadow-sm"
              />
              <span className="font-bold text-slate-900">
                Form<span className="text-indigo-600">Photo</span>
              </span>
            </div>
            <p className="text-xs text-slate-500">
              © {currentYear} FormPhoto. 100% client-side photo &amp; signature resizer.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-5 text-xs font-semibold text-slate-600">
            <button
              type="button"
              onClick={() => onOpenModal('privacy')}
              className="transition-colors hover:text-indigo-600"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => onOpenModal('terms')}
              className="transition-colors hover:text-indigo-600"
            >
              Terms of Service
            </button>
            <button
              type="button"
              onClick={() => onOpenModal('contact')}
              className="transition-colors hover:text-indigo-600"
            >
              Contact
            </button>
          </div>
        </div>
      </footer>

      {activeModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="legal-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
          onClick={() => onOpenModal(null)}
        >
          <div
            className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 id="legal-modal-title" className="text-lg font-bold text-slate-900">
                {activeModal === 'privacy' && 'Privacy Policy'}
                {activeModal === 'terms' && 'Terms of Service'}
                {activeModal === 'contact' && 'Contact FormPhoto'}
              </h2>
              <button
                type="button"
                onClick={() => onOpenModal(null)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-sm leading-relaxed text-slate-600">
              {activeModal === 'privacy' && (
                <>
                  <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                    Zero Server Uploads — All images stay strictly on your device.
                  </div>
                  <p>
                    FormPhoto processes all uploaded photos and signatures locally inside your web browser using the HTML5 Canvas API. We never upload, transmit, store, or inspect your image files on any server.
                  </p>
                  <p>
                    We do not require account registration or collect personal identity documents. If third-party advertising (such as Google AdSense) is enabled on this site, ad partners may use standard cookies to display relevant ads; you may manage cookie preferences in your browser settings.
                  </p>
                </>
              )}

              {activeModal === 'terms' && (
                <>
                  <p>
                    FormPhoto is provided free of charge as a utility to help applicants resize and compress images to meet common pixel and KB guidelines for exam and government portals.
                  </p>
                  <p>
                    While presets are kept accurate for IBPS, SSC, UPSC, PAN Card, and Passport applications, official recruitment boards occasionally update their rules. Always verify the final image dimensions and file size against the official exam notification before submitting your form.
                  </p>
                  <p>
                    The service is provided &ldquo;as is&rdquo; without warranties of any kind.
                  </p>
                </>
              )}

              {activeModal === 'contact' && (
                <>
                  <p>
                    Have a preset suggestion, bug report, or feedback for FormPhoto? Reach out to our team directly:
                  </p>
                  <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <Mail className="h-5 w-5 shrink-0 text-indigo-600" />
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Support Email
                      </p>
                      <a
                        href="mailto:support@formphoto.in"
                        className="font-semibold text-indigo-600 hover:underline"
                      >
                        support@formphoto.in
                      </a>
                    </div>
                  </div>
                  <p className="text-xs text-slate-500">
                    Please do not attach sensitive personal photos or IDs in support emails.
                  </p>
                </>
              )}
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => onOpenModal(null)}
                className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
