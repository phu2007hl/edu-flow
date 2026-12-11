import { useEffect, useState } from 'react';
import { Calendar, Download, ExternalLink, FileText, Trash2, Upload } from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Badge } from '../../components/ui/Badge';
import {
  deletePartnershipDocument,
  downloadPartnershipDocument,
  uploadPartnershipDocument,
} from './partnershipsApi';
import { fetchMeetings } from '../stage4/stage4Api';

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function PartnershipDocumentsModal({
  partnership,
  onClose,
  onChanged,
  canDeleteSeeded,
}) {
  const [title, setTitle] = useState('');
  const [docType, setDocType] = useState('MOU');
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [relatedMeetings, setRelatedMeetings] = useState([]);

  useEffect(() => {
    if (!partnership?.id) return;
    let mounted = true;
    fetchMeetings({ partnershipId: partnership.id })
      .then((res) => {
        if (mounted) setRelatedMeetings(res.data?.items || []);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [partnership?.id]);

  if (!partnership) return null;

  async function handleUpload(e) {
    e.preventDefault();
    setError('');
    if (!file) {
      setError('Vui lòng chọn tệp PDF, DOCX hoặc ảnh để tải lên.');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('title', title.trim() || file.name);
    formData.append('type', docType);

    setIsUploading(true);
    try {
      await uploadPartnershipDocument(partnership.id, formData);
      setTitle('');
      setFile(null);
      await onChanged();
    } catch (err) {
      setError(err.message || 'Tải lên tài liệu thất bại.');
    } finally {
      setIsUploading(false);
    }
  }

  async function handleDelete(docId) {
    setError('');
    try {
      await deletePartnershipDocument(partnership.id, docId);
      await onChanged();
    } catch (err) {
      setError(err.message || 'Không thể xóa tài liệu.');
    }
  }

  async function handleDownload(doc) {
    setError('');
    try {
      await downloadPartnershipDocument(partnership.id, doc.id, doc.fileName);
    } catch (err) {
      setError(err.message || 'Không thể tải xuống tài liệu.');
    }
  }

  return (
    <Modal
      isOpen={Boolean(partnership)}
      onClose={onClose}
      title={`Tài liệu đính kèm: ${partnership.code}`}
    >
      <div className="space-y-5">
        {error && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
          >
            {error}
          </div>
        )}

        <form
          onSubmit={handleUpload}
          className="rounded-xl border border-slate-200 bg-background p-4 space-y-3"
        >
          <p className="text-sm font-semibold text-brand-text">
            Tải lên tài liệu mới (PDF, DOC/DOCX, PNG/JPG, tối đa 10MB)
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <Input
                name="docTitle"
                placeholder="Tên tài liệu (VD: Bản scan MOU 2026)"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <select
              value={docType}
              onChange={(e) => setDocType(e.target.value)}
              aria-label="Loại tài liệu"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-brand-text focus:border-primary focus:outline-none"
            >
              <option value="MOU">MOU</option>
              <option value="MOA">MOA</option>
              <option value="CONTRACT">Hợp đồng</option>
              <option value="APPENDIX">Phụ lục</option>
              <option value="OTHER">Khác</option>
            </select>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <input
              type="file"
              accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-light-blue file:text-primary hover:file:bg-primary/15"
            />
            <Button type="submit" size="sm" isLoading={isUploading}>
              <Upload className="w-4 h-4" aria-hidden="true" />
              Tải lên
            </Button>
          </div>
        </form>

        <div className="space-y-2.5">
          {partnership.documents?.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-6">
              Chưa có tài liệu nào được tải lên cho hồ sơ này.
            </p>
          ) : (
            partnership.documents?.map((doc) => (
              <div
                key={doc.id}
                className="rounded-xl border border-slate-200 p-3.5 flex items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <FileText
                    className="w-5 h-5 text-primary shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-brand-text truncate">
                      {doc.title}
                    </p>
                    <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-500">
                      <Badge variant="neutral">{doc.type}</Badge>
                      <span className="truncate">{doc.fileName}</span>
                      <span>({formatBytes(doc.fileSize)})</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleDownload(doc)}
                    className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-primary transition"
                    aria-label={`Tải xuống ${doc.title}`}
                  >
                    <Download className="w-4 h-4" aria-hidden="true" />
                  </button>
                  {(!partnership.isDemo || canDeleteSeeded) && (
                    <button
                      type="button"
                      onClick={() => handleDelete(doc.id)}
                      className="p-2 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition"
                      aria-label={`Xóa ${doc.title}`}
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Cuộc họp liên quan tới MOU */}
        <div className="pt-4 border-t border-slate-200 space-y-2.5">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-indigo-600" />
            Cuộc họp liên quan ({relatedMeetings.length})
          </h4>
          {relatedMeetings.length === 0 ? (
            <p className="text-xs text-slate-500">
              Chưa có cuộc họp nào gắn với hồ sơ MOU này.
            </p>
          ) : (
            relatedMeetings.map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 truncate">
                    {m.title}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {new Date(m.scheduledAt).toLocaleString('vi-VN')} • {m.durationMin} phút
                  </p>
                </div>
                {/^https?:\/\//i.test(m.meetingUrl || '') && (
                  <a
                    href={m.meetingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline shrink-0"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> Mở phòng
                  </a>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </Modal>
  );
}
