import { apiRequest, getAccessToken } from '../../services/api';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

async function downloadProtectedBlob(path, fallbackFilename) {
  const token = getAccessToken();
  const res = await fetch(`${API_BASE}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    credentials: 'include',
  });
  if (!res.ok) {
    let msg = 'Không thể tải tệp.';
    try {
      const json = await res.json();
      if (json?.message) msg = json.message;
    } catch {
      // ignore
    }
    throw new Error(msg);
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fallbackFilename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

// Overviews
export const fetchSchoolOverview = () => apiRequest('/school/overview');
export const fetchCompanyOverview = () => apiRequest('/company/overview');
export const fetchStudentOverview = () => apiRequest('/student/overview');
export const fetchAdminOverview = () => apiRequest('/admin/overview');

// Admin (4a)
export const fetchAdminUsers = (params = {}) => {
  const qs = new URLSearchParams();
  if (params.q) qs.set('q', params.q);
  if (params.role) qs.set('role', params.role);
  if (params.status) qs.set('status', params.status);
  const query = qs.toString() ? `?${qs.toString()}` : '';
  return apiRequest(`/admin/users${query}`);
};

export const updateAdminUserStatus = (id, status) =>
  apiRequest(`/admin/users/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });

export const updateAdminUserRole = (id, role) =>
  apiRequest(`/admin/users/${id}/role`, {
    method: 'PATCH',
    body: JSON.stringify({ role }),
  });

export const fetchAdminOrganizations = (status = '') => {
  const qs = status ? `?status=${status}` : '';
  return apiRequest(`/admin/organizations${qs}`);
};

export const reviewAdminOrganization = (id, decision) =>
  apiRequest(`/admin/organizations/${id}/review`, {
    method: 'PATCH',
    body: JSON.stringify({ decision }),
  });

export const fetchAdminLeads = () => apiRequest('/admin/leads');

// School Student Verification (4b)
export const fetchSchoolStudents = (filter = 'all') =>
  apiRequest(`/school/students?filter=${filter}`);

export const verifySchoolStudent = (studentId, decision) =>
  apiRequest(`/school/students/${studentId}/verify`, {
    method: 'PATCH',
    body: JSON.stringify({ decision }),
  });

// School Reports & CSV (4d)
export const fetchSchoolReport = () => apiRequest('/reports/school');
export const downloadSchoolReportCsv = () =>
  downloadProtectedBlob('/reports/school/export', 'eduflow-bao-cao.csv');

// Company Profile (4e)
export const fetchCompanyProfile = () => apiRequest('/company/profile');

export const updateCompanyProfile = (payload) =>
  apiRequest('/company/profile', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });

// Messaging & Group Chat
export const fetchMessageContacts = () => apiRequest('/messages/contacts');
export const fetchUnreadMessagesCount = () => apiRequest('/messages/unread-count');
export const fetchConversations = () => apiRequest('/messages/conversations');

export const fetchConversation = (partnerId, before = '') => {
  const qs = before ? `?before=${before}` : '';
  return apiRequest(`/messages/conversations/${partnerId}${qs}`);
};

export const fetchRoomMessages = (roomId, before = '') => {
  const qs = before ? `?before=${before}` : '';
  return apiRequest(`/messages/rooms/${roomId}${qs}`);
};

export const markRoomAsRead = (roomId) =>
  apiRequest(`/messages/rooms/${roomId}/read`, { method: 'PATCH' });

export async function sendDirectMessage(partnerId, { content, file }) {
  if (file) {
    const fd = new FormData();
    if (content) fd.append('content', content);
    fd.append('file', file);
    const token = getAccessToken();
    const res = await fetch(`${API_BASE}/messages/conversations/${partnerId}`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      credentials: 'include',
      body: fd,
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Không thể gửi tin nhắn.');
    return json;
  }
  return apiRequest(`/messages/conversations/${partnerId}`, {
    method: 'POST',
    body: JSON.stringify({ content }),
  });
}

export async function sendRoomMessage(roomId, { content, file }) {
  if (file) {
    const fd = new FormData();
    if (content) fd.append('content', content);
    fd.append('file', file);
    const token = getAccessToken();
    const res = await fetch(`${API_BASE}/messages/rooms/${roomId}`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      credentials: 'include',
      body: fd,
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Không thể gửi tin nhắn.');
    return json;
  }
  return apiRequest(`/messages/rooms/${roomId}`, {
    method: 'POST',
    body: JSON.stringify({ content }),
  });
}

export const downloadChatAttachment = (messageId, fileName) =>
  downloadProtectedBlob(
    `/messages/attachments/${messageId}/download`,
    fileName || 'tep-dinh-kem'
  );

export const createGroupConversation = (payload) =>
  apiRequest('/messages/groups', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const addGroupMember = (groupId, userId) =>
  apiRequest(`/messages/groups/${groupId}/members`, {
    method: 'POST',
    body: JSON.stringify({ userId }),
  });

export const removeGroupMember = (groupId, userId) =>
  apiRequest(`/messages/groups/${groupId}/members/${userId}`, {
    method: 'DELETE',
  });

export const reportConversation = (roomId, reason) =>
  apiRequest(`/messages/rooms/${roomId}/report`, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  });

// Meetings
export const fetchMeetings = ({ filter = 'all', partnershipId = '' } = {}) => {
  const qs = new URLSearchParams();
  if (filter) qs.set('filter', filter);
  if (partnershipId) qs.set('partnershipId', partnershipId);
  return apiRequest(`/meetings?${qs.toString()}`);
};

export const createMeeting = (payload) =>
  apiRequest('/meetings', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const rsvpMeeting = (meetingId, status) =>
  apiRequest(`/meetings/${meetingId}/rsvp`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });

export async function saveMeetingMinutes(meetingId, { notes, file }) {
  if (file) {
    const fd = new FormData();
    if (notes !== undefined) fd.append('notes', notes);
    fd.append('file', file);
    const token = getAccessToken();
    const res = await fetch(`${API_BASE}/meetings/${meetingId}/minutes`, {
      method: 'PATCH',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      credentials: 'include',
      body: fd,
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Không thể lưu biên bản.');
    return json;
  }
  return apiRequest(`/meetings/${meetingId}/minutes`, {
    method: 'PATCH',
    body: JSON.stringify({ notes }),
  });
}

export const downloadMeetingMinutes = (meetingId, fileName) =>
  downloadProtectedBlob(
    `/meetings/${meetingId}/minutes/download`,
    fileName || 'bien-ban-cuoc-hop'
  );

export const downloadMeetingIcs = (meetingId) =>
  downloadProtectedBlob(
    `/meetings/${meetingId}/ics`,
    `eduflow-meeting-${meetingId}.ics`
  );

export const deleteMeeting = (id) =>
  apiRequest(`/meetings/${id}`, { method: 'DELETE' });
