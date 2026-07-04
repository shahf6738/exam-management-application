import type { Entity, Question, TestItem } from "./types";

// Keep browser requests same-origin. Vite proxies /api to the staging backend in
// development, avoiding the backend's missing Access-Control-Allow-Origin header.
// Production deployments can set VITE_API_URL when an API gateway is available.
const BASE_URL = import.meta.env.VITE_API_URL || "/api";
const tokenKey = "preproute_token";

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem(tokenKey);
  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload.success === false)
    throw new Error(payload.message || "Request failed");
  return payload.data as T;
}

export const api = {
  login: async (userId: string, password: string) => {
    const data = await request<{ token: string; user: unknown }>(
      "/auth/login",
      { method: "POST", body: JSON.stringify({ userId, password }) },
    );
    localStorage.setItem(tokenKey, data.token);
    return data;
  },
  logout: () => localStorage.removeItem(tokenKey),
  hasToken: () => Boolean(localStorage.getItem(tokenKey)),
  subjects: () => request<Entity[]>("/subjects"),
  topics: (subjectId: string) =>
    request<Entity[]>(`/topics/subject/${subjectId}`),
  subTopics: (topicIds: string[]) =>
    request<Entity[]>("/sub-topics/multi-topics", {
      method: "POST",
      body: JSON.stringify({ topicIds }),
    }),
  fetchQuestions: (question_ids: string[]) =>
    request<Question[]>("/questions/fetchBulk", {
      method: "POST",
      body: JSON.stringify({ question_ids }),
    }),
  tests: () => request<TestItem[]>("/tests"),
  test: (id: string) => request<TestItem>(`/tests/${id}`),
  createTest: (test: Omit<TestItem, "id">) =>
    request<TestItem>("/tests", { method: "POST", body: JSON.stringify(test) }),
  updateTest: (id: string, updates: Partial<TestItem>) =>
    request<TestItem>(`/tests/${id}`, {
      method: "PUT",
      body: JSON.stringify(updates),
    }),
  deleteTest: (id: string) =>
    request<void>(`/tests/${id}`, { method: "DELETE" }),
  bulkQuestions: (testId: string, questions: Question[], subject: string) =>
    request<Question[]>("/questions/bulk", {
      method: "POST",
      body: JSON.stringify({
        questions: questions.map(({ id: _id, ...q }) => ({
          ...q,
          type: "mcq",
          test_id: testId,
          subject,
        })),
      }),
    }),
};
