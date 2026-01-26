import axios from "axios";

/**
 * ============================================================================
 * API BASE CONFIG
 * ============================================================================
 */

const API_BASE_URL =
  import.meta.env.VITE_API_URL ?? "http://localhost:5002/api";

let backendReady = false;
let readinessPromise = null;

/**
 * Ping backend health before allowing API calls
 */
const waitForBackend = async () => {
  if (backendReady) return;

  if (!readinessPromise) {
    readinessPromise = new Promise(async (resolve, reject) => {
      const maxRetries = 5;
      let attempt = 0;

      while (attempt < maxRetries) {
        try {
          await axios.get(`${API_BASE_URL}/health`, { timeout: 3000 });
          backendReady = true;
          resolve();
          return;
        } catch (err) {
          attempt++;
          await new Promise((r) => setTimeout(r, 800));
        }
      }

      reject(new Error("Backend not ready"));
    });
  }

  return readinessPromise;
};

/**
 * ============================================================================
 * AXIOS INSTANCE
 * ============================================================================
 */

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 30000,
});

/**
 * ============================================================================
 * REQUEST INTERCEPTOR
 * ============================================================================
 */
api.interceptors.request.use(
  async (config) => {
    // ⛔ Block requests until backend is alive
    await waitForBackend();

    const token = localStorage.getItem("token");

    // Prevent sending bad tokens
    if (token && token !== "undefined" && token !== "null") {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error),
);

/**
 * ============================================================================
 * RESPONSE INTERCEPTOR
 * ============================================================================
 */
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    // 🔁 Retry once on connection refused
    if (
      error.code === "ERR_NETWORK" ||
      error.message?.includes("Network Error")
    ) {
      try {
        await waitForBackend();
        return api.request(error.config);
      } catch (_) {
        // fall through
      }
    }

    // 🔐 Auth handling
    if (error.response?.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");

      if (window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    }

    return Promise.reject(error);
  },
);

/**
 * ============================================================================
 * AUTH
 * ============================================================================
 */
export const login = (username, password) =>
  api.post("/auth/login", { username, password });

export const register = (username, password, displayName) =>
  api.post("/auth/register", { username, password, displayName });

export const validateToken = (token) => api.post("/auth/validate", { token });

export const getCurrentUser = () => api.get("/auth/me");

export const changePassword = (currentPassword, newPassword) =>
  api.put("/auth/password", { currentPassword, newPassword });

/**
 * ============================================================================
 * LEADS
 * ============================================================================
 */
export const getLeads = (params = {}) => api.get("/leads", { params });

export const getStats = () => api.get("/leads/stats");

export const getSources = () => api.get("/leads/sources");

export const getKeywords = () => api.get("/leads/keywords");

export const getLead = (id) => api.get(`/leads/${id}`);

export const deleteLead = (id) => api.delete(`/leads/${id}`);

export const deleteLeads = (ids) => api.delete("/leads", { data: { ids } });

export const retryAlert = (id) => api.post(`/leads/${id}/retry-alert`);

export const getRecentLeads = (count = 10) => api.get(`/leads/recent/${count}`);

export const searchLeads = (query, page = 1, limit = 20) =>
  api.post("/leads/search", { query, page, limit });

export default api;
