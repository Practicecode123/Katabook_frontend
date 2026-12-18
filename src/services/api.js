import axios from 'axios';

const TOKEN_KEY = 'cd_token';
const defaultBaseUrl = import.meta.env.PROD ? '' : 'http://localhost:8010';

let memoryToken = sessionStorage.getItem(TOKEN_KEY) || null;
let unauthorizedHandler = null;

export function setAuthToken(token) {
  memoryToken = token || null;
  if (token) {
    sessionStorage.setItem(TOKEN_KEY, token);
  } else {
    sessionStorage.removeItem(TOKEN_KEY);
  }
}

export function getAuthToken() {
  return memoryToken || sessionStorage.getItem(TOKEN_KEY);
}

export function registerUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

const rawBaseUrl =
  import.meta.env.VITE_API_URL !== undefined
    ? import.meta.env.VITE_API_URL
    : defaultBaseUrl;

const api = axios.create({
  baseURL: String(rawBaseUrl || '').replace(/\/+$/, ''),
  withCredentials: false,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401) {
      const requestUrl = error?.config?.url || '';
      setAuthToken(null);
      if (!requestUrl.includes('/api/auth/login') && unauthorizedHandler) {
        unauthorizedHandler();
      }
    }
    return Promise.reject(error);
  }
);

export default api;
