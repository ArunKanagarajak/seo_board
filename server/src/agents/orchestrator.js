/**
 * AgentOrchestrator — Sense → Plan → Act → Prove waves for a site.
 */
import { runRecon } from './roles/recon.js';
import { runAnalyst } from './roles/analyst.js';
import { runDirector } from './roles/director.js';
import { runPsiAgent } from './roles/psi.js';
import { runVerifySample } from './roles/verify.js';
import { draftOutreach } from './roles/outreach.js';
import { logRun, remember, listRuns } from './memory.js';
import { policySummary } from './policy.js';
import { auditSiteHome, getComputerStatus, getScreenshotBase64 } from './computer/playwright.js';

export { listRuns, getComputerStatus, getScreenshotBase64, policySummary };

async function loadSite(db, siteId) {
  const { data, error } = await db
    .from('sites')
    .select('id, organization_id, domain, name, organizations(status)')
    .eq('id', siteId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error('site not found');
  if (data.organizations && data.organizations.status === 'suspended') {
    throw new Error('company suspended');
  }
  return data;
}

async function maybeSync(db, site) {
  try {
    const { runDailySync } = await import('../jobs.js');
    // Daily sync walks all connections; filter detail for this site afterward.
    const all = await runDailySync(db);
    const mine = (all.results || []).filter((r) => r.site_id === site.id || r.siteId === site.id);
    return { ok: true, results: mine.length ? mine : all.results || [], tools_used: ['daily-sync'] };
  } catch (err) {
    return { ok: false, error: String(err.message || err).slice(0, 300), tools_used: ['daily-sync'] };
  }
}

async function maybeReview(db, site) {
  try {
    const { runWeeklyReview } = await import('../jobs.js');
    const out = await runWeeklyReview(db, site.id);
    return { ok: true, ...out, tools_used: ['weekly-review'] };
  } catch (err) {
    return { ok: false, error: String(err.message || err).slice(0, 300), tools_used: ['weekly-review'] };
  }
}

/**
 * @param {'seo-daily'|'audit-full'|'psi'|'outreach-draft'} wave
 */
export async function runWave(db, { siteId, wave = 'seo-daily', actor = 'agent' }) {
  if (!db) throw new Error('database not configured');
  if (!siteId) throw new Error('siteId required');

  const site = await loadSite(db, siteId);
  const started = Date.now();
  const steps = [];

  const { data: job } = await db
    .from('agent_jobs')
    .insert({
      organization_id: site.organization_id,
      site_id: site.id,
      wave,
      status: 'running',
      requested_by: actor,
      started_at: new Date().toISOString(),
    })
    .select('id')
    .maybeSingle();

  try {
    if (wave === 'outreach-draft') {
      const outreach = await draftOutreach(db, site, { actor });
      steps.push({ name: 'outreach', ...outreach });
    } else {
      const recon = await runRecon(db, site);
      steps.push({ name: 'recon', ...recon });
      await remember(db, {
        organizationId: site.organization_id,
        siteId: site.id,
        agentRole: 'seo-recon',
        kind: 'recon',
        content: `Ready=${recon.ready}; openIssues=${recon.openIssues}; openTasks=${recon.openTasks}`,
        meta: { providers: recon.providers },
      });

      if (wave === 'seo-daily' || wave === 'audit-full') {
        const sync = await maybeSync(db, site);
        steps.push({ name: 'sync', ...sync });
        const review = await maybeReview(db, site);
        steps.push({ name: 'review', ...review });
      }

      const analyst = await runAnalyst(db, site);
      steps.push({ name: 'analyst', role: analyst.role, count: analyst.candidates.length, tools_used: analyst.tools_used });

      const director = await runDirector(db, site, analyst);
      steps.push({ name: 'director', ...director });

      if (wave === 'psi' || wave === 'audit-full' || wave === 'seo-daily') {
        const psi = await runPsiAgent(db, site);
        steps.push({ name: 'psi', ...psi });
      }

      if (wave === 'audit-full' || wave === 'seo-daily') {
        const computer = await auditSiteHome(site);
        steps.push({ name: 'computer', ...computer });
        const verify = await runVerifySample(db, site);
        steps.push({ name: 'verify', ...verify });
      }
    }

    const detail = {
      wave,
      siteId: site.id,
      domain: site.domain,
      ms: Date.now() - started,
      steps,
      policy: policySummary(),
    };

    const run = await logRun(db, {
      organizationId: site.organization_id,
      siteId: site.id,
      kind: `agent:${wave}`,
      status: 'succeeded',
      detail,
    });

    if (job?.id) {
      await db
        .from('agent_jobs')
        .update({
          status: 'succeeded',
          result: detail,
          finished_at: new Date().toISOString(),
        })
        .eq('id', job.id);
    }

    return { ok: true, runId: run?.id, jobId: job?.id, ...detail };
  } catch (err) {
    const message = String(err.message || err).slice(0, 500);
    await logRun(db, {
      organizationId: site.organization_id,
      siteId: site.id,
      kind: `agent:${wave}`,
      status: 'failed',
      detail: { wave, error: message, steps },
    });
    if (job?.id) {
      await db
        .from('agent_jobs')
        .update({
          status: 'failed',
          error: message,
          finished_at: new Date().toISOString(),
          result: { steps },
        })
        .eq('id', job.id);
    }
    throw err;
  }
}
