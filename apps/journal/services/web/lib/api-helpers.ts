import type { ZodiosEndpointDefinitions } from '@zodios/core';
import { api } from '@/lib/api-client';
import { z } from 'zod'
import { AxiosError } from 'axios';
import { ZodError } from 'zod/v4';

import { ZodiosError } from '@zodios/core';

const endpoints: ZodiosEndpointDefinitions = api.api;

export function getBodySchema<T = unknown>(alias: string) {
    const endpoint = endpoints.find((e) => e.alias === alias);
    const bodyParam = endpoint?.parameters?.find((p) => p.type === 'Body');
    if (!bodyParam) throw new Error(`No body schema for alias "${alias}"`);
    return bodyParam.schema as z.ZodType<T>;
}

export function getResponseSchema<T = unknown>(alias: string) {
    const endpoint = endpoints.find((e) => e.alias === alias);
    if (!endpoint) throw new Error(`No endpoint for alias "${alias}"`);
    return endpoint.response as z.ZodType<T>;
}
export function getErrorSchema<T = unknown>(alias: string, status: number) {
    const endpoint = endpoints.find((e) => e.alias === alias);
    const errorDef = endpoint?.errors?.find((e) => e.status === status)
        ?? endpoint?.errors?.find((e) => e.status === 'default');
    if (!errorDef) throw new Error(`No error schema for alias "${alias}" and status ${status}`);
    return errorDef.schema as z.ZodType<T>;
}

export interface ApiErrorInterface {
    error: string;
}
export function handle_err<T extends ApiErrorInterface>(err: ZodiosError | AxiosError | unknown, callback: (err: string) => void = function(err: string) { console.error(err) }) {
    if (err instanceof AxiosError) {
        const data = err.response!.data as T;
        callback(data.error ?? "Something went wrong");
        console.error("Axios error", data ?? "Something went wrong")
    } else if (err instanceof ZodiosError) {
        const zerr = err.cause as z.ZodError
        const zmsg = zerr.issues[0].message
        callback(zmsg ?? "Invalid input");
        console.error(zmsg ?? "Invalid input")
    } else {
        callback("Something went wrong");
        console.error("Unknown error")
    }
    console.log(err)

}
