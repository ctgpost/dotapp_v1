import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, Info, MessageCircle, Check, Bell, WifiOff, RefreshCw } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { useOfflineData } from "@/hooks/use-offline-data";

interface Directive {
  id: string;
  directive_type: string;
  title: string;
  message: string | null;
  is_read: boolean;
  created_at: string;
}

export function DirectivesDisplay() {
  const { user } = useAuth();
  const [directives, setDirectives] = useState<Directive[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isFromCache, setIsFromCache] = useState(false);
  const { fetchDirectives, isOnline } = useOfflineData();

  const loadDirectives = async () => {
    if (!user) return;
    setIsLoading(true);
    const result = await fetchDirectives(user.id);
    setDirectives((result.data as Directive[]) || []);
    setIsFromCache(result.fromCache);
    setIsLoading(false);
  };

  useEffect(() => {
    if (!user) return;

    loadDirectives();

    // Subscribe to new directives
    const channel = supabase
      .channel("directives")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "admin_directives",
          filter: `target_user_id=eq.${user.id}`,
        },
        (payload) => {
          setDirectives((prev) => [payload.new as Directive, ...prev]);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  const markAsRead = async (id: string) => {
    await supabase
      .from("admin_directives")
      .update({ is_read: true })
      .eq("id", id);

    setDirectives((prev) =>
      prev.map((d) => (d.id === id ? { ...d, is_read: true } : d))
    );
  };

  const getIcon = (type: string) => {
    switch (type) {
      case "warning":
        return <AlertTriangle className="w-5 h-5 text-red-500" />;
      case "instruction":
        return <MessageCircle className="w-5 h-5 text-green-500" />;
      default:
        return <Info className="w-5 h-5 text-blue-500" />;
    }
  };

  const getTypeStyle = (type: string) => {
    switch (type) {
      case "warning":
        return "border-l-red-500 bg-red-50";
      case "instruction":
        return "border-l-green-500 bg-green-50";
      default:
        return "border-l-blue-500 bg-blue-50";
    }
  };

  const unreadCount = directives.filter((d) => !d.is_read).length;

  if (isLoading || directives.length === 0) {
    return null;
  }

  return (
    <Card className="card-white mb-6">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Bell className="w-5 h-5 text-amber-500" />
            Directives from Global Amir
            {unreadCount > 0 && (
              <span className="px-2 py-0.5 bg-red-500 text-white rounded-full text-xs">
                {unreadCount} new
              </span>
            )}
          </CardTitle>
          <div className="flex items-center gap-2">
            {!isOnline && (
              <Badge variant="outline" className="text-amber-600 border-amber-300 bg-amber-50">
                <WifiOff className="w-3 h-3 mr-1" />
                অফলাইন
              </Badge>
            )}
            {isFromCache && isOnline && (
              <Badge variant="outline" className="text-sky-600 border-sky-300 bg-sky-50 text-xs">
                ক্যাশ
              </Badge>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={loadDirectives}
              className="h-7"
            >
              <RefreshCw className="w-3 h-3" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3 max-h-[300px] overflow-y-auto">
          {directives.map((directive) => (
            <div
              key={directive.id}
              className={`p-4 rounded-lg border-l-4 ${getTypeStyle(directive.directive_type)} ${
                !directive.is_read ? "ring-2 ring-amber-200" : "opacity-75"
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3 flex-1">
                  {getIcon(directive.directive_type)}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h4 className="font-semibold text-foreground">{directive.title}</h4>
                      <span className="text-xs text-muted-foreground">
                        {formatDistanceToNow(new Date(directive.created_at), { addSuffix: true })}
                      </span>
                    </div>
                    {directive.message && (
                      <p className="text-sm text-muted-foreground mt-1">{directive.message}</p>
                    )}
                  </div>
                </div>
                {!directive.is_read && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => markAsRead(directive.id)}
                    className="flex-shrink-0"
                  >
                    <Check className="w-4 h-4" />
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
