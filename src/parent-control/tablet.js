import { parentConfigured, tabletRequest } from './api.js';
import { boundedNumber, policyStatus, dayKey } from './policy.js';

const key = 'cm-rpg-parent-control-v1';
let record = {};
try { record = JSON.parse(localStorage.getItem(key)) || {}; } catch { /* unavailable storage */ }
let snapshot = record.snapshot ?? null;
let wallAtSync = Number(record.wallAtSync) || 0;
let serverAtSync = Number(record.serverAtSync) || 0;
let monoAtSync = performance.now();
let elapsedAtStart = Math.max(0, Date.now() - wallAtSync);
let lastNow = Math.max(serverAtSync, record.lastNow ?? 0);
let lastPoll = -Infinity;
let polling = false;
let pairedState = snapshot ? 'offline' : 'unpaired';
let ledger = record.ledger ?? {};
let lastTick = performance.now();
let checkpoint = lastTick;
let running = false;
let current = null;
let modeKey = null;
let warned = null;
let handlers;
let durable = false;

function estimatedNow() {
  const estimate = serverAtSync ? serverAtSync + elapsedAtStart + performance.now() - monoAtSync : Date.now();
  lastNow = Math.max(lastNow, estimate);
  return lastNow;
}

function persistRecord() {
  try {
    localStorage.setItem(key, JSON.stringify({
      ...record, snapshot, wallAtSync, serverAtSync, lastNow, ledger
    }));
    return true;
  } catch { return false; }
}

function randomSecret() {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), n => n.toString(16).padStart(2,'0')).join('');
}

export function tabletConnection() {
  return { configured: parentConfigured, state: pairedState, name: record.name ?? '', active: !!snapshot };
}

export async function pairTablet() {
  const secret = randomSecret();
  const result = await tabletRequest('pair', { secret });
  if (!result?.code || !result.expiresAt) throw new Error('Pairing did not return a code.');
  record = { ...record, pending: secret };
  if (!persistRecord()) {
    delete record.pending;
    throw new Error('Tablet storage is unavailable. Pairing was not saved.');
  }
  pairedState = 'waiting';
  lastPoll = -Infinity;
  return result;
}

function number(value, max) {
  return Math.floor(boundedNumber(value, 0, max));
}

function statusForServer() {
  const view = handlers?.summary() ?? {};
  return {
    world: view.world, hero: view.hero, playing: !!view.playing, restriction: current?.reason,
    level: number(view.level,9999), xp: number(view.xp,1000000), missions: number(view.missions,100),
    pets: number(view.pets,30), used: number(ledger[current?.key],86400), day: current?.key,
    nextBed: current?.nextBed === null ? null : Math.floor(current?.nextBed ?? 0),
    learning: Object.fromEntries(['math','zh','ms','en'].map(id => {
      const values = view.learning?.[id] ?? [];
      return [id, [number(values[0],1000000), number(values[1],1000000)]];
    }))
  };
}

async function poll(force = false) {
  const secret = record.pending || record.secret;
  if (!parentConfigured || !secret || polling || (!force && performance.now() - lastPoll < 12000)) return;
  if (document.hidden || navigator.onLine === false) return;
  polling = true;
  lastPoll = performance.now();
  try {
    const sendingAck = !record.pending && snapshot && modeKey === snapshot.revision;
    const response = await tabletRequest('sync', {
      secret,
      ack: sendingAck ? snapshot.revision : null,
      outcome: sendingAck ? (durable ? 'applied' : 'failed') : null,
      status: statusForServer()
    });
    if (secret !== (record.pending || record.secret)) return;
    if (response?.state === 'busy') return;
    if (response?.state !== 'paired') {
      pairedState = response?.state ?? 'offline';
      if (record.pending && response?.state === 'unknown') {
        delete record.pending;
        persistRecord();
      }
      return;
    }
    const received = response.snapshot;
    if (!Number.isSafeInteger(received?.revision) || received.revision < 0 || !Number.isFinite(response.now)) return;
    const newPair = !record.secret || record.pending === secret;
    if (!newPair && (record.id !== response.id || received.revision < (snapshot?.revision ?? 0))) return;
    serverAtSync = response.now;
    wallAtSync = Date.now();
    monoAtSync = performance.now();
    elapsedAtStart = 0;
    lastNow = serverAtSync;
    snapshot = received;
    record = { ...record, secret, id: response.id, name: response.name };
    delete record.pending;
    pairedState = 'paired';
    durable = persistRecord();
    tickParentControl();
  } catch {
    pairedState = 'offline';
  } finally { polling = false; }
}

function effectivePreference(field) {
  return snapshot?.family?.[field] ?? snapshot?.device?.[field];
}

export function parentPreference(field, fallback) {
  return effectivePreference(field) ?? fallback;
}

export function remoteRestriction() {
  return current?.reason ?? null;
}

export function tickParentControl() {
  if (!handlers) return false;
  const mono = performance.now();
  const elapsed = mono - lastTick;
  lastTick = mono;
  if (!snapshot) return false;
  const now = estimatedNow();
  const today = dayKey(now, snapshot.family?.play?.reset ?? 0);
  const isActive = !document.hidden && handlers.active();
  // Paused tabs, bedtime, menus and suspended/reopened sessions contribute no time.
  if (running && isActive && elapsed <= 2500 && current?.key === today) {
    ledger[today] = Math.min(86400, (ledger[today] ?? 0) + elapsed / 1000);
  }
  current = policyStatus(snapshot, now, ledger[today] ?? 0);
  running = isActive && !current.reason;
  const newlyApplied = modeKey !== snapshot.revision;
  if (newlyApplied || mono - checkpoint >= 7000) {
    const retainedDates = Object.keys(ledger).sort().slice(-4);
    ledger = Object.fromEntries(retainedDates.map(date => [date, ledger[date]]));
    durable = persistRecord();
    checkpoint = mono;
  }
  if (current.reason) {
    const saved = handlers.restrict(current.reason);
    if (newlyApplied && !saved) durable = false;
  } else {
    handlers.release();
    const warning = current.remaining !== null && current.remaining <= 300 ? 'playtime'
      : current.bedWarning && current.nextBed && current.nextBed - now <= 300000 ? 'bedtime' : null;
    const warningKey = warning ? today + ':' + warning : null;
    if (warningKey && warned !== warningKey) handlers.warn(warning);
    warned = warningKey;
  }
  modeKey = snapshot.revision;
  return !!current.reason;
}

export function startParentControl(callbacks) {
  handlers = callbacks;
  tickParentControl();
  if (!parentConfigured) return;
  const sync = () => { if (!document.hidden) { tickParentControl(); void poll(true); } };
  addEventListener('online', sync);
  addEventListener('pagehide', () => { running = false; persistRecord(); });
  document.addEventListener('visibilitychange', () => {
    running = false;
    lastTick = performance.now();
    if (document.hidden) persistRecord(); else sync();
  });
  void poll();
  setInterval(() => void poll(), 3000);
}
