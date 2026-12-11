import { ABOUT_CONTENT } from '../../data/landingContent';
import { Reveal } from '../../components/ui/Reveal';

export function AboutSection() {
  return (
    <section
      id="gioi-thieu"
      className="py-16 lg:py-24 bg-white border-b border-slate-200"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-6 space-y-4">
              <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-brand-text tracking-tight">
                {ABOUT_CONTENT.heading}
              </h2>
              {ABOUT_CONTENT.paragraphs.map((p) => (
                <p
                  key={p}
                  className="text-base text-slate-600 leading-relaxed max-w-xl"
                >
                  {p}
                </p>
              ))}
            </div>

            <div className="lg:col-span-6 space-y-4">
              {ABOUT_CONTENT.highlights.map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl border border-slate-200 bg-background p-5"
                >
                  <h3 className="font-display font-bold text-base text-brand-text">
                    {item.label}
                  </h3>
                  <p className="mt-1 text-sm text-slate-600">{item.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
