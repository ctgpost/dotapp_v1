import { useEffect, useState } from "react";
import { StatsCard } from "@/components/StatsCard";
import { Users, Layers, Calendar, WifiOff, RefreshCw } from "lucide-react";
import { useOfflineData } from "@/hooks/use-offline-data";
import { Button } from "@/components/ui/button";

interface PublicStatsProps {
  unitId: string;
}

interface Stats {
  total_members: number;
  total_jamaats: number;
  report_month: string;
}

export function PublicStatsView({ unitId }: PublicStatsProps) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isFromCache, setIsFromCache] = useState(false);
  const { fetchPublicStats, isOnline } = useOfflineData();

  const loadStats = async () => {
    setIsLoading(true);
    const result = await fetchPublicStats(unitId);
    let data: any[] = [];
    
    if (result && typeof result === 'object' && 'data' in result && 'fromCache' in result) {
      const typedResult = result as { data: any[] | null; fromCache: boolean };
      data = typedResult.data || [];
      setIsFromCache(typedResult.fromCache);
    } else {
      data = [];
      setIsFromCache(!isOnline);
    }
    
    // Get the latest stats (first item after ordering by date desc)
    if (data.length > 0) {
      setStats(data[0] as Stats);
    } else {
      setStats(null);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    if (unitId) {
      loadStats();
    }
  }, [unitId]);

  if (isLoading) {
    return <div className="text-center py-8 text-muted-foreground">Loading stats...</div>;
  }

  if (!stats) {
    return (
      <div className="card-white rounded-xl p-8 text-center">
        <p className="text-muted-foreground">এই ইউনিটের জন্য এখনো কোনো পরিসংখ্যান নেই।</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Offline/Cache indicator */}
      {(isFromCache || !isOnline) && (
        <div className="flex items-center justify-between bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg px-3 py-2">
          <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400 text-sm">
            <WifiOff className="w-4 h-4" />
            <span>ক্যাশ থেকে দেখানো হচ্ছে</span>
          </div>
          {isOnline && (
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={loadStats}
              className="h-7 text-amber-700 hover:text-amber-800"
            >
              <RefreshCw className="w-3 h-3 mr-1" />
              রিফ্রেশ
            </Button>
          )}
        </div>
      )}

      <div className="grid sm:grid-cols-3 gap-4">
        <StatsCard
          title="মোট সদস্য"
          value={stats.total_members || 0}
          icon={Users}
          delay={0}
        />
        <StatsCard
          title="সক্রিয় জামাত"
          value={stats.total_jamaats || 0}
          icon={Layers}
          delay={100}
        />
        <StatsCard
          title="রিপোর্ট মাস"
          value={stats.report_month ? new Date(stats.report_month).toLocaleDateString('bn-BD', { month: 'long', year: 'numeric' }) : 'N/A'}
          icon={Calendar}
          delay={200}
        />
      </div>
    </div>
  );
}