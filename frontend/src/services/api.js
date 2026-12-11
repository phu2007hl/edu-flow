const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

let accessToken = null;
let refreshPromise = null;
let onUnauthorizedHandler = null;

export function setAccessToken(token) {
  accessToken = token;
}

export function getAccessToken() {
  return accessToken;
}

export function setOnUnauthorizedHandler(handler) {
  onUnauthorizedHandler = handler;
}

async function parseJsonSafe(res) {
  try {
    return await res.json();
  } catch {
    return null;
  }
}

export async function refreshAccessToken() {
  if (!refreshPromise) {
    refreshPromise = fetch(`${API_BASE_URL}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
    })
      .then(async (res) => {
        const body = await parseJsonSafe(res);
        if (!res.ok || !body?.data?.accessToken) {
          setAccessToken(null);
          throw new Error(body?.message || 'Phiên đăng nhập đã hết hạn.');
        }
        setAccessToken(body.data.accessToken);
        return body.data;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

export async function apiRequest(path, options = {}, { skipAuthRefresh = false } = {}) {
  const headers = new Headers(options.headers || {});
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (accessToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
    credentials: 'include',
  });

  if (res.status === 401 && !skipAuthRefresh && path !== '/auth/refresh') {
    try {
      await refreshAccessToken();
      headers.set('Authorization', `Bearer ${accessToken}`);
      const retryRes = await fetch(`${API_BASE_URL}${path}`, {
        ...options,
        headers,
        credentials: 'include',
      });
      const retryData = await parseJsonSafe(retryRes);
      if (!retryRes.ok) {
        const err = new Error(retryData?.message || 'Yêu cầu thất bại.');
        err.status = retryRes.status;
        err.errors = retryData?.errors;
        throw err;
      }
      return retryData;
    } catch (refreshErr) {
      if (onUnauthorizedHandler) {
        onUnauthorizedHandler();
      }
      throw refreshErr;
    }
  }

  const data = await parseJsonSafe(res);
  if (!res.ok) {
    const err = new Error(data?.message || 'Đã xảy ra lỗi khi kết nối máy chủ.');
    err.status = res.status;
    err.errors = data?.errors;
    throw err;
  }

  return data;
}
