import { useState, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";
import { ArrowLeft, Send, Loader2, Users, Phone, Mic } from "lucide-react";
import { VoiceRecorder } from "./VoiceRecorder";

interface Contact {
  id: string;
  contact_name: string;
  contact_phone: string | null;
  contact_user_id: string | null;
}

interface Message {
  id: string;
  sender_id: string;
  receiver_id: string;
  message_text: string;
  audio_url?: string | null;
  audio_duration?: number | null;
  created_at: string;
  is_read: boolean;
}

interface GroupChatPanelProps {
  contacts: Contact[];
  onClose: () => void;
}

export function GroupChatPanel({ contacts, onClose }: GroupChatPanelProps) {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [showVoiceRecorder, setShowVoiceRecorder] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const contactUserIds = contacts
    .map(c => c.contact_user_id)
    .filter(Boolean) as string[];

  useEffect(() => {
    if (user && contactUserIds.length > 0) {
      fetchMessages();
      
      // Subscribe to realtime messages
      const channel = supabase
        .channel('group-messages')
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'messages'
          },
          (payload) => {
            const newMsg = payload.new as Message;
            if (
              (newMsg.sender_id === user.id && contactUserIds.includes(newMsg.receiver_id)) ||
              (contactUserIds.includes(newMsg.sender_id) && newMsg.receiver_id === user.id)
            ) {
              setMessages(prev => [...prev, newMsg]);
              scrollToBottom();
            }
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [user, contactUserIds.join(',')]);

  const fetchMessages = async () => {
    if (!user || contactUserIds.length === 0) return;

    setIsLoading(true);
    const { data, error } = await supabase
      .from("messages")
      .select("*")
      .or(
        contactUserIds.map(id => 
          `and(sender_id.eq.${user.id},receiver_id.eq.${id}),and(sender_id.eq.${id},receiver_id.eq.${user.id})`
        ).join(',')
      )
      .order("created_at", { ascending: true });

    if (error) {
      console.error("Error fetching messages:", error);
    } else {
      setMessages(data || []);
      scrollToBottom();
    }
    setIsLoading(false);
  };

  const scrollToBottom = () => {
    setTimeout(() => {
      scrollRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  };

  const sendMessage = async (text: string, audioUrl?: string, audioDuration?: number) => {
    if (!user || contactUserIds.length === 0) return;
    if (!text.trim() && !audioUrl) return;

    setIsSending(true);

    // Send to all contacts
    const insertPromises = contactUserIds.map(receiverId => 
      supabase.from("messages").insert({
        sender_id: user.id,
        receiver_id: receiverId,
        message_text: text.trim() || (audioUrl ? "🎤 Voice message" : ""),
        audio_url: audioUrl || null,
        audio_duration: audioDuration || null
      })
    );

    const results = await Promise.all(insertPromises);
    const hasError = results.some(r => r.error);

    if (hasError) {
      toast.error("Failed to send some messages");
    } else {
      setNewMessage("");
      setShowVoiceRecorder(false);
    }
    setIsSending(false);
  };

  const handleSend = () => {
    sendMessage(newMessage);
  };

  const handleVoiceSend = (audioUrl: string, duration: number) => {
    sendMessage("", audioUrl, duration);
  };

  const handleGroupCall = () => {
    const firstWithPhone = contacts.find(c => c.contact_phone);
    if (firstWithPhone?.contact_phone) {
      window.location.href = `tel:${firstWithPhone.contact_phone}`;
    } else {
      toast.error("No phone numbers available");
    }
  };

  const getContactName = (senderId: string) => {
    if (senderId === user?.id) return "You";
    const contact = contacts.find(c => c.contact_user_id === senderId);
    return contact?.contact_name || "Unknown";
  };

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString([], { 
      hour: "2-digit", 
      minute: "2-digit" 
    });
  };

  return (
    <Card className="card-white h-[500px] flex flex-col">
      <CardHeader className="pb-3 border-b">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={onClose}>
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div className="w-10 h-10 rounded-full bg-amber-500/10 flex items-center justify-center">
              <Users className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <CardTitle className="text-base">
                Group Chat ({contacts.length})
              </CardTitle>
              <p className="text-xs text-muted-foreground">
                {contacts.map(c => c.contact_name).join(", ")}
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleGroupCall}
            className="text-green-600 hover:text-green-700 hover:bg-green-100"
          >
            <Phone className="w-5 h-5" />
          </Button>
        </div>
      </CardHeader>

      <CardContent className="flex-1 flex flex-col p-0 overflow-hidden">
        <ScrollArea className="flex-1 p-4">
          {isLoading ? (
            <div className="flex items-center justify-center h-full">
              <Loader2 className="w-6 h-6 animate-spin text-amber-500" />
            </div>
          ) : messages.length === 0 ? (
            <div className="flex items-center justify-center h-full text-muted-foreground">
              <p>No messages yet. Start the conversation!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.sender_id === user?.id ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[80%] rounded-2xl px-4 py-2 ${
                      msg.sender_id === user?.id
                        ? "bg-amber-500 text-white rounded-br-md"
                        : "bg-secondary text-foreground rounded-bl-md"
                    }`}
                  >
                    {msg.sender_id !== user?.id && (
                      <p className="text-xs font-medium mb-1 opacity-70">
                        {getContactName(msg.sender_id)}
                      </p>
                    )}
                    {msg.audio_url ? (
                      <div className="flex items-center gap-2">
                        <audio controls src={msg.audio_url} className="h-8 max-w-[200px]" />
                        {msg.audio_duration && (
                          <span className="text-xs opacity-70">{msg.audio_duration}s</span>
                        )}
                      </div>
                    ) : (
                      <p className="text-sm">{msg.message_text}</p>
                    )}
                    <p className={`text-xs mt-1 ${
                      msg.sender_id === user?.id ? "text-white/70" : "text-muted-foreground"
                    }`}>
                      {formatTime(msg.created_at)}
                    </p>
                  </div>
                </div>
              ))}
              <div ref={scrollRef} />
            </div>
          )}
        </ScrollArea>

        {/* Voice Recorder */}
        {showVoiceRecorder && (
          <div className="p-4 border-t flex items-center gap-2">
            <VoiceRecorder
              onRecordingComplete={async (blob, duration) => {
                // Upload audio and send message
                const fileName = `voice_${Date.now()}.webm`;
                // For now, just indicate voice message
                handleVoiceSend("", duration);
                setShowVoiceRecorder(false);
              }}
            />
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowVoiceRecorder(false)}
            >
              Cancel
            </Button>
          </div>
        )}

        {/* Message Input */}
        {!showVoiceRecorder && (
          <div className="p-4 border-t flex gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setShowVoiceRecorder(true)}
              className="text-amber-600 hover:text-amber-700 hover:bg-amber-100"
            >
              <Mic className="w-5 h-5" />
            </Button>
            <Input
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="Type a message..."
              onKeyPress={(e) => e.key === "Enter" && handleSend()}
              disabled={isSending}
            />
            <Button
              variant="golden"
              size="icon"
              onClick={handleSend}
              disabled={isSending || !newMessage.trim()}
            >
              {isSending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
