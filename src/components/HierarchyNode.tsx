import { ChevronRight, Globe, Flag, MapPin, Building, Home, Users, Landmark } from "lucide-react";
import { cn } from "@/lib/utils";

interface HierarchyNodeProps {
  level: string;
  name: string;
  count?: number;
  isActive?: boolean;
  onClick?: () => void;
  delay?: number;
}

const levelConfig: Record<string, { icon: React.ElementType; colorClass: string }> = {
  global: { icon: Globe, colorClass: "text-amber-500 bg-amber-500/10" },
  country: { icon: Flag, colorClass: "text-amber-600 bg-amber-600/10" },
  division: { icon: MapPin, colorClass: "text-sky-600 bg-sky-600/10" },
  district: { icon: Building, colorClass: "text-sky-700 bg-sky-700/10" },
  upazila: { icon: Building, colorClass: "text-sky-800 bg-sky-800/10" },
  union: { icon: Home, colorClass: "text-gray-600 bg-gray-600/10" },
  village: { icon: Users, colorClass: "text-gray-700 bg-gray-700/10" },
  unit: { icon: Landmark, colorClass: "text-gray-800 bg-gray-800/10" },
};

export function HierarchyNode({ level, name, count, isActive, onClick, delay = 0 }: HierarchyNodeProps) {
  const config = levelConfig[level] || levelConfig.unit;
  const Icon = config.icon;

  return (
    <button
      onClick={onClick}
      className={cn(
        "group flex items-center gap-3 p-4 rounded-xl transition-all duration-300 w-full text-left",
        "animate-fade-up opacity-0",
        isActive 
          ? "card-dark" 
          : "card-white hover:shadow-card hover:-translate-y-0.5"
      )}
      style={{ animationDelay: `${delay}ms`, animationFillMode: "forwards" }}
    >
      <div className={cn(
        "flex items-center justify-center w-10 h-10 rounded-lg transition-colors",
        isActive ? "bg-white/20 text-white" : config.colorClass
      )}>
        <Icon className="w-5 h-5" />
      </div>
      
      <div className="flex-1 min-w-0">
        <p className={cn(
          "text-xs font-semibold uppercase tracking-wide",
          isActive ? "text-white/70" : "text-muted-foreground"
        )}>
          {level}
        </p>
        <p className={cn(
          "font-bold truncate",
          isActive ? "text-white" : "text-foreground"
        )}>
          {name}
        </p>
      </div>

      {count !== undefined && (
        <span className={cn(
          "text-sm font-semibold px-2.5 py-1 rounded-full",
          isActive ? "bg-white/20 text-white" : "bg-secondary text-secondary-foreground"
        )}>
          {count}
        </span>
      )}

      <ChevronRight className={cn(
        "w-5 h-5 transition-transform group-hover:translate-x-1",
        isActive ? "text-white/70" : "text-muted-foreground"
      )} />
    </button>
  );
}
