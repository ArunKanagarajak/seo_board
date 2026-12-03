/** seo-director: turn analyst candidates into idempotent Team Tasks. */

export const ROLE = 'seo-director';

function newTaskId() {
  return `T-ag-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

export async function runDirector(db, site, analyst, { maxTasks = 15 } = {}) {
  const created = [];
  const linked = [];
  const skipped = [];
  const candidates = (analyst && analyst.candidates) || [];

  for (const c of candidates.slice(0, maxTasks)) {
    const title = c.title;
    const { data: existing } = await db
      .from('tasks')
      .select('id, status')
      .eq('organization_id', site.organization_id)
      .eq('site_id', site.id)
      .eq('title', title)
      .neq('status', 'done')
      .limit(1)
      .maybeSingle();

    if (existing) {
      linked.push({ id: existing.id, title, issueId: c.id });
      if (c.id) {
        await db.from('issues').update({ status: 'open' }).eq('id', c.id).eq('site_id', site.id);
      }
      continue;
    }

    const taskId = newTaskId();
    const details = [
      `Autonomous SEO agent created this task from open issue ${c.id}.`,
      c.url ? `URL: ${c.url}` : null,
      c.action ? `Suggested action: ${c.action}` : null,
      '',
      'After fixing on the live site, tick Addressed on SEO Work / board so live verify can run.',
    ]
      .filter(Boolean)
      .join('\n');

    const { error } = await db.from('tasks').insert({
      id: taskId,
      organization_id: site.organization_id,
      site_id: site.id,
      issue_id: c.id || null,
      title,
      details,
      status: 'todo',
      priority: c.priority || 'high',
      team: 'SEO',
      source: 'agent-seo-daily',
    });
    if (error) {
      skipped.push({ title, error: error.message });
      continue;
    }
    await db.from('task_events').insert({
      task_id: taskId,
      organization_id: site.organization_id,
      actor: 'seo-director',
      from_status: null,
      to_status: 'todo',
      note: 'created by autonomous seo-daily wave',
    });
    created.push({ id: taskId, title, issueId: c.id, priority: c.priority });
  }

  return {
    role: ROLE,
    created,
    linked,
    skipped,
    tools_used: ['tasks', 'task_events', 'issues'],
  };
}
