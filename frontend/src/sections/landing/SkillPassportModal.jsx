import { Award, CheckCircle2, Clock, QrCode } from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import { Badge } from '../../components/ui/Badge';
import { SAMPLE_PASSPORT } from '../../data/landingContent';

export function SkillPassportModal({ isOpen, onClose }) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Hồ sơ Skill Passport (Mẫu)"
      maxWidth="max-w-2xl"
    >
      <div className="space-y-5">
        <div className="rounded-xl border border-slate-200 bg-background p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-display font-bold text-lg text-brand-text">
                {SAMPLE_PASSPORT.fullName}
              </h3>
              <Badge variant="warning">Dữ liệu mẫu</Badge>
            </div>
            <p className="text-xs text-slate-600">{SAMPLE_PASSPORT.major}</p>
            <p className="text-xs text-slate-500">{SAMPLE_PASSPORT.school}</p>
          </div>
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-slate-200 self-start">
            <QrCode className="w-8 h-8 text-secondary" aria-hidden="true" />
            <div className="text-xs">
              <p className="font-semibold text-brand-text">Mã công khai</p>
              <p className="font-mono text-slate-500">{SAMPLE_PASSPORT.code}</p>
            </div>
          </div>
        </div>

        <div>
          <p className="text-xs font-bold text-slate-500 mb-2">
            Kỹ năng nổi bật
          </p>
          <div className="flex flex-wrap gap-2">
            {SAMPLE_PASSPORT.skills.map((skill) => (
              <Badge key={skill} variant="neutral">
                {skill}
              </Badge>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <p className="text-xs font-bold text-slate-500">
            Minh chứng năng lực
          </p>
          {SAMPLE_PASSPORT.items.map((item) => {
            const verified = item.status === 'Đã xác thực';
            return (
              <div
                key={item.title}
                className="rounded-xl border border-slate-200 p-4 flex items-start justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Award className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
                    <p className="text-sm font-semibold text-brand-text">
                      {item.title}
                    </p>
                  </div>
                  <p className="text-xs text-slate-500">
                    {item.type} • Đơn vị cấp: {item.issuer}
                  </p>
                </div>
                <Badge variant={verified ? 'accent' : 'warning'} className="shrink-0">
                  {verified ? (
                    <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                  ) : (
                    <Clock className="w-3 h-3" aria-hidden="true" />
                  )}
                  {item.status}
                </Badge>
              </div>
            );
          })}
        </div>
      </div>
    </Modal>
  );
}
