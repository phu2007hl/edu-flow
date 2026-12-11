import { useState } from 'react';
import {
  Award,
  Briefcase,
  CalendarDays,
  Check,
  FileText,
  MessageSquare,
  QrCode,
} from 'lucide-react';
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
      className="py-16 lg:py-24 bg-white border-t border-slate-200/70"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-20">
        {/* 5 Module Tabs */}
        <div>
          <div className="text-center max-w-3xl mx-auto mb-10">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              Kiến trúc phân hệ
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">
              Chức năng cốt lõi của EduFlow
            </h2>
            <p className="text-slate-600 text-sm sm:text-base mt-2">
              Thiết kế dạng module linh hoạt, đáp ứng trọn vẹn quy trình quản lý
              hợp tác doanh nghiệp và phát triển nghề nghiệp sinh viên.
            </p>
          </div>

          <div
            className="flex flex-wrap justify-center gap-2 mb-8"
            role="tablist"
            aria-label="Phân hệ chức năng EduFlow"
          >
            {FEATURE_MODULES.map((mod) => {
              const active = mod.id === activeId;
              return (
                <button
                  key={mod.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveId(mod.id)}
                  className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition ${
                    active
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {mod.tab}
                </button>
              );
            })}
          </div>

          <div className="bg-slate-50 rounded-3xl border border-slate-200 p-6 sm:p-8 lg:p-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-5 space-y-3">
                <div className="w-11 h-11 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
                  <CurrentIcon className="w-5 h-5" aria-hidden="true" />
                </div>
                <h3 className="font-display font-bold text-xl text-slate-900">
                  {current.title}
                </h3>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                  {current.desc}
                </p>
              </div>
              <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-3">
                {current.bullets.map((b) => (
                  <div
                    key={b}
                    className="flex items-start gap-3 text-sm text-slate-700"
                  >
                    <Check
                      className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span className="leading-relaxed">{b}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Khối Skill Passport nền tối giống prototype */}
        <div
          id="skill-passport-showcase"
          className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 rounded-3xl p-6 sm:p-10 lg:p-12 text-white overflow-hidden relative"
        >
          <div className="lg:col-span-6 space-y-5 relative z-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-200 text-xs font-semibold">
              Điểm nhấn chuẩn hóa năng lực
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold leading-tight">
              Skill Passport – Hồ sơ năng lực số có xác thực minh bạch
            </h2>
            <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
              Thay vì bản CV tự khai thiếu cơ sở đối chiếu, Skill Passport chuẩn
              hóa toàn bộ dự án học thuật, chứng chỉ kỹ năng, giờ thực tập và
              đánh giá từ doanh nghiệp kèm mã QR xác thực tức thì.
            </p>
            <ul className="space-y-2.5 text-sm text-slate-200">
              <li className="flex items-center gap-2.5">
                <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-300 flex items-center justify-center shrink-0">
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
                <span>Xác thực chéo bởi Khoa chuyên môn & Doanh nghiệp hướng dẫn</span>
              </li>
              <li className="flex items-center gap-2.5">
                <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-300 flex items-center justify-center shrink-0">
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
                <span>Chia sẻ nhanh qua liên kết hoặc quét mã QR trên hồ sơ ứng tuyển</span>
              </li>
              <li className="flex items-center gap-2.5">
                <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-300 flex items-center justify-center shrink-0">
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
                <span>Cập nhật liên tục theo tiến trình học tập từ năm nhất đến khi tốt nghiệp</span>
              </li>
            </ul>
            <div className="pt-2">
              <button
                type="button"
                onClick={onOpenSamplePassport}
                className="px-5 py-3 rounded-xl bg-white text-slate-900 hover:bg-indigo-50 font-semibold text-sm transition shadow-md"
              >
                Mở xem chi tiết & Mã QR
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 relative z-10">
            <div className="bg-white text-slate-900 rounded-2xl p-6 shadow-2xl border border-slate-200/80 space-y-5">
              <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-xl bg-indigo-100 text-indigo-700 font-display font-extrabold text-lg flex items-center justify-center">
                    HN
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-display font-bold text-base text-slate-900">
                        Lê Hoàng Nam (Mẫu)
                      </h3>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold border border-emerald-200">
                        Mẫu minh họa
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      Sinh viên năm 3 • Kỹ thuật Phần mềm
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onOpenSamplePassport}
                  title="Phóng to mã QR"
                  aria-label="Mở xem chi tiết Skill Passport mẫu và mã QR"
                  className="p-2 rounded-lg border border-slate-200 hover:border-indigo-400 transition shrink-0"
                >
                  <QrCode className="w-10 h-10 text-slate-800" aria-hidden="true" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="text-[11px] text-slate-500">
                    Mã định danh hồ sơ
                  </div>
                  <div className="text-xs font-bold text-slate-900 mt-0.5">
                    EF-DEMO-01
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="text-[11px] text-slate-500">
                    Trạng thái xác thực
                  </div>
                  <div className="text-xs font-bold text-emerald-700 mt-0.5">
                    Đã xác thực (Mẫu)
                  </div>
                </div>
              </div>

              <div>
                <div className="text-xs font-bold text-slate-700 mb-2">
                  Năng lực & Minh chứng tiêu biểu
                </div>
                <div className="flex flex-wrap gap-2">
                  <span className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-semibold">
                    React & Node.js
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-semibold">
                    PostgreSQL
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-semibold">
                    Dự án thực tế cùng DN
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold">
                    Làm việc nhóm
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
