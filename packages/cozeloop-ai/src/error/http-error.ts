// Copyright (c) 2026 Bytedance Ltd. and/or its affiliates
// SPDX-License-Identifier: MIT
import { AxiosHeaders, type AxiosResponseHeaders, isAxiosError } from 'axios';
import { isNumber, isObjectType, isPlainObject, isString } from 'remeda';

import {
  HttpStatusCode,
  InternalApiStatusCode,
  type ErrorDetail,
} from './types';

export class HttpError extends Error {
  private readonly _detail: ErrorDetail;
  name = 'HttpError';

  constructor(detail: ErrorDetail) {
    super();
    this._detail = detail;

    if (detail.name) {
      this.name = detail.name;
    }
  }

  get code() {
    return this._detail?.result?.code ?? -1;
  }

  get message() {
    const { status, result, message, headers } = this._detail;
    if (!result && message) {
      return message;
    }

    const logId = result?.detail?.logid ?? headers?.['x-tt-logid'];

    if (result) {
      const msgs: string[] = [];
      const { code, msg } = result;

      if (code) {
        msgs.push(`code: ${code}`);
      }
      if (msg) {
        msgs.push(`msg: ${msg}`);
      }
      if (logId) {
        msgs.push(`logId: ${logId}`);
      }

      return msgs.join(', ');
    }

    return status
      ? `http status code: ${status} (no body)`
      : '(no status code or body)';
  }
}

export function getErrorName(status: number, code?: number) {
  if (
    status === HttpStatusCode.BadRequest ||
    code === InternalApiStatusCode.BadRequest
  ) {
    return 'BadRequestError';
  }

  if (
    status === HttpStatusCode.Unauthorized ||
    code === InternalApiStatusCode.Unauthorized
  ) {
    return 'AuthenticationError';
  }

  if (
    status === HttpStatusCode.Forbidden ||
    code === InternalApiStatusCode.Forbidden
  ) {
    return 'PermissionDeniedError';
  }

  if (
    status === HttpStatusCode.NotFound ||
    code === InternalApiStatusCode.NotFound
  ) {
    return 'NotFoundError';
  }

  if (
    status === HttpStatusCode.TooManyRequests ||
    code === InternalApiStatusCode.TooManyRequests
  ) {
    return 'RateLimitError';
  }

  if (status === HttpStatusCode.RequestTimeout) {
    return 'TimeoutError';
  }

  if (status === HttpStatusCode.BadGateway) {
    return 'GatewayError';
  }

  if (status >= HttpStatusCode.InternalServerError) {
    return 'InternalServerError';
  }
}

export function handleError(error: unknown) {
  // axios error like
  if (
    isObjectType(error) &&
    'message' in error &&
    isString(error.message) &&
    (isAxiosError(error) || ('code' in error && error.code && error.message))
  ) {
    const response = 'response' in error && isPlainObject(error.response)
      ? error.response
      : undefined;
    const headers = response?.headers instanceof AxiosHeaders || isPlainObject(response?.headers)
      ? response.headers
      : undefined;
    // timeout
    if (
      (error.code === 'ECONNABORTED' && error.message.includes('timeout')) ||
      error.code === 'ETIMEDOUT'
    ) {
      return new HttpError({
        name: 'TimeoutError',
        status: HttpStatusCode.RequestTimeout,
        message: `Request timeout: ${error.message}`,
        headers,
      });
    }

    // abort
    if (error.code === 'ERR_CANCELED') {
      return new HttpError({
        status: 0,
        name: 'UserAbortError',
        message: `Request aborted: ${error.message}`,
      });
    }

    const status =
      isNumber(response?.status) && response.status
        ? response.status
        : HttpStatusCode.InternalServerError;

    return new HttpError({
      name: getErrorName(status, Number(error.code)),
      status,
      message: error.message,
      result: response?.data,
      headers,
    });
  }
}

export function checkApiResponse(
  result: unknown,
  status: number,
  headers?: AxiosResponseHeaders,
) {
  if (isPlainObject(result) && isNumber(result.code) && result.code !== 0) {
    throw new HttpError({
      name: 'ApiError',
      status,
      result,
      message: result.msg ? `${result.msg}` : undefined,
      headers,
    });
  }
}
