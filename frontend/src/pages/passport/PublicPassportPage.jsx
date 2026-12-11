import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import QRCode from 'qrcode';
import { Award, CheckCircle2, Clock, ExternalLink, Loader2 } from 'lucide-react';
import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';
import { Logo } from '../../components/ui/Logo';
import { fetchPublicPassport } from '../../features/passport/passportApi';

const TYPE_LABELS = {
  PROJECT: 'Dự án',
  CERTIFICATE: 'Chứng chỉ',
  ACTIVITY: 'Hoạt động',
  INTERNSHIP_EVALUATION: 'Đánh giá thực tập',
};

export function PublicPassportPage() {
  const { code } = useParams();
  const [passport, setPassport] = useState(null);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      setIsLoading(true);
      setError('');
      try {
        const res = await fetchPublicPassport(code);
        if (!active) return;
        setPassport(res.data.passport);
        const qr = await QRCode.toDataURL(window.location.href, {
          width: 140,
          margin: 1,
        });
        if (active) setQrDataUrl(qr);
      } catch (err) {
        if (active) {
          setError(err.message || 'Không tìm thấy Skill Passport.');
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [code]);

  return (
    <div className="min-h-screen bg-background text-brand-text">
      <header className="bg-white border-b border-slate-200 h-16 px-4 sm:px-6 flex items-center justify-between max-w-full">
        <div className="max-w-5xl w-full mx-auto flex items-center justify-between">
          <Logo to="/" />
          <Link to="/" className="text-xs font-semibold text-primary hover:underline">
            Trang chủ EduFlow
          </Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
        {isLoading ? (
          <Card className="p-12 flex flex-col items-center justify-center text-slate-500 gap-2">
            <Loader2 className="w-6 h-6 animate-spin text-primary" aria-hidden="true" />
            <p className="text-sm">Đang tải hồ sơ Skill Passport...</p>
          </Card>
        ) : error ? (
          <Card className="p-8 text-center space-y-3">
            <h1 className="font-display font-bold text-xl text-brand-text">
              Không thể hiển thị Skill Passport
            </h1>
            <p className="text-sm text-slate-600">{error}</p>
          </Card>
        ) : (
          <div className="space-y-6">
            <Card className="p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-secondary bg-light-blue px-2.5 py-1 rounded">
                    {passport.publicCode}
                  </span>
                  <Badge variant="accent">Skill Passport</Badge>
                </div>
                <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-brand-text">
                  {passport.student.fullName}
                </h1>
                <p className="text-sm text-slate-600">
                  {[
                    passport.student.major,
                    passport.student.cohort,
                    passport.student.organization?.name,
                  ]
                    .filter(Boolean)
                    .join(' • ')}
                </p>
                {passport.headline && (
                  <p className="text-sm text-slate-700 pt-1">{passport.headline}</p>
                )}
              </div>

              {qrDataUrl && (
                <div className="shrink-0 flex flex-col items-center">
                  <img
                    src={qrDataUrl}
                    alt="Mã QR hồ sơ"
                    className="w-28 h-28 rounded-xl border border-slate-200 p-1 bg-white"
                  />
                </div>
              )}
            </Card>

            {passport.skills?.length > 0 && (
              <Card className="p-6">
                <h2 className="font-display font-bold text-sm text-slate-500 mb-3">
                  Kỹ năng
                </h2>
                <div className="flex flex-wrap gap-2">
                  {passport.skills.map((skill) => (
                    <Badge key={skill} variant="neutral">
                      {skill}
                    </Badge>
                  ))}
                </div>
              </Card>
            )}

            <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-200 overflow-hidden">
              <div className="px-6 py-4 bg-slate-50 border-b border-slate-200">
                <h2 className="font-display font-bold text-base text-brand-text">
                  Minh chứng năng lực ({passport.items?.length || 0})
                </h2>
              </div>
              {passport.items?.length === 0 ? (
                <p className="p-6 text-sm text-slate-500">
                  Sinh viên chưa công khai minh chứng nào.
                </p>
              ) : (
                passport.items.map((item) => {
                  const verified = item.verificationStatus === 'VERIFIED';
                  return (
                    <div key={item.id} className="p-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2">
                          <Award className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
                          <span className="text-xs font-semibold text-slate-500">
                            {TYPE_LABELS[item.type] || item.type}
                          </span>
                        </div>
                        <h3 className="font-display font-bold text-base text-brand-text">
                          {item.title}
                        </h3>
                        {item.issuer && (
                          <p className="text-xs text-slate-600">
                            Đơn vị cấp: {item.issuer}
                          </p>
                        )}
                        {verified && (
                          <p className="text-xs text-accent-700 font-medium">
                            Đơn vị xác thực:{' '}
                            {item.verifiedBy?.organization?.name ||
                              item.issuer ||
                              'Nhà trường'}
                            {item.verifiedAt
                              ? ` • Ngày xác thực: ${new Date(
                                  item.verifiedAt
                                ).toLocaleDateString('vi-VN')}`
                              : ''}
                          </p>
                        )}
                        {item.description && (
                          <p className="text-sm text-slate-600">{item.description}</p>
                        )}
                        {item.evidenceUrl && (
                          <a
                            href={item.evidenceUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                          >
                            Xem liên kết minh chứng
                            <ExternalLink className="w-3 h-3" aria-hidden="true" />
                          </a>
                        )}
                      </div>

                      <Badge
                        variant={verified ? 'accent' : 'warning'}
                        className="shrink-0 self-start"
                      >
                        {verified ? (
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        {verified ? 'Đã xác thực' : 'Chờ xác thực'}
                      </Badge>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
