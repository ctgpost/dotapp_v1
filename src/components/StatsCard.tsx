import { cn } from "@/lib/utils";
import { LucideIcon } from "lucide-react";

interface StatsCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  delay?: number;
  variant?: "light" | "dark";
}

export function StatsCard({ title, value, subtitle, icon: Icon, trend, delay = 0, variant = "light" }: StatsCardProps) {
  const isDark = variant === "dark";

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl p-6",
        "transition-all duration-300 hover:-translate-y-0.5",
        isDark ? "card-dark" : "card-white",
        "animate-fade-up opacity-0"
      )}
      style={{ animationDelay: `${delay}ms`, animationFillMode: "forwards" }}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className={cn(
            "text-sm font-semibold",
            isDark ? "text-white/70" : "text-muted-foreground"
          )}>
            {title}
          </p>
          <p className={cn(
            "mt-2 text-3xl font-bold",
            isDark ? "text-white" : "text-foreground"
          )}>
            {value}
          </p>
          {subtitle && (
            <p className={cn(
              "mt-1 text-sm",
              isDark ? "text-white/60" : "text-muted-foreground"
            )}>
              {subtitle}
            </p>
          )}
          {trend && (
            <p className={cn(
              "mt-2 text-sm font-semibold",
              trend.isPositive ? "text-emerald-500" : "text-destructive"
            )}>
              {trend.isPositive ? "+" : ""}{trend.value}% from last month
            </p>
          )}
        </div>
        <div className={cn(
          "flex items-center justify-center w-12 h-12 rounded-xl",
          isDark ? "bg-white/10 text-white" : "bg-amber-500/10 text-amber-500"
        )}>
          <Icon className="w-6 h-6" />
        </div>
      </div>

      {/* Subtle decorative element */}
      <div className={cn(
        "absolute -right-4 -bottom-4 w-24 h-24 rounded-full",
        isDark ? "bg-white/5" : "bg-amber-500/5"
      )} />
    </div>
  );
}
