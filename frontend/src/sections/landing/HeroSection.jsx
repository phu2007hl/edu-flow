import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Building2,
  Check,
  GraduationCap,
  School,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { ASSISTANT_TOPICS, HERO_CONTENT } from '../../data/landingContent';

const TOPIC_ICONS = {
  school: School,
  company: Building2,
  student: GraduationCap,
  passport: Award,
};

export function HeroSection() {
  const [selectedId, setSelectedId] = useState(ASSISTANT_TOPICS[0].id);
  const currentTopic =
    ASSISTANT_TOPICS.find((t) => t.id === selectedId) || ASSISTANT_TOPICS[0];

  return (
    <section
      id="trang-chu"
      className="bg-white border-b border-slate-200 pt-10 pb-14 sm:pt-14 sm:pb-20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Cột trái: Thông điệp chính & 2 hành động */}
          <div className="lg:col-span-7 space-y-6 pt-2">
            <h1 className="font-display font-extrabold text-3xl sm:text-4xl lg:text-[2.65rem] text-brand-text tracking-tight leading-[1.18] max-w-2xl">
              {HERO_CONTENT.headline}
            </h1>

            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
              {HERO_CONTENT.description}
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
              <Link to={HERO_CONTENT.primaryCta.to}>
                <Button size="lg" className="w-full sm:w-auto">
                  <span>{HERO_CONTENT.primaryCta.label}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Button>
              </Link>
              <a href={HERO_CONTENT.secondaryCta.href}>
                <Button variant="outline" size="lg" className="w-full sm:w-auto">
                  {HERO_CONTENT.secondaryCta.label}
                </Button>
              </a>
            </div>

            <ul className="pt-2 space-y-2.5 text-sm text-slate-700">
              {HERO_CONTENT.highlights.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <Check
                    className="w-4 h-4 text-accent-700 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Cột phải: Thẻ Trợ lý EduFlow */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-slate-200 bg-background overflow-hidden">
              <div className="px-5 py-4 bg-secondary text-white flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center font-display font-extrabold text-base shrink-0">
                    E
                  </div>
                  <div>
                    <p className="font-display font-bold text-sm leading-tight">
                      Trợ lý EduFlow
                    </p>
                    <p className="text-xs text-blue-100 mt-0.5">
                      Chọn vai trò để xem luồng xử lý
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-5 space-y-4">
                <div
                  className="grid grid-cols-2 gap-2"
                  role="tablist"
                  aria-label="Chọn đối tượng tìm hiểu"
                >
                  {ASSISTANT_TOPICS.map((topic) => {
                    const Icon = TOPIC_ICONS[topic.id];
                    const active = topic.id === selectedId;
                    return (
                      <button
                        key={topic.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setSelectedId(topic.id)}
                        className={`flex items-center gap-2 text-left px-3 py-2.5 rounded-xl border text-xs font-semibold transition ${
                          active
                            ? 'bg-white border-primary text-primary shadow-xs'
                            : 'bg-white/70 border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-white'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span className="truncate">{topic.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="rounded-xl bg-white border border-slate-200 p-4 space-y-3">
                  <p className="text-xs font-semibold text-secondary">
                    {currentTopic.question}
                  </p>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    {currentTopic.answer}
                  </p>
                  <div className="pt-1">
                    {currentTopic.ctaTo ? (
                      <Link
                        to={currentTopic.ctaTo}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
                      >
                        <span>{currentTopic.ctaLabel}</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </Link>
                    ) : (
                      <a
                        href={currentTopic.ctaHref}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
                      >
                        <span>{currentTopic.ctaLabel}</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
