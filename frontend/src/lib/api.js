import axios from 'axios';
export const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api' });
api.interceptors.request.use((config) => { const token = localStorage.getItem('cpr_token'); if (token) config.headers.Authorization = `Bearer ${token}`; return config; });
api.interceptors.response.use((response) => response, (error) => { if (error.response?.status === 401 && !error.config?.url?.includes('/auth/login')) { localStorage.removeItem('cpr_token'); localStorage.removeItem('cpr_user'); window.dispatchEvent(new Event('auth:expired')); } return Promise.reject(error); });
export const dataOf = (response) => response.data?.data ?? response.data;
export const errorMessage = (error) => error.response?.data?.message || error.response?.data?.errors?.[0]?.msg || error.message || 'Something went wrong';
export const photoUrl = (path) => path ? `${(import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/api\/?$/, '')}/${path.replace(/^\//, '')}` : '';
