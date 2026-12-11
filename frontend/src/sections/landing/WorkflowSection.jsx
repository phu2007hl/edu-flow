import { WORKFLOW_STEPS } from '../../data/landingContent';
import { Reveal } from '../../components/ui/Reveal';

export function WorkflowSection() {
  return (
    <section
      id="quy-trinh"
      className="py-16 lg:py-24 bg-background border-b border-slate-200"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="max-w-2xl mb-12 space-y-3">
            <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-brand-text tracking-tight">
              Quy trình hoạt động trên EduFlow
            </h2>
            <p className="text-base text-slate-600 leading-relaxed">
              Từ lúc đăng ký tài khoản đến khi sinh viên hoàn thành kỳ thực tập,
              mọi bước đều nối tiếp trên cùng một luồng dữ liệu.
            </p>
          </div>

          <div className="relative">
            <div
              className="hidden lg:block absolute top-5 left-0 right-0 h-0.5 bg-slate-200"
              aria-hidden="true"
            />
            <ol className="grid grid-cols-1 lg:grid-cols-5 gap-6 lg:gap-5 relative">
              {WORKFLOW_STEPS.map((item) => (
                <li
                  key={item.step}
                  className="flex lg:flex-col gap-4 lg:gap-3 items-start"
                >
                  <div className="w-10 h-10 rounded-full bg-white border-2 border-primary text-primary font-display font-bold text-sm flex items-center justify-center shrink-0 relative z-10">
                    {item.step}
                  </div>
                  <div className="space-y-1.5 pt-1 lg:pt-2">
                    <h3 className="font-display font-bold text-base text-brand-text">
                      {item.title}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {item.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
