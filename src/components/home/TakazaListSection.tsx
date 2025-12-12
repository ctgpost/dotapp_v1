import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { ClipboardList, Target, Users, BookOpen, Loader2 } from "lucide-react";

interface Takaza {
  id: string;
  title: string;
  description: string | null;
  target_count: number;
  current_count: number;
  takaza_type: string;
  is_active: boolean;
}

const typeLabels: Record<string, string> = {
  gasht: "গাশত",
  taleem: "তালীম",
  jamaat: "জামাত",
  other: "অন্যান্য"
};

const typeIcons: Record<string, React.ReactNode> = {
  gasht: <Users className="h-4 w-4" />,
  taleem: <BookOpen className="h-4 w-4" />,
  jamaat: <Target className="h-4 w-4" />,
  other: <ClipboardList className="h-4 w-4" />
};

export function TakazaListSection() {
  const [takazaList, setTakazaList] = useState<Takaza[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTakazaList();
  }, []);

  const fetchTakazaList = async () => {
    try {
      const { data, error } = await supabase
        .from("takaza_list")
        .select("*")
        .eq("is_active", true)
        .order("created_at", { ascending: false })
        .limit(5);

      if (error) throw error;
      setTakazaList(data || []);
    } catch (error) {
      console.error("Error fetching takaza list:", error);
    } finally {
      setLoading(false);
    }
  };

  const getProgress = (current: number, target: number) => {
    if (target === 0) return 0;
    return Math.min((current / target) * 100, 100);
  };

  if (loading) {
    return (
      <Card className="bg-white/95 backdrop-blur shadow-lg border-0">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg flex items-center gap-2">
            <ClipboardList className="h-5 w-5 text-amber-600" />
            চলমান তাকাজা তালিকা
          </CardTitle>
        </CardHeader>
        <CardContent className="flex justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-amber-500" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white/95 backdrop-blur shadow-lg border-0">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-center gap-2">
          <ClipboardList className="h-5 w-5 text-amber-600" />
          চলমান তাকাজা তালিকা
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {takazaList.length === 0 ? (
          <p className="text-muted-foreground text-sm text-center py-4">
            কোন চলমান তাকাজা নেই
          </p>
        ) : (
          takazaList.map((takaza) => (
            <div key={takaza.id} className="p-3 bg-gradient-to-r from-amber-50 to-orange-50 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  {typeIcons[takaza.takaza_type]}
                  <span className="font-medium text-sm">{takaza.title}</span>
                </div>
                <Badge variant="outline" className="text-xs">
                  {typeLabels[takaza.takaza_type] || takaza.takaza_type}
                </Badge>
              </div>
              {takaza.description && (
                <p className="text-xs text-muted-foreground mb-2">{takaza.description}</p>
              )}
              <div className="flex items-center gap-2">
                <div className="flex-1 bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-gradient-to-r from-amber-500 to-orange-500 h-2 rounded-full transition-all"
                    style={{ width: `${getProgress(takaza.current_count, takaza.target_count)}%` }}
                  />
                </div>
                <span className="text-xs font-medium">
                  {takaza.current_count}/{takaza.target_count}
                </span>
              </div>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
