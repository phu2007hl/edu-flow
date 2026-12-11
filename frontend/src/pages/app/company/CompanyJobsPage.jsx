import { useCallback, useEffect, useState } from 'react';
import { z } from 'zod';
import {
  Briefcase,
  Download,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Input } from '../../../components/ui/Input';
import { Modal } from '../../../components/ui/Modal';
import { Toast } from '../../../components/ui/Toast';
import { useAuth } from '../../../features/auth/AuthContext';
import {
  createJob,
  deleteJob,
  downloadCV,
  fetchJobApplications,
  fetchJobs,
  fetchTargetSchools,
  updateApplicationStatus,
  updateJob,
} from '../../../features/recruitment/recruitmentApi';
import { createInternshipEvaluation } from '../../../features/passport/passportApi';

const JOB_STATUS_INFO = {
  PENDING: { label: 'Chờ Khoa duyệt', variant: 'warning' },
  APPROVED: { label: 'Đã duyệt', variant: 'accent' },
  REJECTED: { label: 'Bị từ chối', variant: 'danger' },
  CLOSED: { label: 'Đã đóng', variant: 'neutral' },
};

const APP_STATUS_OPTIONS = [
  { value: 'SUBMITTED', label: 'Mới nộp' },
  { value: 'REVIEWING', label: 'Đang xem xét' },
  { value: 'INTERVIEW', label: 'Mời phỏng vấn' },
  { value: 'ACCEPTED', label: 'Trúng tuyển' },
  { value: 'REJECTED', label: 'Từ chối' },
];

const jobFormSchema = z.object({
  title: z.string().trim().min(3, 'Tiêu đề tối thiểu 3 ký tự.'),
  schoolId: z.string().min(1, 'Vui lòng chọn Nhà trường tiếp nhận tin.'),
  description: z.string().trim().min(10, 'Mô tả công việc tối thiểu 10 ký tự.'),
  requirements: z.string().trim().optional(),
  benefits: z.string().trim().optional(),
  location: z.string().trim().optional(),
  salaryRange: z.string().trim().optional(),
  jobType: z.enum(['INTERNSHIP', 'PART_TIME', 'FULL_TIME']),
});

