import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  MessageCircle, Phone, Video, Loader2, User,
  Crown, Shield
} from "lucide-react";

interface Conversation {
  userId: string;
  userName: string;
  userPhone: string | null;
  lastMessage: string;
  lastMessageTime: string;
  unreadCount: number;
  role?: string;
}

interface Contact {
  id: string;
  contact_name: string;
  contact_phone: string | null;
  contact_user_id: string | null;
}

interface RecentConversationsProps {
  onOpenChat: (contact: Contact) => void;
}

export function RecentConversations({ onOpenChat }: RecentConversationsProps) {
  const { user } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchConversations();
      
      // Subscribe to new messages
      const channel = supabase
        .channel('conversations-update')
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'messages',
          },
          () => {
            fetchConversations();
          }
        )
        .subscribe();
        
      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [user]);

  const fetchConversations = async () => {
    if (!user?.id) return;
    
    setIsLoading(true);
    
    // Get all messages where user is sender or receiver
    const { data: messages, error } = await supabase
      .from("messages")
      .select("*")
      .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching conversations:", error);
      setIsLoading(false);
      return;
    }

    // Group by conversation partner
    const conversationMap = new Map<string, {
      lastMessage: any;
      unreadCount: number;
    }>();

    messages?.forEach(msg => {
      const partnerId = msg.sender_id === user.id ? msg.receiver_id : msg.sender_id;
      
      if (!conversationMap.has(partnerId)) {
        conversationMap.set(partnerId, {
          lastMessage: msg,
          unreadCount: msg.receiver_id === user.id && !msg.is_read ? 1 : 0
        });
      } else {
        const existing = conversationMap.get(partnerId)!;
        if (msg.receiver_id === user.id && !msg.is_read) {
          existing.unreadCount++;
        }
      }
    });

    // Get user details for each conversation partner
    const partnerIds = Array.from(conversationMap.keys());
    
    if (partnerIds.length === 0) {
      setConversations([]);
      setIsLoading(false);
      return;
    }

    // Fetch profiles
    const { data: profiles } = await supabase
      .from("profiles")
      .select("user_id, full_name, phone")
      .in("user_id", partnerIds);

    // Fetch roles to identify admins
    const { data: roles } = await supabase
      .from("user_roles")
      .select("user_id, role, unit:units!user_roles_unit_id_fkey(level)")
      .in("user_id", partnerIds);

    const conversationsList: Conversation[] = partnerIds.map(partnerId => {
      const convData = conversationMap.get(partnerId)!;
      const profile = profiles?.find(p => p.user_id === partnerId);
      const roleData = roles?.find(r => r.user_id === partnerId);
      const isGlobalAdmin = (roleData?.unit as any)?.level === 'global' && roleData?.role === 'amir';
      
      return {
        userId: partnerId,
        userName: profile?.full_name || "Unknown User",
        userPhone: profile?.phone || null,
        lastMessage: convData.lastMessage.audio_url ? "🎤 Voice Message" : convData.lastMessage.message_text,
        lastMessageTime: convData.lastMessage.created_at,
        unreadCount: convData.unreadCount,
        role: isGlobalAdmin ? 'super_admin' : roleData?.role
      };
    });

    // Sort by last message time
    conversationsList.sort((a, b) => 
      new Date(b.lastMessageTime).getTime() - new Date(a.lastMessageTime).getTime()
    );

    setConversations(conversationsList);
    setIsLoading(false);
  };

  const handleOpenChat = (conv: Conversation) => {
    onOpenChat({
      id: conv.userId,
      contact_name: conv.userName,
      contact_phone: conv.userPhone,
      contact_user_id: conv.userId,
    });
  };

  const handleCall = (phone: string | null) => {
    if (phone) {
      window.location.href = `tel:${phone}`;
    }
  };

  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else if (diffDays === 1) {
      return "Yesterday";
    } else if (diffDays < 7) {
      return date.toLocaleDateString([], { weekday: 'short' });
    } else {
      return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
    }
  };

  const getRoleIcon = (role?: string) => {
    if (role === 'super_admin' || role === 'amir') return Crown;
    if (role === 'shura') return Shield;
    return User;
  };

  const getRoleBadge = (role?: string) => {
    if (role === 'super_admin') return { label: 'Super Admin', className: 'bg-amber-100 text-amber-700' };
    if (role === 'amir') return { label: 'Amir', className: 'bg-green-100 text-green-700' };
    if (role === 'shura') return { label: 'Shura', className: 'bg-blue-100 text-blue-700' };
    return null;
  };

  if (isLoading) {
    return (
      <Card className="card-white">
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="w-6 h-6 animate-spin text-amber-500" />
        </CardContent>
      </Card>
    );
  }

  if (conversations.length === 0) {
    return null;
  }

  return (
    <Card className="card-white">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center gap-2">
          <MessageCircle className="w-5 h-5 text-amber-500" />
          Recent Chats
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {conversations.slice(0, 10).map((conv) => {
          const RoleIcon = getRoleIcon(conv.role);
          const roleBadge = getRoleBadge(conv.role);
          
          return (
            <div
              key={conv.userId}
              className="flex items-center justify-between p-3 rounded-lg bg-secondary/30 hover:bg-secondary/50 transition-colors cursor-pointer"
              onClick={() => handleOpenChat(conv)}
            >
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <div className="relative">
                  <div className="w-10 h-10 rounded-full bg-amber-500/10 flex items-center justify-center">
                    <RoleIcon className="w-5 h-5 text-amber-600" />
                  </div>
                  {conv.unreadCount > 0 && (
                    <div className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center font-medium">
                      {conv.unreadCount > 9 ? '9+' : conv.unreadCount}
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-foreground truncate">{conv.userName}</p>
                    {roleBadge && (
                      <span className={`px-1.5 py-0.5 rounded text-xs font-medium ${roleBadge.className}`}>
                        {roleBadge.label}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground truncate">{conv.lastMessage}</p>
                </div>
                <div className="text-xs text-muted-foreground whitespace-nowrap">
                  {formatTime(conv.lastMessageTime)}
                </div>
              </div>
              <div className="flex items-center gap-1 ml-2" onClick={(e) => e.stopPropagation()}>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => handleOpenChat(conv)}
                  className="h-8 w-8 text-sky-600 hover:text-sky-700 hover:bg-sky-100"
                >
                  <MessageCircle className="w-4 h-4" />
                </Button>
                {conv.userPhone && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleCall(conv.userPhone)}
                    className="h-8 w-8 text-green-600 hover:text-green-700 hover:bg-green-100"
                  >
                    <Phone className="w-4 h-4" />
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
