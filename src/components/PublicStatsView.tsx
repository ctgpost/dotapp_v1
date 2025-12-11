import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { StatsCard } from "@/components/StatsCard";
import { Users, Layers, Calendar } from "lucide-react";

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

  useEffect(() => {
    const fetchStats = async () => {
      setIsLoading(true);
      const { data } = await supabase
        .from("public_stats")
        .select("*")
        .eq("unit_id", unitId)
        .order("report_month", { ascending: false })
        .limit(1)
        .maybeSingle();
      
      setStats(data);
      setIsLoading(false);
    };

    if (unitId) {
      fetchStats();
    }
  }, [unitId]);

  if (isLoading) {
    return <div className="text-center py-8 text-muted-foreground">Loading stats...</div>;
  }

  if (!stats) {
    return (
      <div className="card-white rounded-xl p-8 text-center">
        <p className="text-muted-foreground">No statistics available for this unit yet.</p>
      </div>
    );
  }

  return (
    <div className="grid sm:grid-cols-3 gap-4">
      <StatsCard
        title="Total Members"
        value={stats.total_members || 0}
        icon={Users}
        delay={0}
      />
      <StatsCard
        title="Active Jamaats"
        value={stats.total_jamaats || 0}
        icon={Layers}
        delay={100}
      />
      <StatsCard
        title="Report Month"
        value={stats.report_month ? new Date(stats.report_month).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) : 'N/A'}
        icon={Calendar}
        delay={200}
      />
    </div>
  );
}
