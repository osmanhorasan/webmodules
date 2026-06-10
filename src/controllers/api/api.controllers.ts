/**
 * @fileoverview API istemci ve yanıt yardımcıları
 * @module api/controllers
 *
 * Ne iş yapar?
 * `ApiControllers` namespace'i ile HTTP istemcisi oluşturma, başarı/hata yanıtları ve endpoint doğrulama sağlar.
 *
 * Nerede kullanılır?
 * - controllers/builder/builder.controllers.ts
 * - controllers/api/index.ts
 */
import type { Timestamp } from "../../modules/common/index";
import type {
  APIClient,
  APIEndpoint,
  APIError,
  APIResponse,
  HTTPMethod,
  ProjectAPI,
  RequestConfig,
} from "../../modules/api/index";
import type {
  ValidationError,
  ValidationResult,
} from "../../modules/validation/index";

const HTTP_METHODS: readonly HTTPMethod[] = [
  "GET",
  "POST",
  "PUT",
  "PATCH",
  "DELETE",
  "HEAD",
  "OPTIONS",
];

export interface APIClientOptions {
  readonly baseUrl?: string;
  readonly headers?: Readonly<Record<string, string>>;
  readonly timeout?: number;
  readonly retry?: number;
  readonly retryDelay?: number;
  readonly version?: string;
}

