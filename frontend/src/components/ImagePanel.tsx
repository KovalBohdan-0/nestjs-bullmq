import { useState, useRef, useCallback } from 'react';
import { Image, Plus, Loader2, Search, Upload, Download } from 'lucide-react';
import { api, ImageJobStatus } from '../lib/api';
import { cn } from '../lib/utils';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Label } from './ui/label';

export function ImagePanel() {
  const [loading, setLoading] = useState(false);
  const [jobId, setJobId] = useState('');
  const [status, setStatus] = useState<ImageJobStatus | null>(null);
  const [statusLoading, setStatusLoading] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [resizeForm, setResizeForm] = useState({
    width: 800,
    height: 600,
    quality: 90,
  });
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [processedUrl, setProcessedUrl] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [pollingStatus, setPollingStatus] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setUploadedFile(file);
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
      setProcessedUrl(null);
    }
  };

  const pollJobStatus = useCallback(async (id: string) => {
    setProcessing(true);
    setPollingStatus('waiting');
    setProcessedUrl(null);

    const maxAttempts = 60;
    const intervalMs = 1000;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        const jobStatus = await api.image.status(id);
        setPollingStatus(jobStatus.state);

        if (jobStatus.state === 'completed') {
          setProcessedUrl(`/image/download/${id}?t=${Date.now()}`);
          setProcessing(false);
          setPollingStatus(null);
          showToast('Image resized successfully!', 'success');
          return;
        }

        if (jobStatus.state === 'failed') {
          setProcessing(false);
          setPollingStatus(null);
          showToast(jobStatus.failReason || 'Image processing failed', 'error');
          return;
        }
      } catch {
        // Ignore polling errors and retry
      }

      await new Promise((resolve) => setTimeout(resolve, intervalMs));
    }

    setProcessing(false);
    setPollingStatus(null);
    showToast('Image processing timed out', 'error');
  }, [showToast]);

  const handleResizeUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadedFile) {
      showToast('Please select an image first', 'error');
      return;
    }

    setLoading(true);
    setProcessedUrl(null);
    const formData = new FormData();
    formData.append('image', uploadedFile);
    formData.append('width', resizeForm.width.toString());
    formData.append('height', resizeForm.height.toString());
    formData.append('quality', resizeForm.quality.toString());

    try {
      const res = await fetch('/image/upload-resize', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (res.ok) {
        setJobId(data.jobId);
        showToast('Image upload successful, processing...', 'success');
        // Start polling for job completion
        pollJobStatus(data.jobId);
      } else {
        showToast(data.message || 'Failed to resize image', 'error');
      }
    } catch (err) {
      showToast('Failed to upload and resize image', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleCheckStatus = async () => {
    if (!jobId) return;
    setStatusLoading(true);
    try {
      const res = await api.image.status(jobId);
      setStatus(res);
    } catch {
      showToast('Failed to get job status', 'error');
    } finally {
      setStatusLoading(false);
    }
  };

  const getStateColor = (state: string) => {
    switch (state) {
      case 'completed':
        return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400';
      case 'failed':
        return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400';
      case 'active':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400';
      default:
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400';
    }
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
            <Upload className="h-5 w-5" />
            Upload & Resize Image
          </CardTitle>
          <CardDescription>Upload an image and resize it with real image processing</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleResizeUpload} className="space-y-4">
            <div
              onClick={() => fileInputRef.current?.click()}
              className={cn(
                "border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors",
                previewUrl ? "border-primary bg-primary/5" : "border-muted-foreground/25 hover:border-primary/50"
              )}
            >
              {previewUrl ? (
                <img src={previewUrl} alt="Preview" className="max-h-48 mx-auto rounded-lg" />
              ) : (
                <>
                  <Upload className="h-12 w-12 mx-auto text-muted-foreground mb-2" />
                  <p className="text-sm text-muted-foreground">Click to upload an image</p>
                </>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileSelect}
                className="hidden"
              />
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="width">Width (px)</Label>
                <Input
                  id="width"
                  type="number"
                  value={resizeForm.width}
                  onChange={(e) => setResizeForm({ ...resizeForm, width: parseInt(e.target.value) || 0 })}
                  required
                  min={1}
                  max={10000}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="height">Height (px)</Label>
                <Input
                  id="height"
                  type="number"
                  value={resizeForm.height}
                  onChange={(e) => setResizeForm({ ...resizeForm, height: parseInt(e.target.value) || 0 })}
                  required
                  min={1}
                  max={10000}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="quality">Quality ({resizeForm.quality}%)</Label>
                <Input
                  id="quality"
                  type="range"
                  min={1}
                  max={100}
                  value={resizeForm.quality}
                  onChange={(e) => setResizeForm({ ...resizeForm, quality: parseInt(e.target.value) })}
                />
              </div>
            </div>

            <Button type="submit" className="w-full" disabled={loading || !uploadedFile}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Image className="h-4 w-4" />}
              Upload & Resize
            </Button>
          </form>

          {processing && (
            <div className="mt-4 flex items-center gap-3 p-3 rounded-lg bg-blue-50 dark:bg-blue-950/30">
              <Loader2 className="h-5 w-5 animate-spin text-blue-600 dark:text-blue-400" />
              <div>
                <p className="text-sm font-medium text-blue-800 dark:text-blue-200">Processing image...</p>
                <p className="text-xs text-blue-600 dark:text-blue-400">
                  Status: {pollingStatus || 'starting'}
                </p>
              </div>
            </div>
          )}

          {processedUrl && !processing && (
            <div className="mt-4">
              <p className="text-sm font-medium mb-2">Processed Image:</p>
              <a
                href={processedUrl}
                download
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
              >
                <Download className="h-4 w-4" />
                Download Resized Image
              </a>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Search className="h-5 w-5" />
            Job Status
          </CardTitle>
          <CardDescription>Check the status of an image processing job</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-3">
            <Input
              placeholder="Enter Job ID"
              value={jobId}
              onChange={(e) => setJobId(e.target.value)}
            />
            <Button onClick={handleCheckStatus} disabled={statusLoading || !jobId}>
              {statusLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              Check Status
            </Button>
          </div>

          {status && status.jobId && (
            <div className="rounded-lg border bg-muted/50 p-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Job ID</p>
                  <p className="font-mono text-sm">{status.jobId}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">State</p>
                  <span className={cn("inline-block px-2 py-1 rounded text-sm font-medium", getStateColor(status.state))}>
                    {status.state}
                  </span>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Progress</p>
                  <p className="font-medium">{typeof status.progress === 'number' ? `${status.progress}%` : 'N/A'}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Result</p>
                  <p className="font-mono text-sm truncate">{status.result ? String(status.result) : 'N/A'}</p>
                </div>
              </div>
              {status.failReason && (
                <div className="mt-4 p-3 rounded-lg bg-red-50 dark:bg-red-950/30 text-red-800 dark:text-red-200">
                  <p className="text-sm font-medium">Error:</p>
                  <p className="text-sm">{status.failReason}</p>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
