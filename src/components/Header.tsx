import React from 'react';
import { ShieldCheck } from 'lucide-react';

export const Header: React.FC = () => {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/85 backdrop-blur-lg">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <a href="#" className="group flex items-center gap-2.5 focus:outline-none">
          <img
            src="/logo.png"
            alt="FormPhoto logo"
            className="h-10 w-10 rounded-xl shadow-md shadow-indigo-500/20 transition-transform duration-200 group-hover:scale-105"
          />
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-lg font-extrabold tracking-tight text-slate-900">
                Form<span className="text-indigo-600">Photo</span>
              </span>
              <span className="rounded-md bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-indigo-700">
                Free
              </span>
            </div>
            <p className="hidden text-[11px] font-medium text-slate-500 sm:block">
              Exam &amp; Job Form Photo Studio
            </p>
          </div>
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-1 rounded-full border border-slate-200/80 bg-slate-50/80 p-1 text-xs font-semibold text-slate-600 md:flex"
        >
          <a
            href="#resizer-tool"
            className="rounded-full px-3.5 py-1.5 transition-colors hover:bg-white hover:text-indigo-600 hover:shadow-sm"
          >
            Resize Tool
          </a>
          <a
            href="#how-to-use"
            className="rounded-full px-3.5 py-1.5 transition-colors hover:bg-white hover:text-indigo-600 hover:shadow-sm"
          >
            How to Use
          </a>
          <a
            href="#size-guide"
            className="rounded-full px-3.5 py-1.5 transition-colors hover:bg-white hover:text-indigo-600 hover:shadow-sm"
          >
            Exam Size Guide
          </a>
          <a
            href="#faq"
            className="rounded-full px-3.5 py-1.5 transition-colors hover:bg-white hover:text-indigo-600 hover:shadow-sm"
          >
            FAQ
          </a>
        </nav>

        <div className="flex items-center gap-1.5 rounded-full border border-emerald-200/90 bg-emerald-50/90 px-3 py-1.5 text-xs font-semibold text-emerald-800 shadow-sm">
          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
          <span className="hidden sm:inline">100% Browser-Only</span>
          <span className="sm:hidden">100% Private</span>
        </div>
      </div>
    </header>
  );
};
