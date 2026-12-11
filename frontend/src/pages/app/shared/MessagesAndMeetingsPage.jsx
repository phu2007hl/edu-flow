import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { io } from 'socket.io-client';
import {
  AlertTriangle,
  Calendar,
  CalendarPlus,
  Check,
  Download,
  ExternalLink,
  FileText,
  History,
  MessageSquare,
  Paperclip,
  Plus,
  Send,
  Trash2,
  UserPlus,
  Users,
  Video,
  X,
} from 'lucide-react';
import { Card } from '../../../components/ui/Card';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Modal } from '../../../components/ui/Modal';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Toast } from '../../../components/ui/Toast';
import { useAuth } from '../../../features/auth/AuthContext';
import { apiRequest, getAccessToken } from '../../../services/api';
import {
  addGroupMember,
  createGroupConversation,
  createMeeting,
  deleteMeeting,
  downloadChatAttachment,
  downloadMeetingIcs,
  downloadMeetingMinutes,
  fetchConversation,
  fetchConversations,
  fetchMeetings,
  fetchMessageContacts,
  fetchRoomMessages,
  markRoomAsRead,
  removeGroupMember,
  reportConversation,
  rsvpMeeting,
  saveMeetingMinutes,
  sendDirectMessage,
  sendRoomMessage,
} from '../../../features/stage4/stage4Api';

const INVITE_STATUS_BADGE = {
  PENDING: { label: 'Chờ phản hồi', variant: 'warning' },
  ACCEPTED: { label: 'Tham gia', variant: 'success' },
  DECLINED: { label: 'Từ chối', variant: 'danger' },
};

