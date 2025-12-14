import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, Legend
} from "recharts";
import { 
  BarChart3, PieChart as PieChartIcon, TrendingUp, Users, 
  Building, Calendar, RefreshCw, Loader2, Download, ChevronDown
} from "lucide-react";

interface UnitStats {
  unit_id: string;
  unit_name: string;
  unit_level: string;
  total_members: number;
  total_jamaats: number;
  activities_count: number;
  mashwara_count: number;
}

interface LevelStats {
  level: string;
  count: number;
  total_members: number;
  total_jamaats: number;
}

const COLORS = ['#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#ef4444', '#06b6d4', '#ec4899', '#f97316'];

const levelLabels: Record<string, string> = {
  country: "দেশ",
  division: "বিভাগ",
  district: "জেলা",
  upazila: "উপজেলা",
  union: "ইউনিয়ন",
  village: "গ্রাম",
  unit: "ইউনিট"
};

export function UnitWiseStatistics() {
  const [isLoading, setIsLoading] = useState(true);
  const [unitStats, setUnitStats] = useState<UnitStats[]>([]);
  const [levelStats, setLevelStats] = useState<LevelStats[]>([]);
  const [selectedLevel, setSelectedLevel] = useState<string>("all");
  const [chartView, setChartView] = useState<"bar" | "pie" | "trend">("bar");

  useEffect(() => {
    fetchStatistics();
  }, []);

  const fetchStatistics = async () => {
    setIsLoading(true);
    
    // Fetch units with their stats
    const { data: units } = await supabase
      .from("units")
      .select("id, name, level")
      .neq("level", "global")
      .order("level");

    if (!units) {
      setIsLoading(false);
      return;
    }

    // Fetch public stats
    const { data: publicStats } = await supabase
      .from("public_stats")
      .select("unit_id, total_members, total_jamaats");

    // Fetch activities count
    const { data: activities } = await supabase
      .from("activities_report")
      .select("unit_id");

    // Fetch mashwara count
    const { data: mashwara } = await supabase
      .from("internal_mashwara")
      .select("unit_id");

    // Calculate unit stats
    const stats: UnitStats[] = units.map(unit => {
      const unitPublicStats = publicStats?.filter(s => s.unit_id === unit.id) || [];
      const latestStats = unitPublicStats[unitPublicStats.length - 1];
      const unitActivities = activities?.filter(a => a.unit_id === unit.id) || [];
      const unitMashwara = mashwara?.filter(m => m.unit_id === unit.id) || [];

      return {
        unit_id: unit.id,
        unit_name: unit.name,
        unit_level: unit.level,
        total_members: latestStats?.total_members || 0,
        total_jamaats: latestStats?.total_jamaats || 0,
        activities_count: unitActivities.length,
        mashwara_count: unitMashwara.length
      };
    });

    setUnitStats(stats);

    // Calculate level-wise statistics
    const levelMap = new Map<string, LevelStats>();
    stats.forEach(s => {
      const existing = levelMap.get(s.unit_level);
      if (existing) {
        existing.count++;
        existing.total_members += s.total_members;
        existing.total_jamaats += s.total_jamaats;
      } else {
        levelMap.set(s.unit_level, {
          level: s.unit_level,
          count: 1,
          total_members: s.total_members,
          total_jamaats: s.total_jamaats
        });
      }
    });

    setLevelStats(Array.from(levelMap.values()));
    setIsLoading(false);
  };

  const filteredStats = selectedLevel === "all" 
    ? unitStats 
    : unitStats.filter(s => s.unit_level === selectedLevel);

  const topUnits = [...filteredStats]
    .sort((a, b) => b.total_members - a.total_members)
    .slice(0, 10);

  const pieData = levelStats.map((l, i) => ({
    name: levelLabels[l.level] || l.level,
    value: l.count,
    color: COLORS[i % COLORS.length]
  }));

  const totalMembers = unitStats.reduce((sum, u) => sum + u.total_members, 0);
  const totalJamaats = unitStats.reduce((sum, u) => sum + u.total_jamaats, 0);
  const totalUnits = unitStats.length;

  if (isLoading) {
    return (
      <Card className="card-white">
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="card-white">
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-amber-500/10 flex items-center justify-center">
                <Building className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{totalUnits}</p>
                <p className="text-xs text-muted-foreground">মোট ইউনিট</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="card-white">
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-green-500/10 flex items-center justify-center">
                <Users className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{totalMembers.toLocaleString()}</p>
                <p className="text-xs text-muted-foreground">মোট সদস্য</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="card-white">
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-sky-500/10 flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-sky-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{totalJamaats.toLocaleString()}</p>
                <p className="text-xs text-muted-foreground">মোট জামাআত</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="card-white">
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-purple-500/10 flex items-center justify-center">
                <Calendar className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{levelStats.length}</p>
                <p className="text-xs text-muted-foreground">স্তর</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Chart Card */}
      <Card className="card-white">
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-amber-500" />
              ইউনিট ওয়াইজ স্ট্যাটিস্টিক্স
            </CardTitle>
            <div className="flex items-center gap-2">
              <Select value={selectedLevel} onValueChange={setSelectedLevel}>
                <SelectTrigger className="w-[140px]">
                  <SelectValue placeholder="সব লেভেল" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">সব লেভেল</SelectItem>
                  {levelStats.map(l => (
                    <SelectItem key={l.level} value={l.level}>
                      {levelLabels[l.level] || l.level} ({l.count})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button variant="outline" size="icon" onClick={fetchStatistics}>
                <RefreshCw className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {/* Chart Type Tabs */}
          <Tabs value={chartView} onValueChange={(v) => setChartView(v as any)} className="mb-4">
            <TabsList>
              <TabsTrigger value="bar" className="gap-2">
                <BarChart3 className="w-4 h-4" />
                বার চার্ট
              </TabsTrigger>
              <TabsTrigger value="pie" className="gap-2">
                <PieChartIcon className="w-4 h-4" />
                পাই চার্ট
              </TabsTrigger>
              <TabsTrigger value="trend" className="gap-2">
                <TrendingUp className="w-4 h-4" />
                ট্রেন্ড
              </TabsTrigger>
            </TabsList>
          </Tabs>

          {chartView === "bar" && (
            <div className="h-[350px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topUnits} margin={{ top: 20, right: 30, left: 0, bottom: 60 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis 
                    dataKey="unit_name" 
                    angle={-45} 
                    textAnchor="end" 
                    height={80}
                    tick={{ fontSize: 10 }}
                    stroke="hsl(var(--muted-foreground))"
                  />
                  <YAxis stroke="hsl(var(--muted-foreground))" />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--background))', 
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px'
                    }}
                  />
                  <Legend />
                  <Bar dataKey="total_members" name="সদস্য" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="total_jamaats" name="জামাআত" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {chartView === "pie" && (
            <div className="h-[350px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                    outerRadius={120}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}

          {chartView === "trend" && (
            <div className="h-[350px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={levelStats} margin={{ top: 20, right: 30, left: 0, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis 
                    dataKey="level" 
                    tickFormatter={(v) => levelLabels[v] || v}
                    stroke="hsl(var(--muted-foreground))"
                  />
                  <YAxis stroke="hsl(var(--muted-foreground))" />
                  <Tooltip 
                    labelFormatter={(v) => levelLabels[v as string] || v}
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--background))', 
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px'
                    }}
                  />
                  <Legend />
                  <Line 
                    type="monotone" 
                    dataKey="total_members" 
                    name="সদস্য" 
                    stroke="#f59e0b" 
                    strokeWidth={2}
                    dot={{ fill: '#f59e0b' }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="count" 
                    name="ইউনিট সংখ্যা" 
                    stroke="#3b82f6" 
                    strokeWidth={2}
                    dot={{ fill: '#3b82f6' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Level-wise Summary Table */}
      <Card className="card-white">
        <CardHeader>
          <CardTitle className="text-base">স্তর অনুযায়ী সারাংশ</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2 px-3 text-sm font-semibold text-muted-foreground">স্তর</th>
                  <th className="text-right py-2 px-3 text-sm font-semibold text-muted-foreground">ইউনিট</th>
                  <th className="text-right py-2 px-3 text-sm font-semibold text-muted-foreground">সদস্য</th>
                  <th className="text-right py-2 px-3 text-sm font-semibold text-muted-foreground">জামাআত</th>
                </tr>
              </thead>
              <tbody>
                {levelStats.map((level, i) => (
                  <tr key={level.level} className="border-b last:border-0 hover:bg-secondary/30">
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2">
                        <div 
                          className="w-3 h-3 rounded-full" 
                          style={{ backgroundColor: COLORS[i % COLORS.length] }}
                        />
                        <span className="font-medium">{levelLabels[level.level] || level.level}</span>
                      </div>
                    </td>
                    <td className="text-right py-3 px-3 font-semibold">{level.count}</td>
                    <td className="text-right py-3 px-3">{level.total_members.toLocaleString()}</td>
                    <td className="text-right py-3 px-3">{level.total_jamaats.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-secondary/30 font-semibold">
                  <td className="py-3 px-3">মোট</td>
                  <td className="text-right py-3 px-3">{totalUnits}</td>
                  <td className="text-right py-3 px-3">{totalMembers.toLocaleString()}</td>
                  <td className="text-right py-3 px-3">{totalJamaats.toLocaleString()}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Top Performing Units */}
      <Card className="card-white">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-green-500" />
            শীর্ষ ১০ ইউনিট (সদস্য সংখ্যা অনুযায়ী)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {topUnits.map((unit, i) => (
              <div 
                key={unit.unit_id} 
                className="flex items-center justify-between p-3 rounded-lg bg-secondary/30 hover:bg-secondary/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-amber-500/10 flex items-center justify-center text-sm font-bold text-amber-600">
                    {i + 1}
                  </div>
                  <div>
                    <p className="font-medium text-foreground">{unit.unit_name}</p>
                    <p className="text-xs text-muted-foreground">
                      {levelLabels[unit.unit_level] || unit.unit_level}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4 text-sm">
                  <div className="text-right">
                    <p className="font-semibold text-foreground">{unit.total_members}</p>
                    <p className="text-xs text-muted-foreground">সদস্য</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-green-600">{unit.total_jamaats}</p>
                    <p className="text-xs text-muted-foreground">জামাআত</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}