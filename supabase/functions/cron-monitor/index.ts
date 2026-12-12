import { createClient, type SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2.117.2';
import { Resend } from 'npm:resend@4.0.0';
import { alertIsDue, deliveryAlerts, type DeliveryAlert, type DeliveryHealth } from '../_shared/delivery-health.ts';
import { overdueJobGroups } from '../_shared/delivery-recovery.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface CronJobStatus {
  jobname: string;
  schedule: string;
  active: boolean;
  last_run?: string;
  last_status?: string;
  last_error?: string;
  recent_failures: number;
  recent_successes: number;
}

interface HealthSnapshot {
  id: string;
  recorded_at: string;
  health_status: string;
  total_jobs?: number;
  active_jobs?: number;
  total_runs: number;
  failed_runs: number;
  timeout_errors: number;
  success_rate: number;
}

interface CronMonitorError {
  id: number;
  created: string;
  error: string;
  status_code: number | null;
}

interface CronMonitorResult {
  jobs: CronJobStatus[];
  recent_errors: CronMonitorError[];
  total_runs: number;
  failed_runs: number;
  timeout_errors: number;
  http_errors: number;
}

interface ThreatIntelHealth {
  pipelines: Array<{ pipeline: string; status: string; last_completed_at?: string; latest_ingested_at?: string; records_24h: number; records_inserted: number; records_updated: number; records_invalid: number; error_summary?: string }>;
  quality: { future_dated: number; missing_required: number; duplicate_uid_groups: number };
  active_alerts: { total: number; critical: number; high: number; latest_at?: string };
  generated_at: string;
}

type Db = SupabaseClient;

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char] as string));

async function adminRecipients(supabase: Db, fallbackEmail: string | null): Promise<string[]> {
  const { data } = await supabase.from('app_config').select('value').eq('key', 'ADMIN_ALERT_EMAILS').maybeSingle();
  const configured = typeof data?.value === 'string'
    ? data.value.split(',').map((email: string) => email.trim()).filter(Boolean)
    : [];
  return configured.length > 0 ? configured : (fallbackEmail ? [fallbackEmail] : []);
}

/**
 * RSS freshness and overdue digests (see _shared/delivery-health.ts). Emails
 * the admins once per problem every 12 hours; never throws.
 */
async function checkDeliveryHealth(supabase: Db, resendApiKey: string | undefined, fallbackEmail: string | null) {
  const { data, error } = await supabase.rpc('get_delivery_health');
  if (error || !data) {
    console.warn('[cron-monitor] Delivery health unavailable:', error?.message ?? 'no data');
    return null;
  }
  const health = data as DeliveryHealth;
  const now = new Date();
  const alerts = deliveryAlerts(health, now);
  const emailed: string[] = [];
  if (alerts.length > 0 && resendApiKey) {
    const { data: sentRows } = await supabase.from('delivery_health_alerts').select('kind, last_sent_at');
    const lastSent = new Map((sentRows ?? []).map((row: { kind: string; last_sent_at: string }) => [row.kind, row.last_sent_at]));
    const due = alerts.filter((alert) => alertIsDue(lastSent.get(alert.kind), now));
    if (due.length > 0) {
      try {
        const recipients = await adminRecipients(supabase, fallbackEmail);
        if (recipients.length === 0) throw new Error('No administrator alert recipients configured');
        await new Resend(resendApiKey).emails.send({
          from: 'DigiBastion Alerts <alerts@digibastion.com>',
          to: recipients,
          subject: `Delivery alert: ${due.map((alert) => alert.summary).join(' ')}`.slice(0, 180),
          html: renderDeliveryAlert(due),
        });
        for (const alert of due) {
          await supabase.from('delivery_health_alerts').upsert({ kind: alert.kind, last_sent_at: now.toISOString(), detail: alert.summary.slice(0, 300) });
          emailed.push(alert.kind);
        }
        console.log(`[cron-monitor] Delivery alert sent: ${emailed.join(', ')}`);
      } catch (emailError) {
        console.error('[cron-monitor] Failed to send delivery alert:', emailError instanceof Error ? emailError.message : emailError);
      }
    }
  }
  return { ...health, alerts: alerts.map((alert) => ({ kind: alert.kind, summary: alert.summary })), emailed };
}

