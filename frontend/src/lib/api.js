const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

const CONTROLLER_TIMEOUT = 15000;

async function fetchAPI(endpoint, options = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), CONTROLLER_TIMEOUT);
  const url = `${API_BASE}${endpoint}`;
  const { headers: extraHeaders, ...restOptions } = options;
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json', ...extraHeaders },
      ...restOptions,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: res.statusText }));
      throw new Error(err.detail || `Request failed: ${res.status}`);
    }
    return res.json();
  } catch (err) {
    if (err.name === 'AbortError') throw new Error('Request timed out. Is the backend running?');
    if (err.message?.includes('fetch')) throw new Error(`Cannot connect to backend at ${API_BASE}. Make sure the server is running.`);
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}

export const getDashboardSummary = () => fetchAPI('/dashboard/summary');
export const getProjectUtilization = () => fetchAPI('/dashboard/project-utilization');
export const getFloorUtilization = () => fetchAPI('/dashboard/floor-utilization');
export const getFullDashboard = () => fetchAPI('/dashboard');

export const listEmployees = (params = {}) => {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== '') q.append(k, v); });
  return fetchAPI(`/employees?${q.toString()}`);
};
export const getEmployee = (id) => fetchAPI(`/employees/${id}`);
export const createEmployee = (data) => fetchAPI('/employees', { method: 'POST', body: JSON.stringify(data) });
export const updateEmployee = (id, data) => fetchAPI(`/employees/${id}`, { method: 'PUT', body: JSON.stringify(data) });
export const deleteEmployee = (id) => fetchAPI(`/employees/${id}`, { method: 'DELETE' });

export const listProjects = (params = {}) => {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== '') q.append(k, v); });
  return fetchAPI(`/projects?${q.toString()}`);
};
export const getProject = (id) => fetchAPI(`/projects/${id}`);
export const createProject = (data) => fetchAPI('/projects', { method: 'POST', body: JSON.stringify(data) });
export const updateProject = (id, data) => fetchAPI(`/projects/${id}`, { method: 'PUT', body: JSON.stringify(data) });
export const deleteProject = (id) => fetchAPI(`/projects/${id}`, { method: 'DELETE' });
export const getProjectEmployees = (id, params = {}) => {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v) q.append(k, v); });
  return fetchAPI(`/projects/${id}/employees?${q.toString()}`);
};

export const listSeats = (params = {}) => {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== '') q.append(k, v); });
  return fetchAPI(`/seats?${q.toString()}`);
};
export const getAvailableSeats = (params = {}) => {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v) q.append(k, v); });
  return fetchAPI(`/seats/available?${q.toString()}`);
};
export const getSeat = (id) => fetchAPI(`/seats/${id}`);
export const createSeat = (data) => fetchAPI('/seats', { method: 'POST', body: JSON.stringify(data) });
export const updateSeat = (id, data) => fetchAPI(`/seats/${id}`, { method: 'PUT', body: JSON.stringify(data) });
export const allocateSeat = (data) => fetchAPI('/seats/allocate', { method: 'POST', body: JSON.stringify(data) });
export const releaseSeat = (data) => fetchAPI('/seats/release', { method: 'POST', body: JSON.stringify(data) });

export const aiQuery = (query) => fetchAPI('/ai/query', { method: 'POST', body: JSON.stringify({ query }) });
