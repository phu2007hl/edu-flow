import { useCallback, useEffect, useState } from 'react';
import {
  Briefcase,
  CheckCircle2,
  Download,
  FileText,
  Loader2,
  Search,
  Send,
  Trash2,
  Upload,
} from 'lucide-react';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Input } from '../../../components/ui/Input';
import { Modal } from '../../../components/ui/Modal';
import { Toast } from '../../../components/ui/Toast';
import {
  applyToJob,
  deleteCV,
  downloadCV,
  fetchJobs,
  fetchMyApplications,
  fetchMyCVs,
  uploadCV,
  withdrawApplication,
} from '../../../features/recruitment/recruitmentApi';

const APP_STATUS_BADGE = {
  SUBMITTED: { label: 'Đã nộp hồ sơ', variant: 'neutral' },
  REVIEWING: { label: 'Đang xem xét', variant: 'primary' },
  INTERVIEW: { label: 'Mời phỏng vấn', variant: 'warning' },
  ACCEPTED: { label: 'Trúng tuyển', variant: 'accent' },
  REJECTED: { label: 'Chưa phù hợp', variant: 'danger' },
};

export function StudentJobsPage() {
  const [activeTab, setActiveTab] = useState('jobs');
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [cvs, setCvs] = useState([]);
  const [q, setQ] = useState('');

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);

  // Apply modal
  const [applyTarget, setApplyTarget] = useState(null);
  const [selectedCvId, setSelectedCvId] = useState('');
  const [coverLetter, setCoverLetter] = useState('');
  const [isApplying, setIsApplying] = useState(false);

  // Upload CV
  const [cvTitle, setCvTitle] = useState('');
  const [cvFile, setCvFile] = useState(null);
  const [isUploadingCv, setIsUploadingCv] = useState(false);

  const loadAll = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const [jobsRes, appsRes, cvsRes] = await Promise.all([
        fetchJobs({ q }),
        fetchMyApplications(),
        fetchMyCVs(),
      ]);
      setJobs(jobsRes.data.items);
      setApplications(appsRes.data.items);
      setCvs(cvsRes.data.items);
    } catch (err) {
      setError(err.message || 'Không thể tải dữ liệu tuyển dụng.');
    } finally {
      setIsLoading(false);
    }
  }, [q]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  function openApplyModal(job) {
    setApplyTarget(job);
    setSelectedCvId(cvs[0]?.id || '');
    setCoverLetter('');
  }

  async function handleApplySubmit(e) {
    e.preventDefault();
    setIsApplying(true);
    try {
      await applyToJob(applyTarget.id, {
        cvId: selectedCvId || null,
        coverLetter,
      });
      setToast({ message: 'Đã nộp hồ sơ ứng tuyển thành công.', type: 'success' });
      setApplyTarget(null);
      await loadAll();
    } catch (err) {
      setToast({
        message: err.message || 'Không thể ứng tuyển.',
        type: 'error',
      });
    } finally {
      setIsApplying(false);
    }
  }

  async function handleUploadCV(e) {
    e.preventDefault();
    if (!cvFile) {
      setToast({
        message: 'Vui lòng chọn tệp CV (PDF, DOC hoặc DOCX).',
        type: 'error',
      });
      return;
    }

    const formData = new FormData();
    formData.append('file', cvFile);
    formData.append('title', cvTitle.trim() || cvFile.name);

    setIsUploadingCv(true);
    try {
      await uploadCV(formData);
      setCvTitle('');
      setCvFile(null);
      setToast({ message: 'Đã tải lên CV thành công.', type: 'success' });
      await loadAll();
    } catch (err) {
      setToast({
        message: err.message || 'Không thể tải lên CV.',
        type: 'error',
      });
    } finally {
      setIsUploadingCv(false);
    }
  }

  async function handleDeleteCV(cvId) {
    try {
      await deleteCV(cvId);
      setToast({ message: 'Đã xóa CV.', type: 'success' });
      await loadAll();
    } catch (err) {
      setToast({ message: err.message || 'Không thể xóa CV.', type: 'error' });
    }
  }

  async function handleWithdraw(appId) {
    try {
      await withdrawApplication(appId);
      setToast({ message: 'Đã rút đơn ứng tuyển.', type: 'success' });
      await loadAll();
    } catch (err) {
      setToast({
        message: err.message || 'Không thể rút đơn ứng tuyển.',
        type: 'error',
      });
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-brand-text">
            Cơ hội thực tập & Việc làm
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Các vị trí dưới đây đã được Khoa kiểm duyệt. Tải lên CV và ứng tuyển
            kèm Skill Passport.
          </p>
        </div>

        <div className="inline-flex flex-wrap gap-1.5 bg-slate-100 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => setActiveTab('jobs')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
              activeTab === 'jobs'
                ? 'bg-white text-primary shadow-sm'
                : 'text-slate-600 hover:text-brand-text'
            }`}
          >
            Tin tuyển dụng ({jobs.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('applications')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
              activeTab === 'applications'
                ? 'bg-white text-primary shadow-sm'
                : 'text-slate-600 hover:text-brand-text'
            }`}
          >
            Đã ứng tuyển ({applications.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('cvs')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
              activeTab === 'cvs'
                ? 'bg-white text-primary shadow-sm'
                : 'text-slate-600 hover:text-brand-text'
            }`}
          >
            CV của tôi ({cvs.length})
          </button>
        </div>
      </div>

      {activeTab === 'jobs' && (
        <Card className="p-4">
          <div className="relative">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              placeholder="Tìm vị trí thực tập, kỹ năng hoặc tên doanh nghiệp..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-3.5 py-2 text-sm text-brand-text focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
        </Card>
      )}

      {isLoading ? (
        <Card className="p-12 flex flex-col items-center justify-center text-slate-500 gap-2">
          <Loader2 className="w-6 h-6 animate-spin text-primary" aria-hidden="true" />
          <p className="text-sm">Đang tải dữ liệu...</p>
        </Card>
      ) : error ? (
        <Card className="p-6 text-center space-y-3">
          <p className="text-sm text-rose-600">{error}</p>
          <Button variant="outline" size="sm" onClick={loadAll}>
            Thử lại
          </Button>
        </Card>
      ) : activeTab === 'jobs' ? (
        jobs.length === 0 ? (
          <EmptyState
            icon={Briefcase}
            title="Chưa có tin tuyển dụng phù hợp"
            description="Thử từ khóa khác hoặc quay lại sau khi Khoa duyệt thêm tin mới."
          />
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-200 overflow-hidden">
            {jobs.map((job) => (
              <div
                key={job.id}
                className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="accent">Đã được Khoa duyệt</Badge>
                    <Badge variant="neutral">{job.jobType}</Badge>
                    {job.isDemo && <Badge variant="neutral">Dữ liệu mẫu</Badge>}
                  </div>
                  <h2 className="font-display font-bold text-base text-brand-text">
                    {job.title}
                  </h2>
                  <p className="text-sm text-slate-600">
                    <strong>{job.company?.name}</strong> •{' '}
                    {job.location || 'Linh hoạt'} •{' '}
                    {job.salaryRange || 'Thỏa thuận'}
                  </p>
                  <p className="text-xs text-slate-500 line-clamp-2">
                    {job.description}
                  </p>
                </div>

                <div className="shrink-0">
                  {job.myApplication ? (
                    <Badge variant="primary">
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Đã ứng tuyển
                    </Badge>
                  ) : (
                    <Button size="sm" onClick={() => openApplyModal(job)}>
                      <Send className="w-4 h-4" aria-hidden="true" />
                      Ứng tuyển ngay
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )
      ) : activeTab === 'applications' ? (
        applications.length === 0 ? (
          <EmptyState
            icon={Briefcase}
            title="Bạn chưa ứng tuyển vị trí nào"
            description="Chọn một vị trí ở tab Tin tuyển dụng để gửi CV và Skill Passport."
          />
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-200 overflow-hidden">
            {applications.map((app) => {
              const st =
                APP_STATUS_BADGE[app.status] || APP_STATUS_BADGE.SUBMITTED;
              return (
                <div
                  key={app.id}
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <h2 className="font-display font-bold text-base text-brand-text">
                      {app.job.title}
                    </h2>
                    <p className="text-sm text-slate-600">
                      {app.job.company?.name} • CV:{' '}
                      {app.cv ? app.cv.title : 'Không đính kèm CV'}
                    </p>
                    {app.companyNote && (
                      <p className="text-xs text-slate-500">
                        Ghi chú từ HR: {app.companyNote}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge variant={st.variant}>{st.label}</Badge>
                    {app.status === 'SUBMITTED' && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleWithdraw(app.id)}
                      >
                        Rút đơn
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : (
        <div className="space-y-5">
          <Card className="p-5">
            <form onSubmit={handleUploadCV} className="space-y-3">
              <p className="text-sm font-semibold text-brand-text">
                Tải lên CV mới (PDF, DOC hoặc DOCX, tối đa 10MB)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  name="cvTitle"
                  placeholder="Tên gợi nhớ (VD: CV Frontend 2026)"
                  value={cvTitle}
                  onChange={(e) => setCvTitle(e.target.value)}
                />
                <input
                  type="file"
                  accept=".pdf,.doc,.docx"
                  onChange={(e) => setCvFile(e.target.files?.[0] || null)}
                  className="text-xs text-slate-600 self-center file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-light-blue file:text-primary"
                />
              </div>
              <Button type="submit" size="sm" isLoading={isUploadingCv}>
                <Upload className="w-4 h-4" aria-hidden="true" />
                Tải lên CV
              </Button>
            </form>
          </Card>

          {cvs.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="Chưa có CV nào"
              description="Tải lên CV PDF hoặc DOCX để đính kèm khi ứng tuyển."
            />
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-200 overflow-hidden">
              {cvs.map((cv) => (
                <div
                  key={cv.id}
                  className="p-4 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <FileText
                      className="w-5 h-5 text-primary shrink-0"
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-brand-text truncate">
                        {cv.title}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {cv.fileName}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => downloadCV(cv.id, cv.fileName)}
                      className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-primary"
                      aria-label={`Tải xuống ${cv.title}`}
                    >
                      <Download className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCV(cv.id)}
                      className="p-2 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                      aria-label={`Xóa ${cv.title}`}
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <Modal
        isOpen={Boolean(applyTarget)}
        onClose={() => setApplyTarget(null)}
        title={`Ứng tuyển: ${applyTarget?.title || ''}`}
      >
        <form onSubmit={handleApplySubmit} className="space-y-4">
          <div>
            <label
              htmlFor="applyCvSelect"
              className="block text-sm font-medium text-brand-text mb-1.5"
            >
              Chọn CV đính kèm
            </label>
            <select
              id="applyCvSelect"
              value={selectedCvId}
              onChange={(e) => setSelectedCvId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-brand-text focus:border-primary focus:outline-none"
            >
              <option value="">Chỉ gửi Skill Passport (không đính kèm CV)</option>
              {cvs.map((cv) => (
                <option key={cv.id} value={cv.id}>
                  {cv.title} ({cv.fileName})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="coverLetter"
              className="block text-sm font-medium text-brand-text mb-1.5"
            >
              Lời nhắn gửi nhà tuyển dụng
            </label>
            <textarea
              id="coverLetter"
              rows={3}
              placeholder="Giới thiệu ngắn về kỹ năng và lịch thực tập mong muốn..."
              value={coverLetter}
              onChange={(e) => setCoverLetter(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-brand-text focus:border-primary focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setApplyTarget(null)}>
              Hủy
            </Button>
            <Button type="submit" isLoading={isApplying}>
              Gửi hồ sơ ứng tuyển
            </Button>
          </div>
        </form>
      </Modal>

      <Toast
        message={toast?.message}
        type={toast?.type}
        onClose={() => setToast(null)}
      />
    </div>
  );
}
