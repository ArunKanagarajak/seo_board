/** Approval / safety gates for agent actions. */

export const ACTION = {
  BROWSER_LOGIN: 'browser_login',
  OUTBOUND_MESSAGE: 'outbound_message',
  DESTRUCTIVE: 'destructive',
  CREATE_TASK: 'create_task',
  RUN_WAVE: 'run_wave',
};

/** Actions that may run without a human ticket in Phase 1–2. */
const AUTO_ALLOW = new Set([ACTION.CREATE_TASK, ACTION.RUN_WAVE]);

export function requiresApproval(action) {
  return !AUTO_ALLOW.has(action);
}

export async function assertAllowed(db, { organizationId, siteId, action, actor, payload }) {
  if (!requiresApproval(action)) {
    return { allowed: true, mode: 'auto' };
  }
  if (!db) {
    return { allowed: false, mode: 'denied', reason: 'database_required_for_approval' };
  }
  const { data, error } = await db
    .from('agent_approvals')
    .select('id, status')
    .eq('organization_id', organizationId)
    .eq('kind', action)
    .eq('status', 'approved')
    .order('decided_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) return { allowed: false, mode: 'denied', reason: error.message };
  if (data) return { allowed: true, mode: 'approved', approvalId: data.id };

  const { data: pending, error: pErr } = await db
    .from('agent_approvals')
    .insert({
      organization_id: organizationId,
      site_id: siteId || null,
      kind: action,
      status: 'pending',
      payload: payload || {},
      created_by: actor || 'agent',
    })
    .select('id')
    .single();
  if (pErr) return { allowed: false, mode: 'denied', reason: pErr.message };
  return {
    allowed: false,
    mode: 'pending_approval',
    approvalId: pending.id,
    reason: `${action} requires human approval before the agent may proceed`,
  };
}

export function policySummary() {
  return {
    autoAllow: [...AUTO_ALLOW],
    requiresApproval: [ACTION.BROWSER_LOGIN, ACTION.OUTBOUND_MESSAGE, ACTION.DESTRUCTIVE],
    note: 'LinkedIn/outbound sends never auto-run; drafts go to agent_approvals.',
  };
}
