import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { Logo } from '../../components/ui/Logo';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { apiRequest } from '../../services/api';
import { forgotPasswordSchema } from '../../features/auth/authSchemas';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) {
      setError(parsed.error.issues[0].message);
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await apiRequest(
        '/auth/forgot-password',
        {
          method: 'POST',
          body: JSON.stringify(parsed.data),
        },
        { skipAuthRefresh: true }
      );
      setSuccessMsg(res.message);
    } catch (err) {
      setError(err.message || 'Không thể gửi yêu cầu.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-background flex flex-col justify-center py-12 px-4 sm:px-6">
      <div className="max-w-md w-full mx-auto">
        <div className="flex justify-center mb-6">
          <Logo to="/" />
        </div>

        <Card className="p-6 sm:p-8">
          <div className="text-center mb-6">
            <h1 className="font-display font-bold text-2xl text-brand-text">
              Khôi phục mật khẩu
            </h1>
            <p className="mt-1.5 text-sm text-slate-500">
              Nhập email đã đăng ký để nhận hướng dẫn đặt lại mật khẩu.
            </p>
          </div>

          {successMsg ? (
            <div className="rounded-2xl border border-accent/30 bg-accent-50 p-5 text-center space-y-3">
              <CheckCircle2 className="w-8 h-8 text-accent-600 mx-auto" aria-hidden="true" />
              <p className="text-sm text-slate-700">{successMsg}</p>
              <Link to="/login" className="inline-block">
                <Button size="sm">Quay lại Đăng nhập</Button>
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <Input
                label="Email"
                name="email"
                type="email"
                placeholder="name@domain.vn"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={error}
              />
              <Button type="submit" className="w-full" isLoading={isSubmitting}>
                Gửi yêu cầu
              </Button>
            </form>
          )}

          <p className="mt-6 text-center text-sm text-slate-500">
            <Link to="/login" className="font-semibold text-primary hover:underline">
              ← Quay lại đăng nhập
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
}
