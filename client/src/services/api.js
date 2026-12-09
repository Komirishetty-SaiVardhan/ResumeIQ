import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_URL || "/api";
export const AUTH_TOKEN_KEY = "resumeiq_token";

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(AUTH_TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function extractErrorMessage(err, fallback = "Something went wrong. Please try again.") {
  return (
    err?.response?.data?.error?.message ||
    err?.response?.data?.message ||
    err?.message ||
    fallback
  );
}

export async function checkApiHealth() {
  const response = await api.get("/health");
  return response.data;
}

// Auth & Profile
export async function registerUser(payload) {
  const response = await api.post("/auth/register", payload);
  return response.data.data;
}

export async function loginUser(payload) {
  const response = await api.post("/auth/login", payload);
  return response.data.data;
}

export async function fetchCurrentUser() {
  const response = await api.get("/auth/me");
  return response.data.data.user;
}

export async function updateProfile(payload) {
  const response = await api.patch("/auth/profile", payload);
  return response.data.data.user;
}

export async function changePassword(payload) {
  const response = await api.patch("/auth/password", payload);
  return response.data.data;
}

// Resumes
export async function uploadResumeFile(file, onUploadProgress) {
  const formData = new FormData();
  formData.append("resume", file);
  const response = await api.post("/resumes/upload", formData, {
    headers: { "Content-Type": "multipart/form-data" },
    onUploadProgress,
  });
  return response.data.data.resume;
}

export async function fetchResumes() {
  const response = await api.get("/resumes");
  return response.data.data.resumes;
}

export async function fetchResumeById(id) {
  const response = await api.get(`/resumes/${id}`);
  return response.data.data.resume;
}

export async function deleteResumeById(id) {
  const response = await api.delete(`/resumes/${id}`);
  return response.data.data;
}

// Analyses & Job Match
export async function runResumeAnalysis(resumeId, options = {}) {
  const response = await api.post("/analyses/analyze", {
    resumeId,
    ...(options.jobTitle ? { jobTitle: options.jobTitle } : {}),
    ...(options.jobDescription ? { jobDescription: options.jobDescription } : {}),
  });
  return response.data.data;
}

export async function fetchAnalyses() {
  const response = await api.get("/analyses");
  return response.data.data;
}

export async function fetchAnalysisById(id) {
  const response = await api.get(`/analyses/${id}`);
  return response.data.data;
}

export async function deleteAnalysisById(id) {
  const response = await api.delete(`/analyses/${id}`);
  return response.data.data;
}

export async function runJobMatch(analysisId, payload) {
  const response = await api.post(`/analyses/${analysisId}/job-match`, payload);
  return response.data.data;
}

// Admin Diagnostics
export async function fetchAdminDiagnostics() {
  const response = await api.get("/admin/diagnostics");
  return response.data.data;
}

export async function updateAdminUserRole(userId, role) {
  const response = await api.patch(`/admin/users/${userId}/role`, { role });
  return response.data.data.user;
}

// AI Resume Builder
export async function fetchDrafts() {
  const response = await api.get("/builder/drafts");
  return response.data.data.drafts;
}

export async function createDraft(payload) {
  const response = await api.post("/builder/drafts", payload);
  return response.data.data.draft;
}

export async function updateDraft(id, payload) {
  const response = await api.put(`/builder/drafts/${id}`, payload);
  return response.data.data.draft;
}

export async function deleteDraft(id) {
  const response = await api.delete(`/builder/drafts/${id}`);
  return response.data.data;
}

export async function enhanceBulletText(payload) {
  const response = await api.post("/builder/enhance-bullet", payload);
  return response.data.data;
}

export async function generateDraftSummary(payload) {
  const response = await api.post("/builder/generate-summary", payload);
  return response.data.data;
}

export async function evaluateBuilderDraft(payload) {
  const response = await api.post("/builder/evaluate", payload);
  return response.data.data;
}

export async function buildDraftFromExtraDetails(payload) {
  const response = await api.post("/builder/build-from-details", payload);
  return response.data.data;
}
