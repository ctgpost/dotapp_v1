import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { BarChart3, Users, Award, Globe, Loader2 } from "lucide-react";

interface CategoryStat {
  id: string;
  category: string;
  region: string | null;
  count: number;
}

const categoryLabels: Record<string, { label: string; icon: React.ReactNode; color: string }> = {
  sathi_3days: { label: "৩ দিনের সাথী", icon: <Users className="h-5 w-5" />, color: "from-blue-500 to-blue-600" },
  sathi_40days: { label: "৪০ দিনের সাথী", icon: <Users className="h-5 w-5" />, color: "from-green-500 to-green-600" },
  jimmadar: { label: "জিম্মাদার", icon: <Award className="h-5 w-5" />, color: "from-orange-500 to-orange-600" },
  year_sathi: { label: "বছরের সাথী", icon: <Globe className="h-5 w-5" />, color: "from-purple-500 to-purple-600" },
  total_members: { label: "মোট সদস্য", icon: <Users className="h-5 w-5" />, color: "from-pink-500 to-pink-600" }
};

export function GlobalStatsSection() {
  const [stats, setStats] = useState<CategoryStat[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const { data, error } = await supabase
        .from("global_category_stats")
        .select("*")
        .eq("region", "global")
        .order("category");

      if (error) throw error;
      setStats(data || []);
    } catch (error) {
      console.error("Error fetching global stats:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Card className="bg-white/95 backdrop-blur shadow-lg border-0">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-indigo-600" />
            বিশ্বব্যাপী পরিসংখ্যান
          </CardTitle>
        </CardHeader>
        <CardContent className="flex justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-indigo-500" />
        </CardContent>
      </Card>
    );
  }

  // Default stats if none exist
  const displayStats = stats.length > 0 ? stats : [
    { id: "1", category: "sathi_3days", region: "global", count: 0 },
    { id: "2", category: "sathi_40days", region: "global", count: 0 },
    { id: "3", category: "jimmadar", region: "global", count: 0 },
    { id: "4", category: "year_sathi", region: "global", count: 0 }
  ];

  return (
    <Card className="bg-white/95 backdrop-blur shadow-lg border-0">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-indigo-600" />
          বিশ্বব্যাপী পরিসংখ্যান
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-3">
          {displayStats.map((stat) => {
            const config = categoryLabels[stat.category] || { 
              label: stat.category, 
              icon: <Users className="h-5 w-5" />, 
              color: "from-gray-500 to-gray-600" 
            };
            
            return (
              <div 
                key={stat.id} 
                className={`p-3 rounded-lg bg-gradient-to-br ${config.color} text-white`}
              >
                <div className="flex items-center gap-2 mb-1">
                  {config.icon}
                </div>
                <p className="text-2xl font-bold">{stat.count.toLocaleString()}</p>
                <p className="text-xs opacity-90">{config.label}</p>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
