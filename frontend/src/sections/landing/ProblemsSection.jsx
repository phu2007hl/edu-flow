import { PROBLEMS_CONTENT } from '../../data/landingContent';
import { Reveal } from '../../components/ui/Reveal';

export function ProblemsSection() {
  return (
    <section
      id="van-de"
      className="py-16 lg:py-24 bg-background border-b border-slate-200"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
            <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-4">
              <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-brand-text tracking-tight leading-snug">
                {PROBLEMS_CONTENT.heading}
              </h2>
              <p className="text-base text-slate-600 leading-relaxed max-w-md">
                {PROBLEMS_CONTENT.lead}
              </p>
            </div>

            <div className="lg:col-span-7 divide-y divide-slate-200 border-y border-slate-200 bg-white rounded-2xl">
              {PROBLEMS_CONTENT.items.map((item) => (
                <div
                  key={item.code}
                  className="p-6 sm:p-7 flex flex-col sm:flex-row gap-4 sm:gap-6 items-start"
                >
                  <span className="font-display font-bold text-sm text-primary bg-light-blue px-2.5 py-1 rounded-lg shrink-0">
                    {item.code}
                  </span>
                  <div className="space-y-1.5">
                    <h3 className="font-display font-bold text-lg text-brand-text">
                      {item.title}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {item.detail}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
