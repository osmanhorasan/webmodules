/**
 * @fileoverview API istemci ve endpoint tip tanımları
 * @module api
 *
 * Ne iş yapar?
 * HTTP istemcisi, endpoint tanımları ve proje düzeyinde API yapılandırması (`APIClient`, `APIEndpoint`, `ProjectAPI`) tiplerini içerir.
 *
 * Nerede kullanılır?
 * - modules/project/project.types.ts
 * - modules/builder/builder.types.ts
 * - controllers/api/api.controllers.ts
 * - controllers/builder/builder.controllers.ts
 */
import type { ID, Timestamp } from "../common/index";

export interface APIResponse<T = any> {
  readonly success: boolean;
  readonly data?: T;
  readonly error?: APIError;
  readonly meta?: { readonly timestamp?: Timestamp; readonly requestId?: string; readonly version?: string };
}

export interface APIError {
  readonly code: string;
  readonly message: string;
  readonly details?: readonly string[];
  readonly statusCode?: number;
}

export type HTTPMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE" | "HEAD" | "OPTIONS";

export interface RequestConfig {
  readonly method: HTTPMethod;
  readonly url: string;
  readonly headers?: Readonly<Record<string, string>>;
  readonly params?: Readonly<Record<string, any>>;
  readonly data?: any;
  readonly timeout?: number;
  readonly retry?: number;
  readonly retryDelay?: number;
  readonly cache?: boolean;
  readonly cacheTTL?: number;
}

export interface APIClient {
  readonly request: <T = any>(config: RequestConfig) => Promise<APIResponse<T>>;
  readonly get: <T = any>(url: string, config?: Partial<RequestConfig>) => Promise<APIResponse<T>>;
  readonly post: <T = any>(url: string, data?: any, config?: Partial<RequestConfig>) => Promise<APIResponse<T>>;
  readonly put: <T = any>(url: string, data?: any, config?: Partial<RequestConfig>) => Promise<APIResponse<T>>;
  readonly patch: <T = any>(url: string, data?: any, config?: Partial<RequestConfig>) => Promise<APIResponse<T>>;
  readonly delete: <T = any>(url: string, config?: Partial<RequestConfig>) => Promise<APIResponse<T>>;
}

/** Proje içinde tanımlı tek bir HTTP endpoint */
export interface APIEndpoint {
  readonly id: ID;
  readonly name: string;
  readonly description?: string;
  readonly method: HTTPMethod;
  readonly path: string;
  readonly headers?: Readonly<Record<string, string>>;
  readonly params?: Readonly<Record<string, unknown>>;
  readonly body?: unknown;
  readonly timeout?: number;
  readonly retry?: number;
  readonly retryDelay?: number;
  readonly cache?: boolean;
  readonly cacheTTL?: number;
  readonly tags?: readonly string[];
  /** Kurulu eklenti / UI kit kaynağı */
  readonly extensionId?: string;
  readonly extensionVersion?: string;
  readonly createdAt?: Timestamp;
  readonly updatedAt?: Timestamp;
}

/** Proje düzeyinde API yapılandırması ve endpoint koleksiyonu */
export interface ProjectAPI {
  readonly id?: ID;
  readonly name?: string;
  readonly description?: string;
  readonly baseUrl?: string;
  readonly defaultHeaders?: Readonly<Record<string, string>>;
  readonly defaultTimeout?: number;
  readonly defaultRetry?: number;
  readonly defaultRetryDelay?: number;
  readonly endpoints?: readonly APIEndpoint[];
  readonly createdAt?: Timestamp;
  readonly updatedAt?: Timestamp;
}

