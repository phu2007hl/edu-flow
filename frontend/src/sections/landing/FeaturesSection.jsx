import { useState } from 'react';
import {
  Award,
  Briefcase,
  CalendarDays,
  Check,
  FileText,
  MessageSquare,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Reveal } from '../../components/ui/Reveal';
import { FEATURE_MODULES } from '../../data/landingContent';

const MODULE_ICONS = {
  mou: FileText,
  connect: MessageSquare,
  events: CalendarDays,
  recruitment: Briefcase,
  passport: Award,
};

export function FeaturesSection({ onOpenSamplePassport }) {
  const [activeId, setActiveId] = useState(FEATURE_MODULES[0].id);
  const current =
    FEATURE_MODULES.find((m) => m.id === activeId) || FEATURE_MODULES[0];
  const CurrentIcon = MODULE_ICONS[current.id];

  return (
    <section
      id="tinh-nang"
      className="py-16 lg:py-24 bg-background border-b border-slate-200"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="max-w-2xl mb-10 space-y-3">
            <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-brand-text tracking-tight">
              Các phân hệ chức năng chính
            </h2>
            <p className="text-base text-slate-600 leading-relaxed">
              Chọn từng phân hệ để xem chi tiết nghiệp vụ được xử lý trên hệ
              thống.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div
              className="lg:col-span-4 flex lg:flex-col gap-2 overflow-x-auto pb-2 lg:pb-0"
              role="tablist"
              aria-label="Phân hệ chức năng EduFlow"
            >
              {FEATURE_MODULES.map((mod) => {
                const Icon = MODULE_ICONS[mod.id];
                const active = mod.id === activeId;
                return (
                  <button
                    key={mod.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveId(mod.id)}
                    className={`flex items-center gap-3 px-4 py-3.5 rounded-xl border text-left text-sm font-semibold transition shrink-0 lg:shrink ${
                      active
                        ? 'bg-white border-primary text-primary shadow-xs'
                        : 'bg-white/60 border-slate-200 text-slate-700 hover:bg-white'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{mod.tab}</span>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-5">
              <div className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-xl bg-light-blue text-primary flex items-center justify-center shrink-0">
                  <CurrentIcon className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="font-display font-bold text-xl text-brand-text">
                    {current.title}
                  </h3>
                  <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                    {current.desc}
                  </p>
                </div>
              </div>

              <ul className="space-y-3 pt-2 border-t border-slate-100">
                {current.bullets.map((b) => (
                  <li key={b} className="flex items-start gap-3 text-sm text-slate-700">
                    <Check
                      className="w-4 h-4 text-accent-700 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span className="leading-relaxed">{b}</span>
                  </li>
                ))}
              </ul>

              <div className="pt-2">
                <Button variant="outline" size="sm" onClick={onOpenSamplePassport}>
                  Xem Skill Passport mẫu
                </Button>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
