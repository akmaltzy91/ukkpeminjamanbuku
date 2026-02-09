// API Configuration
const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000";

export const API_ENDPOINTS = {
  BASE: API_BASE_URL,
  AUTH: {
    LOGIN: `${API_BASE_URL}/api/auth/login`,
    LOGOUT: `${API_BASE_URL}/api/auth/logout`,
  },
  STUDENT: {
    BASE: `${API_BASE_URL}/api/student`,
    BY_ID: (id) => `${API_BASE_URL}/api/student/${id}`,
  },
  BOOK: {
    BASE: `${API_BASE_URL}/api/book`,
    BY_ID: (id) => `${API_BASE_URL}/api/book/${id}`,
  },
  CATEGORY: {
    BASE: `${API_BASE_URL}/api/category`,
    BY_ID: (id) => `${API_BASE_URL}/api/category/${id}`,
  },
  TRANSACTION: {
    BASE: `${API_BASE_URL}/api/transaction`,
    BY_ID: (id) => `${API_BASE_URL}/api/transaction/${id}`,
    APPROVE: (id) => `${API_BASE_URL}/api/transaction/${id}/approve`,
    REJECT: (id) => `${API_BASE_URL}/api/transaction/${id}/reject`,
  },
  ADMIN: {
    BASE: `${API_BASE_URL}/api/admin`,
    BY_ID: (id) => `${API_BASE_URL}/api/admin/${id}`,
  },
};
