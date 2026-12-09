"use client";

import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, RefreshCw } from 'lucide-react';
import { Badge, Button, Card, CardSkeleton } from '@/components/ui';

interface IngestionRunRow {
  id: string;
  provider: string;
  started_at: string;
  finished_at: string | null;
  fetched: number;
  inserted: number;
  updated: number;
  error: string | null;
}

interface ProviderAlert {
  provider: string;
  consecutiveFailures: number;
  latestError: string;
}

export default function IngestionMonitoringPage() {
  const [runs, setRuns] = useState<IngestionRunRow[]>([]);
  const [alerts, setAlerts] = useState<ProviderAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadRuns = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/ingestion', { cache: 'no-store' });
      const data = (await res.json()) as {
        runs?: IngestionRunRow[];
        alerts?: ProviderAlert[];
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || 'Access denied');
      }
      setRuns(data.runs ?? []);
      setAlerts(data.alerts ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load logs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadRuns();
  }, []);

  return (
    <main className="min-h-screen bg-background text-foreground p-6 pb-24 md:p-10 md:pl-72">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-text-primary">
              Ingestion Monitoring
            </h1>
            <p className="text-sm text-text-muted">
              Recent job-feed ingestion runs and consecutive-failure alerts
            </p>
          </div>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => void loadRuns()}
            isLoading={loading}
            icon={<RefreshCw className="w-4 h-4" />}
          >
            Refresh
          </Button>
        </div>

        {error && (
          <Card className="p-6 border-red-500/40 bg-red-500/10 text-red-300 text-sm">
            {error}
          </Card>
        )}

        {alerts.length > 0 && (
          <div className="space-y-3">
            {alerts.map((alert) => (
              <Card
                key={alert.provider}
                className="p-4 border-red-500/40 bg-red-500/10 flex items-start gap-3"
              >
                <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                <div className="text-sm">
                  <p className="font-bold text-red-300">
                    Alert: {alert.provider} failed {alert.consecutiveFailures}{' '}
                    runs in a row
                  </p>
                  <p className="text-xs text-red-200/80 mt-1">
                    Latest error: {alert.latestError}
                  </p>
                </div>
              </Card>
            ))}
          </div>
        )}

        {loading ? (
          <CardSkeleton />
        ) : (
          <Card className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border text-xs uppercase text-text-muted">
                <tr>
                  <th className="py-3 px-4">Provider</th>
                  <th className="py-3 px-4">Started</th>
                  <th className="py-3 px-4">Fetched</th>
                  <th className="py-3 px-4">Inserted</th>
                  <th className="py-3 px-4">Updated</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {runs.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-8 text-center text-text-muted text-xs"
                    >
                      No ingestion runs logged yet. Run `npm run ingest` to
                      populate.
                    </td>
                  </tr>
                ) : (
                  runs.map((run) => (
                    <tr key={run.id} className="hover:bg-surface/40">
                      <td className="py-3 px-4 font-semibold capitalize">
                        {run.provider}
                      </td>
                      <td className="py-3 px-4 text-xs text-text-muted">
                        {new Date(run.started_at).toLocaleString()}
                      </td>
                      <td className="py-3 px-4">{run.fetched}</td>
                      <td className="py-3 px-4 text-emerald-400">
                        {run.inserted}
                      </td>
                      <td className="py-3 px-4 text-indigo-400">
                        {run.updated}
                      </td>
                      <td className="py-3 px-4">
                        {run.error ? (
                          <Badge variant="danger" size="sm">
                            Error: {run.error.slice(0, 40)}
                          </Badge>
                        ) : (
                          <Badge
                            variant="success"
                            size="sm"
                            icon={<CheckCircle2 className="w-3 h-3" />}
                          >
                            OK
                          </Badge>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </Card>
        )}
      </div>
    </main>
  );
}
