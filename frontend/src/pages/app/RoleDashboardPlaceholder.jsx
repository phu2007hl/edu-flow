import { Clock } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { useAuth } from '../../features/auth/AuthContext';

export function RoleDashboardPlaceholder({ title, subtitle, moduleName }) {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-brand-text">{title}</h1>
          <p className="mt-1 text-sm text-slate-600">{subtitle}</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="primary">Vai trò: {user?.role}</Badge>
          {user?.isDemo && <Badge variant="warning">Tài khoản demo</Badge>}
        </div>
      </div>

      <Card className="p-8 text-center">
        <div className="max-w-md mx-auto flex flex-col items-center">
          <div className="w-12 h-12 rounded-2xl bg-light-blue text-primary flex items-center justify-center mb-4">
            <Clock className="w-6 h-6" aria-hidden="true" />
          </div>
          <Badge variant="warning" className="mb-3">
            Sắp ra mắt
          </Badge>
          <h2 className="font-display font-bold text-lg text-brand-text">
            {moduleName ? `${moduleName} — Sắp ra mắt` : 'Phân hệ nghiệp vụ — Sắp ra mắt'}
          </h2>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Chức năng này đang được hoàn thiện ở các giai đoạn tiếp theo (Giai
            đoạn 3–4). Bạn đã đăng nhập thành công với đúng quyền truy cập của
            vai trò {user?.role}.
          </p>
        </div>
      </Card>
    </div>
  );
}
