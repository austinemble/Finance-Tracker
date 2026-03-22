import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api",
  headers: { "Content-Type": "application/json" },
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const message =
      err.response?.data?.error ||
      err.response?.data?.message ||
      err.message ||
      "Something went wrong";
    return Promise.reject(new Error(message));
  }
);

export const accountsApi = {
  list: (params) => api.get("/accounts", { params }),
  get: (id) => api.get(`/accounts/${id}`),
  create: (data) => api.post("/accounts", data),
  update: (id, data) => api.put(`/accounts/${id}`, data),
  delete: (id) => api.delete(`/accounts/${id}`),
};

export const categoriesApi = {
  list: () => api.get("/categories"),
  tree: () => api.get("/categories/tree"),
  get: (id) => api.get(`/categories/${id}`),
  create: (data) => api.post("/categories", data),
  update: (id, data) => api.put(`/categories/${id}`, data),
  delete: (id) => api.delete(`/categories/${id}`),
};

export const goalsApi = {
  list: () => api.get("/goals"),
  get: (id) => api.get(`/goals/${id}`),
  create: (data) => api.post("/goals", data),
  update: (id, data) => api.put(`/goals/${id}`, data),
  delete: (id) => api.delete(`/goals/${id}`),
};

export const transactionsApi = {
  list: (params) => api.get("/transactions", { params }),
  get: (id) => api.get(`/transactions/${id}`),
  create: (data) => api.post("/transactions", data),
  update: (id, data) => api.put(`/transactions/${id}`, data),
  delete: (id) => api.delete(`/transactions/${id}`),
};

export const recurringRulesApi = {
  list: () => api.get("/recurring-rules"),
  get: (id) => api.get(`/recurring-rules/${id}`),
  create: (data) => api.post("/recurring-rules", data),
  update: (id, data) => api.put(`/recurring-rules/${id}`, data),
  delete: (id) => api.delete(`/recurring-rules/${id}`),
};

export const importExportApi = {
  upload: (file) => {
    const formData = new FormData();
    formData.append("file", file);
    return api.post("/import-export/upload", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
  import: (filePath, columnMapping) =>
    api.post("/import-export/import", { filePath, columnMapping }),
  exportUrl: (params) => {
    const query = new URLSearchParams(params).toString();
    return `/api/import-export/export${query ? `?${query}` : ""}`;
  },
};

export default api;
