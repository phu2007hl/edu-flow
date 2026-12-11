import { useEffect, useState } from 'react';
import { Award, BarChart3, Briefcase, CalendarDays, Download, FileText } from 'lucide-react';
import { Card } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { Toast } from '../../../components/ui/Toast';
import {
  downloadSchoolReportCsv,
  fetchSchoolReport,
} from '../../../features/stage4/stage4Api';

export function SchoolReportsPage() {
  const [toast, setToast] = useState(null);
  const showToast = (message, type = 'success') => setToast({ message, type });
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        setLoading(true);
        const res = await fetchSchoolReport();
        if (mounted) setReport(res.data || null);
      } catch (err) {
        if (mounted) setError(err.message || 'Không thể tải báo cáo thống kê.');
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, []);

  async function handleExportCsv() {
    try {
      setExporting(true);
      await downloadSchoolReportCsv();
      showToast('Đã xuất báo cáo CSV.', 'success');
    } catch (err) {
      showToast(err.message || 'Không thể xuất CSV.', 'error');
    } finally {
      setExporting(false);
    }
  }

  const barRows = report
    ? [
        {
          label: 'MOU đang hiệu lực / Tổng MOU',
          value: report.partnerships.active,
          total: Math.max(1, report.partnerships.total),
          display: `${report.partnerships.active}/${report.partnerships.total}`,
        },
        {
          label: 'Điểm danh / Đăng ký sự kiện',
          value: report.events.checkins,
          total: Math.max(1, report.events.registrations),
          display: `${report.events.checkins}/${report.events.registrations}`,
        },
        {
          label: 'Tin đã duyệt / Tổng tin gửi về trường',
          value: report.recruitment.approvedJobs,
          total: Math.max(1, report.recruitment.totalJobs),
          display: `${report.recruitment.approvedJobs}/${report.recruitment.totalJobs}`,
        },
        {
          label: 'Sinh viên trúng tuyển / Tổng lượt ứng tuyển',
          value: report.recruitment.acceptedApplications,
          total: Math.max(1, report.recruitment.totalApplications),
          display: `${report.recruitment.acceptedApplications}/${report.recruitment.totalApplications} (${report.recruitment.acceptanceRate}%)`,
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Báo cáo thống kê hợp tác & tuyển dụng
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Tổng hợp số liệu thực tế theo thời gian thực của Nhà trường / Khoa và xuất file CSV.
          </p>
        </div>

        <Button onClick={handleExportCsv} disabled={exporting || loading}>
          <Download className="w-4 h-4" />
          {exporting ? 'Đang xuất...' : 'Xuất báo cáo CSV'}
        </Button>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <Card className="p-6 text-sm text-slate-500">Đang tổng hợp số liệu...</Card>
      ) : (
        report && (
          <>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card className="p-5">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <FileText className="w-5 h-5" />
                </div>
                <p className="mt-4 text-2xl font-display font-extrabold text-slate-900">
                  {report.partnerships.total}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Hồ sơ hợp tác ({report.partnerships.active} hiệu lực)
                </p>
              </Card>

              <Card className="p-5">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <CalendarDays className="w-5 h-5" />
                </div>
                <p className="mt-4 text-2xl font-display font-extrabold text-slate-900">
                  {report.events.total}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Sự kiện ({report.events.registrations} đăng ký)
                </p>
              </Card>

              <Card className="p-5">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <Briefcase className="w-5 h-5" />
                </div>
                <p className="mt-4 text-2xl font-display font-extrabold text-slate-900">
                  {report.recruitment.acceptanceRate}%
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Tỷ lệ trúng tuyển ({report.recruitment.acceptedApplications}/
                  {report.recruitment.totalApplications})
                </p>
              </Card>

              <Card className="p-5">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <Award className="w-5 h-5" />
                </div>
                <p className="mt-4 text-2xl font-display font-extrabold text-slate-900">
                  {report.passports.verifiedItems}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Minh chứng Skill Passport đã xác thực
                </p>
              </Card>
            </div>

            <Card className="p-6">
              <div className="flex items-center gap-2 mb-5">
                <BarChart3 className="w-5 h-5 text-indigo-600" />
                <h2 className="font-display font-bold text-slate-900">
                  Biểu đồ tỷ lệ hiệu quả hoạt động
                </h2>
              </div>

              <div className="space-y-4">
                {barRows.map((row) => {
                  const pct = Math.min(100, Math.round((row.value / row.total) * 100));
                  return (
                    <div key={row.label}>
                      <div className="flex items-center justify-between text-xs font-medium mb-1.5">
                        <span className="text-slate-700">{row.label}</span>
                        <span className="text-slate-900 font-semibold">{row.display}</span>
                      </div>
                      <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-indigo-600 transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          </>
        )
      )}
      <Toast
        message={toast?.message}
        type={toast?.type}
        onClose={() => setToast(null)}
      />
    </div>
  );
}
