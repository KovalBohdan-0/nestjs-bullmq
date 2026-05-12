import { useState, useEffect } from 'react';
import { Heart, Activity, Server, CheckCircle, XCircle, Loader2 } from 'lucide-react';
import { cn } from '../lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';

interface HealthStatus {
  status: string;
  details?: {
    memory_heap?: { status?: string; heapUsed: number; heapTotal: number };
    memory_rss?: { status?: string; rss: number; rssThreshold: number };
  };
}

export function HealthPanel() {
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [lastCheck, setLastCheck] = useState<Date | null>(null);

  const checkHealth = async () => {
    setLoading(true);
    try {
      const res = await fetch('/health');
      const data = await res.json();
      setHealth(data);
      setLastCheck(new Date());
    } catch {
      setHealth({ status: 'down' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkHealth();
  }, []);

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${(bytes / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`;
  };

  const isHealthy = health?.status === 'ok';

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Heart className="h-5 w-5" />
            System Health
          </CardTitle>
          <CardDescription>Monitor system resources and connectivity</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={cn(
                "p-3 rounded-full",
                isHealthy ? "bg-green-100 dark:bg-green-900/30" : "bg-red-100 dark:bg-red-900/30"
              )}>
                {isHealthy ? (
                  <CheckCircle className="h-8 w-8 text-green-600 dark:text-green-400" />
                ) : (
                  <XCircle className="h-8 w-8 text-red-600 dark:text-red-400" />
                )}
              </div>
              <div>
                <p className={cn(
                  "text-2xl font-bold",
                  isHealthy ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"
                )}>
                  {isHealthy ? 'Healthy' : 'Unhealthy'}
                </p>
                <p className="text-sm text-muted-foreground">
                  {lastCheck ? `Last checked: ${lastCheck.toLocaleTimeString()}` : 'Not checked yet'}
                </p>
              </div>
            </div>
            <button
              onClick={checkHealth}
              disabled={loading}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Activity className="h-4 w-4" />}
              Refresh
            </button>
          </div>

          {health?.details && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {health.details.memory_heap && (
                <div className="p-4 rounded-lg border">
                  <div className="flex items-center gap-2 mb-3">
                    <Server className="h-4 w-4 text-muted-foreground" />
                    <p className="font-medium">Heap Memory</p>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Used</span>
                      <span className="font-mono">{formatBytes(health.details.memory_heap.heapUsed)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Total</span>
                      <span className="font-mono">{formatBytes(health.details.memory_heap.heapTotal)}</span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-2">
                      <div
                        className="bg-primary h-2 rounded-full transition-all"
                        style={{ width: `${Math.min((health.details.memory_heap.heapUsed / health.details.memory_heap.heapTotal) * 100, 100)}%` }}
                      />
                    </div>
                  </div>
                </div>
              )}

              {health.details.memory_rss && (
                <div className="p-4 rounded-lg border">
                  <div className="flex items-center gap-2 mb-3">
                    <Server className="h-4 w-4 text-muted-foreground" />
                    <p className="font-medium">RSS Memory</p>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Used</span>
                      <span className="font-mono">{formatBytes(health.details.memory_rss.rss)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Limit</span>
                      <span className="font-mono">{formatBytes(health.details.memory_rss.rssThreshold)}</span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-2">
                      <div
                        className="bg-secondary h-2 rounded-full transition-all"
                        style={{ width: `${Math.min((health.details.memory_rss.rss / health.details.memory_rss.rssThreshold) * 100, 100)}%` }}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="rounded-lg border bg-muted/50 p-4">
            <h4 className="font-medium mb-2">Connection Status</h4>
            <div className="flex items-center gap-2">
              <span className={cn(
                "w-3 h-3 rounded-full",
                isHealthy ? "bg-green-500 animate-pulse" : "bg-red-500"
              )} />
              <p className="text-sm">
                {isHealthy ? 'Connected to backend API' : 'Unable to connect to backend API'}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
