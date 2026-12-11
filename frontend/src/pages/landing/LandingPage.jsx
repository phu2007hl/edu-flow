import { Link } from 'react-router-dom';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';

export function LandingPage() {
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
      <Card className="p-8 sm:p-12 text-center bg-gradient-to-br from-white via-white to-light-blue">
        <Badge variant="primary" className="mb-4">
          <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
          Nền tảng B2B2C EduFlow – Giai đoạn 1 (Nền tảng & Xác thực)
        </Badge>
        <h1 className="font-display font-extrabold text-3xl sm:text-5xl text-brand-text tracking-tight max-w-3xl mx-auto">
          EduFlow – Một nền tảng, kết nối toàn diện nhà trường, doanh nghiệp và sinh viên.
        </h1>
        <p className="mt-4 text-base sm:text-lg text-slate-600 max-w-2xl mx-auto">
          Hệ thống xác thực, phân quyền theo vai trò và cơ sở dữ liệu đã sẵn sàng.
          Giao diện Landing Page đầy đủ sẽ được chuyển đổi ở Giai đoạn 2.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link to="/register">
            <Button size="lg">
              Trải nghiệm EduFlow
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Button>
          </Link>
          <Link to="/login">
            <Button variant="outline" size="lg">
              Đăng nhập / Dùng thử demo
            </Button>
          </Link>
        </div>
      </Card>
    </section>
  );
}
