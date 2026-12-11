import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { FINAL_CTA_CONTENT } from '../../data/landingContent';

export function FinalCtaSection() {
  return (
    <section className="py-16 lg:py-20 bg-gradient-to-r from-indigo-700 via-indigo-600 to-blue-600 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="max-w-2xl space-y-2.5">
          <h2 className="font-display font-extrabold text-2xl sm:text-3xl tracking-tight">
            {FINAL_CTA_CONTENT.heading}
          </h2>
          <p className="text-base text-indigo-100">
            {FINAL_CTA_CONTENT.description}
          </p>
        </div>

        <Link
          to={FINAL_CTA_CONTENT.buttonTo}
          className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-white text-indigo-700 hover:bg-indigo-50 font-semibold text-sm sm:text-base shadow-md transition shrink-0 self-start lg:self-auto"
        >
          <span>{FINAL_CTA_CONTENT.buttonLabel}</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
