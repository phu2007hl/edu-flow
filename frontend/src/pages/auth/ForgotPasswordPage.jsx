import { Link } from 'react-router-dom';
import { ArrowLeft, Clock } from 'lucide-react';
import { Logo } from '../../components/ui/Logo';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';

export function ForgotPasswordPage() {
  return (
    <div className="min-h-screen bg-background flex flex-col justify-center py-10 px-4 sm:px-6">
      <div className="max-w-md w-full mx-auto space-y-5">
        <div className="flex items-center justify-between">
          <Logo to="/" />
          <Badge variant="warning">Sắp ra mắt</Badge>
        </div>

        <Card className="p-6 sm:p-8 space-y-4">
          <div className="w-11 h-11 rounded-xl bg-light-blue text-primary flex items-center justify-center">
            <Clock className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="font-display font-bold text-2xl text-brand-text">
              Khôi phục mật khẩu qua Email
            </h1>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Tính năng gửi email đặt lại mật khẩu tự động hiện chưa kích hoạt
              dịch vụ gửi thư (Sắp ra mắt). Nếu bạn cần hỗ trợ tài khoản, vui
              lòng liên hệ quản trị viên hệ thống.
            </p>
          </div>

          <Link to="/login" className="block pt-2">
            <Button className="w-full">
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              Quay lại Đăng nhập
            </Button>
          </Link>
        </Card>
      </div>
    </div>
  );
}
