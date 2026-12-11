import { UserPlus } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Modal } from '../../../components/ui/Modal';

export function MessagingModals({
  user,
  contacts,
  partnerships,
  activeRoom,
  groupModalOpen,
  setGroupModalOpen,
  groupForm,
  setGroupForm,
  groupEligibleContacts,
  creatingGroup,
  onCreateGroup,
  membersModalOpen,
  setMembersModalOpen,
  onAddMember,
  onRemoveMember,
  reportModalOpen,
  setReportModalOpen,
  reportReason,
  setReportReason,
  onReportSubmit,
  minutesModalMeeting,
  setMinutesModalMeeting,
  minutesNotes,
  setMinutesNotes,
  setMinutesFile,
  savingMinutes,
  onSaveMinutes,
}) {
  return (
    <>
      <Modal
        isOpen={groupModalOpen}
        onClose={() => setGroupModalOpen(false)}
        title="Tạo nhóm trao đổi theo hồ sơ MOU"
      >
        <form onSubmit={onCreateGroup} className="space-y-4">
          <Input
            label="Tên nhóm trao đổi"
            value={groupForm.title}
            onChange={(e) => setGroupForm({ ...groupForm, title: e.target.value })}
            placeholder="VD: Hợp tác Khoa HTTT – Công ty NexusTech"
            required
          />
          <div>
            <label
              htmlFor="group-mou-select"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Hồ sơ MOU liên kết
            </label>
            <select
              id="group-mou-select"
              value={groupForm.partnershipId}
              onChange={(e) =>
                setGroupForm({
                  ...groupForm,
                  partnershipId: e.target.value,
                  memberIds: [],
                })
              }
              required
              className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white"
            >
              <option value="">-- Chọn hồ sơ MOU --</option>
              {partnerships.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} – {p.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-1">
              Thành viên từ 2 tổ chức liên quan
            </span>
            <div className="max-h-40 overflow-y-auto rounded-xl border border-slate-200 p-2 space-y-1">
              {groupEligibleContacts.length === 0 ? (
                <p className="text-xs text-slate-400 p-1">
                  Chọn MOU để hiển thị thành viên của Nhà trường & Doanh nghiệp đối tác.
                </p>
              ) : (
                groupEligibleContacts.map((c) => (
                  <label
                    key={c.id}
                    className="flex items-center gap-2 text-xs text-slate-700 px-1.5 py-1 rounded hover:bg-slate-50 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={groupForm.memberIds.includes(c.id)}
                      onChange={(e) => {
                        const next = e.target.checked
                          ? [...groupForm.memberIds, c.id]
                          : groupForm.memberIds.filter((id) => id !== c.id);
                        setGroupForm({ ...groupForm, memberIds: next });
                      }}
                    />
                    <span>
                      {c.fullName} ({c.organization?.name})
                    </span>
                  </label>
                ))
              )}
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setGroupModalOpen(false)}
            >
              Hủy
            </Button>
            <Button type="submit" disabled={creatingGroup}>
              {creatingGroup ? 'Đang tạo...' : 'Tạo nhóm'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={membersModalOpen}
        onClose={() => setMembersModalOpen(false)}
        title={`Thành viên nhóm: ${activeRoom?.title || ''}`}
      >
        <div className="space-y-4">
          <div className="space-y-2">
            {(activeRoom?.members || []).map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">{m.fullName}</p>
                  <p className="text-xs text-slate-500">
                    {m.organization?.name || m.email}
                  </p>
                </div>
                {activeRoom?.createdById === user?.id && m.id !== user?.id && (
                  <button
                    type="button"
                    onClick={() => onRemoveMember(m.id)}
                    className="text-xs font-semibold text-rose-600 hover:underline"
                  >
                    Xóa
                  </button>
                )}
              </div>
            ))}
          </div>

          {activeRoom?.createdById === user?.id && (
            <div className="pt-3 border-t border-slate-100 space-y-2">
              <p className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <UserPlus className="w-3.5 h-3.5" /> Thêm thành viên từ 2 tổ chức
              </p>
              <div className="max-h-36 overflow-y-auto space-y-1">
                {contacts
                  .filter(
                    (c) =>
                      (c.role === 'SCHOOL' || c.role === 'COMPANY') &&
                      !(activeRoom?.members || []).some((m) => m.id === c.id)
                  )
                  .map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between text-xs px-2 py-1.5 rounded hover:bg-slate-50"
                    >
                      <span>
                        {c.fullName} ({c.organization?.name})
                      </span>
                      <button
                        type="button"
                        onClick={() => onAddMember(c.id)}
                        className="text-indigo-600 font-semibold hover:underline"
                      >
                        + Thêm
                      </button>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>
      </Modal>

      <Modal
        isOpen={reportModalOpen}
        onClose={() => setReportModalOpen(false)}
        title="Báo cáo vi phạm cuộc trò chuyện"
      >
        <form onSubmit={onReportSubmit} className="space-y-4">
          <p className="text-xs text-slate-600">
            Quản trị viên chỉ được phép xem nội dung cuộc trò chuyện này khi có báo cáo vi phạm.
          </p>
          <textarea
            rows={3}
            value={reportReason}
            onChange={(e) => setReportReason(e.target.value)}
            placeholder="Mô tả chi tiết lý do báo cáo (tối thiểu 5 ký tự)..."
            aria-label="Lý do báo cáo vi phạm"
            required
            className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setReportModalOpen(false)}
            >
              Hủy
            </Button>
            <Button type="submit">Gửi báo cáo</Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(minutesModalMeeting)}
        onClose={() => setMinutesModalMeeting(null)}
        title={`Biên bản: ${minutesModalMeeting?.title || ''}`}
      >
        <form onSubmit={onSaveMinutes} className="space-y-4">
          {minutesModalMeeting?.partnership && (
            <p className="text-xs text-indigo-700 bg-indigo-50 px-3 py-2 rounded-xl">
              Tài liệu biên bản tải lên sẽ được tự động lưu vào hồ sơ MOU{' '}
              <strong>{minutesModalMeeting.partnership.code}</strong>.
            </p>
          )}
          <div>
            <label
              htmlFor="minutes-notes-textarea"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Nội dung ghi chú / Kết luận cuộc họp
            </label>
            <textarea
              id="minutes-notes-textarea"
              rows={4}
              value={minutesNotes}
              onChange={(e) => setMinutesNotes(e.target.value)}
              placeholder="Ghi lại nội dung đã thống nhất, đầu việc tiếp theo..."
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label
              htmlFor="minutes-file-input"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Đính kèm tệp biên bản (PDF, DOC/DOCX, ảnh — tối đa 10MB)
            </label>
            <input
              id="minutes-file-input"
              type="file"
              accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
              onChange={(e) => setMinutesFile(e.target.files?.[0] || null)}
              className="block w-full text-xs text-slate-600"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setMinutesModalMeeting(null)}
            >
              Đóng
            </Button>
            <Button type="submit" disabled={savingMinutes}>
              {savingMinutes ? 'Đang lưu...' : 'Lưu biên bản'}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