function renderDeliveryAlert(alerts: DeliveryAlert[]): string {
  const sections = alerts.map((alert) => `
    <h2 style="color: #374151; font-size: 17px;">${escapeHtml(alert.summary)}</h2>
    <ul style="color: #4b5563;">${alert.lines.map((line) => `<li>${escapeHtml(line)}</li>`).join('')}</ul>`).join('');
  return `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
      <h1 style="color: #b45309;">Email delivery needs a look</h1>
      ${sections}
      <p style="font-size: 14px; color: #6b7280;">Dashboard: <a href="https://www.digibastion.com/admin/cron">Cron Monitor</a></p>
      <p style="font-size: 12px; color: #9ca3af;">Automated alert from DigiBastion. Each problem repeats at most every 12 hours while it lasts.</p>
    </div>`;
}

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Verify admin authorization
    const authHeader = req.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(
        JSON.stringify({ error: 'Authorization required' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY');
    const resendApiKey = Deno.env.get('RESEND_API_KEY');

    if (!supabaseUrl || !supabaseServiceKey) {
      return new Response(
        JSON.stringify({ error: 'Server configuration error' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const token = authHeader.replace('Bearer ', '').trim();
    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    const cronSecret = Deno.env.get('CRON_SECRET');
    let requestingUserEmail: string | null = null;
    if (token !== cronSecret && token !== supabaseServiceKey) {
      if (!supabaseAnonKey) return new Response(JSON.stringify({ error: 'Server configuration error' }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      const authClient = createClient(supabaseUrl, supabaseAnonKey, { global: { headers: { Authorization: authHeader } } });
      const { data: claims, error: authError } = await authClient.auth.getClaims(token);
      const userId = claims?.claims?.sub;
      requestingUserEmail = typeof claims?.claims?.email === 'string' ? claims.claims.email : null;
      if (authError || typeof userId !== 'string') return new Response(JSON.stringify({ error: 'Invalid authentication' }), { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      const { data: roleData } = await supabase.from('user_roles').select('role').eq('user_id', userId).eq('role', 'admin').maybeSingle();
      if (!roleData) return new Response(JSON.stringify({ error: 'Admin access required' }), { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const { data: monitorData, error: monitorError } = await supabase.rpc('get_cron_monitor_data', {
      hours_back: 24,
    });

    if (monitorError || !monitorData) {
      console.error('[cron-monitor] Failed to read cron execution data:', monitorError);
      throw new Error('Cron execution data is unavailable');
    }

    const result = monitorData as CronMonitorResult;
    const { data: threatIntelData, error: threatIntelError } = await supabase.rpc('get_threat_intel_health');
    if (threatIntelError) console.warn('[cron-monitor] Threat intelligence health unavailable:', threatIntelError.message);
    const enrichedJobs = result.jobs || [];
    const recentErrors = result.recent_errors || [];
    const totalRuns = result.total_runs || 0;
    const failedRuns = result.failed_runs || 0;
    const timeoutCount = result.timeout_errors || 0;
    const failedRequests = result.http_errors || 0;
    const body = req.method === 'POST' ? await req.json().catch(() => ({})) : {};
    const dryRun = body.dryRun === true;
    const delivery = await checkDeliveryHealth(supabase, dryRun ? undefined : resendApiKey, requestingUserEmail);
    const overdueGroups = overdueJobGroups(enrichedJobs, new Date(), delivery?.database_started_at);
    const staleExecution = overdueGroups.length > 0;
    const deliveryUnhealthy = !delivery || delivery.alerts.length > 0;
    const successRate = totalRuns > 0 ? ((totalRuns - failedRuns) / totalRuns * 100) : 0;
    const successRateStr = successRate.toFixed(1);

    // Determine health status
    const healthStatus = staleExecution || deliveryUnhealthy ? 'critical' : failedRuns === 0 && timeoutCount === 0 ? 'healthy' :
                        failedRuns > 5 || timeoutCount > 10 ? 'critical' : 'warning';
    const healthMessage = staleExecution ? `Scheduled jobs missing or overdue: ${overdueGroups.join(', ')}` : !delivery ? 'Delivery health could not be read; check function permissions and logs' : delivery.alerts.length > 0 ? delivery.alerts.map((alert) => alert.summary).join(' ') : failedRuns === 0 && timeoutCount === 0
      ? 'All cron jobs running normally' 
      : `${failedRuns} failed runs, ${timeoutCount} timeouts in last 24h`;

    // Store health snapshot (every request, will be deduplicated by cleanup)
    const { error: snapshotError } = await supabase
      .from('cron_health_snapshots')
      .insert({
        health_status: healthStatus,
        total_jobs: enrichedJobs.length,
        active_jobs: enrichedJobs.filter(j => j.active).length,
        total_runs: totalRuns,
        failed_runs: failedRuns,
        timeout_errors: timeoutCount,
        success_rate: parseFloat(successRateStr),
        message: healthMessage,
        alert_sent: false,
      });

    if (snapshotError) {
      console.warn('[cron-monitor] Failed to store snapshot:', snapshotError.message);
    }

    // Check if we need to send a critical alert
    if (!dryRun && healthStatus === 'critical' && resendApiKey) {
      // Check if we already sent an alert in the last hour
      const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
      const { data: recentAlerts } = await supabase
        .from('cron_health_snapshots')
        .select('id')
        .eq('health_status', 'critical')
        .eq('alert_sent', true)
        .gte('recorded_at', oneHourAgo)
        .limit(1);

      if (!recentAlerts || recentAlerts.length === 0) {
        // Send critical alert email
        try {
          const resend = new Resend(resendApiKey);
          const recipients = await adminRecipients(supabase, requestingUserEmail);
          if (recipients.length === 0) throw new Error('No administrator alert recipients configured');
          await resend.emails.send({
            from: 'DigiBastion Alerts <alerts@digibastion.com>',
            to: recipients,
            subject: '🚨 CRITICAL: Cron Job Health Alert',
            html: `
              <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
                <h1 style="color: #dc2626;">🚨 Critical Cron Health Alert</h1>
                <p style="font-size: 16px; color: #374151;">
                  The cron job monitoring system has detected critical issues:
                </p>
                <div style="background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 16px; margin: 16px 0;">
                  <p style="margin: 0; color: #991b1b;"><strong>Status:</strong> ${healthStatus.toUpperCase()}</p>
                  <p style="margin: 8px 0 0 0; color: #991b1b;"><strong>Message:</strong> ${healthMessage}</p>
                </div>
                <h2 style="color: #374151; font-size: 18px;">Summary (Last 24h)</h2>
                <ul style="color: #4b5563;">
                  <li>Total Runs: ${totalRuns}</li>
                  <li>Failed Runs: ${failedRuns}</li>
                  <li>Timeout Errors: ${timeoutCount}</li>
                  <li>Success Rate: ${successRateStr}%</li>
                </ul>
                <p style="font-size: 14px; color: #6b7280;">
                  View the full dashboard at: <a href="https://www.digibastion.com/admin/cron">Cron Monitor</a>
                </p>
                <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0;" />
                <p style="font-size: 12px; color: #9ca3af;">
                  This is an automated alert from DigiBastion. You will not receive another alert for 1 hour.
                </p>
              </div>
            `,
          });

          // Mark alert as sent
          await supabase
            .from('cron_health_snapshots')
            .update({ alert_sent: true, alert_recipients: recipients, alert_error: null })
            .eq('health_status', 'critical')
            .gte('recorded_at', oneHourAgo);

          console.log('[cron-monitor] Critical alert email sent');
        } catch (emailError) {
          console.error('[cron-monitor] Failed to send alert email:', emailError);
          await supabase.from('cron_health_snapshots').update({ alert_error: emailError instanceof Error ? emailError.message : 'Unknown email error' }).eq('health_status', 'critical').gte('recorded_at', oneHourAgo);
        }
      }
    }

    // Get 7-day health history for chart
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const { data: healthHistory } = await supabase
      .from('cron_health_snapshots')
      .select('id, recorded_at, health_status, total_runs, failed_runs, timeout_errors, success_rate')
      .gte('recorded_at', sevenDaysAgo)
      .order('recorded_at', { ascending: true })
      .limit(200);

    // Aggregate history by day for chart
    const dailyHistory: Record<string, { date: string; healthy: number; warning: number; critical: number; avgSuccessRate: number; totalRuns: number; failedRuns: number }> = {};
    
    healthHistory?.forEach((snapshot: HealthSnapshot) => {
      const date = snapshot.recorded_at.split('T')[0];
      if (!dailyHistory[date]) {
        dailyHistory[date] = { 
          date, 
          healthy: 0, 
          warning: 0, 
          critical: 0, 
          avgSuccessRate: 0, 
          totalRuns: 0, 
          failedRuns: 0 
        };
      }
      dailyHistory[date][snapshot.health_status as 'healthy' | 'warning' | 'critical']++;
      dailyHistory[date].avgSuccessRate += snapshot.success_rate;
      dailyHistory[date].totalRuns += snapshot.total_runs;
      dailyHistory[date].failedRuns += snapshot.failed_runs;
    });

    // Calculate averages
    const historyData = Object.values(dailyHistory).map(day => {
      const totalSnapshots = day.healthy + day.warning + day.critical;
      return {
        date: day.date,
        healthy: day.healthy,
        warning: day.warning,
        critical: day.critical,
        successRate: totalSnapshots > 0 ? Math.round(day.avgSuccessRate / totalSnapshots) : 100,
        totalRuns: day.totalRuns,
        failedRuns: day.failedRuns,
      };
    });

    const response = {
      success: true,
      timestamp: new Date().toISOString(),
      summary: {
        total_jobs: enrichedJobs.length,
        active_jobs: enrichedJobs.filter(j => j.active).length,
        total_runs_24h: totalRuns,
        failed_runs_24h: failedRuns,
        success_rate: `${successRateStr}%`,
        timeout_errors_24h: timeoutCount,
        http_errors_24h: failedRequests,
      },
      jobs: enrichedJobs,
      recent_errors: recentErrors.slice(0, 10),
      health: {
        status: healthStatus,
        message: healthMessage,
      },
      history: historyData,
      threat_intel: threatIntelError ? null : threatIntelData as ThreatIntelHealth,
      delivery,
    };

    console.log(`[cron-monitor] ${response.health.status} - ${response.summary.success_rate} success rate`);

    return new Response(
      JSON.stringify(response),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('[cron-monitor] Error:', error);
    return new Response(
      JSON.stringify({ error: 'Failed to fetch cron status' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
