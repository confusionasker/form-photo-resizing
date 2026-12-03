import React, { useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  Download,
  FileCheck2,
  HelpCircle,
  Sliders,
  Upload,
} from 'lucide-react';
import { EXAM_GUIDE_ROWS, EXAM_PRESETS } from '../data/presets';
import { ExamPreset } from '../types';

interface SeoContentProps {
  onApplyPreset: (preset: ExamPreset) => void;
}

interface FaqItem {
  question: string;
  answer: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    question: 'How to resize a photo to 20KB or 50KB for IBPS, SSC, and PAN Card?',
    answer:
      'Upload your JPG, PNG, or WEBP photo using the box above, select your exam preset (such as IBPS / SSC Photo for 200×230 px and 20–50 KB), and FormPhoto automatically runs a binary search compression loop in your browser to find the highest possible visual quality that stays strictly under the KB limit. Click Download JPG to save the ready-to-upload file.',
  },
  {
    question: 'Is my photo safe? Do you upload my photos to any server?',
    answer:
      'Yes, your photos and signatures are 100% private. FormPhoto uses the HTML5 Canvas API and local browser-based segmentation directly on your device. No image is ever uploaded, stored, or sent to any external server.',
  },
  {
    question: 'Can I change my photo background to plain white or blue?',
    answer:
      'Yes! Enable "Change Photo Background" in step 2, choose AI Portrait (Any Background), and pick White (#FFFFFF), Light Blue, Passport Blue, Light Grey, or any Custom Color. Everything runs locally in your browser.',
  },
  {
    question: 'How do I resize my scanned signature to 140×60 pixels and 10–20 KB?',
    answer:
      'Click the "Exam Signature" preset above. It sets dimensions to 140 × 60 px, targets 10–20 KB, and defaults to "Fit (Pad)" framing so none of your signature strokes get cropped off.',
  },
  {
    question: 'What if I need custom pixel dimensions or a specific KB limit?',
    answer:
      'Select the "Custom Size" preset card to enter any Width (px), Height (px), and Target Max Size (KB), toggle Maintain Aspect Ratio, or drag the manual JPEG Quality slider for fine-tuned control.',
  },
];

export const SeoContent: React.FC<SeoContentProps> = ({ onApplyPreset }) => {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const handleSelectFromTable = (presetId: ExamPreset['id']) => {
    const match = EXAM_PRESETS.find((p) => p.id === presetId);
    if (match) {
      onApplyPreset(match);
      const el = document.getElementById('resizer-tool');
      el?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="space-y-14">
      {/* <!-- Google AdSense Ad Unit Placeholder: In-Content Responsive Banner (728x90 / Fluid) --> */}

      {/* How to Use (3-Step Section) */}
      <section id="how-to-use" aria-labelledby="how-to-use-heading" className="scroll-mt-20">
        <div className="mb-7 text-center">
          <span className="inline-block rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-indigo-700">
            Simple Workflow
          </span>
          <h2 id="how-to-use-heading" className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            How to Resize Exam Photos &amp; Signatures in 3 Steps
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Accurate pixel dimensions, clean white/blue backgrounds, and exact KB compression right inside your browser.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          <article className="group rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 transition-colors group-hover:bg-indigo-600 group-hover:text-white">
                <Upload className="h-5 w-5" aria-hidden="true" />
              </div>
              <span className="text-2xl font-black text-slate-200">01</span>
            </div>
            <h3 className="text-base font-extrabold text-slate-900">
              Upload Photo or Signature
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Drag and drop or select any JPG, PNG, or WEBP file from your phone or computer. Your file stays 100% on your device.
            </p>
          </article>

          <article className="group rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 transition-colors group-hover:bg-indigo-600 group-hover:text-white">
                <Sliders className="h-5 w-5" aria-hidden="true" />
              </div>
              <span className="text-2xl font-black text-slate-200">02</span>
            </div>
            <h3 className="text-base font-extrabold text-slate-900">
              Pick Preset &amp; Background
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Choose IBPS/SSC, Signature, PAN Card, UPSC, Passport, or Custom Size—and optionally switch your photo background to White or Blue.
            </p>
          </article>

          <article className="group rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 transition-colors group-hover:bg-emerald-600 group-hover:text-white">
                <Download className="h-5 w-5" aria-hidden="true" />
              </div>
              <span className="text-2xl font-black text-slate-200">03</span>
            </div>
            <h3 className="text-base font-extrabold text-slate-900">
              Verify Size &amp; Download JPG
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Check the live side-by-side preview and green target badge, then click Download JPG for your application form.
            </p>
          </article>
        </div>
      </section>

      {/* Exam Photo Size Guide Table */}
      <section id="size-guide" aria-labelledby="size-guide-heading" className="scroll-mt-20">
        <div className="mb-5 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <div className="flex items-center gap-2">
              <FileCheck2 className="h-5 w-5 text-indigo-600" aria-hidden="true" />
              <h2 id="size-guide-heading" className="text-2xl font-extrabold tracking-tight text-slate-900">
                Indian Exam &amp; Govt Form Photo Size Guide
              </h2>
            </div>
            <p className="mt-1 text-sm text-slate-600">
              Standard pixel dimensions and KB limits required by major Indian recruitment and ID portals.
            </p>
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/90 text-xs font-bold uppercase tracking-wider text-slate-600">
                  <th className="px-5 py-3.5">Exam / Official Form</th>
                  <th className="px-5 py-3.5">Dimensions (Pixels)</th>
                  <th className="px-5 py-3.5">File Size Limit</th>
                  <th className="px-5 py-3.5">Format</th>
                  <th className="px-5 py-3.5 text-right">Quick Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {EXAM_GUIDE_ROWS.map((row) => (
                  <tr key={row.exam} className="transition-colors hover:bg-indigo-50/30">
                    <td className="px-5 py-3.5 font-bold text-slate-900">{row.exam}</td>
                    <td className="px-5 py-3.5 font-medium text-slate-700 tabular-nums">
                      {row.dimensions}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="inline-flex rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700 tabular-nums">
                        {row.fileSize}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 font-medium text-slate-600">{row.format}</td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleSelectFromTable(row.presetId)}
                        className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50/70 px-3 py-1.5 text-xs font-bold text-indigo-700 transition-all hover:bg-indigo-600 hover:text-white"
                      >
                        Apply
                        <ArrowRight className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* FAQ Accordion Section */}
      <section id="faq" aria-labelledby="faq-heading" className="scroll-mt-20">
        <div className="mb-6 flex items-center gap-2">
          <HelpCircle className="h-5 w-5 text-indigo-600" aria-hidden="true" />
          <h2 id="faq-heading" className="text-2xl font-extrabold tracking-tight text-slate-900">
            Frequently Asked Questions
          </h2>
        </div>

        <div className="divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openFaqIndex === idx;
            return (
              <div key={item.question}>
                <button
                  type="button"
                  onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-slate-50/70 focus:outline-none"
                >
                  <span className="text-sm font-bold text-slate-900 sm:text-base">
                    {item.question}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-indigo-600' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <div className="border-t border-slate-100 border-l-4 border-l-indigo-500 bg-indigo-50/20 px-5 py-4 text-sm leading-relaxed text-slate-600">
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* <!-- Google AdSense Ad Unit Placeholder: Footer Multiplex / Responsive Unit --> */}
    </div>
  );
};
