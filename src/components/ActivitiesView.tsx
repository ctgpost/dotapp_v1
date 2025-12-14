import { useEffect, useState } from "react";
import { Calendar, Users, BookOpen, MessageSquare, WifiOff, RefreshCw } from "lucide-react";
import { useOfflineData } from "@/hooks/use-offline-data";
import { Button } from "@/components/ui/button";

interface ActivitiesViewProps {
  unitId: string;
}

interface Activity {
  id: string;
  report_date: string;
  gasht_count: number;
  taleem_sessions: number;
  notes: string | null;
}

export function ActivitiesView({ unitId }: ActivitiesViewProps) {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isFromCache, setIsFromCache] = useState(false);
  const { fetchActivities, isOnline } = useOfflineData();

  const loadActivities = async () => {
    setIsLoading(true);
    const result = await fetchActivities(unitId);
    if (result && typeof result === 'object' && 'data' in result && 'fromCache' in result) {
      const typedResult = result as { data: Activity[] | null; fromCache: boolean };
      setActivities(typedResult.data || []);
      setIsFromCache(typedResult.fromCache);
    } else {
      setActivities([]);
      setIsFromCache(!isOnline);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    if (unitId) {
      loadActivities();
    }
  }, [unitId]);

  if (isLoading) {
    return <div className="text-center py-8 text-muted-foreground">Loading activities...</div>;
  }

  if (activities.length === 0) {
    return (
      <div className="card-white rounded-xl p-8 text-center">
        <p className="text-muted-foreground">No activity reports available for this unit yet.</p>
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
              onClick={loadActivities}
              className="h-7 text-amber-700 hover:text-amber-800"
            >
              <RefreshCw className="w-3 h-3 mr-1" />
              রিফ্রেশ
            </Button>
          )}
        </div>
      )}

      {activities.map((activity, index) => (
        <div 
          key={activity.id} 
          className="card-white rounded-xl p-5 animate-fade-up opacity-0"
          style={{ animationDelay: `${index * 50}ms`, animationFillMode: "forwards" }}
        >
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-lg bg-sky-500/10 text-sky-600 flex items-center justify-center">
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <p className="font-semibold text-foreground">
                  {new Date(activity.report_date).toLocaleDateString('bn-BD', { 
                    weekday: 'short', 
                    month: 'short', 
                    day: 'numeric',
                    year: 'numeric'
                  })}
                </p>
                <p className="text-xs text-muted-foreground">কার্যক্রম রিপোর্ট</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-center gap-3 p-3 bg-secondary/50 rounded-lg">
              <Users className="w-5 h-5 text-amber-500" />
              <div>
                <p className="text-2xl font-bold text-foreground">{activity.gasht_count}</p>
                <p className="text-xs text-muted-foreground">গাশত সংখ্যা</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 bg-secondary/50 rounded-lg">
              <BookOpen className="w-5 h-5 text-sky-500" />
              <div>
                <p className="text-2xl font-bold text-foreground">{activity.taleem_sessions}</p>
                <p className="text-xs text-muted-foreground">তালিম সেশন</p>
              </div>
            </div>
          </div>

          {activity.notes && (
            <div className="mt-4 p-3 bg-secondary/30 rounded-lg">
              <div className="flex items-start gap-2">
                <MessageSquare className="w-4 h-4 text-muted-foreground mt-0.5" />
                <p className="text-sm text-muted-foreground">{activity.notes}</p>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}