import { apiRequest, getAccessToken } from '../../services/api';

export function fetchPartnerCompanies() {
  return apiRequest('/partnerships/companies');
}

export function fetchCompanyPartnerships() {
  return apiRequest('/partnerships/company-view');
}

export function fetchPartnerships({ q = '', status = '', expiringSoon = false } = {}) {
  const params = new URLSearchParams();
  if (q.trim()) params.set('q', q.trim());
  if (status) params.set('status', status);
  if (expiringSoon) params.set('expiringSoon', 'true');
  const query = params.toString();
  return apiRequest(`/partnerships${query ? `?${query}` : ''}`);
}

export function createPartnership(payload) {
  return apiRequest('/partnerships', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updatePartnership(id, payload) {
  return apiRequest(`/partnerships/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function deletePartnership(id) {
  return apiRequest(`/partnerships/${id}`, {
    method: 'DELETE',
  });
}

export function uploadPartnershipDocument(partnershipId, formData) {
  return apiRequest(`/partnerships/${partnershipId}/documents`, {
    method: 'POST',
    body: formData,
  });
}

export function deletePartnershipDocument(partnershipId, docId) {
  return apiRequest(`/partnerships/${partnershipId}/documents/${docId}`, {
    method: 'DELETE',
  });
}

export async function downloadPartnershipDocument(partnershipId, docId, fileName) {
  const baseUrl = import.meta.env.VITE_API_URL || '/api';
  const token = getAccessToken();
  const res = await fetch(
    `${baseUrl}/partnerships/${partnershipId}/documents/${docId}/download`,
    {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      credentials: 'include',
    }
  );
  if (!res.ok) {
    throw new Error('Không thể tải xuống tài liệu.');
  }
  const blob = await res.blob();
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(objectUrl);
}
