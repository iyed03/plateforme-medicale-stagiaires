import axios from 'axios';

const API_BASE_URL = 'http://localhost:8000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
});

// Ajouter le token JWT aux requêtes
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Session expirée ou token invalide -> déconnexion automatique
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const url = error.config?.url || '';
      const isAuthRequest = url.includes('/auth/login') || url.includes('/auth/register');
      if (!isAuthRequest) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        if (window.location.pathname !== '/login' && window.location.pathname !== '/register') {
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(error);
  }
);

// Auth Services
export const authService = {
  register: (
    email,
    fullName,
    password,
    role = "stagiaire",
    medical_specialty = null
  ) =>
    api.post('/auth/register', {
      email,
      full_name: fullName,
      password,
      role,
      medical_specialty
    }),

  login: (email, password) =>
    api.post('/auth/login', { email, password }),

  getCurrentUser: () =>
    api.get('/auth/me'),
};

// Supervisor / Stagiaire management services
export const supervisorService = {
  getStagiairesFullList: () => api.get('/tasks/supervisor/stagiaires-full'),
  getStagiairesTable: () => api.get('/tasks/supervisor/stagiaires-table'),
  addStagiaire: (stagiaire_id) => api.post(`/tasks/supervisor/stagiaires/add?stagiaire_id=${stagiaire_id}`),
  updateStagiaire: (stagiaire_id, data) => api.put(`/tasks/supervisor/stagiaires/${stagiaire_id}`, data),
  removeStagiaire: (stagiaire_id) => api.delete(`/tasks/supervisor/stagiaires/${stagiaire_id}`),
};

// Patient Services
export const patientService = {
  getAll: () => api.get('/patients/'),
  getOne: (id) => api.get(`/patients/${id}`),
  create: (data) => api.post('/patients/', data),
  update: (id, data) => api.put(`/patients/${id}`, data),
  delete: (id) => api.delete(`/patients/${id}`),
};

// Report Services
export const reportService = {
  getAll: () => api.get('/reports/'),
  getByPatient: (patientId) => api.get(`/reports/patient/${patientId}`),
  getOne: (id) => api.get(`/reports/${id}`),
  create: (data) => api.post('/reports/', data),
  update: (id, data) => api.put(`/reports/${id}`, data),
  delete: (id) => api.delete(`/reports/${id}`),
};

// Task Services
export const taskService = {
  getAll: () => api.get('/tasks/'),
  getMyTasks: () => api.get('/tasks/my-tasks'),
  getOne: (id) => api.get(`/tasks/${id}`),
  create: (data) => api.post('/tasks/', data),
  update: (id, data) => api.put(`/tasks/${id}`, data),
  delete: (id) => api.delete(`/tasks/${id}`),
};

// Forum Services
export const forumService = {
  getPosts: () => api.get('/forum/posts'),
  getPost: (id) => api.get(`/forum/posts/${id}`),
  createPost: (data) => api.post('/forum/posts', data),
  updatePost: (id, data) => api.put(`/forum/posts/${id}`, data),
  deletePost: (id) => api.delete(`/forum/posts/${id}`),

  getComments: (postId) => api.get(`/forum/posts/${postId}/comments`),
  createComment: (postId, data) => api.post(`/forum/posts/${postId}/comments`, data),
  deleteComment: (id) => api.delete(`/forum/comments/${id}`),

  // Direct messages
  getSupervisors: () => api.get('/forum/supervisors'),
  sendMessageToSupervisor: (data) => api.post('/forum/send-message-to-supervisor', data),
  getDirectMessages: () => api.get('/forum/direct-messages'),
  deleteDirectMessage: (id) => api.delete(`/forum/direct-messages/${id}`),
};

// Chatbot (RAG : réponses basées sur documents .txt / .md)
export const chatbotService = {
  getStatus: () => api.get('/chatbot/status'),
  ask: (message, history = []) =>
    api.post('/chatbot/ask', { message, history }),
  listDocuments: () => api.get('/chatbot/documents'),
  uploadDocument: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/chatbot/documents', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  deleteDocument: (filename) =>
    api.delete(`/chatbot/documents/${encodeURIComponent(filename)}`),
};

// Note Services
export const noteService = {
  getAll: () => api.get('/notes/'),
  getOne: (id) => api.get(`/notes/${id}`),
  create: (data) => api.post('/notes/', data),
  update: (id, data) => api.put(`/notes/${id}`, data),
  delete: (id) => api.delete(`/notes/${id}`),
};

// Notification Services
export const notificationService = {
  getAll: () => api.get('/notifications/'),
  getUnreadCount: () => api.get('/notifications/unread'),
  getOne: (id) => api.get(`/notifications/${id}`),
  markAsRead: (id) => api.put(`/notifications/${id}`),
  markAllAsRead: () => api.put('/notifications/read-all'),
  delete: (id) => api.delete(`/notifications/${id}`),
};
