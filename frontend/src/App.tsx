import { useState } from 'react';
import { Mail, Image as ImageIcon, FileText, Heart, Activity } from 'lucide-react';
import { cn } from './lib/utils';
import { EmailPanel } from './components/EmailPanel';
import { ImagePanel } from './components/ImagePanel';
import { ReportPanel } from './components/ReportPanel';
import { HealthPanel } from './components/HealthPanel';

type Tab = 'email' | 'image' | 'report' | 'health';

const tabs: { id: Tab; label: string; icon: React.ElementType }[] = [
  { id: 'email', label: 'Email Queue', icon: Mail },
  { id: 'image', label: 'Image Processing', icon: ImageIcon },
  { id: 'report', label: 'Reports', icon: FileText },
  { id: 'health', label: 'Health', icon: Heart },
];

function App() {
  const [activeTab, setActiveTab] = useState<Tab>('email');
  const [isConnected, setIsConnected] = useState<boolean | null>(null);

  const checkConnection = async () => {
    try {
      const res = await fetch('/health');
      setIsConnected(res.ok);
    } catch {
      setIsConnected(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
      {/* Header */}
      <header className="border-b bg-white/80 backdrop-blur-sm dark:bg-slate-900/80 sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Activity className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-foreground">BullMQ Dashboard</h1>
                <p className="text-sm text-muted-foreground">Job Queue Management</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={checkConnection}
                className={cn(
                  "flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium transition-all",
                  isConnected === null && "bg-muted text-muted-foreground",
                  isConnected === true && "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
                  isConnected === false && "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                )}
              >
                <span className={cn(
                  "w-2 h-2 rounded-full",
                  isConnected === null && "bg-muted-foreground",
                  isConnected === true && "bg-green-500 animate-pulse",
                  isConnected === false && "bg-red-500"
                )} />
                {isConnected === null ? 'Check Connection' : isConnected ? 'Connected' : 'Disconnected'}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Navigation */}
      <nav className="border-b bg-white dark:bg-slate-900">
        <div className="container mx-auto px-4">
          <div className="flex gap-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-all",
                  activeTab === tab.id
                    ? "border-primary text-primary bg-primary/5"
                    : "border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/50"
                )}
              >
                <tab.icon className="h-4 w-4" />
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </nav>

      {/* Content */}
      <main className="container mx-auto px-4 py-6">
        {activeTab === 'email' && <EmailPanel />}
        {activeTab === 'image' && <ImagePanel />}
        {activeTab === 'report' && <ReportPanel />}
        {activeTab === 'health' && <HealthPanel />}
      </main>
    </div>
  );
}

export default App;
