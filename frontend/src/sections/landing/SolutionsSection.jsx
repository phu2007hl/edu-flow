import { ArrowRight, Building2, GraduationCap, School } from 'lucide-react';
import { PILOT_KPIS } from '../../data/landingContent';

const VALUE_CHAIN = [
  {
    step: '01',
    title: 'Hợp tác & Hồ sơ',
    desc: 'Số hóa thỏa thuận MOU/MOA, đầu mối liên hệ và lịch sử hợp tác giữa Khoa với doanh nghiệp.',
  },
  {
    step: '02',
    title: 'Kết nối & Sự kiện',
    desc: 'Tổ chức hội thảo nghề nghiệp, company tour, mentoring và ghi nhận tham gia tự động.',
  },
  {
    step: '03',
    title: 'Chuẩn hóa dữ liệu & Năng lực',
    desc: 'Chuẩn hóa biểu mẫu hợp tác, tiêu chí đánh giá và minh chứng năng lực sinh viên theo khung thống nhất giữa Nhà trường và Doanh nghiệp.',
    highlight: true,
  },
  {
    step: '04',
    title: 'Ghép nối cơ hội',
    desc: 'Đối chiếu năng lực đã chuẩn hóa với yêu cầu thực tập, việc làm để gợi ý ứng viên phù hợp.',
  },
  {
    step: '05',
    title: 'Đồng hành & Theo dõi',
    desc: 'Theo dõi tiến độ thực tập, phản hồi từ doanh nghiệp và tổng hợp báo cáo chất lượng đầu ra.',
  },
];

const ROLE_CARDS = [
  {
    id: 'school',
    title: 'Nhà trường & Khoa',
    desc: 'Số hóa hồ sơ hợp tác MOU/MOA, kiểm duyệt tin tuyển dụng, xác thực năng lực sinh viên và tổng hợp báo cáo đối ngoại tự động.',
    cta: 'Xem giao diện Nhà trường',
    icon: School,
    iconBg: 'bg-indigo-50 text-indigo-600 group-hover:bg-indigo-600',
    ctaColor: 'text-indigo-600',
    borderHover: 'hover:border-indigo-400',
  },
  {
    id: 'company',
    title: 'Doanh nghiệp',
    desc: 'Tiếp cận nguồn ứng viên có minh chứng năng lực rõ ràng, phối hợp tổ chức workshop/tuyển dụng trực tiếp với các Khoa và đánh giá thực tập.',
    cta: 'Xem giao diện Doanh nghiệp',
    icon: Building2,
    iconBg: 'bg-blue-50 text-blue-600 group-hover:bg-blue-600',
    ctaColor: 'text-blue-600',
    borderHover: 'hover:border-blue-400',
  },
  {
    id: 'student',
    title: 'Sinh viên',
    desc: 'Định hướng nghề nghiệp sớm, tích lũy minh chứng hoạt động/dự án vào Skill Passport và ứng tuyển thực tập đã được Nhà trường kiểm duyệt.',
    cta: 'Xem giao diện Sinh viên',
    icon: GraduationCap,
    iconBg: 'bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600',
    ctaColor: 'text-emerald-600',
    borderHover: 'hover:border-emerald-400',
  },
];

export function SolutionsSection({ onSelectRolePreview }) {
  return (
    <section
      id="giai-phap"
      className="py-16 lg:py-24 bg-slate-50 border-t border-slate-200/70"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        {/* 3 Role Cards */}
        <div>
          <div className="text-center max-w-3xl mx-auto mb-10">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              Hệ sinh thái 3 bên
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">
              Giải pháp đồng bộ cho từng vai trò
            </h2>
            <p className="text-slate-600 text-sm sm:text-base mt-2.5">
              Chọn vai trò của bạn để xem chi tiết không gian làm việc và cách
              EduFlow giải quyết bài toán kết nối.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {ROLE_CARDS.map((card) => {
              const Icon = card.icon;
              return (
                <a
                  key={card.id}
                  href="#doi-tuong"
                  onClick={() => onSelectRolePreview?.(card.id)}
                  className={`group bg-white rounded-2xl border border-slate-200 ${card.borderHover} p-6 shadow-sm hover:shadow-md transition flex flex-col justify-between`}
                >
                  <div>
                    <div
                      className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 group-hover:text-white transition ${card.iconBg}`}
                    >
                      <Icon className="w-6 h-6" aria-hidden="true" />
                    </div>
                    <h3 className="font-display text-lg font-bold text-slate-900 mb-2">
                      {card.title}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed mb-4">
                      {card.desc}
                    </p>
                  </div>
                  <div
                    className={`text-xs font-semibold inline-flex items-center gap-1.5 group-hover:gap-2 transition-all ${card.ctaColor}`}
                  >
                    <span>{card.cta}</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </div>
                </a>
              );
            })}
          </div>
        </div>

        {/* Chuỗi giá trị 5 bước + 4 KPI trung thực */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-10 shadow-sm">
          <div className="text-center max-w-3xl mx-auto mb-10">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              Kiến trúc vận hành
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">
              Chuỗi giá trị kết nối khép kín
            </h2>
            <p className="text-slate-600 text-sm sm:text-base mt-2">
              Lấy <strong className="text-indigo-700">Chuẩn hóa dữ liệu & Năng lực</strong> làm trục trọng tâm để mọi tương tác giữa Nhà trường, Doanh nghiệp và Sinh viên đều minh bạch và đo lường được.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-stretch">
            {VALUE_CHAIN.map((item) =>
              item.highlight ? (
                <div
                  key={item.step}
                  className="rounded-2xl border-2 border-indigo-600 bg-gradient-to-b from-indigo-600 to-indigo-700 text-white p-5 shadow-xl shadow-indigo-600/20 flex flex-col relative md:-my-2 justify-center"
                >
                  <div className="inline-flex items-center gap-1.5 self-start px-2.5 py-1 rounded-full bg-white/15 text-indigo-100 text-[11px] font-bold mb-3 border border-white/20">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-300" aria-hidden="true" />
                    <span>Trọng tâm • Chuẩn hóa</span>
                  </div>
                  <div className="text-xs font-extrabold text-indigo-200 mb-1">
                    {item.step}
                  </div>
                  <h3 className="font-display font-extrabold text-white text-base sm:text-lg mb-2 leading-snug">
                    {item.title}
                  </h3>
                  <p className="text-xs text-indigo-100 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              ) : (
                <div
                  key={item.step}
                  className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 flex flex-col"
                >
                  <div className="text-xs font-extrabold text-slate-400 mb-2">
                    {item.step}
                  </div>
                  <h3 className="font-display font-bold text-slate-900 text-base mb-2">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              )
            )}
          </div>

          <div className="mt-10 pt-8 border-t border-slate-200/80">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {PILOT_KPIS.map((kpi) => (
                <div
                  key={kpi.label}
                  className="rounded-2xl bg-slate-50 border border-dashed border-slate-300 p-5 text-center"
                >
                  <div className="font-display text-3xl font-extrabold text-slate-400 tracking-tight">
                    {kpi.value}
                  </div>
                  <div className="text-sm font-semibold text-slate-800 mt-2">
                    {kpi.label}
                  </div>
                  <div className="text-[11px] font-medium text-slate-500 mt-1">
                    {kpi.note}
                  </div>
                </div>
              ))}
            </div>
            <p className="text-center text-xs text-slate-500 mt-4">
              * Minh bạch dữ liệu: Các chỉ số chính thức có kiểm chứng sẽ được
              công bố sau khi hoàn tất giai đoạn triển khai thí điểm (Pilot).
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
