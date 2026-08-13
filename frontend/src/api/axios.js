import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => {
    // The API returns paginated payloads as { items, page, limit, total, totalPages }.
    // They are exposed to the UI as a real array carrying the meta data as
    // properties, so list rendering and pagination controls both work.
    const d = res.data;
    if (d && Array.isArray(d.items) && typeof d.totalPages === "number") {
      const list = [...d.items];
      list.page = d.page;
      list.limit = d.limit;
      list.total = d.total;
      list.totalPages = d.totalPages;
      if (typeof d.unread === "number") list.unread = d.unread;
      res.data = list;
    }
    return res;
  },
  (error) => {
    const status = error.response?.status;
    // An expired or invalid session is cleared once, here, instead of in every page.
    if (status === 401 && localStorage.getItem("token")) {
      localStorage.removeItem("token");
      if (!["/login", "/register"].includes(window.location.pathname)) {
        window.location.assign("/login?expired=1");
      }
    }
    return Promise.reject(error);
  }
);

// Turns any API/network failure into a readable sentence for the UI.
export const apiError = (error, fallback = "Something went wrong. Please try again.") => {
  if (error?.response?.data?.details) {
    return Object.values(error.response.data.details).join(" ");
  }
  return error?.response?.data?.message || (error?.request ? "Cannot reach the server. Is the backend running?" : fallback);
};

export default api;
