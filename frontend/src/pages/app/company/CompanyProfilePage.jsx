import { useEffect, useState } from 'react';
import { Building2, Save } from 'lucide-react';
import { Card } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Toast } from '../../../components/ui/Toast';
import {
  fetchCompanyProfile,
  updateCompanyProfile,
} from '../../../features/stage4/stage4Api';

export function CompanyProfilePage() {
  const [toast, setToast] = useState(null);
  const showToast = (message, type = 'success') => setToast({ message, type });
  const [form, setForm] = useState({
    name: '',
    industry: '',
    address: '',
    website: '',
    taxCode: '',
    description: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        setLoading(true);
        const res = await fetchCompanyProfile();
        const org = res.data?.organization;
        if (mounted && org) {
          setForm({
            name: org.name || '',
            industry: org.industry || '',
            address: org.address || '',
            website: org.website || '',
            taxCode: org.taxCode || '',
            description: org.description || '',
          });
        }
      } catch (err) {
        if (mounted) setError(err.message || 'Không thể tải hồ sơ doanh nghiệp.');
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      setSaving(true);
      await updateCompanyProfile(form);
      showToast('Đã cập nhật hồ sơ doanh nghiệp.', 'success');
    } catch (err) {
      showToast(err.message || 'Không thể lưu hồ sơ doanh nghiệp.', 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900">
          Hồ sơ doanh nghiệp
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Thông tin giới thiệu đơn vị hiển thị cho Nhà trường và Sinh viên khi xem tin tuyển dụng.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <Card className="p-6 text-sm text-slate-500">Đang tải hồ sơ doanh nghiệp...</Card>
      ) : (
        <Card className="p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
              <Building2 className="w-5 h-5 text-indigo-600" />
              <h2 className="font-display font-bold text-slate-900">
                Thông tin tổ chức
              </h2>
            </div>

            <Input
              label="Tên doanh nghiệp"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />

            <div className="grid sm:grid-cols-2 gap-4">
              <Input
                label="Lĩnh vực hoạt động"
                value={form.industry}
                onChange={(e) => setForm({ ...form, industry: e.target.value })}
                placeholder="VD: Công nghệ thông tin / FinTech"
              />
              <Input
                label="Mã số thuế"
                value={form.taxCode}
                onChange={(e) => setForm({ ...form, taxCode: e.target.value })}
                placeholder="VD: 0312345678"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <Input
                label="Website"
                value={form.website}
                onChange={(e) => setForm({ ...form, website: e.target.value })}
                placeholder="https://example.com"
              />
              <Input
                label="Địa chỉ"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="Quận / Thành phố"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Giới thiệu doanh nghiệp
              </label>
              <textarea
                rows={4}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Mô tả văn hóa, định hướng thực tập và cơ hội nghề nghiệp..."
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="pt-2 flex justify-end">
              <Button type="submit" disabled={saving}>
                <Save className="w-4 h-4" />
                {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
              </Button>
            </div>
          </form>
        </Card>
      )}
      <Toast
        message={toast?.message}
        type={toast?.type}
        onClose={() => setToast(null)}
      />
    </div>
  );
}
