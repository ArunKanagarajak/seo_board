import { createHmac, timingSafeEqual } from 'crypto';

export function teamUsername() {
  return String(process.env.TEAM_USERNAME || '').trim();
}

export function teamPassword() {
  return String(process.env.TEAM_PASSWORD || '');
}

export function teamEnabled() {
  return Boolean(teamUsername() && teamPassword());
}

export function teamUserId() {
  return 'team-' + (teamUsername() || 'user');
}

export function teamSessionMs() {
  const minutes = Number(process.env.TEAM_SESSION_MINUTES || 30);
  return Math.max(1, minutes) * 60 * 1000;
}

function sessionSecret() {
  return process.env.SESSION_SECRET || process.env.CRON_SECRET || 'seo-board-team-session';
}

function safeEqual(a, b) {
  const aa = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  if (aa.length !== bb.length) return false;
  return timingSafeEqual(aa, bb);
}

export function checkTeamLogin(username, password) {
  if (!teamEnabled()) return false;
  const userOk = safeEqual(String(username || '').trim().toLowerCase(), teamUsername().toLowerCase());
  const passOk = safeEqual(String(password || ''), teamPassword());
  return userOk && passOk;
}

export function signTeamToken(extra = {}) {
  const now = Date.now();
  const payload = {
    typ: 'gb-team',
    sub: teamUserId(),
    username: teamUsername(),
    iat: now,
    exp: now + teamSessionMs(),
    ...extra,
  };
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = createHmac('sha256', sessionSecret()).update(body).digest('base64url');
  return 'gb.' + body + '.' + sig;
}

export function verifyTeamToken(token) {
  if (!token || !String(token).startsWith('gb.')) return null;
  if (!teamEnabled()) return null;
  const parts = String(token).split('.');
  if (parts.length !== 3) return null;
  const expected = createHmac('sha256', sessionSecret()).update(parts[1]).digest('base64url');
  if (!safeEqual(parts[2], expected)) return null;
  try {
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
    if (payload.typ !== 'gb-team') return null;
    const now = Date.now();
    const maxAge = teamSessionMs();
    if (payload.iat && now - payload.iat > maxAge) return null;
    if (payload.exp && now > payload.exp) return null;
    if (!payload.iat && payload.exp && payload.exp - now > maxAge) return null;
    return payload;
  } catch (e) {
    return null;
  }
}

export function teamActor(req, payload) {
  const supportOrg = (req && req.get && req.get('x-support-org'))
    || process.env.DEFAULT_ORG_ID
    || null;
  const domain = process.env.TEAM_EMAIL_DOMAIN || 'seo-board.local';
  return {
    userId: (payload && payload.sub) || teamUserId(),
    email: teamUsername() + '@' + domain,
    isPlatformAdmin: true,
    supportOrgId: supportOrg,
    memberships: supportOrg
      ? [{ organization_id: supportOrg, role: 'admin', organizations: { status: 'active' } }]
      : [],
  };
}