export function CompanyJobsPage() {
  const { user } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [schools, setSchools] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingJob, setEditingJob] = useState(null);
  const [form, setForm] = useState({
    title: '',
    schoolId: '',
    description: '',
    requirements: '',
    benefits: '',
    location: '',
    salaryRange: '',
    jobType: 'INTERNSHIP',
  });
  const [formErrors, setFormErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);

  const [applicantsJob, setApplicantsJob] = useState(null);
  const [applicants, setApplicants] = useState([]);
  const [loadingApplicants, setLoadingApplicants] = useState(false);

  const [evalTarget, setEvalTarget] = useState(null);
  const [evalRating, setEvalRating] = useState(5);
  const [evalPeriod, setEvalPeriod] = useState('');
  const [evalComment, setEvalComment] = useState('');
  const [isEvaluating, setIsEvaluating] = useState(false);

  const loadJobs = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const [jobsRes, schoolsRes] = await Promise.all([
        fetchJobs(),
        fetchTargetSchools(),
      ]);
      setJobs(jobsRes.data.items);
      setSchools(schoolsRes.data.items);
    } catch (err) {
      setError(err.message || 'Không thể tải danh sách tin tuyển dụng.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  function openCreateModal() {
    setEditingJob(null);
    setForm({
      title: '',
      schoolId: schools[0]?.id || '',
      description: '',
      requirements: '',
      benefits: '',
      location: '',
      salaryRange: '',
      jobType: 'INTERNSHIP',
    });
    setFormErrors({});
    setFormOpen(true);
  }

  function openEditModal(job) {
    setEditingJob(job);
    setForm({
      title: job.title || '',
      schoolId: job.schoolId || schools[0]?.id || '',
      description: job.description || '',
      requirements: job.requirements || '',
      benefits: job.benefits || '',
      location: job.location || '',
      salaryRange: job.salaryRange || '',
      jobType: job.jobType || 'INTERNSHIP',
    });
    setFormErrors({});
    setFormOpen(true);
  }

  async function handleCloseJob(job) {
    try {
      await updateJob(job.id, { status: 'CLOSED' });
      setToast({ message: 'Đã đóng tin tuyển dụng.', type: 'success' });
      await loadJobs();
    } catch (err) {
      setToast({
        message: err.message || 'Không thể đóng tin tuyển dụng.',
        type: 'error',
      });
    }
  }

  async function handleSaveJob(e) {
    e.preventDefault();
    setFormErrors({});
    const parsed = jobFormSchema.safeParse(form);
    if (!parsed.success) {
      const next = {};
      for (const issue of parsed.error.issues) {
        next[issue.path[0]] = issue.message;
      }
      setFormErrors(next);
      return;
    }

    setIsSaving(true);
    try {
      if (editingJob) {
        await updateJob(editingJob.id, parsed.data);
        setToast({ message: 'Đã cập nhật tin tuyển dụng.', type: 'success' });
      } else {
        await createJob(parsed.data);
        setToast({
          message: 'Đã đăng tin mới. Tin đang chờ Khoa kiểm duyệt.',
          type: 'success',
        });
      }
      setFormOpen(false);
      await loadJobs();
    } catch (err) {
      setToast({
        message: err.message || 'Không thể lưu tin tuyển dụng.',
        type: 'error',
      });
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDeleteJob(job) {
    try {
      await deleteJob(job.id);
      setToast({ message: 'Đã xóa tin tuyển dụng.', type: 'success' });
      await loadJobs();
    } catch (err) {
      setToast({
        message: err.message || 'Không thể xóa tin tuyển dụng.',
        type: 'error',
      });
    }
  }

  async function openApplicants(job) {
    setApplicantsJob(job);
    setLoadingApplicants(true);
    try {
      const res = await fetchJobApplications(job.id);
      setApplicants(res.data.items);
    } catch (err) {
      setToast({
        message: err.message || 'Không thể tải danh sách ứng viên.',
        type: 'error',
      });
    } finally {
      setLoadingApplicants(false);
    }
  }

  async function handleStatusChange(appId, status, companyNote) {
    try {
      await updateApplicationStatus(appId, { status, companyNote });
      setApplicants((prev) =>
        prev.map((a) => (a.id === appId ? { ...a, status } : a))
      );
      setToast({ message: 'Đã cập nhật trạng thái ứng viên.', type: 'success' });
    } catch (err) {
      setToast({
        message: err.message || 'Không thể cập nhật trạng thái.',
        type: 'error',
      });
    }
  }

  async function handleEvaluationSubmit(e) {
    e.preventDefault();
    if (evalComment.trim().length < 5) {
      setToast({
        message: 'Vui lòng nhập nhận xét thực tập (tối thiểu 5 ký tự).',
        type: 'error',
      });
      return;
    }
    setIsEvaluating(true);
    try {
      await createInternshipEvaluation({
        applicationId: evalTarget.id,
        rating: Number(evalRating),
        comment: evalComment.trim(),
        period: evalPeriod.trim(),
      });
      setApplicants((prev) =>
        prev.map((a) =>
          a.id === evalTarget.id
            ? { ...a, evaluation: { rating: Number(evalRating) } }
            : a
        )
      );
      setToast({
        message:
          'Đã gửi đánh giá thực tập và ghi nhận minh chứng xác thực lên Skill Passport.',
        type: 'success',
      });
      setEvalTarget(null);
      setEvalComment('');
      setEvalPeriod('');
    } catch (err) {
      setToast({
        message: err.message || 'Không thể gửi đánh giá.',
        type: 'error',
      });
    } finally {
      setIsEvaluating(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-brand-text">
            Tin tuyển dụng & Ứng viên
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Đăng tin thực tập gửi Khoa duyệt, xem Skill Passport và cập nhật
            trạng thái ứng tuyển.
          </p>
        </div>
        <Button onClick={openCreateModal}>
          <Plus className="w-4 h-4" aria-hidden="true" />
          Đăng tin mới
        </Button>
      </div>

      {isLoading ? (
        <Card className="p-12 flex flex-col items-center justify-center text-slate-500 gap-2">
          <Loader2 className="w-6 h-6 animate-spin text-primary" aria-hidden="true" />
          <p className="text-sm">Đang tải danh sách tin tuyển dụng...</p>
        </Card>
      ) : error ? (
        <Card className="p-6 text-center space-y-3">
          <p className="text-sm text-rose-600">{error}</p>
          <Button variant="outline" size="sm" onClick={loadJobs}>
            Thử lại
          </Button>
        </Card>
      ) : jobs.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="Chưa có tin tuyển dụng nào"
          description="Đăng tin thực tập đầu tiên để gửi tới Khoa kiểm duyệt và tiếp cận sinh viên."
          action={
            <Button size="sm" onClick={openCreateModal}>
              Đăng tin mới
            </Button>
          }
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-200 overflow-hidden">
          {jobs.map((job) => {
            const st = JOB_STATUS_INFO[job.status] || JOB_STATUS_INFO.PENDING;
            const lockedDemo = user?.isDemo && job.isDemo;
            return (
              <div
                key={job.id}
                className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={st.variant}>{st.label}</Badge>
                    <Badge variant="neutral">{job.jobType}</Badge>
                    {job.isDemo && <Badge variant="neutral">Dữ liệu mẫu</Badge>}
                  </div>
                  <h2 className="font-display font-bold text-base text-brand-text">
                    {job.title}
                  </h2>
                  <p className="text-sm text-slate-600">
                    {job.school?.name ? `Gửi tới: ${job.school.name} • ` : ''}
                    {job.location || 'Chưa ghi địa điểm'} •{' '}
                    {job.salaryRange || 'Thỏa thuận'}
                  </p>
                  {job.status === 'REJECTED' && job.rejectionReason && (
                    <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-1.5 inline-block">
                      Lý do từ chối: {job.rejectionReason}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openApplicants(job)}
                  >
                    <Users className="w-4 h-4" aria-hidden="true" />
                    Ứng viên ({job._count?.applications || 0})
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={lockedDemo}
                    title={
                      lockedDemo
                        ? 'Tài khoản demo không thể sửa dữ liệu mẫu'
                        : 'Sửa tin'
                    }
                    onClick={() => openEditModal(job)}
                  >
                    <Pencil className="w-4 h-4" aria-hidden="true" />
                    Sửa
                  </Button>
                  {job.status === 'APPROVED' && (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={lockedDemo}
                      onClick={() => handleCloseJob(job)}
                    >
                      Đóng tin
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={lockedDemo || (job._count?.applications || 0) > 0}
                    title={
                      lockedDemo
                        ? 'Tài khoản demo không thể xóa dữ liệu mẫu'
                        : (job._count?.applications || 0) > 0
                          ? 'Tin đã có ứng viên, chỉ có thể đóng tin'
                          : 'Xóa tin'
                    }
                    onClick={() => handleDeleteJob(job)}
                    className="text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                    Xóa
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal tạo/sửa tin */}
      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingJob ? 'Cập nhật tin tuyển dụng' : 'Đăng tin tuyển dụng mới'}
      >
        <form onSubmit={handleSaveJob} className="space-y-4" noValidate>
          <Input
            label="Tiêu đề vị trí"
            name="jobTitle"
            placeholder="Thực tập sinh Frontend ReactJS"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            error={formErrors.title}
          />
          <div>
            <label
              htmlFor="jobSchoolSelect"
              className="block text-sm font-medium text-brand-text mb-1.5"
            >
              Nhà trường tiếp nhận & kiểm duyệt tin
            </label>
            <select
              id="jobSchoolSelect"
              value={form.schoolId}
              onChange={(e) => setForm({ ...form, schoolId: e.target.value })}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-brand-text focus:border-primary focus:outline-none"
            >
              {schools.length === 0 && (
                <option value="">Chưa có Nhà trường được duyệt</option>
              )}
              {schools.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            {formErrors.schoolId && (
              <p className="mt-1 text-xs text-rose-600">{formErrors.schoolId}</p>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select
              value={form.jobType}
              onChange={(e) => setForm({ ...form, jobType: e.target.value })}
              aria-label="Hình thức làm việc"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-brand-text focus:border-primary focus:outline-none"
            >
              <option value="INTERNSHIP">Thực tập</option>
              <option value="PART_TIME">Bán thời gian</option>
              <option value="FULL_TIME">Toàn thời gian</option>
            </select>
            <Input
              name="jobLocation"
              placeholder="Địa điểm (VD: Quận 1, TP.HCM)"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
            />
            <Input
              name="jobSalary"
              placeholder="Phụ cấp / Mức lương"
              value={form.salaryRange}
              onChange={(e) =>
                setForm({ ...form, salaryRange: e.target.value })
              }
            />
          </div>
          <div>
            <label
              htmlFor="jobDescription"
              className="block text-sm font-medium text-brand-text mb-1.5"
            >
              Mô tả công việc
            </label>
            <textarea
              id="jobDescription"
              rows={4}
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-brand-text focus:border-primary focus:outline-none"
            />
            {formErrors.description && (
              <p className="mt-1 text-xs text-rose-600">
                {formErrors.description}
              </p>
            )}
          </div>
          <div>
            <label
              htmlFor="jobRequirements"
              className="block text-sm font-medium text-brand-text mb-1.5"
            >
              Yêu cầu ứng viên
            </label>
            <textarea
              id="jobRequirements"
              rows={2}
              value={form.requirements}
              onChange={(e) =>
                setForm({ ...form, requirements: e.target.value })
              }
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-brand-text focus:border-primary focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setFormOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" isLoading={isSaving}>
              {editingJob ? 'Lưu thay đổi' : 'Gửi Khoa duyệt'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal danh sách ứng viên */}
      <Modal
        isOpen={Boolean(applicantsJob)}
        onClose={() => setApplicantsJob(null)}
        title={`Ứng viên: ${applicantsJob?.title || ''}`}
        maxWidth="max-w-3xl"
      >
        {loadingApplicants ? (
          <div className="py-10 flex justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-primary" aria-hidden="true" />
          </div>
        ) : applicants.length === 0 ? (
          <p className="text-sm text-slate-500 text-center py-8">
            Chưa có sinh viên nào ứng tuyển vào vị trí này.
          </p>
        ) : (
          <div className="divide-y divide-slate-200">
            {applicants.map((app) => (
              <div
                key={app.id}
                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <p className="font-display font-bold text-base text-brand-text">
                    {app.student.fullName}{' '}
                    {app.student.studentCode && (
                      <span className="text-xs font-normal text-slate-500">
                        ({app.student.studentCode})
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-slate-600">
                    {app.student.major || 'Chưa rõ ngành'} •{' '}
                    {app.student.email}
                  </p>
                  {app.student.skillPassport && (
                    <p className="text-xs text-accent-700 font-medium">
                      Skill Passport: {app.student.skillPassport.publicCode} (
                      {app.student.skillPassport.items?.length || 0} minh chứng
                      đã xác thực)
                    </p>
                  )}
                  {app.coverLetter && (
                    <p className="text-xs text-slate-600 italic">
                      “{app.coverLetter}”
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {app.cv && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => downloadCV(app.cv.id, app.cv.fileName)}
                    >
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      CV
                    </Button>
                  )}
                  <select
                    value={app.status}
                    onChange={(e) =>
                      handleStatusChange(app.id, e.target.value, app.companyNote)
                    }
                    aria-label={`Cập nhật trạng thái ${app.student.fullName}`}
                    className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-brand-text focus:border-primary focus:outline-none"
                  >
                    {APP_STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  {app.status === 'ACCEPTED' &&
                    (app.evaluation ? (
                      <Badge variant="accent">Đã đánh giá</Badge>
                    ) : (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setEvalTarget(app);
                          setEvalRating(5);
                          setEvalPeriod('');
                          setEvalComment('');
                        }}
                      >
                        Đánh giá
                      </Button>
                    ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </Modal>

      {/* Modal đánh giá thực tập */}
      <Modal
        isOpen={Boolean(evalTarget)}
        onClose={() => setEvalTarget(null)}
        title={`Đánh giá thực tập: ${evalTarget?.student?.fullName || ''}`}
      >
        <form onSubmit={handleEvaluationSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="evalRating"
                className="block text-sm font-medium text-brand-text mb-1.5"
              >
                Mức độ hoàn thành (1–5)
              </label>
              <select
                id="evalRating"
                value={evalRating}
                onChange={(e) => setEvalRating(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-brand-text focus:border-primary focus:outline-none"
              >
                <option value={5}>5 / 5 – Xuất sắc</option>
                <option value={4}>4 / 5 – Tốt</option>
                <option value={3}>3 / 5 – Đạt yêu cầu</option>
                <option value={2}>2 / 5 – Cần cải thiện</option>
                <option value={1}>1 / 5 – Chưa đạt</option>
              </select>
            </div>
            <Input
              label="Kỳ thực tập"
              name="evalPeriod"
              placeholder="VD: Hè 2026 (3 tháng)"
              value={evalPeriod}
              onChange={(e) => setEvalPeriod(e.target.value)}
            />
          </div>
          <div>
            <label
              htmlFor="evalComment"
              className="block text-sm font-medium text-brand-text mb-1.5"
            >
              Nhận xét chi tiết (tự động gắn vào Skill Passport)
            </label>
            <textarea
              id="evalComment"
              rows={3}
              placeholder="Nhận xét về thái độ, kỹ năng chuyên môn và kết quả công việc..."
              value={evalComment}
              onChange={(e) => setEvalComment(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-brand-text focus:border-primary focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setEvalTarget(null)}>
              Hủy
            </Button>
            <Button type="submit" isLoading={isEvaluating}>
              Gửi đánh giá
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
