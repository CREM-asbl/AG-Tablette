import { describe, expect, it, vi } from 'vitest';
import {
  buildIssueBody,
  buildIssueTitle,
  checkRateLimit,
  createGitHubIssue,
  validateBugReport,
  type BugReportPayload,
} from '../../src/server/report-bug';

function validPayload(): BugReportPayload {
  return {
    severity: 'S0',
    message: 'Boom',
    stack: 'Error: Boom',
    fingerprint: 'fp-123',
    source: 'canvas-render',
    context: {
      version: '1.5.29',
      route: '/',
      tool: 'create-circle',
      online: true,
      sw: false,
      userAgent: 'ua',
      timestamp: new Date().toISOString(),
    },
    workspaceSave: null,
    extra: null,
    sessionId: 'session-1',
  };
}

describe('report-bug server logic', () => {
  it('accepte un payload valide', () => {
    const res = validateBugReport(validPayload());
    expect(res.ok).toBe(true);
  });

  it('rejette severity/message/fingerprint invalides', () => {
    expect(validateBugReport({ ...validPayload(), severity: 'S9' }).ok).toBe(false);
    expect(validateBugReport({ ...validPayload(), message: '' }).ok).toBe(false);
    expect(validateBugReport({ ...validPayload(), source: 'nope' }).ok).toBe(false);
    expect(validateBugReport({ ...validPayload(), context: null }).ok).toBe(false);
    expect(validateBugReport('nope').ok).toBe(false);
  });

  it('rejette les champs trop volumineux (anti-abus)', () => {
    const tooBig = 'x'.repeat(2001);
    expect(validateBugReport({ ...validPayload(), message: tooBig }).ok).toBe(false);
    const bigExtra = { blob: 'y'.repeat(21000) };
    expect(validateBugReport({ ...validPayload(), extra: bigExtra }).ok).toBe(false);
  });

  it('construit un titre/body GitHub avec sévérité et labels', () => {
    const payload = validPayload();
    expect(buildIssueTitle(payload)).toContain('[Bug S0]');
    const body = buildIssueBody(payload);
    expect(body).toContain('Erreur signalée automatiquement');
    expect(body).toContain('fp-123');
  });

  it('crée une issue GitHub via Bearer token', async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      status: 201,
      text: async () => '',
      json: async () => ({ number: 42, html_url: 'https://github.com/x/y/issues/42' }),
    }));
    const result = await createGitHubIssue(validPayload(), 'tok', fetchMock as any);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toContain('/repos/CREM-asbl/AG-Tablette/issues');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer tok');
    expect(result).toEqual({ number: 42, url: 'https://github.com/x/y/issues/42' });
  });

  it('lève une erreur claire si GitHub répond non-ok', async () => {
    const fetchMock = vi.fn(async () => ({
      ok: false,
      status: 401,
      text: async () => 'Bad credentials',
      json: async () => ({}),
    }));
    await expect(createGitHubIssue(validPayload(), 'bad', fetchMock as any)).rejects.toThrow(
      /GitHub API error 401/,
    );
  });

  it('applique un rate-limit en fenêtre glissante', () => {
    const store = new Map<string, number[]>();
    expect(checkRateLimit(store, 'k', 0, 2, 60000)).toBe(true);
    expect(checkRateLimit(store, 'k', 1000, 2, 60000)).toBe(true);
    expect(checkRateLimit(store, 'k', 2000, 2, 60000)).toBe(false);
    expect(checkRateLimit(store, 'k', 61001, 2, 60000)).toBe(true);
  });
});
