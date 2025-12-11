import { useOnlineStatus } from "@/hooks/use-offline";
import { WifiOff, Wifi } from "lucide-react";
import { cn } from "@/lib/utils";

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  return (
    <div
      className={cn(
        "fixed top-0 left-0 right-0 z-50 flex items-center justify-center gap-2 py-1 text-xs font-medium transition-all duration-300",
        isOnline 
          ? "bg-green-500 text-white translate-y-0 opacity-0 pointer-events-none" 
          : "bg-amber-500 text-white translate-y-0 opacity-100"
      )}
    >
      {isOnline ? (
        <>
          <Wifi className="w-3 h-3" />
          অনলাইন
        </>
      ) : (
        <>
          <WifiOff className="w-3 h-3" />
          অফলাইন মোড - মেসেজ পেন্ডিং থাকবে
        </>
      )}
    </div>
  );
}
