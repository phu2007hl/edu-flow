import { apiRequest, getAccessToken } from '../../services/api';

export function fetchTargetSchools() {
  return apiRequest('/jobs/schools');
}

export function fetchJobs({ q = '', status = '', jobType = '' } = {}) {
  const params = new URLSearchParams();
  if (q.trim()) params.set('q', q.trim());
  if (status) params.set('status', status);
  if (jobType) params.set('jobType', jobType);
  const query = params.toString();
  return apiRequest(`/jobs${query ? `?${query}` : ''}`);
}

export function createJob(payload) {
  return apiRequest('/jobs', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateJob(id, payload) {
  return apiRequest(`/jobs/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function deleteJob(id) {
  return apiRequest(`/jobs/${id}`, {
    method: 'DELETE',
  });
}

export function reviewJob(id, payload) {
  return apiRequest(`/jobs/${id}/review`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function applyToJob(jobId, payload) {
  return apiRequest(`/jobs/${jobId}/apply`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function fetchMyApplications() {
  return apiRequest('/applications/my');
}

export function fetchJobApplications(jobId) {
  return apiRequest(`/jobs/${jobId}/applications`);
}

export function updateApplicationStatus(applicationId, payload) {
  return apiRequest(`/applications/${applicationId}/status`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function withdrawApplication(applicationId) {
  return apiRequest(`/applications/${applicationId}`, {
    method: 'DELETE',
  });
}

export function fetchMyCVs() {
  return apiRequest('/cvs');
}

export function uploadCV(formData) {
  return apiRequest('/cvs', {
    method: 'POST',
    body: formData,
  });
}

export function deleteCV(cvId) {
  return apiRequest(`/cvs/${cvId}`, {
    method: 'DELETE',
  });
}

export async function downloadCV(cvId, fileName) {
  const baseUrl = import.meta.env.VITE_API_URL || '/api';
  const token = getAccessToken();
  const res = await fetch(`${baseUrl}/cvs/${cvId}/download`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    credentials: 'include',
  });
  if (!res.ok) {
    throw new Error('Không thể tải xuống CV.');
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
