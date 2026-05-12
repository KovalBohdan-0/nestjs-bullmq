import { useState, useEffect } from 'react';
import { Mail, Pause, Play, RotateCcw, Plus, Loader2 } from 'lucide-react';
import { api, EmailMetrics } from '../lib/api';
import { cn } from '../lib/utils';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Label } from './ui/label';

export function EmailPanel() {
  const [metrics, setMetrics] = useState<EmailMetrics | null>(null);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [emailForm, setEmailForm] = useState({ to: '', name: '' });
  const [resetForm, setResetForm] = useState({ to: '', resetToken: '' });
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchMetrics = async () => {
    try {
      const data = await api.email.getMetrics();
      setMetrics(data);
    } catch {
      showToast('Failed to fetch metrics', 'error');
    }
  };

  useEffect(() => {
    fetchMetrics();
    const interval = setInterval(fetchMetrics, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleSendWelcome = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailForm.to || !emailForm.name) return;
    setLoading(true);
    try {
      await api.email.sendWelcome(emailForm.to, emailForm.name);
      showToast('Welcome email queued!', 'success');
      setEmailForm({ to: '', name: '' });
      fetchMetrics();
    } catch {
      showToast('Failed to send welcome email', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetForm.to || !resetForm.resetToken) return;
    setLoading(true);
    try {
      await api.email.sendPasswordReset(resetForm.to, resetForm.resetToken);
      showToast('Password reset email queued!', 'success');
      setResetForm({ to: '', resetToken: '' });
      fetchMetrics();
    } catch {
      showToast('Failed to send password reset email', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handlePause = async () => {
    setActionLoading('pause');
    try {
      await api.email.pause();
      showToast('Queue paused', 'success');
      fetchMetrics();
    } catch {
      showToast('Failed to pause queue', 'error');
    } finally {
      setActionLoading(null);
    }
  };

  const handleResume = async () => {
    setActionLoading('resume');
    try {
      await api.email.resume();
      showToast('Queue resumed', 'success');
      fetchMetrics();
    } catch {
      showToast('Failed to resume queue', 'error');
    } finally {
      setActionLoading(null);
    }
  };

  const handleRetryFailed = async () => {
    setActionLoading('retry');
    try {
      const res = await api.email.retryFailed();
      showToast(res.message || 'Failed jobs re-queued', 'success');
      fetchMetrics();
    } catch {
      showToast('Failed to retry failed jobs', 'error');
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast */}
      {toast && (
        <div className={cn(
          "fixed top-4 right-4 px-4 py-3 rounded-lg shadow-lg z-50 animate-in slide-in-from-right",
          toast.type === 'success' ? "bg-green-500 text-white" : "bg-red-500 text-white"
        )}>
          {toast.message}
        </div>
      )}

      {/* Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <MetricCard label="Waiting" value={metrics?.waiting ?? 0} color="yellow" />
        <MetricCard label="Active" value={metrics?.active ?? 0} color="blue" />
        <MetricCard label="Completed" value={metrics?.completed ?? 0} color="green" />
        <MetricCard label="Failed" value={metrics?.failed ?? 0} color="red" />
        <MetricCard label="Delayed" value={metrics?.delayed ?? 0} color="purple" />
      </div>

      {/* Actions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Pause className="h-5 w-5" />
            Queue Controls
          </CardTitle>
          <CardDescription>Manage the email queue</CardDescription>
        </CardHeader>
        <CardContent className="flex gap-3">
          <Button
            variant="outline"
            onClick={handlePause}
            disabled={actionLoading !== null}
          >
            {actionLoading === 'pause' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Pause className="h-4 w-4" />}
            Pause Queue
          </Button>
          <Button
            variant="outline"
            onClick={handleResume}
            disabled={actionLoading !== null}
          >
            {actionLoading === 'resume' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
            Resume Queue
          </Button>
          <Button
            variant="destructive"
            onClick={handleRetryFailed}
            disabled={actionLoading !== null}
          >
            {actionLoading === 'retry' ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />}
            Retry Failed
          </Button>
        </CardContent>
      </Card>

      {/* Email Forms */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5" />
              Send Welcome Email
            </CardTitle>
            <CardDescription>Queue a welcome email for a new user</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSendWelcome} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="welcome-email">Email Address</Label>
                <Input
                  id="welcome-email"
                  type="email"
                  placeholder="user@example.com"
                  value={emailForm.to}
                  onChange={(e) => setEmailForm({ ...emailForm, to: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="welcome-name">Name</Label>
                <Input
                  id="welcome-name"
                  type="text"
                  placeholder="John Doe"
                  value={emailForm.name}
                  onChange={(e) => setEmailForm({ ...emailForm, name: e.target.value })}
                  required
                />
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
                Send Welcome Email
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5" />
              Password Reset Email
            </CardTitle>
            <CardDescription>Queue a password reset email</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handlePasswordReset} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="reset-email">Email Address</Label>
                <Input
                  id="reset-email"
                  type="email"
                  placeholder="user@example.com"
                  value={resetForm.to}
                  onChange={(e) => setResetForm({ ...resetForm, to: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="reset-token">Reset Token</Label>
                <Input
                  id="reset-token"
                  type="text"
                  placeholder="abc123..."
                  value={resetForm.resetToken}
                  onChange={(e) => setResetForm({ ...resetForm, resetToken: e.target.value })}
                  required
                />
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
                Send Password Reset
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function MetricCard({ label, value, color }: { label: string; value: number; color: string }) {
  const colorClasses: Record<string, string> = {
    yellow: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
    blue: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
    green: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
    red: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
    purple: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400",
  };

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="text-center">
          <p className={cn("text-3xl font-bold", colorClasses[color])}>{value}</p>
          <p className="text-sm text-muted-foreground mt-1">{label}</p>
        </div>
      </CardContent>
    </Card>
  );
}
