const API_BASE = '';

export interface EmailMetrics {
  waiting: number;
  active: number;
  completed: number;
  failed: number;
  delayed: number;
}

export interface ImageJobStatus {
  jobId: string;
  state: string;
  progress: number | null;
  result?: unknown;
  failReason?: string;
}

export interface ScheduledJob {
  key: string;
  name: string;
  id: string;
  pattern: string;
  next: number;
  prev: number;
}

export interface ScheduledJobsResponse {
  jobs: ScheduledJob[];
}

export interface JobResponse {
  jobId: string;
  message: string;
}

export const api = {
  // Email endpoints
  email: {
    sendWelcome: async (to: string, name: string) => {
      const res = await fetch(`${API_BASE}/email/welcome`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to, name }),
      });
      if (!res.ok) throw new Error('Failed to send welcome email');
      return res.json();
    },
    sendPasswordReset: async (to: string, resetToken: string) => {
      const res = await fetch(`${API_BASE}/email/password-reset`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to, resetToken }),
      });
      if (!res.ok) throw new Error('Failed to send password reset email');
      return res.json();
    },
    getMetrics: async (): Promise<EmailMetrics> => {
      const res = await fetch(`${API_BASE}/email/metrics`);
      if (!res.ok) throw new Error('Failed to get email metrics');
      return res.json();
    },
    pause: async () => {
      const res = await fetch(`${API_BASE}/email/pause`, { method: 'POST' });
      if (!res.ok) throw new Error('Failed to pause queue');
    },
    resume: async () => {
      const res = await fetch(`${API_BASE}/email/resume`, { method: 'POST' });
      if (!res.ok) throw new Error('Failed to resume queue');
    },
    retryFailed: async () => {
      const res = await fetch(`${API_BASE}/email/retry-failed`, { method: 'POST' });
      if (!res.ok) throw new Error('Failed to retry failed jobs');
      return res.json();
    },
  },

  // Image endpoints
  image: {
    resize: async (sourcePath: string, outputPath: string, width: number, height: number, quality?: number): Promise<JobResponse> => {
      const res = await fetch(`${API_BASE}/image/resize`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sourcePath, outputPath, width, height, quality }),
      });
      if (!res.ok) throw new Error('Failed to queue resize job');
      return res.json();
    },
    thumbnail: async (sourcePath: string): Promise<JobResponse> => {
      const res = await fetch(`${API_BASE}/image/thumbnail`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sourcePath }),
      });
      if (!res.ok) throw new Error('Failed to queue thumbnail job');
      return res.json();
    },
    status: async (jobId: string): Promise<ImageJobStatus> => {
      const res = await fetch(`${API_BASE}/image/status/${jobId}`);
      if (!res.ok) throw new Error('Failed to get job status');
      return res.json();
    },
  },

  // Report endpoints
  report: {
    onDemand: async (userId: string, type: string): Promise<JobResponse> => {
      const res = await fetch(`${API_BASE}/report/on-demand`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, type }),
      });
      if (!res.ok) throw new Error('Failed to queue report');
      return res.json();
    },
    listScheduled: async (): Promise<ScheduledJobsResponse> => {
      const res = await fetch(`${API_BASE}/report/scheduled`);
      if (!res.ok) throw new Error('Failed to list scheduled jobs');
      return res.json();
    },
    removeScheduled: async (key: string) => {
      const res = await fetch(`${API_BASE}/report/scheduled/${encodeURIComponent(key)}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Failed to remove scheduled job');
    },
  },

  // Health check
  health: async () => {
    const res = await fetch(`${API_BASE}/health`);
    if (!res.ok) throw new Error('Health check failed');
    return res.json();
  },
};
