import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Building2,
  Check,
  CheckCircle2,
  GraduationCap,
  School,
} from 'lucide-react';
import { ASSISTANT_TOPICS } from '../../data/landingContent';

const TOPIC_ICONS = {
  school: School,
  company: Building2,
  student: GraduationCap,
  passport: Award,
};

export function HeroSection({ onOpenSamplePassport }) {
  const [selectedId, setSelectedId] = useState('student');
  const currentTopic =
    ASSISTANT_TOPICS.find((t) => t.id === selectedId) || ASSISTANT_TOPICS[0];

  return (
    <section
      id="trang-chu"
      className="relative overflow-hidden bg-gradient-to-b from-white via-indigo-50/40 to-slate-50 pt-12 pb-16 lg:pt-16 lg:pb-24"
    >
      <div
        className="absolute inset-0 pointer-events-none opacity-40"
        style={{
          backgroundImage: 'radial-gradient(#c7d2fe 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
        aria-hidden="true"
      />
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Cột trái */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-50 border border-indigo-200/80 text-indigo-700 text-xs sm:text-sm font-semibold">
              <span className="w-2 h-2 rounded-full bg-indigo-600 animate-pulse" aria-hidden="true" />
              <span>Nền tảng kết nối số B2B2C • Nhà trường – Doanh nghiệp – Sinh viên</span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold text-slate-900 tracking-tight leading-[1.18]">
              EduFlow – Một nền tảng, kết nối toàn diện{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-blue-600">
                Nhà trường, Doanh nghiệp và Sinh viên
              </span>
            </h1>

            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
              Chuẩn hóa quy trình hợp tác đào tạo, xác thực minh chứng năng lực
              sinh viên qua Skill Passport và ghép nối cơ hội thực tập – tuyển
              dụng minh bạch trên một không gian số thống nhất.
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 pt-2">
              <a
                href="#dinh-huong"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm sm:text-base shadow-md shadow-indigo-600/20 hover:shadow-lg transition"
              >
                <span>Khám phá định hướng nghề nghiệp</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>
              <button
                type="button"
                onClick={onOpenSamplePassport}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-semibold text-sm sm:text-base shadow-sm transition"
              >
                <CheckCircle2 className="w-4 h-4 text-indigo-600" aria-hidden="true" />
                <span>Xem hồ sơ năng lực mẫu</span>
              </button>
            </div>

            <div className="pt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs sm:text-sm text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <Check className="w-4 h-4 text-emerald-500" aria-hidden="true" />
                Chuẩn hóa dữ liệu hợp tác
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="w-4 h-4 text-emerald-500" aria-hidden="true" />
                Xác thực Skill Passport bằng QR
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="w-4 h-4 text-emerald-500" aria-hidden="true" />
                Đa vai trò trên 1 cổng thông tin
              </span>
            </div>
          </div>

          {/* Cột phải: Thẻ Trợ lý EduFlow */}
          <div className="lg:col-span-5">
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xl shadow-slate-200/60 overflow-hidden">
              <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-blue-500 flex items-center justify-center text-white font-display font-extrabold text-lg ring-2 ring-indigo-400/40 shrink-0">
                    E
                  </div>
                  <div>
                    <div className="font-semibold text-sm leading-tight">
                      Trợ lý EduFlow
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-slate-300 mt-0.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-400" aria-hidden="true" />
                      <span>Hỗ trợ định hướng nhanh</span>
                    </div>
                  </div>
                </div>
                <span className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-white/10 text-indigo-200">
                  Tương tác
                </span>
              </div>

              <div className="p-5 space-y-4">
                <div>
                  <p className="text-sm font-semibold text-slate-900 mb-3">
                    Bạn đang tìm hiểu EduFlow với vai trò hoặc nhu cầu nào?
                  </p>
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
                              ? 'bg-indigo-50 border-indigo-500 text-indigo-700'
                              : 'bg-white border-slate-200 text-slate-700 hover:border-indigo-300 hover:bg-slate-50'
                          }`}
                        >
                          <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span className="truncate">{topic.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4 space-y-2.5">
                  <p className="text-xs font-semibold text-indigo-700">
                    {currentTopic.question}
                  </p>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    {currentTopic.answer}
                  </p>
                  <div className="pt-1">
                    {currentTopic.ctaTo ? (
                      <Link
                        to={currentTopic.ctaTo}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                      >
                        <span>{currentTopic.ctaLabel}</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </Link>
                    ) : (
                      <a
                        href={currentTopic.ctaHref}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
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
