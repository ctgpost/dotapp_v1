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
  global: { icon: Globe, colorClass: "text-level-global bg-level-global/10" },
  country: { icon: Flag, colorClass: "text-level-country bg-level-country/10" },
  division: { icon: MapPin, colorClass: "text-level-division bg-level-division/10" },
  district: { icon: Building, colorClass: "text-level-district bg-level-district/10" },
  upazila: { icon: Building, colorClass: "text-level-upazila bg-level-upazila/10" },
  union: { icon: Home, colorClass: "text-level-union bg-level-union/10" },
  village: { icon: Users, colorClass: "text-level-village bg-level-village/10" },
  unit: { icon: Landmark, colorClass: "text-level-unit bg-level-unit/10" },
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
          ? "bg-primary text-primary-foreground shadow-card" 
          : "bg-card hover:shadow-soft border border-border/50 hover:border-primary/30"
      )}
      style={{ animationDelay: `${delay}ms`, animationFillMode: "forwards" }}
    >
      <div className={cn(
        "flex items-center justify-center w-10 h-10 rounded-lg transition-colors",
        isActive ? "bg-primary-foreground/20" : config.colorClass
      )}>
        <Icon className="w-5 h-5" />
      </div>
      
      <div className="flex-1 min-w-0">
        <p className={cn(
          "text-xs font-medium uppercase tracking-wide",
          isActive ? "text-primary-foreground/70" : "text-muted-foreground"
        )}>
          {level}
        </p>
        <p className={cn(
          "font-display font-semibold truncate",
          isActive ? "text-primary-foreground" : "text-foreground"
        )}>
          {name}
        </p>
      </div>

      {count !== undefined && (
        <span className={cn(
          "text-sm font-medium px-2 py-1 rounded-full",
          isActive ? "bg-primary-foreground/20 text-primary-foreground" : "bg-secondary text-secondary-foreground"
        )}>
          {count}
        </span>
      )}

      <ChevronRight className={cn(
        "w-5 h-5 transition-transform group-hover:translate-x-1",
        isActive ? "text-primary-foreground/70" : "text-muted-foreground"
      )} />
    </button>
  );
}
