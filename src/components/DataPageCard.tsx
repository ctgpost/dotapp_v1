import { LockKeyhole, Users, Eye, Shield } from "lucide-react";
import { cn } from "@/lib/utils";

interface DataPageCardProps {
  page: "public" | "activities" | "mashwara";
  title: string;
  description: string;
  accessLevel: string;
  onClick?: () => void;
  delay?: number;
  variant?: "light" | "dark";
}

const pageConfig = {
  public: {
    icon: Eye,
    iconBg: "bg-amber-500/10 text-amber-500",
  },
  activities: {
    icon: Users,
    iconBg: "bg-sky-500/10 text-sky-600",
  },
  mashwara: {
    icon: Shield,
    iconBg: "bg-gray-800/10 text-gray-800",
  },
};

export function DataPageCard({ page, title, description, accessLevel, onClick, delay = 0, variant = "light" }: DataPageCardProps) {
  const config = pageConfig[page];
  const Icon = config.icon;
  const isDark = variant === "dark";

  return (
    <button
      onClick={onClick}
      className={cn(
        "group relative overflow-hidden rounded-xl p-6 text-left transition-all duration-300",
        "hover:-translate-y-1",
        isDark ? "card-dark" : "card-white hover:shadow-card",
        "animate-fade-up opacity-0"
      )}
      style={{ animationDelay: `${delay}ms`, animationFillMode: "forwards" }}
    >
      {/* Decorative pattern */}
      <div className="absolute inset-0 geometric-pattern opacity-30" />
      
      <div className="relative z-10">
        <div className={cn(
          "inline-flex items-center justify-center w-12 h-12 rounded-xl mb-4",
          isDark ? "bg-white/10 text-white" : config.iconBg
        )}>
          <Icon className="w-6 h-6" />
        </div>

        <h3 className={cn(
          "text-xl font-bold mb-2",
          isDark ? "text-white" : "text-foreground"
        )}>
          {title}
        </h3>
        
        <p className={cn(
          "text-sm mb-4 line-clamp-2",
          isDark ? "text-white/70" : "text-muted-foreground"
        )}>
          {description}
        </p>

        <div className="flex items-center gap-2 text-xs">
          <LockKeyhole className={cn(
            "w-3.5 h-3.5",
            isDark ? "text-white/50" : "text-muted-foreground"
          )} />
          <span className={isDark ? "text-white/50" : "text-muted-foreground"}>
            {accessLevel}
          </span>
        </div>
      </div>
    </button>
  );
}
