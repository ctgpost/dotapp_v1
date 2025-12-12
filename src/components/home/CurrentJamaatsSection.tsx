import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useOfflineData } from "@/hooks/use-offline-data";
import { Globe, MapPin, Users, Loader2, WifiOff } from "lucide-react";

interface CurrentJamaat {
  id: string;
  jamaat_type: string;
  destination_country: string | null;
  destination_district: string | null;
  destination_location: string | null;
  sathi_count: number;
  jimmadar_name: string | null;
  start_date: string;
}

const typeLabels: Record<string, string> = { "3_days": "৩ দিন", "40_days": "৪০ দিন", "4_months": "৪ মাস", "year": "১ বছর" };
const typeColors: Record<string, string> = { "3_days": "bg-blue-100 text-blue-700", "40_days": "bg-green-100 text-green-700", "4_months": "bg-orange-100 text-orange-700", "year": "bg-purple-100 text-purple-700" };

export function CurrentJamaatsSection() {
  const [jamaats, setJamaats] = useState<CurrentJamaat[]>([]);
  const [loading, setLoading] = useState(true);
  const [fromCache, setFromCache] = useState(false);
  const [stats, setStats] = useState({ total: 0, countries: 0, totalSathi: 0 });
  const { fetchCurrentJamaats } = useOfflineData();

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const result = await fetchCurrentJamaats();
      if (result.data) {
        const jamaatData = result.data as CurrentJamaat[];
        setJamaats(jamaatData);
        setFromCache(result.fromCache);
        const countries = new Set(jamaatData.map(j => j.destination_country).filter(Boolean));
        setStats({ total: jamaatData.length, countries: countries.size, totalSathi: jamaatData.reduce((sum, j) => sum + (j.sathi_count || 0), 0) });
      }
    } catch (error) { console.error("Error:", error); } finally { setLoading(false); }
  };

  if (loading) {
    return (
      <Card className="bg-white/95 backdrop-blur shadow-lg border-0">
        <CardHeader className="pb-2"><CardTitle className="text-lg flex items-center gap-2"><Globe className="h-5 w-5 text-blue-600" />চলমান জামাতসমূহ</CardTitle></CardHeader>
        <CardContent className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-blue-500" /></CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white/95 backdrop-blur shadow-lg border-0">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-center gap-2"><Globe className="h-5 w-5 text-blue-600" />চলমান জামাতসমূহ{fromCache && <WifiOff className="h-3 w-3 text-yellow-500" />}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-3 gap-2 mb-4">
          <div className="text-center p-2 bg-blue-50 rounded-lg"><p className="text-xl font-bold text-blue-700">{stats.total}</p><p className="text-xs text-muted-foreground">মোট জামাত</p></div>
          <div className="text-center p-2 bg-green-50 rounded-lg"><p className="text-xl font-bold text-green-700">{stats.countries}</p><p className="text-xs text-muted-foreground">দেশ</p></div>
          <div className="text-center p-2 bg-orange-50 rounded-lg"><p className="text-xl font-bold text-orange-700">{stats.totalSathi}</p><p className="text-xs text-muted-foreground">মোট সাথী</p></div>
        </div>
        <div className="space-y-2 max-h-[200px] overflow-y-auto">
          {jamaats.length === 0 ? <p className="text-muted-foreground text-sm text-center py-4">কোন চলমান জামাত নেই</p> : jamaats.slice(0, 5).map((jamaat) => (
            <div key={jamaat.id} className="p-2 bg-gradient-to-r from-blue-50 to-cyan-50 rounded-lg">
              <div className="flex items-center justify-between mb-1">
                <Badge className={`text-xs ${typeColors[jamaat.jamaat_type] || "bg-gray-100"}`}>{typeLabels[jamaat.jamaat_type] || jamaat.jamaat_type}</Badge>
                <div className="flex items-center gap-1 text-xs text-muted-foreground"><Users className="h-3 w-3" />{jamaat.sathi_count} সাথী</div>
              </div>
              <div className="flex items-center gap-1 text-sm"><MapPin className="h-3 w-3 text-muted-foreground" /><span className="truncate">{[jamaat.destination_location, jamaat.destination_district, jamaat.destination_country].filter(Boolean).join(", ") || "অজানা"}</span></div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
