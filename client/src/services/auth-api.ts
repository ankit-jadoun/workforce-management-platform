export type AuthRole =
  | "super_admin"
  | "hr_manager"
  | "team_manager"
  | "employee";

export type AuthUser = {
  id: string;
  fullName: string;
  email: string;
  role: AuthRole;
  isActive: boolean;
};

type ApiResponse<T> = {
  success: boolean;
  data?: T;
  error?: { code?: string; message?: string };
};
type RequestOptions = { method: string; body?: unknown };
type RequestResult<T> = { response: Response; payload: ApiResponse<T> };

export const apiBaseUrl =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";

export class AuthApiError extends Error {
  constructor(
    message: string,
    public readonly code?: string,
  ) {
    super(message);
    this.name = "AuthApiError";
  }
}

async function send<T>(
  path: string,
  options: RequestOptions,
): Promise<RequestResult<T>> {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    method: options.method,
    credentials: "include",
    headers:
      options.body === undefined
        ? undefined
        : { "Content-Type": "application/json" },
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
  const body = await response.text();
  let payload: ApiResponse<T> | undefined;
  try {
    payload = body ? JSON.parse(body) as ApiResponse<T> : undefined;
  } catch {
    payload = undefined;
  }

  if (!payload || typeof payload !== 'object') {
    if (response.ok) {
      throw new AuthApiError('The server returned an unreadable response. Please try again.', 'INVALID_RESPONSE');
    }
    payload = {
      success: false,
      error: response.status === 429
        ? { code: 'RATE_LIMITED', message: 'Too many requests. Please wait up to 15 minutes before trying again.' }
        : { code: `HTTP_${response.status}`, message: 'The request failed. Please try again.' },
    };
  }
  return { response, payload };
}

export async function authRequest<T>(
  path: string,
  options: RequestOptions,
): Promise<T> {
  let result = await send<T>(path, options);
  const refreshable = !["/auth/login", "/auth/refresh"].includes(path);
  if (result.response.status === 401 && refreshable) {
    try {
      await refreshSession();
      result = await send<T>(path, options);
    } catch (error) {
      if (error instanceof AuthApiError && error.code === 'RATE_LIMITED') throw error;
      // Preserve the original endpoint error when its refresh cookie is no longer valid.
    }
  }
  const { response, payload } = result;
  if (!response.ok) {
    throw new AuthApiError(
      payload.error?.message ?? "Something went wrong. Try again.",
      payload.error?.code,
    );
  }
  return payload.data as T;
}

let refreshRequest: Promise<{ user: AuthUser }> | null = null;

export function refreshSession(): Promise<{ user: AuthUser }> {
  if (!refreshRequest) {
    refreshRequest = authRequest<{ user: AuthUser }>("/auth/refresh", {
      method: "POST",
    }).finally(() => {
      refreshRequest = null;
    });
  }
  return refreshRequest;
}
