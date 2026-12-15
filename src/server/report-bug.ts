/**
 * Logique partagée de l'endpoint `POST /api/report-bug`.
 *
 * Fonctions pures / injectables pour rester testables sous Vitest
 * sans initialiser `firebase-admin` (réservé au fichier endpoint).
 */

export type Severity = 'S0' | 'S1' | 'S2' | 'S3';
export type ErrorSource =
  | 'file-load'
  | 'file-save'
  | 'canvas-render'
  | 'sync'
  | 'offline-cache'
  | 'tangram'
  | 'activity'
  | 'unknown';

export interface BugReportContext {
  version: string;
  route: string;
  tool: string | null;
  online: boolean;
  sw: boolean;
  userAgent: string;
  timestamp: string;
}

export interface BugReportPayload {
  severity: Severity;
  message: string;
  stack?: string;
  fingerprint: string;
  source: ErrorSource;
  context: BugReportContext;
  workspaceSave?: unknown;
  extra?: Record<string, unknown> | null;
  sessionId: string;
}

export interface BugReportResult {
  ok: true;
  issueNumber: number;
  issueUrl: string;
  bugDocId: string;
}

export const GITHUB_REPO = 'CREM-asbl/AG-Tablette';
export const GITHUB_API = 'https://api.github.com';

