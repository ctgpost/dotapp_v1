import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  ChartContainer, 
  ChartTooltip, 
  ChartTooltipContent 
} from "@/components/ui/chart";
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, 
  BarChart, Bar, ResponsiveContainer, Legend
} from "recharts";
import { BarChart3, TrendingUp, Loader2 } from "lucide-react";

interface StatsChartProps {
  unitId: string;
}

interface PublicStatsData {
  report_month: string;
  total_members: number | null;
  total_jamaats: number | null;
}

interface ActivitiesData {
  report_date: string;
  taleem_sessions: number | null;
  gasht_count: number | null;
}

const chartConfig = {
  members: {
    label: "Total Members",
    color: "hsl(var(--chart-1))",
  },
  jamaats: {
    label: "Total Jamaats",
    color: "hsl(var(--chart-2))",
  },
  taleem: {
    label: "Taleem Sessions",
    color: "hsl(var(--chart-3))",
  },
  gasht: {
    label: "Gasht Count",
    color: "hsl(var(--chart-4))",
  },
};

export function StatsChart({ unitId }: StatsChartProps) {
  const [publicStats, setPublicStats] = useState<PublicStatsData[]>([]);
  const [activities, setActivities] = useState<ActivitiesData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeChart, setActiveChart] = useState<"public" | "activities">("public");

  useEffect(() => {
    fetchData();
  }, [unitId]);

  const fetchData = async () => {
    setIsLoading(true);
    
    const [publicStatsRes, activitiesRes] = await Promise.all([
      supabase
        .from("public_stats")
        .select("report_month, total_members, total_jamaats")
        .eq("unit_id", unitId)
        .order("report_month", { ascending: true })
        .limit(12),
      supabase
        .from("activities_report")
        .select("report_date, taleem_sessions, gasht_count")
        .eq("unit_id", unitId)
        .order("report_date", { ascending: true })
        .limit(12),
    ]);

    if (publicStatsRes.data) {
      setPublicStats(publicStatsRes.data);
    }
    if (activitiesRes.data) {
      setActivities(activitiesRes.data);
    }
    
    setIsLoading(false);
  };

  const formatPublicStatsData = () => {
    return publicStats.map(stat => ({
      month: new Date(stat.report_month).toLocaleDateString('en-US', { month: 'short', year: '2-digit' }),
      members: stat.total_members || 0,
      jamaats: stat.total_jamaats || 0,
    }));
  };

  const formatActivitiesData = () => {
    return activities.map(activity => ({
      date: new Date(activity.report_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      taleem: activity.taleem_sessions || 0,
      gasht: activity.gasht_count || 0,
    }));
  };

  if (isLoading) {
    return (
      <Card className="card-white">
        <CardContent className="flex items-center justify-center h-[300px]">
          <Loader2 className="w-6 h-6 animate-spin text-amber-500" />
        </CardContent>
      </Card>
    );
  }

  const publicData = formatPublicStatsData();
  const activitiesData = formatActivitiesData();
  const hasPublicData = publicData.length > 0;
  const hasActivitiesData = activitiesData.length > 0;

  return (
    <Card className="card-white">
      <CardHeader className="pb-2">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <CardTitle className="text-lg flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-amber-500" />
            Data Trends
          </CardTitle>
          <Tabs value={activeChart} onValueChange={(v) => setActiveChart(v as any)}>
            <TabsList className="h-8">
              <TabsTrigger value="public" className="text-xs px-3">
                Public Stats
              </TabsTrigger>
              <TabsTrigger value="activities" className="text-xs px-3">
                Activities
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </CardHeader>
      <CardContent>
        {activeChart === "public" ? (
          hasPublicData ? (
            <ChartContainer config={chartConfig} className="h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={publicData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis 
                    dataKey="month" 
                    tick={{ fontSize: 11 }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis 
                    tick={{ fontSize: 11 }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Legend />
                  <Line 
                    type="monotone" 
                    dataKey="members" 
                    name="Members"
                    stroke="hsl(var(--chart-1))" 
                    strokeWidth={2}
                    dot={{ fill: "hsl(var(--chart-1))" }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="jamaats"
                    name="Jamaats" 
                    stroke="hsl(var(--chart-2))" 
                    strokeWidth={2}
                    dot={{ fill: "hsl(var(--chart-2))" }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </ChartContainer>
          ) : (
            <div className="h-[250px] flex flex-col items-center justify-center text-muted-foreground">
              <BarChart3 className="w-12 h-12 mb-2 opacity-30" />
              <p>No public stats data available</p>
              <p className="text-sm">Submit reports to see trends</p>
            </div>
          )
        ) : hasActivitiesData ? (
          <ChartContainer config={chartConfig} className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={activitiesData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis 
                  dataKey="date" 
                  tick={{ fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis 
                  tick={{ fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Legend />
                <Bar 
                  dataKey="taleem"
                  name="Taleem"
                  fill="hsl(var(--chart-3))" 
                  radius={[4, 4, 0, 0]}
                />
                <Bar 
                  dataKey="gasht"
                  name="Gasht"
                  fill="hsl(var(--chart-4))" 
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </ChartContainer>
        ) : (
          <div className="h-[250px] flex flex-col items-center justify-center text-muted-foreground">
            <BarChart3 className="w-12 h-12 mb-2 opacity-30" />
            <p>No activities data available</p>
            <p className="text-sm">Submit reports to see trends</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
