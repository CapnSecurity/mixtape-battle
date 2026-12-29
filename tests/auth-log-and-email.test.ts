import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeEmail, parseEmail } from '../lib/email';
import { logAuthEvent } from '../lib/auth-log';

test('normalizeEmail and parseEmail trim and lower-case valid addresses only', () => {
  assert.equal(normalizeEmail('  Amanda.Case@Yahoo.COM '), 'amanda.case@yahoo.com');
  assert.equal(parseEmail(' Person@Example.com '), 'person@example.com');
  assert.equal(parseEmail('not-an-email'), null);
  assert.equal(parseEmail(42), null);
  assert.equal(parseEmail('a@b.com\r\nBcc: x@y.com'), null);
});

function captureAuthLog(fn: () => void): { line: string; level: 'log' | 'warn' } {
  const original = { log: console.log, warn: console.warn };
  let captured = { line: '', level: 'log' as 'log' | 'warn' };
  console.log = (line: string) => { captured = { line, level: 'log' }; };
  console.warn = (line: string) => { captured = { line, level: 'warn' }; };
  try {
    fn();
  } finally {
    console.log = original.log;
    console.warn = original.warn;
  }
  return captured;
}

test('logAuthEvent writes one JSON line with a user reference, client IP and user agent but no address', () => {
  const { line, level } = captureAuthLog(() =>
    logAuthEvent('login_failed', {
      email: 'Person@Example.com',
      headers: { 'x-forwarded-for': '203.0.113.9', 'user-agent': 'Mozilla/5.0\nforged line' },
      reason: 'bad_password',
      level: 'warn',
    })
  );
  assert.equal(level, 'warn');
  assert.ok(!line.includes('\n'));
  assert.ok(!line.toLowerCase().includes('person@') && !line.toLowerCase().includes('example.com'));
  const record = JSON.parse(line);
  assert.equal(record.type, 'auth');
  assert.equal(record.event, 'login_failed');
  assert.equal(record.reason, 'bad_password');
  assert.equal(record.ip, '203.0.113.9');
  assert.equal(record.ua, 'Mozilla/5.0 forged line');
  assert.match(record.user, /^u_[0-9a-f]{8}$/);
  assert.ok(!Number.isNaN(Date.parse(record.ts)));
});

test('logAuthEvent omits user and client fields when none are supplied', () => {
  const { line, level } = captureAuthLog(() => logAuthEvent('logout'));
  assert.equal(level, 'log');
  const record = JSON.parse(line);
  assert.deepEqual(Object.keys(record).sort(), ['event', 'ts', 'type']);
});
