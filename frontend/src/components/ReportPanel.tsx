import { useState, useEffect } from 'react';
import { FileText, Plus, Trash2, Loader2, Clock, Repeat } from 'lucide-react';
import { api, ScheduledJob } from '../lib/api';
import { cn } from '../lib/utils';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Label } from './ui/label';

export function ReportPanel() {
  const [scheduledJobs, setScheduledJobs] = useState<ScheduledJob[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingJobs, setLoadingJobs] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [reportForm, setReportForm] = useState({ userId: '', type: 'weekly-summary' });

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchScheduledJobs = async () => {
    setLoadingJobs(true);
    try {
      const res = await api.report.listScheduled();
      setScheduledJobs(res.jobs);
    } catch {
      showToast('Failed to fetch scheduled jobs', 'error');
    } finally {
      setLoadingJobs(false);
    }
  };

  useEffect(() => {
    fetchScheduledJobs();
  }, []);

  const handleOnDemandReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.report.onDemand(reportForm.userId, reportForm.type);
      showToast(`Report queued: ${res.jobId}`, 'success');
      setReportForm({ userId: '', type: 'weekly-summary' });
    } catch {
      showToast('Failed to queue report', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveScheduled = async (key: string) => {
    try {
      await api.report.removeScheduled(key);
      showToast('Scheduled job removed', 'success');
      fetchScheduledJobs();
    } catch {
      showToast('Failed to remove scheduled job', 'error');
    }
  };

  const formatPattern = (pattern: string) => {
    const cronParts = pattern.split(' ');
    if (cronParts.length === 5) {
      return `${cronParts[1]}:${cronParts[0]} - ${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][parseInt(cronParts[4])] || cronParts[4]}`;
    }
    return pattern;
  };

  return (
    <div className="space-y-6">
      {toast && (
        <div className={cn(
          "fixed top-4 right-4 px-4 py-3 rounded-lg shadow-lg z-50 animate-in slide-in-from-right",
          toast.type === 'success' ? "bg-green-500 text-white" : "bg-red-500 text-white"
        )}>
          {toast.message}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Plus className="h-5 w-5" />
            Request On-Demand Report
          </CardTitle>
          <CardDescription>Queue a report generation job</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleOnDemandReport} className="flex gap-3">
            <Input
              placeholder="User ID"
              value={reportForm.userId}
              onChange={(e) => setReportForm({ ...reportForm, userId: e.target.value })}
              required
            />
            <select
              value={reportForm.type}
              onChange={(e) => setReportForm({ ...reportForm, type: e.target.value })}
              className="h-10 rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="weekly-summary">Weekly Summary</option>
              <option value="monthly-report">Monthly Report</option>
              <option value="analytics">Analytics Report</option>
            </select>
            <Button type="submit" disabled={loading}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
              Generate Report
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Repeat className="h-5 w-5" />
            Scheduled Reports
          </CardTitle>
          <CardDescription>Manage recurring scheduled report jobs</CardDescription>
        </CardHeader>
        <CardContent>
          {loadingJobs ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : scheduledJobs.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Clock className="h-12 w-12 mx-auto mb-2 opacity-50" />
              <p>No scheduled jobs found</p>
            </div>
          ) : (
            <div className="space-y-3">
              {scheduledJobs.map((job) => (
                <div key={job.key} className="flex items-center justify-between p-4 rounded-lg border">
                  <div className="flex items-center gap-4">
                    <div className="p-2 bg-primary/10 rounded-lg">
                      <FileText className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium">{job.name}</p>
                      <p className="text-sm text-muted-foreground">
                        <Clock className="h-3 w-3 inline mr-1" />
                        {formatPattern(job.pattern)}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => handleRemoveScheduled(job.key)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