export function MessagesAndMeetingsPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const [toast, setToast] = useState(null);
  const showToast = useCallback(
    (message, type = 'success') => setToast({ message, type }),
    []
  );

  const initialTab = searchParams.get('tab') === 'meetings' ? 'meetings' : 'messages';
  const [activeTab, setActiveTab] = useState(initialTab);
  const canHost = user?.role === 'SCHOOL' || user?.role === 'COMPANY';

  // Data shared across tabs
  const [contacts, setContacts] = useState([]);
  const [partnerships, setPartnerships] = useState([]);

  // Messaging state
  const [conversations, setConversations] = useState([]);
  const [activeRoom, setActiveRoom] = useState(null); // { id, isGroup, title, partnership, createdById, members, partner }
  const [messages, setMessages] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [loadingRooms, setLoadingRooms] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [messageInput, setMessageInput] = useState('');
  const [chatFile, setChatFile] = useState(null);
  const [sendingMsg, setSendingMsg] = useState(false);
  const fileInputRef = useRef(null);
  const bottomRef = useRef(null);
  const socketRef = useRef(null);

  // Group & Report modals
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [groupForm, setGroupForm] = useState({
    title: '',
    partnershipId: '',
    memberIds: [],
  });
  const [creatingGroup, setCreatingGroup] = useState(false);
  const [membersModalOpen, setMembersModalOpen] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');

  // Meetings state
  const [meetingFilter, setMeetingFilter] = useState('upcoming');
  const [meetings, setMeetings] = useState([]);
  const [loadingMeetings, setLoadingMeetings] = useState(true);
  const [meetingForm, setMeetingForm] = useState({
    title: '',
    provider: 'JITSI',
    meetingUrl: '',
    scheduledAt: '',
    durationMin: 45,
    partnershipId: '',
    inviteeIds: [],
    description: '',
  });
  const [creatingMeeting, setCreatingMeeting] = useState(false);

  // Minutes modal
  const [minutesModalMeeting, setMinutesModalMeeting] = useState(null);
  const [minutesNotes, setMinutesNotes] = useState('');
  const [minutesFile, setMinutesFile] = useState(null);
  const [savingMinutes, setSavingMinutes] = useState(false);

  const loadBaseData = useCallback(async () => {
    try {
      setLoadingRooms(true);
      const [contactsRes, convsRes, mouRes] = await Promise.all([
        fetchMessageContacts(),
        fetchConversations(),
        user?.role === 'SCHOOL'
          ? apiRequest('/partnerships').catch(() => ({ data: { items: [] } }))
          : user?.role === 'COMPANY'
            ? apiRequest('/partnerships/company-view').catch(() => ({ data: { items: [] } }))
            : Promise.resolve({ data: { items: [] } }),
      ]);
      const convList = convsRes.data?.items || [];
      setContacts(contactsRes.data?.items || []);
      setConversations(convList);
      setPartnerships(mouRes.data?.items || []);

      const paramRoom = searchParams.get('room');
      if (paramRoom) {
        const found = convList.find((c) => c.id === paramRoom);
        if (found) {
          setActiveRoom(found);
        }
      }
    } catch {
      showToast('Không thể tải dữ liệu liên hệ và hội thoại.', 'error');
    } finally {
      setLoadingRooms(false);
    }
  }, [searchParams, showToast, user?.role]);

  const loadMeetings = useCallback(async () => {
    try {
      setLoadingMeetings(true);
      const res = await fetchMeetings({ filter: meetingFilter });
      setMeetings(res.data?.items || []);
    } catch {
      showToast('Không thể tải lịch họp trực tuyến.', 'error');
    } finally {
      setLoadingMeetings(false);
    }
  }, [meetingFilter, showToast]);

  useEffect(() => {
    loadBaseData();
  }, [loadBaseData]);

  useEffect(() => {
    loadMeetings();
  }, [loadMeetings]);

  const openRoomById = useCallback(
    async (room) => {
      if (!room?.id) return;
      try {
        setLoadingMessages(true);
        const res = await fetchRoomMessages(room.id);
        const conv = res.data?.conversation;
        if (conv) {
          setActiveRoom({
            ...room,
            ...conv,
            title: conv.isGroup ? conv.title : room.title || room.otherUser?.fullName,
          });
          setMessages(conv.messages || []);
          setHasMore(Boolean(conv.hasMore));
          setConversations((prev) =>
            prev.map((c) => (c.id === conv.id ? { ...c, unreadCount: 0 } : c))
          );
          socketRef.current?.emit('room:focus', conv.id);
        }
      } catch (err) {
        showToast(err.message || 'Không thể tải tin nhắn.', 'error');
      } finally {
        setLoadingMessages(false);
      }
    },
    [showToast]
  );

  const openDirectContact = useCallback(
    async (contact) => {
      try {
        setLoadingMessages(true);
        const res = await fetchConversation(contact.id);
        const conv = res.data?.conversation;
        if (conv) {
          const roomObj = {
            id: conv.id,
            isGroup: false,
            title: contact.fullName,
            otherUser: contact,
            members: [contact],
          };
          setActiveRoom(roomObj);
          setMessages(conv.messages || []);
          setHasMore(Boolean(conv.hasMore));
          socketRef.current?.emit('room:focus', conv.id);
          // Refresh conversation list if new 1-1 room created
          fetchConversations()
            .then((r) => setConversations(r.data?.items || []))
            .catch(() => {});
        }
      } catch (err) {
        showToast(err.message || 'Không thể mở hội thoại.', 'error');
      } finally {
        setLoadingMessages(false);
      }
    },
    [showToast]
  );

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
    socketRef.current = socket;

    socket.on('connect', () => {
      if (activeRoom?.id) {
        socket.emit('room:focus', activeRoom.id);
      }
    });

    socket.on('message:new', (payload) => {
      const msg = payload?.message;
      const convId = payload?.conversationId;
      if (!msg || !convId) return;

      if (activeRoom?.id === convId) {
        setMessages((prev) =>
          prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]
        );
        if (msg.senderId !== user?.id) {
          markRoomAsRead(convId).catch(() => {});
        }
      }

      fetchConversations()
        .then((r) => setConversations(r.data?.items || []))
        .catch(() => {});
    });

    socket.on('message:read', (payload) => {
      if (activeRoom?.id === payload?.conversationId) {
        setMessages((prev) =>
          prev.map((m) =>
            m.senderId === user?.id && !m.readAt
              ? { ...m, readAt: payload.readAt }
              : m
          )
        );
      }
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [activeRoom?.id, user?.id]);

  useEffect(() => {
    if (!loadingOlder) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, loadingOlder]);

  async function handleLoadOlder() {
    if (!activeRoom?.id || messages.length === 0 || loadingOlder) return;
    try {
      setLoadingOlder(true);
      const oldestId = messages[0].id;
      const res = await fetchRoomMessages(activeRoom.id, oldestId);
      const older = res.data?.conversation?.messages || [];
      setMessages((prev) => [...older, ...prev]);
      setHasMore(Boolean(res.data?.conversation?.hasMore));
    } catch {
      showToast('Không thể tải thêm tin cũ.', 'error');
    } finally {
      setLoadingOlder(false);
    }
  }

  async function handleSendMessage(e) {
    e.preventDefault();
    const text = messageInput.trim();
    if ((!text && !chatFile) || !activeRoom) return;
    try {
      setSendingMsg(true);
      const res = activeRoom.id
        ? await sendRoomMessage(activeRoom.id, { content: text, file: chatFile })
        : await sendDirectMessage(activeRoom.otherUser.id, {
            content: text,
            file: chatFile,
          });
      const created = res.data?.message;
      if (created) {
        setMessages((prev) =>
          prev.some((m) => m.id === created.id) ? prev : [...prev, created]
        );
      }
      setMessageInput('');
      setChatFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (err) {
      showToast(err.message || 'Không thể gửi tin nhắn.', 'error');
    } finally {
      setSendingMsg(false);
    }
  }

  async function handleCreateGroup(e) {
    e.preventDefault();
    try {
      setCreatingGroup(true);
      const res = await createGroupConversation(groupForm);
      showToast('Đã tạo nhóm trao đổi mới.', 'success');
      setGroupModalOpen(false);
      setGroupForm({ title: '', partnershipId: '', memberIds: [] });
      await loadBaseData();
      if (res.data?.group) {
        openRoomById(res.data.group);
      }
    } catch (err) {
      showToast(err.message || 'Không thể tạo nhóm.', 'error');
    } finally {
      setCreatingGroup(false);
    }
  }

  async function handleAddMember(userId) {
    if (!activeRoom?.id) return;
    try {
      await addGroupMember(activeRoom.id, userId);
      showToast('Đã thêm thành viên vào nhóm.', 'success');
      await openRoomById(activeRoom);
    } catch (err) {
      showToast(err.message || 'Không thể thêm thành viên.', 'error');
    }
  }

  async function handleRemoveMember(userId) {
    if (!activeRoom?.id) return;
    try {
      await removeGroupMember(activeRoom.id, userId);
      showToast('Đã xóa thành viên khỏi nhóm.', 'success');
      await openRoomById(activeRoom);
    } catch (err) {
      showToast(err.message || 'Không thể xóa thành viên.', 'error');
    }
  }

  async function handleReportSubmit(e) {
    e.preventDefault();
    if (!activeRoom?.id) return;
    try {
      await reportConversation(activeRoom.id, reportReason);
      showToast('Đã gửi báo cáo vi phạm tới Quản trị viên.', 'success');
      setReportModalOpen(false);
      setReportReason('');
    } catch (err) {
      showToast(err.message || 'Không thể gửi báo cáo.', 'error');
    }
  }

  // Filter eligible members when an MOU is chosen in group or meeting form
  const groupEligibleContacts = useMemo(() => {
    if (!groupForm.partnershipId) return [];
    const p = partnerships.find((x) => x.id === groupForm.partnershipId);
    if (!p) return [];
    const orgIds = [p.schoolId, p.companyId].filter(Boolean);
    return contacts.filter(
      (c) =>
        (c.role === 'SCHOOL' || c.role === 'COMPANY') &&
        orgIds.includes(c.organizationId)
    );
  }, [contacts, groupForm.partnershipId, partnerships]);

  const meetingEligibleInvitees = useMemo(() => {
    if (!meetingForm.partnershipId) return contacts;
    const p = partnerships.find((x) => x.id === meetingForm.partnershipId);
    if (!p) return contacts;
    const orgIds = [p.schoolId, p.companyId].filter(Boolean);
    return contacts.filter((c) => orgIds.includes(c.organizationId));
  }, [contacts, meetingForm.partnershipId, partnerships]);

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
        partnershipId: meetingForm.partnershipId || null,
        durationMin: Number(meetingForm.durationMin) || 45,
        scheduledAt: new Date(meetingForm.scheduledAt).toISOString(),
      });
      showToast('Đã tạo lịch họp và gửi lời mời.', 'success');
      setMeetingForm({
        title: '',
        provider: 'JITSI',
        meetingUrl: '',
        scheduledAt: '',
        durationMin: 45,
        partnershipId: '',
        inviteeIds: [],
        description: '',
      });
      await loadMeetings();
    } catch (err) {
      showToast(err.message || 'Không thể tạo lịch họp.', 'error');
    } finally {
      setCreatingMeeting(false);
    }
  }

  async function handleRsvp(meetingId, status) {
    try {
      await rsvpMeeting(meetingId, status);
      showToast(
        status === 'ACCEPTED' ? 'Đã xác nhận tham gia.' : 'Đã phản hồi từ chối.',
        'success'
      );
      await loadMeetings();
    } catch (err) {
      showToast(err.message || 'Không thể phản hồi lời mời.', 'error');
    }
  }

  async function handleSaveMinutes(e) {
    e.preventDefault();
    if (!minutesModalMeeting) return;
    try {
      setSavingMinutes(true);
      await saveMeetingMinutes(minutesModalMeeting.id, {
        notes: minutesNotes,
        file: minutesFile,
      });
      showToast('Đã lưu biên bản cuộc họp.', 'success');
      setMinutesModalMeeting(null);
      setMinutesNotes('');
      setMinutesFile(null);
      await loadMeetings();
    } catch (err) {
      showToast(err.message || 'Không thể lưu biên bản.', 'error');
    } finally {
      setSavingMinutes(false);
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

  // Group meetings by date string
  const groupedMeetings = useMemo(() => {
    const map = new Map();
    for (const m of meetings) {
      const dateKey = new Date(m.scheduledAt).toLocaleDateString('vi-VN', {
        weekday: 'long',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      });
      if (!map.has(dateKey)) map.set(dateKey, []);
      map.get(dateKey).push(m);
    }
    return Array.from(map.entries());
  }, [meetings]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Nhắn tin & Phòng họp trực tuyến
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Trao đổi 1–1, nhóm theo hồ sơ MOU kèm đính kèm tệp và quản lý lịch họp trực tuyến.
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
            <MessageSquare className="w-4 h-4" /> Nhắn tin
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
        <div className="grid lg:grid-cols-3 gap-4 min-h-[540px]">
          {/* Left Sidebar: Conversations + Contacts */}
          <Card className="p-4 flex flex-col gap-4 max-h-[640px] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Cuộc trò chuyện
              </h2>
              {canHost && partnerships.length > 0 && (
                <button
                  type="button"
                  onClick={() => setGroupModalOpen(true)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  <Plus className="w-3.5 h-3.5" /> Tạo nhóm MOU
                </button>
              )}
            </div>

            {loadingRooms ? (
              <p className="text-xs text-slate-500">Đang tải hội thoại...</p>
            ) : conversations.length === 0 ? (
              <p className="text-xs text-slate-500">Chưa có cuộc trò chuyện nào.</p>
            ) : (
              <div className="space-y-1.5">
                {conversations.map((c) => {
                  const active = activeRoom?.id === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => openRoomById(c)}
                      className={`w-full text-left px-3 py-2.5 rounded-xl transition flex items-start justify-between gap-2 ${
                        active
                          ? 'bg-indigo-600 text-white'
                          : 'hover:bg-slate-100 text-slate-800'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          {c.isGroup && (
                            <Users className="w-3.5 h-3.5 shrink-0 opacity-80" />
                          )}
                          <p className="text-sm font-semibold truncate">{c.title}</p>
                        </div>
                        {c.partnership && (
                          <p
                            className={`text-[11px] truncate ${
                              active ? 'text-indigo-100' : 'text-indigo-600'
                            }`}
                          >
                            MOU: {c.partnership.code}
                          </p>
                        )}
                        {c.lastMessage && (
                          <p
                            className={`text-xs truncate mt-0.5 ${
                              active ? 'text-indigo-100' : 'text-slate-500'
                            }`}
                          >
                            {c.lastMessage.content ||
                              `[Tệp] ${c.lastMessage.attachmentName}`}
                          </p>
                        )}
                      </div>
                      {c.unreadCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-bold shrink-0">
                          {c.unreadCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="pt-3 border-t border-slate-100">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                Liên hệ hợp lệ ({contacts.length})
              </h3>
              {contacts.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Chưa có liên hệ khả dụng theo quy tắc kết nối.
                </p>
              ) : (
                <div className="space-y-1">
                  {contacts.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => openDirectContact(c)}
                      className="w-full text-left px-3 py-2 rounded-xl hover:bg-slate-100 transition"
                    >
                      <p className="text-xs font-semibold text-slate-800 truncate">
                        {c.fullName}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {c.organization?.name || c.role}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </Card>

          {/* Right Chat Window */}
          <Card className="lg:col-span-2 flex flex-col overflow-hidden max-h-[640px]">
            {!activeRoom ? (
              <div className="flex-1 flex items-center justify-center p-8">
                <EmptyState
                  icon={MessageSquare}
                  title="Chọn hội thoại hoặc liên hệ để bắt đầu"
                  description="Hỗ trợ nhắn tin 1–1, nhóm trao đổi theo MOU và gửi tệp đính kèm an toàn."
                />
              </div>
            ) : (
              <>
                <div className="px-5 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-display font-bold text-slate-900 truncate">
                        {activeRoom.title}
                      </p>
                      {activeRoom.isGroup && <Badge variant="primary">Nhóm MOU</Badge>}
                    </div>
                    {activeRoom.partnership && (
                      <p className="text-xs text-indigo-600 truncate">
                        {activeRoom.partnership.title} ({activeRoom.partnership.code})
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {activeRoom.isGroup && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setMembersModalOpen(true)}
                      >
                        <Users className="w-3.5 h-3.5" /> Thành viên (
                        {activeRoom.members?.length || 0})
                      </Button>
                    )}
                    <button
                      type="button"
                      onClick={() => setReportModalOpen(true)}
                      title="Báo cáo vi phạm"
                      aria-label="Báo cáo vi phạm cuộc trò chuyện"
                      className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                    >
                      <AlertTriangle className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="flex-1 p-5 space-y-3 overflow-y-auto bg-slate-50/50">
                  {hasMore && (
                    <div className="text-center">
                      <button
                        type="button"
                        onClick={handleLoadOlder}
                        disabled={loadingOlder}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50"
                      >
                        <History className="w-3.5 h-3.5" />
                        {loadingOlder ? 'Đang tải...' : 'Tải tin nhắn cũ hơn'}
                      </button>
                    </div>
                  )}

                  {loadingMessages ? (
                    <p className="text-xs text-slate-500">Đang tải tin nhắn...</p>
                  ) : messages.length === 0 ? (
                    <p className="text-xs text-slate-500 text-center py-8">
                      Chưa có tin nhắn nào. Hãy gửi lời chào hoặc tài liệu đầu tiên.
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
                            className={`max-w-[78%] px-4 py-2.5 rounded-2xl text-sm ${
                              isMine
                                ? 'bg-indigo-600 text-white rounded-br-sm'
                                : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm'
                            }`}
                          >
                            {!isMine && activeRoom.isGroup && m.sender?.fullName && (
                              <p className="text-[11px] font-bold text-indigo-600 mb-0.5">
                                {m.sender.fullName}
                              </p>
                            )}
                            {m.content && <p className="whitespace-pre-wrap">{m.content}</p>}

                            {m.attachmentUrl && (
                              <button
                                type="button"
                                onClick={() =>
                                  downloadChatAttachment(m.id, m.attachmentName)
                                }
                                className={`mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium transition ${
                                  isMine
                                    ? 'bg-indigo-500/50 text-white hover:bg-indigo-500'
                                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                }`}
                              >
                                <Download className="w-3.5 h-3.5 shrink-0" />
                                <span className="truncate max-w-[200px]">
                                  {m.attachmentName || 'Tệp đính kèm'}
                                </span>
                              </button>
                            )}

                            <div
                              className={`mt-1 flex items-center gap-2 text-[10px] ${
                                isMine ? 'text-indigo-200 justify-end' : 'text-slate-400'
                              }`}
                            >
                              <span>
                                {new Date(m.createdAt).toLocaleTimeString('vi-VN', {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </span>
                              {isMine && m.readAt && <span>• Đã xem</span>}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={bottomRef} />
                </div>

                <form
                  onSubmit={handleSendMessage}
                  className="p-3 border-t border-slate-100 bg-white space-y-2"
                >
                  {chatFile && (
                    <div className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-indigo-50 text-xs text-indigo-700">
                      <span className="truncate">Đính kèm: {chatFile.name}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setChatFile(null);
                          if (fileInputRef.current) fileInputRef.current.value = '';
                        }}
                        aria-label="Bỏ tệp đính kèm"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                  <div className="flex gap-2 items-center">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f && f.size > 10 * 1024 * 1024) {
                          showToast('Tệp đính kèm tối đa 10MB.', 'error');
                          e.target.value = '';
                          return;
                        }
                        setChatFile(f || null);
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      aria-label="Đính kèm tệp tài liệu"
                      className="p-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-indigo-600 transition"
                    >
                      <Paperclip className="w-4 h-4" />
                    </button>
                    <input
                      type="text"
                      value={messageInput}
                      onChange={(e) => setMessageInput(e.target.value)}
                      placeholder="Nhập nội dung tin nhắn..."
                      aria-label="Nội dung tin nhắn"
                      className="flex-1 px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                    <Button
                      type="submit"
                      disabled={sendingMsg || (!messageInput.trim() && !chatFile)}
                    >
                      <Send className="w-4 h-4" /> Gửi
                    </Button>
                  </div>
                </form>
              </>
            )}
          </Card>
        </div>
      ) : (
        /* TAB PHÒNG HỌP */
        <div className="grid lg:grid-cols-3 gap-6">
          {canHost && (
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
                  placeholder="VD: Họp rà soát tiến độ thực tập"
                  required
                />

                {partnerships.length > 0 && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Gắn với hồ sơ MOU (tùy chọn)
                    </label>
                    <select
                      value={meetingForm.partnershipId}
                      onChange={(e) =>
                        setMeetingForm({
                          ...meetingForm,
                          partnershipId: e.target.value,
                          inviteeIds: [],
                        })
                      }
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white"
                    >
                      <option value="">-- Không gắn MOU --</option>
                      {partnerships.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.code} – {p.title}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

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
                    <option value="JITSI">Jitsi Meet (Tự tạo link ngẫu nhiên)</option>
                    <option value="GOOGLE_MEET">Google Meet (Nhập link sẵn có)</option>
                  </select>
                  {meetingForm.provider === 'JITSI' && (
                    <p className="mt-1.5 text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                      Lưu ý: <strong>meet.jit.si</strong> hiện yêu cầu người tạo phòng (Host) đăng nhập Google/GitHub/Facebook để kích hoạt phòng; người được mời vào sau không cần đăng nhập.
                    </p>
                  )}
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

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Mời thành viên tham gia ({meetingForm.inviteeIds.length} đã chọn)
                  </label>
                  <div className="max-h-36 overflow-y-auto rounded-xl border border-slate-200 p-2 space-y-1 bg-slate-50/50">
                    {meetingEligibleInvitees.length === 0 ? (
                      <p className="text-xs text-slate-400 p-1">
                        Không có người nhận hợp lệ.
                      </p>
                    ) : (
                      meetingEligibleInvitees.map((c) => {
                        const checked = meetingForm.inviteeIds.includes(c.id);
                        return (
                          <label
                            key={c.id}
                            className="flex items-center gap-2 text-xs text-slate-700 px-1.5 py-1 rounded hover:bg-white cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) => {
                                const next = e.target.checked
                                  ? [...meetingForm.inviteeIds, c.id]
                                  : meetingForm.inviteeIds.filter((id) => id !== c.id);
                                setMeetingForm({ ...meetingForm, inviteeIds: next });
                              }}
                            />
                            <span className="truncate">
                              {c.fullName} ({c.organization?.name || c.role})
                            </span>
                          </label>
                        );
                      })
                    )}
                  </div>
                </div>

                <Button type="submit" className="w-full" disabled={creatingMeeting}>
                  {creatingMeeting ? 'Đang tạo...' : 'Tạo lịch họp & Gửi lời mời'}
                </Button>
              </form>
            </Card>
          )}

          <div className={`${canHost ? 'lg:col-span-2' : 'lg:col-span-3'} space-y-4`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-2">
                {[
                  { value: 'upcoming', label: 'Sắp tới' },
                  { value: 'past', label: 'Đã qua' },
                  { value: 'all', label: 'Tất cả' },
                ].map((f) => (
                  <button
                    key={f.value}
                    type="button"
                    onClick={() => setMeetingFilter(f.value)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition ${
                      meetingFilter === f.value
                        ? 'bg-indigo-600 text-white'
                        : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <span className="text-xs text-slate-500">
                Nhắc lịch tự động trước giờ họp 30 phút
              </span>
            </div>

            {loadingMeetings ? (
              <Card className="p-6 text-sm text-slate-500">Đang tải lịch họp...</Card>
            ) : groupedMeetings.length === 0 ? (
              <EmptyState
                icon={Calendar}
                title="Chưa có lịch họp nào"
                description="Các lịch họp sắp tới hoặc đã qua sẽ hiển thị theo từng ngày tại đây."
              />
            ) : (
              groupedMeetings.map(([dateLabel, dayMeetings]) => (
                <div key={dateLabel} className="space-y-2.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 px-1">
                    {dateLabel}
                  </h3>
                  {dayMeetings.map((m) => {
                    const myInvite = m.invites?.find((i) => i.userId === user?.id);
                    return (
                      <Card key={m.id} className="p-5 space-y-3">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h4 className="font-display font-bold text-slate-900">
                                {m.title}
                              </h4>
                              <Badge variant="info">
                                {m.provider === 'GOOGLE_MEET'
                                  ? 'Google Meet'
                                  : 'Jitsi Meet'}
                              </Badge>
                              {m.partnership && (
                                <Badge variant="primary">
                                  MOU: {m.partnership.code}
                                </Badge>
                              )}
                            </div>
                            <p className="text-xs text-slate-600">
                              {new Date(m.scheduledAt).toLocaleTimeString('vi-VN', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}{' '}
                              • {m.durationMin} phút • Chủ trì: {m.host?.fullName}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => downloadMeetingIcs(m.id)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                            >
                              <CalendarPlus className="w-3.5 h-3.5" /> Thêm lịch (.ics)
                            </button>
                            {/^https?:\/\//i.test(m.meetingUrl || '') && (
                              <a
                                href={m.meetingUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition"
                              >
                                <ExternalLink className="w-3.5 h-3.5" /> Tham gia
                              </a>
                            )}
                            {canHost && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setMinutesModalMeeting(m);
                                  setMinutesNotes(m.notes || '');
                                  setMinutesFile(null);
                                }}
                              >
                                <FileText className="w-3.5 h-3.5" /> Biên bản
                              </Button>
                            )}
                            {m.hostId === user?.id && (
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
                        </div>

                        {/* RSVP & Invitees */}
                        {m.invites && m.invites.length > 0 && (
                          <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap gap-1.5">
                              {m.invites.map((inv) => {
                                const st = INVITE_STATUS_BADGE[inv.status] || {
                                  label: inv.status,
                                  variant: 'neutral',
                                };
                                return (
                                  <Badge key={inv.id} variant={st.variant}>
                                    {inv.user?.fullName}: {st.label}
                                  </Badge>
                                );
                              })}
                            </div>

                            {myInvite && (
                              <div className="flex items-center gap-1.5">
                                <Button
                                  size="sm"
                                  variant={
                                    myInvite.status === 'ACCEPTED'
                                      ? 'primary'
                                      : 'outline'
                                  }
                                  onClick={() => handleRsvp(m.id, 'ACCEPTED')}
                                >
                                  <Check className="w-3.5 h-3.5" /> Tham gia
                                </Button>
                                <Button
                                  size="sm"
                                  variant={
                                    myInvite.status === 'DECLINED'
                                      ? 'secondary'
                                      : 'outline'
                                  }
                                  onClick={() => handleRsvp(m.id, 'DECLINED')}
                                >
                                  <X className="w-3.5 h-3.5" /> Từ chối
                                </Button>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Minutes preview */}
                        {(m.notes || m.minutesFileName) && (
                          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs space-y-1.5">
                            <p className="font-semibold text-slate-700">
                              Biên bản cuộc họp:
                            </p>
                            {m.notes && (
                              <p className="text-slate-600 whitespace-pre-wrap">
                                {m.notes}
                              </p>
                            )}
                            {m.minutesFileName && (
                              <button
                                type="button"
                                onClick={() =>
                                  downloadMeetingMinutes(m.id, m.minutesFileName)
                                }
                                className="inline-flex items-center gap-1.5 text-indigo-600 font-semibold hover:underline"
                              >
                                <Download className="w-3.5 h-3.5" />{' '}
                                {m.minutesFileName}
                              </button>
                            )}
                          </div>
                        )}
                      </Card>
                    );
                  })}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Modal Tạo nhóm trao đổi MOU */}
      <Modal
        isOpen={groupModalOpen}
        onClose={() => setGroupModalOpen(false)}
        title="Tạo nhóm trao đổi theo hồ sơ MOU"
      >
        <form onSubmit={handleCreateGroup} className="space-y-4">
          <Input
            label="Tên nhóm trao đổi"
            value={groupForm.title}
            onChange={(e) => setGroupForm({ ...groupForm, title: e.target.value })}
            placeholder="VD: Hợp tác Khoa HTTT – Công ty NexusTech"
            required
          />
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Hồ sơ MOU liên kết
            </label>
            <select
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
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Thành viên từ 2 tổ chức liên quan
            </label>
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

      {/* Modal Thành viên nhóm */}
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
                    onClick={() => handleRemoveMember(m.id)}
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
                        onClick={() => handleAddMember(c.id)}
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

      {/* Modal Báo cáo vi phạm */}
      <Modal
        isOpen={reportModalOpen}
        onClose={() => setReportModalOpen(false)}
        title="Báo cáo vi phạm cuộc trò chuyện"
      >
        <form onSubmit={handleReportSubmit} className="space-y-4">
          <p className="text-xs text-slate-600">
            Quản trị viên chỉ được phép xem nội dung cuộc trò chuyện này khi có báo cáo vi phạm.
          </p>
          <textarea
            rows={3}
            value={reportReason}
            onChange={(e) => setReportReason(e.target.value)}
            placeholder="Mô tả chi tiết lý do báo cáo (tối thiểu 5 ký tự)..."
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

      {/* Modal Biên bản cuộc họp */}
      <Modal
        isOpen={Boolean(minutesModalMeeting)}
        onClose={() => setMinutesModalMeeting(null)}
        title={`Biên bản: ${minutesModalMeeting?.title || ''}`}
      >
        <form onSubmit={handleSaveMinutes} className="space-y-4">
          {minutesModalMeeting?.partnership && (
            <p className="text-xs text-indigo-700 bg-indigo-50 px-3 py-2 rounded-xl">
              Tài liệu biên bản tải lên sẽ được tự động lưu vào hồ sơ MOU{' '}
              <strong>{minutesModalMeeting.partnership.code}</strong>.
            </p>
          )}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Nội dung ghi chú / Kết luận cuộc họp
            </label>
            <textarea
              rows={4}
              value={minutesNotes}
              onChange={(e) => setMinutesNotes(e.target.value)}
              placeholder="Ghi lại nội dung đã thống nhất, đầu việc tiếp theo..."
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Đính kèm tệp biên bản (PDF, DOC/DOCX, ảnh — tối đa 10MB)
            </label>
            <input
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

      <Toast
        message={toast?.message}
        type={toast?.type}
        onClose={() => setToast(null)}
      />
    </div>
  );
}
