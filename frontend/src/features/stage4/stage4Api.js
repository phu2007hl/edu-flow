import { apiRequest, getAccessToken } from '../../services/api';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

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

export const fetchAdminOrganizations = (status = '') =>
  apiRequest(`/admin/organizations${status ? `?status=${status}` : ''}`);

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

export async function downloadSchoolReportCsv() {
  const token = getAccessToken();
  const res = await fetch(`${API_BASE}/reports/school/export`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    credentials: 'include',
  });
  if (!res.ok) {
    throw new Error('Không thể tải báo cáo CSV.');
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'eduflow-bao-cao.csv';
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

// Company Profile (4e)
export const fetchCompanyProfile = () => apiRequest('/company/profile');

export const updateCompanyProfile = (payload) =>
  apiRequest('/company/profile', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });

// Messaging & Meetings (4e)
export const fetchMessageContacts = () => apiRequest('/messages/contacts');
export const fetchConversation = (partnerId) =>
  apiRequest(`/messages/conversations/${partnerId}`);
export const sendMessageToPartner = (partnerId, content) =>
  apiRequest(`/messages/conversations/${partnerId}`, {
    method: 'POST',
    body: JSON.stringify({ content }),
  });

export const fetchMeetings = () => apiRequest('/meetings');
export const createMeeting = (payload) =>
  apiRequest('/meetings', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
export const deleteMeeting = (id) =>
  apiRequest(`/meetings/${id}`, { method: 'DELETE' });
