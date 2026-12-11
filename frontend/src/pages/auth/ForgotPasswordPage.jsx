import { Link } from 'react-router-dom';
import { Clock } from 'lucide-react';
import { Logo } from '../../components/ui/Logo';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';

export function ForgotPasswordPage() {
  return (
    <div className="min-h-screen bg-background flex flex-col justify-center py-12 px-4 sm:px-6">
      <div className="max-w-md w-full mx-auto">
        <div className="flex justify-center mb-6">
          <Logo to="/" />
        </div>

        <Card className="p-6 sm:p-8 text-center">
          <div className="w-12 h-12 rounded-2xl bg-light-blue text-primary flex items-center justify-center mx-auto mb-4">
            <Clock className="w-6 h-6" aria-hidden="true" />
          </div>
          <Badge variant="warning" className="mb-3">
            Sắp ra mắt
          </Badge>
          <h1 className="font-display font-bold text-2xl text-brand-text">
            Khôi phục mật khẩu qua Email
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Tính năng gửi email đặt lại mật khẩu tự động hiện chưa kích hoạt dịch
            vụ gửi thư và đang trong lộ trình hoàn thiện (Sắp ra mắt). Nếu bạn
            cần hỗ trợ tài khoản, vui lòng liên hệ quản trị viên hệ thống.
          </p>

          <div className="mt-6">
            <Link to="/login">
              <Button className="w-full">Quay lại Đăng nhập</Button>
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
