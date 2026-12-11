import { apiRequest } from '../../services/api';

export function fetchEvents({ status = '' } = {}) {
  const params = new URLSearchParams();
  if (status) params.set('status', status);
  const query = params.toString();
  return apiRequest(`/events${query ? `?${query}` : ''}`);
}

export function createEvent(payload) {
  return apiRequest('/events', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateEvent(id, payload) {
  return apiRequest(`/events/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function deleteEvent(id) {
  return apiRequest(`/events/${id}`, {
    method: 'DELETE',
  });
}

export function registerEvent(id) {
  return apiRequest(`/events/${id}/register`, {
    method: 'POST',
  });
}

export function cancelEventRegistration(id) {
  return apiRequest(`/events/${id}/register`, {
    method: 'DELETE',
  });
}

export function fetchEventRegistrations(id) {
  return apiRequest(`/events/${id}/registrations`);
}

export function fetchEventQrToken(id) {
  return apiRequest(`/events/${id}/qr-token`);
}

export function manualCheckinStudent(eventId, userId) {
  return apiRequest(`/events/${eventId}/registrations/${userId}/checkin`, {
    method: 'POST',
  });
}

export function checkinEventWithToken(token) {
  return apiRequest('/events/checkin', {
    method: 'POST',
    body: JSON.stringify({ token }),
  });
}
