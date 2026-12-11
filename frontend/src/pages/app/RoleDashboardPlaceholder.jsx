import { Layers } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/EmptyState';
import { useAuth } from '../../features/auth/AuthContext';

export function RoleDashboardPlaceholder({ title, subtitle, moduleName }) {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-brand-text">{title}</h1>
          <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="primary">Vai trò: {user?.role}</Badge>
          {user?.isDemo && <Badge variant="warning">Tài khoản demo</Badge>}
        </div>
      </div>

      <Card className="p-6">
        <EmptyState
          icon={Layers}
          title={
            moduleName
              ? `Phân hệ "${moduleName}" đang ở lộ trình Giai đoạn 3–4`
              : 'Không gian làm việc đã sẵn sàng'
          }
          description="Hệ thống đăng nhập JWT, làm mới phiên qua httpOnly cookie và phân quyền theo vai trò đã hoạt động. Các chức năng nghiệp vụ chi tiết sẽ được triển khai ở các giai đoạn tiếp theo."
        />
      </Card>
    </div>
  );
}
