import { apiRequest } from '../../services/api';

export function fetchMyPassport() {
  return apiRequest('/passport/me');
}

export function updateMyPassport(payload) {
  return apiRequest('/passport/me', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function addPassportItem(payload) {
  return apiRequest('/passport/me/items', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updatePassportItem(itemId, payload) {
  return apiRequest(`/passport/me/items/${itemId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function deletePassportItem(itemId) {
  return apiRequest(`/passport/me/items/${itemId}`, {
    method: 'DELETE',
  });
}

export function fetchPendingPassportItems() {
  return apiRequest('/passport/school/pending');
}

export function verifyPassportItem(itemId, payload) {
  return apiRequest(`/passport/school/items/${itemId}/verify`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function createInternshipEvaluation(payload) {
  return apiRequest('/evaluations', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function fetchPublicPassport(code) {
  return apiRequest(
    `/passport/public/${encodeURIComponent(code)}`,
    {},
    { skipAuthRefresh: true }
  );
}
