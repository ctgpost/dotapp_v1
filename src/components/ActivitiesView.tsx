import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Calendar, Users, BookOpen, MessageSquare } from "lucide-react";
import { cn } from "@/lib/utils";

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

  useEffect(() => {
    const fetchActivities = async () => {
      setIsLoading(true);
      const { data } = await supabase
        .from("activities_report")
        .select("*")
        .eq("unit_id", unitId)
        .order("report_date", { ascending: false })
        .limit(10);
      
      setActivities((data as Activity[]) || []);
      setIsLoading(false);
    };

    if (unitId) {
      fetchActivities();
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
                  {new Date(activity.report_date).toLocaleDateString('en-US', { 
                    weekday: 'short', 
                    month: 'short', 
                    day: 'numeric',
                    year: 'numeric'
                  })}
                </p>
                <p className="text-xs text-muted-foreground">Karguzari Report</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-center gap-3 p-3 bg-secondary/50 rounded-lg">
              <Users className="w-5 h-5 text-amber-500" />
              <div>
                <p className="text-2xl font-bold text-foreground">{activity.gasht_count}</p>
                <p className="text-xs text-muted-foreground">Gasht Count</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 bg-secondary/50 rounded-lg">
              <BookOpen className="w-5 h-5 text-sky-500" />
              <div>
                <p className="text-2xl font-bold text-foreground">{activity.taleem_sessions}</p>
                <p className="text-xs text-muted-foreground">Taleem Sessions</p>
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
