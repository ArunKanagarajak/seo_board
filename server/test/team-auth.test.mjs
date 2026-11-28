import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkTeamLogin,
  signTeamToken,
  verifyTeamToken,
  teamActor,
  teamUsername,
  teamEnabled,
} from '../src/team-auth.js';

test('team login disabled without TEAM_USERNAME / TEAM_PASSWORD', () => {
  delete process.env.TEAM_USERNAME;
  delete process.env.TEAM_PASSWORD;
  assert.equal(teamEnabled(), false);
  assert.equal(checkTeamLogin('anyone', 'secret'), false);
});

test('shared team login accepts configured username and password', () => {
  process.env.TEAM_USERNAME = 'demo-admin';
  process.env.TEAM_PASSWORD = 's3cret!';
  assert.equal(checkTeamLogin('demo-admin', 's3cret!'), true);
  assert.equal(checkTeamLogin('Demo-Admin', 's3cret!'), true);
  assert.equal(checkTeamLogin('demo-admin', 'wrong'), false);
  assert.equal(checkTeamLogin('other', 's3cret!'), false);
});

test('team token round-trips and becomes a platform admin actor', () => {
  process.env.TEAM_USERNAME = 'demo-admin';
  process.env.TEAM_PASSWORD = 's3cret!';
  process.env.DEFAULT_ORG_ID = '11111111-1111-4111-8111-111111111111';
  const token = signTeamToken();
  const payload = verifyTeamToken(token);
  assert.ok(payload);
  assert.equal(payload.username, teamUsername());
  const actor = teamActor({ get: () => null }, payload);
  assert.equal(actor.isPlatformAdmin, true);
  assert.equal(actor.memberships[0].role, 'admin');
});

test('tampered team token is rejected', () => {
  process.env.TEAM_USERNAME = 'demo-admin';
  process.env.TEAM_PASSWORD = 's3cret!';
  const token = signTeamToken();
  assert.equal(verifyTeamToken(token.slice(0, -2) + 'xx'), null);
  assert.equal(verifyTeamToken('not-a-token'), null);
});

test('team session expires after 30 minutes', () => {
  process.env.TEAM_USERNAME = 'demo-admin';
  process.env.TEAM_PASSWORD = 's3cret!';
  const fresh = verifyTeamToken(signTeamToken());
  assert.ok(fresh);
  assert.ok(fresh.exp - Date.now() <= 30 * 60 * 1000 + 1000);
  assert.equal(verifyTeamToken(signTeamToken({ exp: Date.now() - 1000, iat: Date.now() - 31 * 60 * 1000 })), null);
});
