import { useOnlineStatus, useOffline } from "@/hooks/use-offline";
import { WifiOff, Wifi, Cloud, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";

export function OfflineIndicator() {
  const { isOnline, getPendingOperations, getPendingMessages, syncPendingOperations, syncPendingMessages } = useOffline();
  const [pendingCount, setPendingCount] = useState(0);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    const checkPending = async () => {
      try {
        const ops = await getPendingOperations();
        const msgs = await getPendingMessages();
        setPendingCount(ops.length + msgs.length);
      } catch (e) {
        console.error('Error checking pending:', e);
      }
    };
    
    checkPending();
    const interval = setInterval(checkPending, 5000);
    return () => clearInterval(interval);
  }, [getPendingOperations, getPendingMessages]);

  const handleSync = async () => {
    setSyncing(true);
    try {
      await syncPendingOperations();
      await syncPendingMessages();
    } finally {
      setSyncing(false);
    }
  };

  return (
    <>
      {/* Top bar for offline status */}
      <div
        className={cn(
          "fixed top-0 left-0 right-0 z-50 flex items-center justify-center gap-2 py-1.5 text-xs font-medium transition-all duration-300",
          isOnline 
            ? "translate-y-[-100%] opacity-0" 
            : "bg-amber-500 text-white translate-y-0 opacity-100"
        )}
      >
        <WifiOff className="w-3 h-3" />
        অফলাইন মোড - ডেটা লোকালি সেভ হচ্ছে
      </div>

      {/* Bottom floating indicator for pending items */}
      {pendingCount > 0 && (
        <div className="fixed bottom-20 md:bottom-4 left-4 z-50 flex items-center gap-2">
          {isOnline ? (
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-2 px-3 py-2 bg-blue-500 text-white rounded-full shadow-lg">
                <Cloud className="h-4 w-4" />
                <span className="text-sm font-medium">{pendingCount} পেন্ডিং</span>
              </div>
              <Button
                size="sm"
                variant="secondary"
                className="rounded-full shadow-lg h-9 w-9 p-0"
                onClick={handleSync}
                disabled={syncing}
              >
                <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2 px-3 py-2 bg-yellow-500 text-white rounded-full shadow-lg animate-pulse">
              <WifiOff className="h-4 w-4" />
              <span className="text-sm font-medium">{pendingCount} পেন্ডিং</span>
            </div>
          )}
        </div>
      )}
    </>
  );
}

export function OfflineStatusBadge() {
  const isOnline = useOnlineStatus();
  
  return (
    <Badge 
      variant={isOnline ? "default" : "destructive"}
      className={`${isOnline ? 'bg-green-500' : 'bg-yellow-500'} text-white text-xs`}
    >
      {isOnline ? (
        <>
          <Wifi className="h-3 w-3 mr-1" />
          অনলাইন
        </>
      ) : (
        <>
          <WifiOff className="h-3 w-3 mr-1" />
          অফলাইন
        </>
      )}
    </Badge>
  );
}
