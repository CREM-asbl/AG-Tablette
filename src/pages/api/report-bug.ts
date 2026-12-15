import type { APIRoute } from 'astro';
import * as admin from 'firebase-admin';
import {
  checkRateLimit,
  createGitHubIssue,
  validateBugReport,
} from '../../server/report-bug';

export const prerender = false;

const ipHits = new Map<string, number[]>();
const fingerprintHits = new Map<string, number[]>();

const IP_LIMIT = 10;
const IP_WINDOW_MS = 5 * 60 * 1000;
const FP_LIMIT = 3;
const FP_WINDOW_MS = 60 * 60 * 1000;

function getToken(): string {
  const token =
    process.env.GITHUB_BUG_TOKEN ?? (import.meta.env.GITHUB_BUG_TOKEN as string | undefined);
  if (!token) {
    throw new Error(
      'GITHUB_BUG_TOKEN manquant. Définissez la variable d’environnement côté serveur.',
    );
  }
  return token;
}

function getDb(): admin.firestore.Firestore {
  if (admin.apps.length === 0) {
    admin.initializeApp();
  }
  return admin.firestore();
}

export const POST: APIRoute = async ({ request, clientAddress }) => {
  let data: unknown;
  try {
    data = await request.json();
  } catch {
    return Response.json({ ok: false, error: 'JSON invalide' }, { status: 400 });
  }

  const validated = validateBugReport(data);
  if (!validated.ok) {
    return Response.json({ ok: false, error: validated.error }, { status: 400 });
  }
  const payload = validated.payload;

  const now = Date.now();
  const ip = clientAddress ?? request.headers.get('x-forwarded-for') ?? 'unknown';
  if (!checkRateLimit(ipHits, `ip:${ip}`, now, IP_LIMIT, IP_WINDOW_MS)) {
    return Response.json({ ok: false, error: 'Trop de requêtes, réessayez plus tard' }, { status: 429 });
  }
  if (!checkRateLimit(fingerprintHits, `fp:${payload.fingerprint}`, now, FP_LIMIT, FP_WINDOW_MS)) {
    return Response.json({ ok: false, error: 'Rapport déjà envoyé récemment' }, { status: 429 });
  }

  let token: string;
  try {
    token = getToken();
  } catch (error) {
    return Response.json(
      { ok: false, error: error instanceof Error ? error.message : 'Configuration serveur manquante' },
      { status: 500 },
    );
  }

  try {
    const issue = await createGitHubIssue(payload, token);
    const db = getDb();
    const bugRef = await db.collection('bugs').add({
      ...payload,
      githubIssueNumber: issue.number,
      githubIssueUrl: issue.url,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
    return Response.json(
      { ok: true, issueNumber: issue.number, issueUrl: issue.url, bugDocId: bugRef.id },
      { status: 201 },
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Erreur interne';
    const status = message.startsWith('GitHub API error 4') ? 502 : 500;
    return Response.json({ ok: false, error: message }, { status });
  }
};
