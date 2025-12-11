import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { ChevronRight, Globe, Flag, MapPin, Building, Home, Users, Landmark } from "lucide-react";
import { cn } from "@/lib/utils";

interface SubUnitsListProps {
  parentUnitId: string;
  onSelectUnit: (unitId: string, unitName: string) => void;
}

interface Unit {
  id: string;
  name: string;
  level: string;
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

export function SubUnitsList({ parentUnitId, onSelectUnit }: SubUnitsListProps) {
  const [subUnits, setSubUnits] = useState<Unit[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchSubUnits = async () => {
      setIsLoading(true);
      const { data } = await supabase
        .from("units")
        .select("id, name, level")
        .eq("parent_id", parentUnitId)
        .order("name");
      
      setSubUnits((data as Unit[]) || []);
      setIsLoading(false);
    };

    if (parentUnitId) {
      fetchSubUnits();
    }
  }, [parentUnitId]);

  if (isLoading) {
    return <div className="text-center py-4 text-muted-foreground">Loading sub-units...</div>;
  }

  if (subUnits.length === 0) {
    return (
      <div className="text-center py-4 text-muted-foreground text-sm">
        No sub-units found under this unit.
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {subUnits.map((unit) => {
        const Icon = levelIcons[unit.level] || Landmark;
        const colorClass = levelColors[unit.level] || levelColors.unit;

        return (
          <button
            key={unit.id}
            onClick={() => onSelectUnit(unit.id, unit.name)}
            className="w-full flex items-center gap-3 p-3 rounded-xl card-white hover:shadow-card transition-all group"
          >
            <div className={cn("flex items-center justify-center w-10 h-10 rounded-lg", colorClass)}>
              <Icon className="w-5 h-5" />
            </div>
            <div className="flex-1 text-left">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {unit.level}
              </p>
              <p className="font-semibold text-foreground">{unit.name}</p>
            </div>
            <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:translate-x-1 transition-transform" />
          </button>
        );
      })}
    </div>
  );
}
