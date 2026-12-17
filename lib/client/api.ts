export class ApiError extends Error {
  status: number;
  code?: string;
  details?: unknown;

  constructor(message: string, status: number, code?: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function getCsrfToken() {
  const match = document.cookie.match(/(?:^|;\s*)taskhub_csrf=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : "";
}

type ApiOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
  skipAuthRedirect?: boolean;
};

async function request<T>(url: string, options: ApiOptions = {}): Promise<T> {
  const { body, skipAuthRedirect, headers, ...rest } = options;
  const isFormData = body instanceof FormData;

  const response = await fetch(url, {
    ...rest,
    credentials: "same-origin",
    headers: {
      ...(isFormData ? {} : { "Content-Type": "application/json" }),
      "x-csrf-token": getCsrfToken(),
      ...headers,
    },
    body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
  });

  let payload: {
    success: boolean;
    data?: T;
    error?: { message: string; code?: string; details?: unknown };
  } | null = null;

  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok || !payload?.success) {
    if (response.status === 401 && !skipAuthRedirect) {
      window.location.href = `/login?next=${encodeURIComponent(window.location.pathname)}`;
    }
    throw new ApiError(
      payload?.error?.message || `Permintaan gagal (${response.status})`,
      response.status,
      payload?.error?.code,
      payload?.error?.details
    );
  }

  return payload.data as T;
}

export const api = {
  get: <T>(url: string, options?: ApiOptions) => request<T>(url, { ...options, method: "GET" }),
  post: <T>(url: string, body?: unknown, options?: ApiOptions) =>
    request<T>(url, { ...options, method: "POST", body }),
  put: <T>(url: string, body?: unknown, options?: ApiOptions) =>
    request<T>(url, { ...options, method: "PUT", body }),
  patch: <T>(url: string, body?: unknown, options?: ApiOptions) =>
    request<T>(url, { ...options, method: "PATCH", body }),
  delete: <T>(url: string, options?: ApiOptions) =>
    request<T>(url, { ...options, method: "DELETE" }),
  upload: <T>(url: string, formData: FormData, options?: ApiOptions) =>
    request<T>(url, { ...options, method: "POST", body: formData }),
};

export function errorMessage(error: unknown) {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return "Terjadi kesalahan.";
}
