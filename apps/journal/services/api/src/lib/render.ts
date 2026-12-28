import { env } from '../env.js';
import { s3Client } from './aws.js';
import { createHash, createHmac } from 'crypto';


function sha256Hex(value: string) {
  return createHash('sha256').update(value).digest('hex');
}

function hmac(key: Buffer | string, value: string) {
  return createHmac('sha256', key).update(value).digest();
}

function hmacHex(key: Buffer | string, value: string) {
  return createHmac('sha256', key).update(value).digest('hex');
}

function getSignatureKey(secretKey: string, dateStamp: string, region: string, service: string) {
  const kDate = hmac(`AWS4${secretKey}`, dateStamp);
  const kRegion = hmac(kDate, region);
  const kService = hmac(kRegion, service);
  return hmac(kService, 'aws4_request');
}

async function signAwsRequest(url: URL, body: string, method = 'POST') {
  // Environment keys locally, the instance role in production
  const { accessKeyId, secretAccessKey, sessionToken } = await s3Client.config.credentials();

  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.slice(0, 8);
  const region = env.AWS_REGION;
  const service = 'lambda';
  const host = url.host;
  const canonicalUri = url.pathname || '/';
  const canonicalQuerystring = url.searchParams.toString();
  const payloadHash = sha256Hex(body);

  const headers: Record<string, string> = {
    host,
    'content-type': 'application/json',
    'x-amz-date': amzDate,
    'x-amz-content-sha256': payloadHash,
  };
  if (sessionToken) headers['x-amz-security-token'] = sessionToken;

  const signedHeaderKeys = Object.keys(headers).sort();
  const canonicalHeaders = signedHeaderKeys.map((k) => `${k}:${(headers[k] ?? '').trim()}\n`).join('');
  const signedHeaders = signedHeaderKeys.join(';');
  const canonicalRequest = [method, canonicalUri, canonicalQuerystring, canonicalHeaders, signedHeaders, payloadHash].join('\n');
  const algorithm = 'AWS4-HMAC-SHA256';
  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
  const stringToSign = [algorithm, amzDate, credentialScope, sha256Hex(canonicalRequest)].join('\n');
  const signingKey = getSignatureKey(secretAccessKey, dateStamp, region, service);
  const signature = hmacHex(signingKey, stringToSign);
  const authorization = `${algorithm} Credential=${accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  return {
    ...headers,
    authorization,
  };
}

export async function triggerRender(articleId: string) {
  const endpoint = env.JOURNAL_RENDER_ENDPOINT;
  const body = JSON.stringify({ articleId });

  const url = new URL(endpoint);
  const isAwsLambdaUrl = /\.lambda-url\.[a-z0-9-]+\.on\.aws$/.test(url.hostname);
  const headers = isAwsLambdaUrl
    ? await signAwsRequest(url, body)
    : { 'content-type': 'application/json' };

  const res = await fetch(url, {
    method: 'POST',
    headers,
    body,
  });

  // The Function URL responds once the render finishes; the local server responds immediately.
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Render endpoint failed (${res.status}): ${text}`);
  }
  return { mode: 'http', status: res.status } as const;
}
