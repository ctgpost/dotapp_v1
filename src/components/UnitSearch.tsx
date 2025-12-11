import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Search, Globe, Flag, MapPin, Building, Home, Users, Landmark, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface Unit {
  id: string;
  name: string;
  level: string;
  parent_id: string | null;
  description: string | null;
}

interface UnitSearchProps {
  onSelectUnit: (unit: Unit) => void;
  selectedUnitId?: string;
}

const levelIcons: Record<string, React.ElementType> = {
  global: Globe,
  country: Flag,
  division: MapPin,
  district: Building,
  upazila: Building,
  union: Home,
  village: Users,
  unit: Landmark,
};

const levelColors: Record<string, string> = {
  global: "text-amber-500 bg-amber-500/10",
  country: "text-amber-600 bg-amber-600/10",
  division: "text-sky-500 bg-sky-500/10",
  district: "text-sky-600 bg-sky-600/10",
  upazila: "text-sky-700 bg-sky-700/10",
  union: "text-gray-500 bg-gray-500/10",
  village: "text-gray-600 bg-gray-600/10",
  unit: "text-gray-700 bg-gray-700/10",
};

export function UnitSearch({ onSelectUnit, selectedUnitId }: UnitSearchProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [units, setUnits] = useState<Unit[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const fetchUnits = async () => {
      setIsLoading(true);
      let query = supabase.from("units").select("*").order("level");
      
      if (searchQuery.trim()) {
        query = query.ilike("name", `%${searchQuery}%`);
      }
      
      const { data } = await query.limit(20);
      setUnits((data as Unit[]) || []);
      setIsLoading(false);
    };

    const debounce = setTimeout(fetchUnits, 300);
    return () => clearTimeout(debounce);
  }, [searchQuery]);

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Search any unit globally..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10"
        />
      </div>

      <div className="space-y-2 max-h-80 overflow-y-auto">
        {isLoading ? (
          <div className="text-center py-8 text-muted-foreground">Loading...</div>
        ) : units.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            {searchQuery ? "No units found" : "Start typing to search units"}
          </div>
        ) : (
          units.map((unit) => {
            const Icon = levelIcons[unit.level] || Landmark;
            const colorClass = levelColors[unit.level] || levelColors.unit;
            const isSelected = selectedUnitId === unit.id;

            return (
              <button
                key={unit.id}
                onClick={() => onSelectUnit(unit)}
                className={cn(
                  "w-full flex items-center gap-3 p-3 rounded-xl transition-all",
                  isSelected 
                    ? "card-dark" 
                    : "bg-secondary/50 hover:bg-secondary"
                )}
              >
                <div className={cn(
                  "flex items-center justify-center w-10 h-10 rounded-lg",
                  isSelected ? "bg-white/20 text-white" : colorClass
                )}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="flex-1 text-left">
                  <p className={cn(
                    "text-xs font-semibold uppercase tracking-wide",
                    isSelected ? "text-white/70" : "text-muted-foreground"
                  )}>
                    {unit.level}
                  </p>
                  <p className={cn(
                    "font-semibold",
                    isSelected ? "text-white" : "text-foreground"
                  )}>
                    {unit.name}
                  </p>
                </div>
                <ChevronRight className={cn(
                  "w-4 h-4",
                  isSelected ? "text-white/70" : "text-muted-foreground"
                )} />
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
