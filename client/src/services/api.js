import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

/**
 * Note on Token Storage:
 * For compatibility with the original B.Tech internship architecture, the JWT is stored in localStorage.
 * Trade-off: localStorage is accessible to JavaScript on the same origin, which carries XSS exposure if
 * untrusted scripts ever execute. In a hardened production deployment, prefer HttpOnly, Secure, SameSite
 * cookies issued by the server.
 */
export const TOKEN_STORAGE_KEY = 'skycast_token';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 12000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function extractErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (error?.response?.data?.message) {
    return error.response.data.message;
  }
  if (error?.code === 'ECONNABORTED') {
    return 'Request timed out. Please try again.';
  }
  if (error?.message) {
    return error.message;
  }
  return fallback;
}

export default api;
