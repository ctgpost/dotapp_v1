import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import { Users, Loader2, Check, Plus, Search } from "lucide-react";

interface Unit {
  id: string;
  name: string;
  level: string;
  description: string | null;
  parent_id: string | null;
}

interface UnitMember {
  id: string;
  unit_id: string;
  user_id: string;
}

export function UnitJoinPanel() {
  const { user } = useAuth();
  const [units, setUnits] = useState<Unit[]>([]);
  const [joinedUnits, setJoinedUnits] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isJoining, setIsJoining] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [joiningUnitId, setJoiningUnitId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    fetchUnitsAndMembership();
  }, [user]);

  const fetchUnitsAndMembership = async () => {
    try {
      setIsLoading(true);

      // Fetch all units
      const { data: unitsData, error: unitsError } = await supabase
        .from("units")
        .select("id, name, level, description, parent_id")
        .neq("level", "global")
        .order("level", { ascending: true })
        .order("name", { ascending: true });

      if (unitsError) throw unitsError;

      // Fetch user's joined units
      const { data: membershipData, error: memberError } = await supabase
        .from("unit_members")
        .select("unit_id")
        .eq("user_id", user!.id);

      if (memberError) throw memberError;

      setUnits(unitsData || []);
      setJoinedUnits((membershipData || []).map(m => m.unit_id));
    } catch (error) {
      console.error("Error fetching units:", error);
      toast({
        title: "Error",
        description: "Failed to load units",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleJoinUnit = async (unitId: string) => {
    if (!user) return;

    try {
      setIsJoining(true);
      setJoiningUnitId(unitId);

      const { error } = await supabase
        .from("unit_members")
        .insert([
          {
            user_id: user.id,
            unit_id: unitId,
            is_new: true,
          },
        ]);

      if (error) throw error;

      setJoinedUnits([...joinedUnits, unitId]);
      toast({
        title: "Success",
        description: "আপনি সফলভাবে ইউনিটে যুক্ত হয়েছেন। ইউনিটের আমীর ও শুরা সদস্যরা আপনার প্রবেশের খবর পাবেন।",
      });
    } catch (error: any) {
      console.error("Error joining unit:", error);
      toast({
        title: "Error",
        description: error?.message || "ইউনিটে যুক্ত হতে ব্যর্থ হয়েছে",
        variant: "destructive",
      });
    } finally {
      setIsJoining(false);
      setJoiningUnitId(null);
    }
  };

  const getLevelLabel = (level: string): string => {
    const labels: { [key: string]: string } = {
      global: "বৈশ্বিক",
      country: "দেশ",
      division: "বিভাগ",
      district: "জেলা",
      upazila: "উপজেলা",
      union: "ইউনিয়ন",
      village: "গ্রাম",
      unit: "হালকা/মসজিদ",
    };
    return labels[level] || level;
  };

  const filteredUnits = units.filter((unit) => {
    const searchLower = searchTerm.toLowerCase();
    return (
      unit.name.toLowerCase().includes(searchLower) ||
      getLevelLabel(unit.level).toLowerCase().includes(searchLower)
    );
  });

  const notJoinedUnits = filteredUnits.filter(
    (unit) => !joinedUnits.includes(unit.id)
  );

  const joinedUnitsList = filteredUnits.filter((unit) =>
    joinedUnits.includes(unit.id)
  );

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
    <Card className="card-white">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Users className="w-5 h-5 text-amber-500" />
          ইউনিটে যোগ দিন
        </CardTitle>
        <p className="text-sm text-muted-foreground mt-2">
          যেকোনো ইউনিটে যোগ দিন এবং সেই ইউনিটের আমীর ও শুরা সদস্যদের সাথে যোগাযোগ করুন
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Search Box */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="ইউনিট খুঁজুন..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>

        {/* Already Joined Units */}
        {joinedUnitsList.length > 0 && (
          <div className="space-y-2">
            <p className="font-semibold text-sm text-green-600">
              যুক্ত হয়েছেন ({joinedUnitsList.length})
            </p>
            <div className="space-y-2">
              {joinedUnitsList.map((unit) => (
                <div
                  key={unit.id}
                  className="flex items-center justify-between p-3 rounded-lg bg-green-50 border border-green-200"
                >
                  <div className="flex-1">
                    <p className="font-medium text-foreground">{unit.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {getLevelLabel(unit.level)}
                      {unit.description && ` • ${unit.description}`}
                    </p>
                  </div>
                  <Check className="w-5 h-5 text-green-600" />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Available Units to Join */}
        {notJoinedUnits.length > 0 && (
          <div className="space-y-2">
            <p className="font-semibold text-sm text-muted-foreground">
              যোগ দিতে পারবেন ({notJoinedUnits.length})
            </p>
            <div className="space-y-2">
              {notJoinedUnits.map((unit) => (
                <div
                  key={unit.id}
                  className="flex items-center justify-between p-3 rounded-lg border hover:bg-accent transition-colors"
                >
                  <div className="flex-1">
                    <p className="font-medium text-foreground">{unit.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {getLevelLabel(unit.level)}
                      {unit.description && ` • ${unit.description}`}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleJoinUnit(unit.id)}
                    disabled={isJoining && joiningUnitId === unit.id}
                    className="gap-2"
                  >
                    {isJoining && joiningUnitId === unit.id ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        যুক্ত হচ্ছে...
                      </>
                    ) : (
                      <>
                        <Plus className="w-4 h-4" />
                        যোগ দিন
                      </>
                    )}
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* No Units Available */}
        {filteredUnits.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            <Users className="w-10 h-10 mx-auto mb-2 opacity-30" />
            <p>
              {searchTerm ? "কোনো ইউনিট পাওয়া যায়নি" : "কোনো ইউনিট নেই"}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
