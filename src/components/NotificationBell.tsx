import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Bell, Check, FileText, BarChart3, Shield, AlertTriangle, Info, MessageCircle, BellRing, Users } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";
import { requestNotificationPermission, showPushNotification } from "@/utils/pushNotifications";

interface Notification {
  id: string;
  sender_unit_id: string;
  notification_type: string;
  title: string;
  message: string | null;
  is_read: boolean;
  created_at: string;
  units?: { name: string } | null;
}

interface Directive {
  id: string;
  directive_type: string;
  title: string;
  message: string | null;
  is_read: boolean;
  created_at: string;
}

type NotificationItem = {
  id: string;
  type: "notification" | "directive";
  subType: string;
  title: string;
  message: string | null;
  is_read: boolean;
  created_at: string;
};

export function NotificationBell() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  useEffect(() => {
    if (!user) return;

    // Request notification permission on mount
    requestNotificationPermission();

    const fetchAll = async () => {
      // Fetch notifications
      const { data: notificationsData } = await supabase
        .from("notifications")
        .select("*, units(name)")
        .eq("recipient_user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(15);

      // Fetch directives
      const { data: directivesData } = await supabase
        .from("admin_directives")
        .select("*")
        .eq("target_user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(15);

      const allItems: NotificationItem[] = [];

      if (notificationsData) {
        notificationsData.forEach((n: Notification) => {
          allItems.push({
            id: `notif-${n.id}`,
            type: "notification",
            subType: n.notification_type,
            title: n.title,
            message: n.message,
            is_read: n.is_read,
            created_at: n.created_at,
          });
        });
      }

      if (directivesData) {
        directivesData.forEach((d: Directive) => {
          allItems.push({
            id: `dir-${d.id}`,
            type: "directive",
            subType: d.directive_type,
            title: d.title,
            message: d.message,
            is_read: d.is_read,
            created_at: d.created_at,
          });
        });
      }

      // Sort by date
      allItems.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      setNotifications(allItems);
    };

    fetchAll();

    // Subscribe to new notifications
    const notifChannel = supabase
      .channel("notifications-bell")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `recipient_user_id=eq.${user.id}`,
        },
        (payload) => {
          const n = payload.new as Notification;
          const newItem: NotificationItem = {
            id: `notif-${n.id}`,
            type: "notification",
            subType: n.notification_type,
            title: n.title,
            message: n.message,
            is_read: n.is_read,
            created_at: n.created_at,
          };
          setNotifications((prev) => [newItem, ...prev]);
          
          // Show toast for new notification
          toast({
            title: n.title,
            description: n.message || "নতুন নোটিফিকেশন এসেছে",
          });
          
          // Show desktop push notification
          showPushNotification(n.title, {
            body: n.message || "নতুন নোটিফিকেশন এসেছে",
          });
        }
      )
      .subscribe();

    // Subscribe to new directives
    const directiveChannel = supabase
      .channel("directives-bell")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "admin_directives",
          filter: `target_user_id=eq.${user.id}`,
        },
        (payload) => {
          const d = payload.new as Directive;
          const newItem: NotificationItem = {
            id: `dir-${d.id}`,
            type: "directive",
            subType: d.directive_type,
            title: d.title,
            message: d.message,
            is_read: d.is_read,
            created_at: d.created_at,
          };
          setNotifications((prev) => [newItem, ...prev]);
          
          // Show toast for new directive
          toast({
            title: `📢 ${d.title}`,
            description: d.message || "Global Amir থেকে নতুন ডিরেক্টিভ",
            variant: d.directive_type === "warning" ? "destructive" : "default",
          });
          
          // Show desktop push notification
          showPushNotification(`📢 ${d.title}`, {
            body: d.message || "Global Amir থেকে নতুন ডিরেক্টিভ",
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(notifChannel);
      supabase.removeChannel(directiveChannel);
    };
  }, [user]);

  const markAsRead = async (item: NotificationItem) => {
    if (item.type === "notification") {
      const realId = item.id.replace("notif-", "");
      await supabase
        .from("notifications")
        .update({ is_read: true })
        .eq("id", realId);
    } else {
      const realId = item.id.replace("dir-", "");
      await supabase
        .from("admin_directives")
        .update({ is_read: true })
        .eq("id", realId);
    }

    setNotifications((prev) =>
      prev.map((n) => (n.id === item.id ? { ...n, is_read: true } : n))
    );
  };

  const markAllAsRead = async () => {
    if (!user) return;
    
    // Mark all notifications as read
    await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("recipient_user_id", user.id)
      .eq("is_read", false);

    // Mark all directives as read
    await supabase
      .from("admin_directives")
      .update({ is_read: true })
      .eq("target_user_id", user.id)
      .eq("is_read", false);

    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
  };

  const getIcon = (item: NotificationItem) => {
    if (item.type === "directive") {
      switch (item.subType) {
        case "warning":
          return <AlertTriangle className="w-4 h-4 text-red-500" />;
        case "instruction":
          return <MessageCircle className="w-4 h-4 text-green-500" />;
        default:
          return <Info className="w-4 h-4 text-blue-500" />;
      }
    }
    
    switch (item.subType) {
      case "public_stats":
        return <BarChart3 className="w-4 h-4 text-sky-500" />;
      case "activities_report":
        return <FileText className="w-4 h-4 text-amber-500" />;
      case "internal_mashwara":
        return <Shield className="w-4 h-4 text-purple-500" />;
      case "new_member_joined":
        return <Users className="w-4 h-4 text-green-500" />;
      default:
        return <Bell className="w-4 h-4 text-muted-foreground" />;
    }
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return "এইমাত্র";
    if (minutes < 60) return `${minutes} মি. আগে`;
    if (hours < 24) return `${hours} ঘ. আগে`;
    return `${days} দিন আগে`;
  };

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="w-5 h-5" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center animate-pulse">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="end">
        <div className="flex items-center justify-between p-4 border-b">
          <h4 className="font-semibold text-foreground">নোটিফিকেশন</h4>
          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={markAllAsRead}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              <Check className="w-3 h-3 mr-1" />
              সব পড়া হয়েছে
            </Button>
          )}
        </div>

        <div className="max-h-96 overflow-y-auto">
          {notifications.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">
              <Bell className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p>কোনো নোটিফিকেশন নেই</p>
            </div>
          ) : (
            notifications.map((item) => (
              <div
                key={item.id}
                className={cn(
                  "p-4 border-b last:border-b-0 cursor-pointer hover:bg-secondary/50 transition-colors",
                  !item.is_read && "bg-primary/5"
                )}
                onClick={() => {
                  markAsRead(item);
                  setIsOpen(false);
                }}
              >
                <div className="flex items-start gap-3">
                  <div className={cn(
                    "w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0",
                    item.type === "directive" ? "bg-amber-100" : "bg-secondary"
                  )}>
                    {getIcon(item)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-medium text-sm text-foreground truncate">
                        {item.title}
                      </p>
                      {!item.is_read && (
                        <span className="w-2 h-2 bg-primary rounded-full flex-shrink-0" />
                      )}
                    </div>
                    {item.type === "directive" && (
                      <span className="text-xs text-amber-600 font-medium">
                        Global Amir থেকে
                      </span>
                    )}
                    <p className="text-sm text-muted-foreground truncate">
                      {item.message}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {formatTime(item.created_at)}
                    </p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
