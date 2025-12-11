import { LockKeyhole, Users, Eye, Shield } from "lucide-react";
import { cn } from "@/lib/utils";

interface DataPageCardProps {
  page: "public" | "activities" | "mashwara";
  title: string;
  description: string;
  accessLevel: string;
  onClick?: () => void;
  delay?: number;
}

const pageConfig = {
  public: {
    icon: Eye,
    gradient: "from-level-global/20 to-level-country/20",
    borderColor: "border-level-global/30 hover:border-level-global",
    iconBg: "bg-level-global/10 text-level-global",
  },
  activities: {
    icon: Users,
    gradient: "from-level-district/20 to-level-upazila/20",
    borderColor: "border-level-district/30 hover:border-level-district",
    iconBg: "bg-level-district/10 text-level-district",
  },
  mashwara: {
    icon: Shield,
    gradient: "from-level-unit/20 to-accent/20",
    borderColor: "border-level-unit/30 hover:border-level-unit",
    iconBg: "bg-level-unit/10 text-level-unit",
  },
};

export function DataPageCard({ page, title, description, accessLevel, onClick, delay = 0 }: DataPageCardProps) {
  const config = pageConfig[page];
  const Icon = config.icon;

  return (
    <button
      onClick={onClick}
      className={cn(
        "group relative overflow-hidden rounded-2xl p-6 text-left transition-all duration-300",
        "bg-gradient-to-br", config.gradient,
        "border-2", config.borderColor,
        "hover:shadow-card hover:-translate-y-1",
        "animate-fade-up opacity-0"
      )}
      style={{ animationDelay: `${delay}ms`, animationFillMode: "forwards" }}
    >
      {/* Decorative pattern */}
      <div className="absolute inset-0 geometric-pattern opacity-30" />
      
      <div className="relative z-10">
        <div className={cn(
          "inline-flex items-center justify-center w-12 h-12 rounded-xl mb-4",
          config.iconBg
        )}>
          <Icon className="w-6 h-6" />
        </div>

        <h3 className="font-display text-xl font-semibold text-foreground mb-2">
          {title}
        </h3>
        
        <p className="text-muted-foreground text-sm mb-4 line-clamp-2">
          {description}
        </p>

        <div className="flex items-center gap-2 text-xs">
          <LockKeyhole className="w-3.5 h-3.5 text-muted-foreground" />
          <span className="text-muted-foreground">{accessLevel}</span>
        </div>
      </div>

      {/* Hover glow effect */}
      <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 bg-gradient-to-t from-background/50 to-transparent" />
    </button>
  );
}
