import { useState, useEffect, useRef, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { VoiceRecorder, AudioPlayer } from "@/components/VoiceRecorder";
import { 
  Send, X, Phone, Video, Loader2, 
  MessageSquare, ArrowLeft, Mic, Check, CheckCheck
} from "lucide-react";
import { cn } from "@/lib/utils";
import { RealtimeChannel } from "@supabase/supabase-js";

interface Message {
  id: string;
  sender_id: string;
  receiver_id: string;
  message_text: string;
  is_read: boolean;
  created_at: string;
  audio_url?: string | null;
  audio_duration?: number | null;
}

interface Contact {
  id: string;
  contact_name: string;
  contact_phone: string | null;
  contact_user_id: string | null;
}

interface ChatPanelProps {
  contact: Contact;
  onClose: () => void;
}

export function ChatPanel({ contact, onClose }: ChatPanelProps) {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const presenceChannelRef = useRef<RealtimeChannel | null>(null);

  // Get the correct receiver ID - prioritize contact_user_id
  const receiverId = contact.contact_user_id || contact.id;
  console.log("ChatPanel initialized with:", { 
    contactId: contact.id, 
    contactUserId: contact.contact_user_id,
    receiverId 
  });

  // Subscribe to presence for typing indicator
  useEffect(() => {
    if (!user) return;

    const channelName = [user.id, receiverId].sort().join('-');
    const presenceChannel = supabase.channel(`typing-${channelName}`)
      .on('presence', { event: 'sync' }, () => {
        const state = presenceChannel.presenceState();
        const otherUserTyping = Object.values(state).flat().some(
          (presence: any) => presence.user_id === receiverId && presence.is_typing
        );
        setIsTyping(otherUserTyping);
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await presenceChannel.track({ user_id: user.id, is_typing: false });
        }
      });

    presenceChannelRef.current = presenceChannel;

    return () => {
      if (presenceChannelRef.current) {
        supabase.removeChannel(presenceChannelRef.current);
      }
    };
  }, [user, receiverId]);

  useEffect(() => {
    if (user) {
      fetchMessages();
      subscribeToMessages();
    }
  }, [user, contact.id]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const fetchMessages = async () => {
    if (!user?.id || !receiverId) {
      console.log("Missing user or receiver ID:", { userId: user?.id, receiverId });
      setIsLoading(false);
      return;
    }
    
    setIsLoading(true);
    console.log("Fetching messages between:", { userId: user.id, receiverId });
    
    // Use separate conditions for better RLS compatibility
    const { data, error } = await supabase
      .from("messages")
      .select("*")
      .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
      .order("created_at", { ascending: true });

    if (error) {
      console.error("Error fetching messages:", error);
    } else {
      // Filter messages for this specific conversation
      const conversationMessages = (data || []).filter(
        msg => 
          (msg.sender_id === user.id && msg.receiver_id === receiverId) ||
          (msg.sender_id === receiverId && msg.receiver_id === user.id)
      );
      console.log("Filtered conversation messages:", conversationMessages.length);
      setMessages(conversationMessages);
      markMessagesAsRead(conversationMessages);
    }
    setIsLoading(false);
  };

  const markMessagesAsRead = async (msgs: Message[]) => {
    const unreadIds = msgs
      .filter(m => m.receiver_id === user?.id && !m.is_read)
      .map(m => m.id);

    if (unreadIds.length > 0) {
      await supabase
        .from("messages")
        .update({ is_read: true })
        .in("id", unreadIds);
    }
  };

  const subscribeToMessages = () => {
    const channel = supabase
      .channel(`messages-${contact.id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
        },
        (payload) => {
          const newMsg = payload.new as Message;
          if (
            (newMsg.sender_id === user?.id && newMsg.receiver_id === receiverId) ||
            (newMsg.sender_id === receiverId && newMsg.receiver_id === user?.id)
          ) {
            setMessages(prev => [...prev, newMsg]);
            
            // Mark as read if we're the receiver
            if (newMsg.receiver_id === user?.id) {
              supabase
                .from("messages")
                .update({ is_read: true })
                .eq("id", newMsg.id);
            }
          }
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "messages",
        },
        (payload) => {
          const updatedMsg = payload.new as Message;
          // Update read status for our sent messages
          if (updatedMsg.sender_id === user?.id) {
            setMessages(prev => 
              prev.map(m => m.id === updatedMsg.id ? { ...m, is_read: updatedMsg.is_read } : m)
            );
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim()) return;

    setIsSending(true);
    const { error } = await supabase.from("messages").insert({
      sender_id: user?.id,
      receiver_id: receiverId,
      message_text: newMessage.trim(),
    });

    if (error) {
      toast.error("Failed to send message");
    } else {
      setNewMessage("");
    }
    setIsSending(false);
  };

  const handleSendVoiceMessage = async (audioBlob: Blob, duration: number) => {
    setIsSending(true);
    
    try {
      // Convert blob to base64 data URL for simplicity
      const reader = new FileReader();
      reader.readAsDataURL(audioBlob);
      
      reader.onloadend = async () => {
        const base64Audio = reader.result as string;
        
        const { error } = await supabase.from("messages").insert({
          sender_id: user?.id,
          receiver_id: receiverId,
          message_text: "🎤 Voice Message",
          audio_url: base64Audio,
          audio_duration: duration,
        });

        if (error) {
          toast.error("Failed to send voice message");
          console.error(error);
        } else {
          toast.success("Voice message sent!");
        }
        setIsSending(false);
      };
    } catch (error) {
      console.error("Error sending voice message:", error);
      toast.error("Failed to send voice message");
      setIsSending(false);
    }
  };

  const handleTyping = useCallback(async () => {
    if (!presenceChannelRef.current || !user) return;

    // Update presence to show typing
    await presenceChannelRef.current.track({ user_id: user.id, is_typing: true });

    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Set timeout to stop typing indicator after 2 seconds
    typingTimeoutRef.current = setTimeout(async () => {
      if (presenceChannelRef.current && user) {
        await presenceChannelRef.current.track({ user_id: user.id, is_typing: false });
      }
    }, 2000);
  }, [user]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNewMessage(e.target.value);
    handleTyping();
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleCall = () => {
    if (contact.contact_phone) {
      window.location.href = `tel:${contact.contact_phone}`;
    } else {
      toast.error("No phone number available");
    }
  };

  const handleVideoCall = () => {
    toast.info("Video call feature coming soon!");
  };

  return (
    <Card className="card-white flex flex-col h-[500px]">
      <CardHeader className="pb-3 border-b">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={onClose} className="h-8 w-8">
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <div className="w-10 h-10 rounded-full bg-amber-500/10 flex items-center justify-center">
              <MessageSquare className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <CardTitle className="text-base">{contact.contact_name}</CardTitle>
              {contact.contact_phone && (
                <p className="text-xs text-muted-foreground">{contact.contact_phone}</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1">
            {contact.contact_phone && (
              <Button
                variant="ghost"
                size="icon"
                onClick={handleCall}
                className="h-8 w-8 text-green-600 hover:text-green-700 hover:bg-green-100"
              >
                <Phone className="w-4 h-4" />
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              onClick={handleVideoCall}
              className="h-8 w-8 text-sky-600 hover:text-sky-700 hover:bg-sky-100"
            >
              <Video className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={onClose} className="h-8 w-8">
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="flex-1 overflow-y-auto p-4 space-y-3">
        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <Loader2 className="w-6 h-6 animate-spin text-amber-500" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
            <MessageSquare className="w-12 h-12 mb-2 opacity-30" />
            <p className="text-sm">No messages yet</p>
            <p className="text-xs">Start a conversation!</p>
          </div>
        ) : (
          messages.map((msg) => {
            const isSent = msg.sender_id === user?.id;
            return (
              <div
                key={msg.id}
                className={cn(
                  "flex",
                  isSent ? "justify-end" : "justify-start"
                )}
              >
                <div
                  className={cn(
                    "max-w-[75%] px-4 py-2 rounded-2xl",
                    isSent
                      ? "bg-amber-500 text-white rounded-br-sm"
                      : "bg-secondary text-foreground rounded-bl-sm"
                  )}
                >
                  {msg.audio_url ? (
                    <div className="py-1">
                      <div className="flex items-center gap-2 mb-1">
                        <Mic className="w-4 h-4" />
                        <span className="text-sm">Voice Message</span>
                      </div>
                      <AudioPlayer 
                        audioUrl={msg.audio_url} 
                        duration={msg.audio_duration || undefined}
                      />
                    </div>
                  ) : (
                    <p className="text-sm whitespace-pre-wrap">{msg.message_text}</p>
                  )}
                  <div className={cn(
                    "flex items-center gap-1 text-[10px] mt-1",
                    isSent ? "text-white/70 justify-end" : "text-muted-foreground"
                  )}>
                    <span>
                      {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    {isSent && (
                      msg.is_read ? (
                        <span title="পড়া হয়েছে">
                          <CheckCheck className="w-3 h-3 text-blue-300" />
                        </span>
                      ) : (
                        <span title="পাঠানো হয়েছে">
                          <Check className="w-3 h-3" />
                        </span>
                      )
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
        
        {/* Typing Indicator */}
        {isTyping && (
          <div className="flex justify-start">
            <div className="bg-secondary text-muted-foreground px-4 py-2 rounded-2xl rounded-bl-sm">
              <div className="flex items-center gap-1">
                <span className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </CardContent>

      {/* Message Input */}
      <div className="p-4 border-t">
        <div className="flex gap-2 items-center">
          <VoiceRecorder 
            onRecordingComplete={handleSendVoiceMessage}
            disabled={isSending}
          />
          <Input
            placeholder="Type a message..."
            value={newMessage}
            onChange={handleInputChange}
            onKeyPress={handleKeyPress}
            className="flex-1"
          />
          <Button
            variant="golden"
            size="icon"
            onClick={handleSendMessage}
            disabled={isSending || !newMessage.trim()}
          >
            {isSending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </Button>
        </div>
      </div>
    </Card>
  );
}
