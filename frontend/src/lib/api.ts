import axios, { AxiosError } from 'axios';

const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.response.use(
  (res) => res,
  (error: AxiosError<any>) => {
    const msg = error.response?.data?.message || error.message;
    return Promise.reject(new Error(Array.isArray(msg) ? msg[0] : msg));
  },
);

export const authApi = {
  register: (data: any) => api.post('/auth/register', data),
  login: (data: any) => api.post('/auth/login', data),
  logout: () => api.post('/auth/logout'),
  me: () => api.get('/auth/me'),
  verifyEmail: (email: string, code: string) => api.post('/auth/verify-email', { email, code }),
  resendVerification: (email: string) => api.post('/auth/resend-verification', { email }),
  forgotPassword: (email: string) => api.post('/auth/forgot-password', { email }),
  resetPassword: (token: string, password: string) => api.post('/auth/reset-password', { token, password }),
};

export const linksApi = {
  create: (data: any) => api.post('/links', data),
  list: (params?: any) => api.get('/links', { params }),
  get: (id: string) => api.get(`/links/${id}`),
  updateMeta: (id: string, data: any) => api.patch(`/links/${id}`, data),
  delete: (id: string) => api.delete(`/links/${id}`),
  qr: (id: string, format: 'svg' | 'png' = 'png') => api.get(`/links/${id}/qr`, { params: { format } }),
};

export const analyticsApi = {
  me: (days = 30) => api.get('/analytics/me', { params: { days } }),
  link: (id: string, days = 30) => api.get(`/analytics/links/${id}`, { params: { days } }),
  admin: (days = 30) => api.get('/analytics/admin', { params: { days } }),
};

export const domainsApi = {
  list: () => api.get('/domains'),
  add: (domain: string) => api.post('/domains', { domain }),
  verify: (id: string) => api.post(`/domains/${id}/verify`),
  remove: (id: string) => api.delete(`/domains/${id}`),
};

export const imagesApi = {
  upload: (file: File) => {
    const form = new FormData();
    form.append('file', file);
    return api.post('/images/upload', form, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
  uploadPreview: (file: File) => {
    const form = new FormData();
    form.append('file', file);
    return api.post('/images/upload?gallery=false', form, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
  list: () => api.get('/images'),
  listPreviews: () => api.get('/images/previews'),
  delete: (id: string) => api.delete(`/images/${id}`),
};

export const configApi = {
  public: () => api.get('/config'),
};

export const usersApi = {
  me: () => api.get('/users/me'),
  publicProfile: (username: string) => api.get(`/users/profile/${username}`),
  updateProfile: (data: any) => api.patch('/users/me', data),
  deleteAccount: () => api.delete('/users/me'),
  changePassword: (currentPassword: string, newPassword: string) =>
    api.post('/users/me/change-password', { currentPassword, newPassword }),
  initiateEmailChange: (newEmail: string) =>
    api.post('/users/me/email-change/initiate', { newEmail }),
  verifyOldEmailCode: (code: string) =>
    api.post('/users/me/email-change/verify-old', { code }),
  verifyNewEmailCode: (code: string) =>
    api.post('/users/me/email-change/verify-new', { code }),
  getApiKeys: () => api.get('/users/me/api-keys'),
  createApiKey: (name: string) => api.post('/users/me/api-keys', { name }),
  revokeApiKey: (id: string) => api.delete(`/users/me/api-keys/${id}`),
};

export const adminApi = {
  users: (params?: any) => api.get('/admin/users', { params }),
  links: (params?: any) => api.get('/admin/links', { params }),
  analytics: (days = 30) => api.get('/admin/analytics', { params: { days } }),
  banUser: (id: string, data: any) => api.post(`/admin/users/${id}/ban`, data),
  unbanUser: (id: string) => api.post(`/admin/users/${id}/unban`),
  setLimits: (id: string, data: any) => api.patch(`/admin/users/${id}/limits`, data),
  promote: (id: string) => api.post(`/admin/users/${id}/promote`),
  demote: (id: string) => api.post(`/admin/users/${id}/demote`),
  getUserStats: (id: string) => api.get(`/admin/users/${id}`),
  deleteLink: (id: string) => api.delete(`/admin/links/${id}`),
  deleteUser: (id: string) => api.delete(`/admin/users/${id}`),
};

export default api;