const SEVERITIES: readonly Severity[] = ['S0', 'S1', 'S2', 'S3'];
const SOURCES: readonly ErrorSource[] = [
  'file-load',
  'file-save',
  'canvas-render',
  'sync',
  'offline-cache',
  'tangram',
  'activity',
  'unknown',
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isString(value: unknown, min: number, max: number): value is string {
  return (
    typeof value === 'string' &&
    value.length >= min &&
    value.length <= max
  );
}

export type ValidationResult =
  | { ok: true; payload: BugReportPayload }
  | { ok: false; error: string };

export function validateBugReport(data: unknown): ValidationResult {
  if (!isRecord(data)) return { ok: false, error: 'Payload manquant' };

  const { severity, message, stack, fingerprint, source, context, workspaceSave, extra, sessionId } = data;

  if (!SEVERITIES.includes(severity as Severity)) {
    return { ok: false, error: 'severity invalide (S0-S3 requise)' };
  }
  if (!isString(message, 1, 2000)) {
    return { ok: false, error: 'message invalide (1-2000 caractères)' };
  }
  if (stack !== undefined && !isString(stack, 0, 5000)) {
    return { ok: false, error: 'stack invalide (5000 caractères max)' };
  }
  if (!isString(fingerprint, 1, 200)) {
    return { ok: false, error: 'fingerprint invalide' };
  }
  if (!SOURCES.includes(source as ErrorSource)) {
    return { ok: false, error: 'source invalide' };
  }
  if (!isString(sessionId, 1, 200)) {
    return { ok: false, error: 'sessionId invalide' };
  }
  if (!isRecord(context)) {
    return { ok: false, error: 'context manquant' };
  }
  if (!isString(context.version, 1, 100)) {
    return { ok: false, error: 'context.version invalide' };
  }
  if (!isString(context.route, 1, 500)) {
    return { ok: false, error: 'context.route invalide' };
  }
  if (context.tool !== null && !isString(context.tool, 0, 200)) {
    return { ok: false, error: 'context.tool invalide' };
  }
  if (typeof context.online !== 'boolean' || typeof context.sw !== 'boolean') {
    return { ok: false, error: 'context.online/sw invalides' };
  }
  if (!isString(context.userAgent, 0, 500)) {
    return { ok: false, error: 'context.userAgent invalide' };
  }
  if (!isString(context.timestamp, 1, 100)) {
    return { ok: false, error: 'context.timestamp invalide' };
  }
  if (extra !== undefined && extra !== null && !isRecord(extra)) {
    return { ok: false, error: 'extra invalide' };
  }
  if (extra != null && JSON.stringify(extra).length > 20000) {
    return { ok: false, error: 'extra trop volumineux (20ko max)' };
  }
  if (
    workspaceSave !== undefined &&
    workspaceSave !== null &&
    (typeof workspaceSave !== 'object' ||
      JSON.stringify(workspaceSave).length > 100000)
  ) {
    return { ok: false, error: 'workspaceSave trop volumineux (100ko max)' };
  }

  return {
    ok: true,
    payload: {
      severity: severity as Severity,
      message: message as string,
      stack: typeof stack === 'string' ? stack : undefined,
      fingerprint: fingerprint as string,
      source: source as ErrorSource,
      context: {
        version: context.version as string,
        route: context.route as string,
        tool: (context.tool as string | null) ?? null,
        online: context.online as boolean,
        sw: context.sw as boolean,
        userAgent: context.userAgent as string,
        timestamp: context.timestamp as string,
      },
      workspaceSave: (workspaceSave as unknown) ?? null,
      extra: (extra as Record<string, unknown> | null) ?? null,
      sessionId: sessionId as string,
    },
  };
}

export function severityLabel(severity: string): string {
  switch (severity) {
    case 'S0':
      return 'P0 - critique';
    case 'S1':
      return 'P1 - haut';
    case 'S2':
      return 'P2 - moyen';
    case 'S3':
      return 'P3 - bas';
    default:
      return severity;
  }
}

export function buildIssueTitle(payload: BugReportPayload): string {
  return `[Bug ${payload.severity}] ${payload.source} : ${payload.message.slice(0, 120)}`;
}

export function buildIssueBody(payload: BugReportPayload): string {
  const lines: string[] = [];
  lines.push('## Erreur signalée automatiquement');
  lines.push('');
  lines.push(`**Sévérité** : ${severityLabel(payload.severity)}`);
  lines.push(`**Source** : ${payload.source}`);
  lines.push(`**Empreinte** : ${payload.fingerprint}`);
  lines.push(`**Session** : ${payload.sessionId}`);
  lines.push(`**Version app** : ${payload.context.version}`);
  lines.push(`**Route** : ${payload.context.route}`);
  lines.push(`**Outil** : ${payload.context.tool ?? 'N/A'}`);
  lines.push(`**Online** : ${payload.context.online}`);
  lines.push(`**SW actif** : ${payload.context.sw}`);
  lines.push(`**User-Agent** : ${payload.context.userAgent}`);
  lines.push(`**Timestamp** : ${payload.context.timestamp}`);
  lines.push('');
  lines.push('### Message');
  lines.push('```');
  lines.push(payload.message.slice(0, 2000));
  lines.push('```');
  if (payload.stack) {
    lines.push('');
    lines.push('### Stack');
    lines.push('```');
    lines.push(payload.stack.slice(0, 5000));
    lines.push('```');
  }
  if (payload.extra && Object.keys(payload.extra).length > 0) {
    lines.push('');
    lines.push('### Données supplémentaires');
    lines.push('```json');
    lines.push(JSON.stringify(payload.extra, null, 2).slice(0, 2000));
    lines.push('```');
  }
  if (payload.workspaceSave) {
    lines.push('');
    lines.push('### Sauvegarde workspace (S0/S1)');
    lines.push('```json');
    lines.push(JSON.stringify(payload.workspaceSave, null, 2).slice(0, 5000));
    lines.push('```');
  }
  lines.push('');
  lines.push('_Rapport généré automatiquement par AG-Tablette._');
  return lines.join('\n');
}

type FetchImpl = (
  input: string,
  init?: Record<string, unknown>,
) => Promise<{ ok: boolean; status: number; text: () => Promise<string>; json: () => Promise<unknown> }>;

export async function createGitHubIssue(
  payload: BugReportPayload,
  token: string,
  fetchImpl: FetchImpl = globalThis.fetch as unknown as FetchImpl,
): Promise<{ number: number; url: string }> {
  const response = await fetchImpl(`${GITHUB_API}/repos/${GITHUB_REPO}/issues`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
      'User-Agent': 'AG-Tablette-BugReporter',
    },
    body: JSON.stringify({
      title: buildIssueTitle(payload),
      body: buildIssueBody(payload),
      labels: ['bug', 'auto-report'],
    }),
  });

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(
      `GitHub API error ${response.status} : ${String(text).slice(0, 500)}`,
    );
  }

  const issue = (await response.json()) as { number: number; html_url: string };
  return { number: issue.number, url: issue.html_url };
}

export function checkRateLimit(
  store: Map<string, number[]>,
  key: string,
  now: number,
  limit: number,
  windowMs: number,
): boolean {
  const timestamps = (store.get(key) ?? []).filter((t) => now - t < windowMs);
  if (timestamps.length >= limit) {
    store.set(key, timestamps);
    return false;
  }
  timestamps.push(now);
  store.set(key, timestamps);
  return true;
}
