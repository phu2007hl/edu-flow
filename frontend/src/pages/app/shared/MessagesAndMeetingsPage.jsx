import { useCallback, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { Calendar, ExternalLink, MessageSquare, Plus, Send, Trash2, Video } from 'lucide-react';
import { Card } from '../../../components/ui/Card';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Toast } from '../../../components/ui/Toast';
import { useAuth } from '../../../features/auth/AuthContext';
import { getAccessToken } from '../../../services/api';
import {
  createMeeting,
  deleteMeeting,
  fetchConversation,
  fetchMeetings,
  fetchMessageContacts,
  sendMessageToPartner,
} from '../../../features/stage4/stage4Api';

export function MessagesAndMeetingsPage() {
  const { user } = useAuth();
  const [toast, setToast] = useState(null);
  const showToast = useCallback(
    (message, type = 'success') => setToast({ message, type }),
    []
  );
  const [activeTab, setActiveTab] = useState('messages');

  // Messaging state
  const [contacts, setContacts] = useState([]);
  const [selectedPartner, setSelectedPartner] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messageInput, setMessageInput] = useState('');
  const [loadingContacts, setLoadingContacts] = useState(true);
  const [loadingConv, setLoadingConv] = useState(false);
  const [sendingMsg, setSendingMsg] = useState(false);
  const bottomRef = useRef(null);

  // Meetings state
  const [meetings, setMeetings] = useState([]);
  const [loadingMeetings, setLoadingMeetings] = useState(true);
  const [meetingForm, setMeetingForm] = useState({
    title: '',
    provider: 'JITSI',
    meetingUrl: '',
    scheduledAt: '',
    durationMin: 45,
    description: '',
  });
  const [creatingMeeting, setCreatingMeeting] = useState(false);

  const loadContacts = useCallback(async () => {
    try {
      setLoadingContacts(true);
      const res = await fetchMessageContacts();
      const list = res.data?.items || [];
      setContacts(list);
      if (list.length > 0 && !selectedPartner) {
        setSelectedPartner(list[0]);
      }
    } catch {
      showToast('Không thể tải danh sách liên hệ.', 'error');
    } finally {
      setLoadingContacts(false);
    }
  }, [selectedPartner, showToast]);

  const loadMeetings = useCallback(async () => {
    try {
      setLoadingMeetings(true);
      const res = await fetchMeetings();
      setMeetings(res.data?.items || []);
    } catch {
      showToast('Không thể tải lịch họp trực tuyến.', 'error');
    } finally {
      setLoadingMeetings(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadContacts();
    loadMeetings();
  }, [loadContacts, loadMeetings]);

  useEffect(() => {
    if (!selectedPartner?.id) return;
    let mounted = true;
    async function loadConv() {
      try {
        setLoadingConv(true);
        const res = await fetchConversation(selectedPartner.id);
        if (mounted) {
          setMessages(res.data?.conversation?.messages || []);
        }
      } catch {
        if (mounted) showToast('Không thể tải hội thoại.', 'error');
      } finally {
        if (mounted) setLoadingConv(false);
      }
    }
    loadConv();
    return () => {
      mounted = false;
    };
  }, [selectedPartner?.id, showToast]);

  // Socket.IO realtime subscription
  useEffect(() => {
    const token = getAccessToken();
    if (!token) return;
    const socketOrigin =
      import.meta.env.VITE_SOCKET_URL || window.location.origin;
    const socket = io(socketOrigin, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    socket.on('message:new', (payload) => {
      const msg = payload?.message;
      if (!msg) return;
      if (
        selectedPartner &&
        (msg.senderId === selectedPartner.id || msg.senderId === user?.id)
      ) {
        setMessages((prev) =>
          prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]
        );
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [selectedPartner, user?.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function handleSendMessage(e) {
    e.preventDefault();
    const text = messageInput.trim();
    if (!text || !selectedPartner) return;
    try {
      setSendingMsg(true);
      const res = await sendMessageToPartner(selectedPartner.id, text);
      const created = res.data?.message;
      if (created) {
        setMessages((prev) =>
          prev.some((m) => m.id === created.id) ? prev : [...prev, created]
        );
      }
      setMessageInput('');
    } catch (err) {
      showToast(err.message || 'Không thể gửi tin nhắn.', 'error');
    } finally {
      setSendingMsg(false);
    }
  }

  async function handleCreateMeeting(e) {
    e.preventDefault();
    if (!meetingForm.title.trim() || !meetingForm.scheduledAt) {
      showToast('Vui lòng nhập tiêu đề và thời gian họp.', 'error');
      return;
    }
    try {
      setCreatingMeeting(true);
      await createMeeting({
        ...meetingForm,
        durationMin: Number(meetingForm.durationMin) || 45,
        scheduledAt: new Date(meetingForm.scheduledAt).toISOString(),
      });
      showToast('Đã tạo lịch họp trực tuyến.', 'success');
      setMeetingForm({
        title: '',
        provider: 'JITSI',
        meetingUrl: '',
        scheduledAt: '',
        durationMin: 45,
        description: '',
      });
      await loadMeetings();
    } catch (err) {
      showToast(err.message || 'Không thể tạo lịch họp.', 'error');
    } finally {
      setCreatingMeeting(false);
    }
  }

  async function handleDeleteMeeting(id) {
    try {
      await deleteMeeting(id);
      showToast('Đã xóa lịch họp.', 'success');
      await loadMeetings();
    } catch (err) {
      showToast(err.message || 'Không thể xóa lịch họp.', 'error');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Nhắn tin & Phòng họp trực tuyến
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Trao đổi trực tiếp 1–1 giữa Nhà trường và Doanh nghiệp hoặc lên lịch họp qua Jitsi / Google Meet.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('messages')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition ${
              activeTab === 'messages'
                ? 'bg-indigo-600 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            <MessageSquare className="w-4 h-4" /> Nhắn tin 1–1
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('meetings')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition ${
              activeTab === 'meetings'
                ? 'bg-indigo-600 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Video className="w-4 h-4" /> Phòng họp trực tuyến
          </button>
        </div>
      </div>

      {activeTab === 'messages' ? (
        <div className="grid lg:grid-cols-3 gap-4 min-h-[480px]">
          <Card className="p-4 flex flex-col">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
              Danh bạ đối tác
            </h2>
            {loadingContacts ? (
              <p className="text-xs text-slate-500">Đang tải danh bạ...</p>
            ) : contacts.length === 0 ? (
              <p className="text-xs text-slate-500">Chưa có liên hệ khả dụng.</p>
            ) : (
              <div className="space-y-1.5 overflow-y-auto">
                {contacts.map((c) => {
                  const active = selectedPartner?.id === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setSelectedPartner(c)}
                      className={`w-full text-left px-3 py-2.5 rounded-xl transition ${
                        active
                          ? 'bg-indigo-600 text-white'
                          : 'hover:bg-slate-100 text-slate-800'
                      }`}
                    >
                      <p className="text-sm font-semibold truncate">{c.fullName}</p>
                      <p
                        className={`text-xs truncate ${
                          active ? 'text-indigo-100' : 'text-slate-500'
                        }`}
                      >
                        {c.organization?.name || c.email}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </Card>

          <Card className="lg:col-span-2 flex flex-col overflow-hidden">
            {!selectedPartner ? (
              <div className="flex-1 flex items-center justify-center p-8">
                <EmptyState
                  icon={MessageSquare}
                  title="Chọn một đối tác để bắt đầu trao đổi"
                  description="Tin nhắn được đồng bộ tức thì giữa Nhà trường và Doanh nghiệp."
                />
              </div>
            ) : (
              <>
                <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <p className="font-display font-bold text-slate-900">
                      {selectedPartner.fullName}
                    </p>
                    <p className="text-xs text-slate-500">
                      {selectedPartner.organization?.name || selectedPartner.email}
                    </p>
                  </div>
                  <Badge variant="primary">Realtime Socket.IO</Badge>
                </div>

                <div className="flex-1 p-5 space-y-3 overflow-y-auto max-h-[380px] bg-slate-50/50">
                  {loadingConv ? (
                    <p className="text-xs text-slate-500">Đang tải tin nhắn...</p>
                  ) : messages.length === 0 ? (
                    <p className="text-xs text-slate-500 text-center py-8">
                      Chưa có tin nhắn nào. Hãy gửi lời chào đầu tiên.
                    </p>
                  ) : (
                    messages.map((m) => {
                      const isMine = m.senderId === user?.id;
                      return (
                        <div
                          key={m.id}
                          className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                        >
                          <div
                            className={`max-w-[75%] px-4 py-2.5 rounded-2xl text-sm ${
                              isMine
                                ? 'bg-indigo-600 text-white rounded-br-sm'
                                : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm'
                            }`}
                          >
                            <p>{m.content}</p>
                            <p
                              className={`mt-1 text-[10px] ${
                                isMine ? 'text-indigo-200' : 'text-slate-400'
                              }`}
                            >
                              {new Date(m.createdAt).toLocaleTimeString('vi-VN', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </p>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={bottomRef} />
                </div>

                <form
                  onSubmit={handleSendMessage}
                  className="p-3 border-t border-slate-100 bg-white flex gap-2"
                >
                  <input
                    type="text"
                    value={messageInput}
                    onChange={(e) => setMessageInput(e.target.value)}
                    placeholder="Nhập nội dung tin nhắn..."
                    aria-label="Nội dung tin nhắn"
                    className="flex-1 px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <Button type="submit" disabled={sendingMsg || !messageInput.trim()}>
                    <Send className="w-4 h-4" /> Gửi
                  </Button>
                </form>
              </>
            )}
          </Card>
        </div>
      ) : (
        <div className="grid lg:grid-cols-3 gap-6">
          <Card className="p-5 h-fit">
            <h2 className="font-display font-bold text-slate-900 mb-4 flex items-center gap-2">
              <Plus className="w-4 h-4 text-indigo-600" /> Tạo lịch họp mới
            </h2>
            <form onSubmit={handleCreateMeeting} className="space-y-3.5">
              <Input
                label="Tiêu đề cuộc họp"
                value={meetingForm.title}
                onChange={(e) =>
                  setMeetingForm({ ...meetingForm, title: e.target.value })
                }
                placeholder="VD: Trao đổi ký kết MOU 2026"
                required
              />
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nền tảng phòng họp
                </label>
                <select
                  value={meetingForm.provider}
                  onChange={(e) =>
                    setMeetingForm({ ...meetingForm, provider: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white"
                >
                  <option value="JITSI">Jitsi Meet (Tự tạo link phòng)</option>
                  <option value="GOOGLE_MEET">Google Meet (Nhập link sẵn có)</option>
                </select>
              </div>
              {meetingForm.provider === 'GOOGLE_MEET' && (
                <Input
                  label="Link Google Meet"
                  value={meetingForm.meetingUrl}
                  onChange={(e) =>
                    setMeetingForm({ ...meetingForm, meetingUrl: e.target.value })
                  }
                  placeholder="https://meet.google.com/xxx-yyyy-zzz"
                  required
                />
              )}
              <Input
                label="Thời gian bắt đầu"
                type="datetime-local"
                value={meetingForm.scheduledAt}
                onChange={(e) =>
                  setMeetingForm({ ...meetingForm, scheduledAt: e.target.value })
                }
                required
              />
              <Input
                label="Thời lượng (phút)"
                type="number"
                min={15}
                max={240}
                value={meetingForm.durationMin}
                onChange={(e) =>
                  setMeetingForm({ ...meetingForm, durationMin: e.target.value })
                }
              />
              <Button type="submit" className="w-full" disabled={creatingMeeting}>
                {creatingMeeting ? 'Đang tạo...' : 'Tạo lịch họp'}
              </Button>
            </form>
          </Card>

          <div className="lg:col-span-2 space-y-3">
            {loadingMeetings ? (
              <Card className="p-6 text-sm text-slate-500">Đang tải lịch họp...</Card>
            ) : meetings.length === 0 ? (
              <EmptyState
                icon={Calendar}
                title="Chưa có lịch họp nào"
                description="Tạo lịch họp trực tuyến với Jitsi hoặc Google Meet ở khung bên cạnh."
              />
            ) : (
              meetings.map((m) => (
                <Card
                  key={m.id}
                  className="p-5 flex flex-wrap items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-display font-bold text-slate-900">
                        {m.title}
                      </h3>
                      <Badge variant="info">
                        {m.provider === 'GOOGLE_MEET' ? 'Google Meet' : 'Jitsi Meet'}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-600">
                      Thời gian: {new Date(m.scheduledAt).toLocaleString('vi-VN')} •{' '}
                      {m.durationMin} phút
                    </p>
                    <p className="text-xs text-slate-500">
                      Người tạo: {m.createdBy?.fullName || 'Hệ thống'}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {/^https?:\/\//i.test(m.meetingUrl || '') && (
                      <a
                        href={m.meetingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition"
                      >
                        <ExternalLink className="w-3.5 h-3.5" /> Tham gia
                      </a>
                    )}
                    {m.createdById === user?.id && (
                      <button
                        type="button"
                        onClick={() => handleDeleteMeeting(m.id)}
                        aria-label={`Xóa lịch họp ${m.title}`}
                        className="p-2 rounded-xl text-rose-600 hover:bg-rose-50 transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </Card>
              ))
            )}
          </div>
        </div>
      )}
      <Toast
        message={toast?.message}
        type={toast?.type}
        onClose={() => setToast(null)}
      />
    </div>
  );
}
