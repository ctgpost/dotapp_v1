import { Link, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import { Home, LayoutDashboard, User, Menu, X, LogOut } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { NotificationBell } from "@/components/NotificationBell";

const navItems = [
  { href: "/", label: "Home", icon: Home },
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/profile", label: "Profile", icon: User },
];

export function AppSidebar() {
  const location = useLocation();
  const { user, signOut, isAdmin } = useAuth();
  const [isCollapsed, setIsCollapsed] = useState(false);

  return (
    <>
      {/* Desktop Sidebar */}
      <aside 
        className={cn(
          "hidden md:flex flex-col fixed left-0 top-0 h-full z-40 transition-all duration-300",
          "bg-card/95 backdrop-blur-lg border-r border-border/50 shadow-soft",
          isCollapsed ? "w-16" : "w-56"
        )}
      >
        {/* Logo */}
        <div className="p-4 border-b border-border/50">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl btn-golden flex items-center justify-center flex-shrink-0">
              <span className="font-bold text-lg">T</span>
            </div>
            {!isCollapsed && (
              <span className="font-bold text-lg text-foreground">TablighManager</span>
            )}
          </Link>
        </div>

        {/* Toggle Button */}
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="absolute -right-3 top-20 w-6 h-6 rounded-full bg-card border border-border shadow-soft flex items-center justify-center hover:bg-secondary transition-colors"
        >
          {isCollapsed ? (
            <Menu className="w-3 h-3 text-muted-foreground" />
          ) : (
            <X className="w-3 h-3 text-muted-foreground" />
          )}
        </button>

        {/* Navigation */}
        <nav className="flex-1 p-2 space-y-1">
          {navItems.map((item) => {
            const isActive = location.pathname === item.href;
            const Icon = item.icon;
            
            return (
              <Link
                key={item.href}
                to={item.href}
                className={cn(
                  "flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-200",
                  "hover:bg-secondary/80",
                  isActive && "nav-active",
                  isCollapsed && "justify-center px-2"
                )}
              >
                <Icon className={cn("w-5 h-5 flex-shrink-0", isActive ? "text-amber-600" : "text-muted-foreground")} />
                {!isCollapsed && (
                  <span className={cn("font-medium", isActive ? "text-amber-700" : "text-foreground")}>
                    {item.label}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* User Section */}
        {user && (
          <div className="p-4 border-t border-border/50">
            {!isCollapsed ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-muted-foreground">Notifications</span>
                  <NotificationBell />
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-amber-500/10 flex items-center justify-center">
                    <User className="w-4 h-4 text-amber-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{user.email}</p>
                    <p className="text-xs text-muted-foreground">{isAdmin ? "Admin" : "Member"}</p>
                  </div>
                </div>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="w-full justify-start gap-2 text-muted-foreground"
                  onClick={signOut}
                >
                  <LogOut className="w-4 h-4" />
                  Sign Out
                </Button>
              </div>
            ) : (
              <button
                onClick={signOut}
                className="w-full flex justify-center p-2 rounded-lg hover:bg-secondary transition-colors"
              >
                <LogOut className="w-5 h-5 text-muted-foreground" />
              </button>
            )}
          </div>
        )}
      </aside>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-card/95 backdrop-blur-lg border-t border-border/50 shadow-card">
        <div className="flex items-center justify-around px-2 py-1">
          {navItems.map((item) => {
            const isActive = location.pathname === item.href;
            const Icon = item.icon;
            
            return (
              <Link
                key={item.href}
                to={item.href}
                className={cn(
                  "flex flex-col items-center gap-1 py-2 px-3 rounded-xl transition-all duration-200",
                  isActive && "nav-active-mobile"
                )}
              >
                <Icon className={cn("w-5 h-5", isActive ? "text-amber-600" : "text-muted-foreground")} />
                <span className={cn("text-xs font-medium", isActive ? "text-amber-700" : "text-muted-foreground")}>
                  {item.label}
                </span>
              </Link>
            );
          })}
          
          {/* Mobile Logout Button */}
          {user && (
            <button
              onClick={signOut}
              className="flex flex-col items-center gap-1 py-2 px-3 rounded-xl transition-all duration-200"
            >
              <LogOut className="w-5 h-5 text-muted-foreground" />
              <span className="text-xs font-medium text-muted-foreground">
                Logout
              </span>
            </button>
          )}
        </div>
      </nav>
    </>
  );
}