function nowTimestamp(): Timestamp {
  return new Date().toISOString() as Timestamp;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function isAbsoluteUrl(url: string): boolean {
  return /^https?:\/\//i.test(url);
}

export namespace ApiControllers {
  export function createSuccess<T>(
    data: T,
    meta?: APIResponse<T>["meta"],
  ): APIResponse<T> {
    return {
      success: true,
      data,
      meta: {
        timestamp: nowTimestamp(),
        ...meta,
      },
    };
  }

  export function createError(
    code: string,
    message: string,
    options?: Partial<Omit<APIError, "code" | "message">>,
  ): APIError {
    return {
      code,
      message,
      ...options,
    };
  }

  export function createErrorResponse<T = never>(
    error: APIError,
    meta?: APIResponse<T>["meta"],
  ): APIResponse<T> {
    return {
      success: false,
      error,
      meta: {
        timestamp: nowTimestamp(),
        ...meta,
      },
    };
  }

  export function validateRequestConfig(config: RequestConfig): ValidationResult {
    const errors: ValidationError[] = [];

    if (!config.method) {
      errors.push({
        field: "method",
        message: "HTTP method is required",
        code: "REQUIRED",
      });
    } else if (!HTTP_METHODS.includes(config.method)) {
      errors.push({
        field: "method",
        message: "HTTP method is invalid",
        code: "INVALID",
      });
    }

    if (!config.url?.trim()) {
      errors.push({
        field: "url",
        message: "Request URL is required",
        code: "REQUIRED",
      });
    }

    if (config.timeout !== undefined && config.timeout < 0) {
      errors.push({
        field: "timeout",
        message: "Timeout cannot be negative",
        code: "INVALID",
      });
    }

    if (config.retry !== undefined && config.retry < 0) {
      errors.push({
        field: "retry",
        message: "Retry count cannot be negative",
        code: "INVALID",
      });
    }

    if (config.retryDelay !== undefined && config.retryDelay < 0) {
      errors.push({
        field: "retryDelay",
        message: "Retry delay cannot be negative",
        code: "INVALID",
      });
    }

    return { valid: errors.length === 0, errors, warnings: [] };
  }

  export function validateEndpoint(endpoint: APIEndpoint): ValidationResult {
    const errors: ValidationError[] = [];

    if (!endpoint.id) {
      errors.push({ field: "id", message: "Endpoint ID is required", code: "REQUIRED" });
    }
    if (!endpoint.name) {
      errors.push({ field: "name", message: "Endpoint name is required", code: "REQUIRED" });
    }
    if (!endpoint.path) {
      errors.push({ field: "path", message: "Endpoint path is required", code: "REQUIRED" });
    }
    if (!endpoint.method) {
      errors.push({ field: "method", message: "HTTP method is required", code: "REQUIRED" });
    } else if (!HTTP_METHODS.includes(endpoint.method)) {
      errors.push({ field: "method", message: "HTTP method is invalid", code: "INVALID" });
    }

    return { valid: errors.length === 0, errors, warnings: [] };
  }

  export function validateProjectApi(api: ProjectAPI): ValidationResult {
    const errors: ValidationError[] = [];

    if (api.defaultTimeout !== undefined && api.defaultTimeout < 0) {
      errors.push({
        field: "defaultTimeout",
        message: "Default timeout cannot be negative",
        code: "INVALID",
      });
    }

    api.endpoints?.forEach((endpoint, index) => {
      const result = validateEndpoint(endpoint);
      result.errors.forEach((error) => {
        errors.push({ ...error, field: `endpoints[${index}].${error.field}` });
      });
    });

    return { valid: errors.length === 0, errors, warnings: [] };
  }

  export function buildUrl(
    url: string,
    params?: Readonly<Record<string, unknown>>,
    baseUrl?: string,
  ): string {
    const resolved = isAbsoluteUrl(url)
      ? url
      : `${(baseUrl ?? "").replace(/\/$/, "")}/${url.replace(/^\//, "")}`;

    if (!params || Object.keys(params).length === 0) {
      return resolved;
    }

    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value === undefined || value === null) continue;
      search.set(key, String(value));
    }

    const query = search.toString();
    if (!query) return resolved;

    return `${resolved}${resolved.includes("?") ? "&" : "?"}${query}`;
  }

  export function mergeConfig(
    base: Partial<RequestConfig>,
    override: Partial<RequestConfig>,
  ): RequestConfig {
    return {
      method: override.method ?? base.method ?? "GET",
      url: override.url ?? base.url ?? "",
      headers: { ...base.headers, ...override.headers },
      params: { ...base.params, ...override.params },
      data: override.data ?? base.data,
      timeout: override.timeout ?? base.timeout,
      retry: override.retry ?? base.retry,
      retryDelay: override.retryDelay ?? base.retryDelay,
      cache: override.cache ?? base.cache,
      cacheTTL: override.cacheTTL ?? base.cacheTTL,
    };
  }

  export function createClient(options: APIClientOptions = {}): APIClient {
    const defaults: Partial<RequestConfig> = {
      headers: {
        Accept: "application/json",
        ...options.headers,
      },
      timeout: options.timeout,
      retry: options.retry ?? 0,
      retryDelay: options.retryDelay ?? 300,
    };

    async function executeRequest<T>(
      config: RequestConfig,
    ): Promise<APIResponse<T>> {
      const validation = validateRequestConfig(config);
      if (!validation.valid) {
        return createErrorResponse(
          createError("INVALID_CONFIG", "Request config is invalid", {
            details: validation.errors.map((item) => item.message),
          }),
        );
      }

      const url = buildUrl(config.url, config.params, options.baseUrl);
      const retries = config.retry ?? 0;
      const retryDelay = config.retryDelay ?? 300;
      let lastError: APIError | null = null;

      for (let attempt = 0; attempt <= retries; attempt += 1) {
        const controller = new AbortController();
        const timeoutId =
          config.timeout && config.timeout > 0
            ? setTimeout(() => controller.abort(), config.timeout)
            : null;

        try {
          const hasBody =
            config.data !== undefined &&
            config.method !== "GET" &&
            config.method !== "HEAD";

          const headers: Record<string, string> = {
            ...(config.headers as Record<string, string> | undefined),
          };

          if (hasBody && !headers["Content-Type"] && !headers["content-type"]) {
            headers["Content-Type"] = "application/json";
          }

          const response = await fetch(url, {
            method: config.method,
            headers,
            body: hasBody ? JSON.stringify(config.data) : undefined,
            signal: controller.signal,
          });

          if (timeoutId) clearTimeout(timeoutId);

          const contentType = response.headers.get("content-type") ?? "";
          const isJson = contentType.includes("application/json");
          const payload = isJson ? await response.json() : await response.text();

          if (!response.ok) {
            const error = createError(
              "HTTP_ERROR",
              `Request failed with status ${response.status}`,
              {
                statusCode: response.status,
                details: typeof payload === "string" ? [payload] : undefined,
              },
            );
            lastError = error;

            if (attempt < retries) {
              await sleep(retryDelay);
              continue;
            }

            return createErrorResponse(error, {
              requestId: response.headers.get("x-request-id") ?? undefined,
              version: options.version,
            });
          }

          return createSuccess(payload as T, {
            requestId: response.headers.get("x-request-id") ?? undefined,
            version: options.version,
          });
        } catch (cause) {
          if (timeoutId) clearTimeout(timeoutId);

          const message =
            cause instanceof Error ? cause.message : "Network request failed";
          const error = createError("NETWORK_ERROR", message);
          lastError = error;

          if (attempt < retries) {
            await sleep(retryDelay);
            continue;
          }

          return createErrorResponse(error, { version: options.version });
        }
      }

      return createErrorResponse(
        lastError ?? createError("UNKNOWN_ERROR", "Request failed"),
        { version: options.version },
      );
    }

    return {
      request: executeRequest,
      get: (url, config) =>
        executeRequest(mergeConfig(defaults, { ...config, method: "GET", url })),
      post: (url, data, config) =>
        executeRequest(
          mergeConfig(defaults, { ...config, method: "POST", url, data }),
        ),
      put: (url, data, config) =>
        executeRequest(
          mergeConfig(defaults, { ...config, method: "PUT", url, data }),
        ),
      patch: (url, data, config) =>
        executeRequest(
          mergeConfig(defaults, { ...config, method: "PATCH", url, data }),
        ),
      delete: (url, config) =>
        executeRequest(
          mergeConfig(defaults, { ...config, method: "DELETE", url }),
        ),
    };
  }
}

export function createApiClient(options?: APIClientOptions): APIClient {
  return ApiControllers.createClient(options);
}

export function createApiSuccess<T>(
  data: T,
  meta?: APIResponse<T>["meta"],
): APIResponse<T> {
  return ApiControllers.createSuccess(data, meta);
}

export function createApiErrorResponse<T = never>(
  error: APIError,
  meta?: APIResponse<T>["meta"],
): APIResponse<T> {
  return ApiControllers.createErrorResponse(error, meta);
}
