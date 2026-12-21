import { parentConfig } from './config.js';

export const parentConfigured = /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(parentConfig.url)
  && /^(sb_publishable_|eyJ)/.test(parentConfig.publishableKey);

export async function request(path, body, accessToken = null) {
  if (!parentConfigured) throw new Error('Parent Control service is not configured.');
  const headers = {
    apikey: parentConfig.publishableKey,
    'Content-Type': 'application/json'
  };
  if (accessToken) headers.Authorization = 'Bearer ' + accessToken;
  const response = await fetch(parentConfig.url + path, {
    method: 'POST', headers, body: JSON.stringify(body), cache: 'no-store',
    credentials: 'omit', redirect: 'error', signal: AbortSignal.timeout(10000)
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error('Could not reach the Parent Control service.');
  if (data?.error && typeof data.error === 'string') throw new Error(data.error);
  return data;
}

export function parentRequest(operation, payload, accessToken) {
  return request('/rest/v1/rpc/rpg_parent_control', { operation, payload }, accessToken);
}

export function tabletRequest(operation, payload) {
  return request('/rest/v1/rpc/rpg_tablet_control', { operation, payload });
}
