/** psi agent: run PageSpeed sync + task creation when API key present. */

export const ROLE = 'psi-agent';

export async function runPsiAgent(db, site) {
  if (!process.env.GOOGLE_PAGESPEED_API_KEY) {
    return {
      role: ROLE,
      skipped: true,
      reason: 'GOOGLE_PAGESPEED_API_KEY not set',
      tools_used: [],
    };
  }
  const { runPSISync } = await import('../../jobs/sync-psi.js');
  const { createPSITasks } = await import('../../jobs/create-psi-tasks.js');
  const sync = await runPSISync(db, { siteId: site.id, limit: 8 });
  const tasks = await createPSITasks(db, { siteId: site.id });
  return {
    role: ROLE,
    skipped: false,
    sync,
    tasks,
    tools_used: ['psi_sync', 'psi_tasks'],
  };
}
