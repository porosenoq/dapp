import axios from 'axios';

const api = axios.create({ baseURL: '/api' });

api.interceptors.request.use(cfg => {
  const token = localStorage.getItem('token');
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

api.interceptors.response.use(
  r => r,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/';
    }
    return Promise.reject(err);
  }
);

export default api;

export const authApi = {
  login: (u, p) => api.post('/auth/login', { username: u, password: p }),
  me:    ()     => api.get('/auth/me'),
};
export const usersApi = {
  list:   ()       => api.get('/users'),
  create: (d)      => api.post('/users', d),
  update: (id, d)  => api.put(`/users/${id}`, d),
  remove: (id)     => api.delete(`/users/${id}`),
};
export const tasksApi = {
  list:         (p) => api.get('/tasks', { params: p }),
  create:       (d) => api.post('/tasks', d),
  setStatus:    (id, status) => api.patch(`/tasks/${id}/status`, { status }),
  remove:       (id) => api.delete(`/tasks/${id}`),
};
export const teamsApi = {
  get:  (date) => api.get('/teams', { params: { date } }),
  save: (date, list) => api.put('/teams', { date, list }),
};
export const vehiclesApi = {
  list:   ()      => api.get('/vehicles'),
  create: (d)     => api.post('/vehicles', d),
  update: (id, d) => api.put(`/vehicles/${id}`, d),
  remove: (id)    => api.delete(`/vehicles/${id}`),
};
export const barriersApi = {
  list:   ()            => api.get('/barriers'),
  action: (type, d)     => api.post(`/barriers/${type}/action`, d),
  update: (type, d)     => api.put(`/barriers/${type}`, d),
};
export const attendanceApi = {
  get:        (date)    => api.get('/attendance', { params: { date } }),
  set:        (d)       => api.put('/attendance', d),
  bulk:       (d)       => api.put('/attendance/bulk', d),
};
export const scheduleApi = {
  get:         (y, m)         => api.get('/schedule', { params: { year: y, month: m } }),
  setDay:      (uid, y, m, d, code) => api.put(`/schedule/${uid}/${y}/${m}/${d}`, { code }),
  applyToday:  ()             => api.post('/schedule/apply-today'),
};
