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
  MessageSquare, ArrowLeft, Mic, Check, CheckCheck,
  Image, Paperclip, Trash2, Edit2, MoreVertical, FileText, Forward, Reply, CornerUpLeft, Search, Clock, Pin, Star,
  WifiOff, RefreshCw, CloudOff
} from "lucide-react";
import { useOffline } from "@/hooks/use-offline";
import { cn } from "@/lib/utils";
import { RealtimeChannel } from "@supabase/supabase-js";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";

interface Message {
  id: string;
  sender_id: string;
  receiver_id: string;
  message_text: string;
  is_read: boolean;
  created_at: string;
  audio_url?: string | null;
  audio_duration?: number | null;
  file_url?: string | null;
  file_type?: string | null;
  file_name?: string | null;
  is_edited?: boolean;
  reply_to_id?: string | null;
  is_pinned?: boolean;
  is_starred?: boolean;
  pending?: boolean;
  syncFailed?: boolean;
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
  const { isOnline, savePendingMessage, getPendingMessages, removePendingMessage, syncPendingMessages, cacheMessages, getCachedMessages } = useOffline();
  const [messages, setMessages] = useState<Message[]>([]);
  const [pendingMessages, setPendingMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [editingMessage, setEditingMessage] = useState<Message | null>(null);
  const [editText, setEditText] = useState("");
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [forwardingMessage, setForwardingMessage] = useState<Message | null>(null);
  const [forwardContacts, setForwardContacts] = useState<Contact[]>([]);
  const [selectedForwardContacts, setSelectedForwardContacts] = useState<string[]>([]);
  const [replyingTo, setReplyingTo] = useState<Message | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const presenceChannelRef = useRef<RealtimeChannel | null>(null);

  const receiverId = contact.contact_user_id || contact.id;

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
      const unsubscribe = subscribeToMessages();
      return unsubscribe;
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
      setIsLoading(false);
      return;
    }
    
    setIsLoading(true);
    
    // Try to get cached messages first for offline support
    if (!isOnline) {
      try {
        const cached = await getCachedMessages(user.id, receiverId);
        if (cached.length > 0) {
          setMessages(cached as Message[]);
        }
      } catch (e) {
        console.error("Error loading cached messages:", e);
      }
      setIsLoading(false);
      return;
    }
    
    const { data, error } = await supabase
      .from("messages")
      .select("*")
      .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
      .order("created_at", { ascending: true });

    if (error) {
      console.error("Error fetching messages:", error);
      // Fallback to cached messages on error
      try {
        const cached = await getCachedMessages(user.id, receiverId);
        if (cached.length > 0) {
          setMessages(cached as Message[]);
        }
      } catch (e) {
        console.error("Error loading cached messages:", e);
      }
    } else {
      const conversationMessages = (data || []).filter(
        msg => 
          (msg.sender_id === user.id && msg.receiver_id === receiverId) ||
          (msg.sender_id === receiverId && msg.receiver_id === user.id)
      );
      setMessages(conversationMessages as Message[]);
      markMessagesAsRead(conversationMessages as Message[]);
      
      // Cache messages for offline use
      try {
        await cacheMessages(conversationMessages);
      } catch (e) {
        console.error("Error caching messages:", e);
      }
    }
    
    // Load pending messages
    try {
      const pending = await getPendingMessages();
      const myPending = pending.filter(
        p => p.receiver_id === receiverId && p.sender_id === user.id
      );
      setPendingMessages(myPending as Message[]);
    } catch (e) {
      console.error("Error loading pending messages:", e);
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
          event: "*",
          schema: "public",
          table: "messages",
        },
        (payload) => {
          if (payload.eventType === "INSERT") {
            const newMsg = payload.new as Message;
            if (
              (newMsg.sender_id === user?.id && newMsg.receiver_id === receiverId) ||
              (newMsg.sender_id === receiverId && newMsg.receiver_id === user?.id)
            ) {
              setMessages(prev => [...prev, newMsg]);
              if (newMsg.receiver_id === user?.id) {
                supabase
                  .from("messages")
                  .update({ is_read: true })
                  .eq("id", newMsg.id);
              }
            }
          } else if (payload.eventType === "UPDATE") {
            const updatedMsg = payload.new as Message;
            setMessages(prev => 
              prev.map(m => m.id === updatedMsg.id ? updatedMsg : m)
            );
          } else if (payload.eventType === "DELETE") {
            const deletedId = payload.old?.id;
            if (deletedId) {
              setMessages(prev => prev.filter(m => m.id !== deletedId));
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !user?.id) return;

    const messageData = {
      id: crypto.randomUUID(),
      sender_id: user.id,
      receiver_id: receiverId,
      message_text: newMessage.trim(),
      reply_to_id: replyingTo?.id || null,
      created_at: new Date().toISOString(),
      is_read: false,
      pending: true,
    };

    setIsSending(true);
    
    if (!isOnline) {
      // Save to pending queue for later sync
      await savePendingMessage(messageData);
      setPendingMessages(prev => [...prev, messageData as Message]);
      setNewMessage("");
      setReplyingTo(null);
      toast.info("মেসেজ পেন্ডিং তালিকায় যোগ হয়েছে");
      setIsSending(false);
      return;
    }

    const { error } = await supabase.from("messages").insert({
      sender_id: user.id,
      receiver_id: receiverId,
      message_text: newMessage.trim(),
      reply_to_id: replyingTo?.id || null,
    });

    if (error) {
      // Save to pending queue if failed
      await savePendingMessage(messageData);
      setPendingMessages(prev => [...prev, messageData as Message]);
      toast.error("মেসেজ পাঠাতে ব্যর্থ, পেন্ডিং তালিকায় যোগ হয়েছে");
    } else {
      setNewMessage("");
      setReplyingTo(null);
    }
    setIsSending(false);
  };

  const handleSendVoiceMessage = async (audioBlob: Blob, duration: number) => {
    setIsSending(true);
    
    try {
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
          toast.error("ভয়েস মেসেজ পাঠাতে ব্যর্থ");
        }
        setIsSending(false);
      };
    } catch (error) {
      console.error("Error sending voice message:", error);
      toast.error("ভয়েস মেসেজ পাঠাতে ব্যর্থ");
      setIsSending(false);
    }
  };

  const handleFileUpload = async (file: File, type: 'image' | 'file') => {
    if (!user?.id) return;
    
    setIsSending(true);
    
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}/${Date.now()}.${fileExt}`;
      
      const { error: uploadError } = await supabase.storage
        .from('message-attachments')
        .upload(fileName, file);

      if (uploadError) {
        throw uploadError;
      }

      const { data: { publicUrl } } = supabase.storage
        .from('message-attachments')
        .getPublicUrl(fileName);

      const fileType = type === 'image' ? 'image' : file.type || 'file';
      
      const { error } = await supabase.from("messages").insert({
        sender_id: user.id,
        receiver_id: receiverId,
        message_text: type === 'image' ? '📷 Image' : `📎 ${file.name}`,
        file_url: publicUrl,
        file_type: fileType,
        file_name: file.name,
      });

      if (error) {
        toast.error("ফাইল পাঠাতে ব্যর্থ");
      } else {
        toast.success(type === 'image' ? "ছবি পাঠানো হয়েছে" : "ফাইল পাঠানো হয়েছে");
      }
    } catch (error) {
      console.error("Upload error:", error);
      toast.error("আপলোড ব্যর্থ হয়েছে");
    }
    
    setIsSending(false);
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        toast.error("ফাইল সাইজ ১০MB এর বেশি হতে পারবে না");
        return;
      }
      handleFileUpload(file, 'image');
    }
    e.target.value = '';
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        toast.error("ফাইল সাইজ ১০MB এর বেশি হতে পারবে না");
        return;
      }
      handleFileUpload(file, 'file');
    }
    e.target.value = '';
  };

  const handleDeleteMessage = async (messageId: string) => {
    const { error } = await supabase
      .from("messages")
      .delete()
      .eq("id", messageId);

    if (error) {
      toast.error("মেসেজ মুছতে ব্যর্থ");
    } else {
      setMessages(prev => prev.filter(m => m.id !== messageId));
      toast.success("মেসেজ মুছে ফেলা হয়েছে");
    }
  };

  const handlePinMessage = async (messageId: string, currentPinned: boolean) => {
    const { error } = await supabase
      .from("messages")
      .update({ is_pinned: !currentPinned })
      .eq("id", messageId);

    if (error) {
      toast.error("পিন করতে ব্যর্থ");
    } else {
      setMessages(prev => 
        prev.map(m => m.id === messageId ? { ...m, is_pinned: !currentPinned } : m)
      );
      toast.success(currentPinned ? "আনপিন করা হয়েছে" : "পিন করা হয়েছে");
    }
  };

  const handleStarMessage = async (messageId: string, currentStarred: boolean) => {
    const { error } = await supabase
      .from("messages")
      .update({ is_starred: !currentStarred })
      .eq("id", messageId);

    if (error) {
      toast.error("স্টার করতে ব্যর্থ");
    } else {
      setMessages(prev => 
        prev.map(m => m.id === messageId ? { ...m, is_starred: !currentStarred } : m)
      );
      toast.success(currentStarred ? "স্টার সরানো হয়েছে" : "স্টার করা হয়েছে");
    }
  };

  const pinnedMessages = messages.filter(m => m.is_pinned);
  const starredMessages = messages.filter(m => m.is_starred);

  const handleEditMessage = async () => {
    if (!editingMessage || !editText.trim()) return;

    const { error } = await supabase
      .from("messages")
      .update({ 
        message_text: editText.trim(),
        is_edited: true,
        updated_at: new Date().toISOString()
      })
      .eq("id", editingMessage.id);

    if (error) {
      toast.error("মেসেজ এডিট করতে ব্যর্থ");
    } else {
      setMessages(prev => 
        prev.map(m => m.id === editingMessage.id 
          ? { ...m, message_text: editText.trim(), is_edited: true } 
          : m
        )
      );
      toast.success("মেসেজ আপডেট হয়েছে");
    }
    setEditingMessage(null);
    setEditText("");
  };

  const openEditDialog = (msg: Message) => {
    setEditingMessage(msg);
    setEditText(msg.message_text);
  };

  const openForwardDialog = async (msg: Message) => {
    setForwardingMessage(msg);
    setSelectedForwardContacts([]);
    
    // Fetch contacts for forwarding
    const { data } = await supabase
      .from("contacts")
      .select("*")
      .eq("owner_user_id", user?.id);
    
    // Also fetch admins for forwarding
    const { data: adminsData } = await supabase
      .from("user_roles")
      .select(`
        user_id,
        role,
        unit:units!user_roles_unit_id_fkey(name)
      `)
      .in("role", ["amir", "shura"]);

    const { data: profilesData } = await supabase
      .from("profiles")
      .select("user_id, full_name, phone");

    const adminContacts: Contact[] = (adminsData || [])
      .filter((a: any) => a.user_id !== user?.id && a.user_id !== receiverId)
      .map((a: any) => {
        const profile = profilesData?.find(p => p.user_id === a.user_id);
        return {
          id: a.user_id,
          contact_name: profile?.full_name || "Unknown",
          contact_phone: profile?.phone || null,
          contact_user_id: a.user_id,
        };
      });

    const userContacts: Contact[] = (data || [])
      .filter(c => c.contact_user_id !== receiverId)
      .map(c => ({
        id: c.id,
        contact_name: c.contact_name,
        contact_phone: c.contact_phone,
        contact_user_id: c.contact_user_id,
      }));

    // Combine and remove duplicates
    const allContacts = [...userContacts];
    adminContacts.forEach(ac => {
      if (!allContacts.find(c => c.contact_user_id === ac.contact_user_id)) {
        allContacts.push(ac);
      }
    });

    setForwardContacts(allContacts);
  };

  const handleForwardMessage = async () => {
    if (!forwardingMessage || selectedForwardContacts.length === 0) return;

    setIsSending(true);
    
    const forwardPromises = selectedForwardContacts.map(contactId => {
      const contact = forwardContacts.find(c => c.id === contactId || c.contact_user_id === contactId);
      const targetUserId = contact?.contact_user_id || contactId;
      
      return supabase.from("messages").insert({
        sender_id: user?.id,
        receiver_id: targetUserId,
        message_text: `↪️ ফরওয়ার্ড: ${forwardingMessage.message_text}`,
        audio_url: forwardingMessage.audio_url,
        audio_duration: forwardingMessage.audio_duration,
        file_url: forwardingMessage.file_url,
        file_type: forwardingMessage.file_type,
        file_name: forwardingMessage.file_name,
      });
    });

    const results = await Promise.all(forwardPromises);
    const hasError = results.some(r => r.error);

    if (hasError) {
      toast.error("কিছু মেসেজ ফরওয়ার্ড করতে ব্যর্থ");
    } else {
      toast.success(`${selectedForwardContacts.length} জনকে ফরওয়ার্ড করা হয়েছে`);
    }

    setForwardingMessage(null);
    setSelectedForwardContacts([]);
    setIsSending(false);
  };

  const toggleForwardContact = (contactId: string) => {
    setSelectedForwardContacts(prev => 
      prev.includes(contactId) 
        ? prev.filter(id => id !== contactId)
        : [...prev, contactId]
    );
  };

  const handleTyping = useCallback(async () => {
    if (!presenceChannelRef.current || !user) return;

    await presenceChannelRef.current.track({ user_id: user.id, is_typing: true });

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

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
      toast.error("ফোন নম্বর নেই");
    }
  };

  const handleVideoCall = () => {
    toast.info("ভিডিও কল শীঘ্রই আসছে!");
  };

  const getReplyMessage = (replyId: string | null | undefined): Message | undefined => {
    if (!replyId) return undefined;
    return messages.find(m => m.id === replyId);
  };

  const renderMessageContent = (msg: Message) => {
    const replyMsg = getReplyMessage(msg.reply_to_id);
    
    return (
      <>
        {replyMsg && (
          <div className="mb-2 p-2 rounded bg-black/10 dark:bg-white/10 border-l-2 border-amber-500">
            <p className="text-xs opacity-70 truncate">
              <CornerUpLeft className="w-3 h-3 inline mr-1" />
              {replyMsg.message_text.substring(0, 50)}
              {replyMsg.message_text.length > 50 ? '...' : ''}
            </p>
          </div>
        )}
        {/* Image message */}
        {msg.file_url && msg.file_type?.includes('image') ? (
          <div className="py-1">
            <img 
              src={msg.file_url} 
              alt={msg.file_name || 'Image'} 
              className="max-w-full rounded-lg cursor-pointer hover:opacity-90 transition-opacity"
              style={{ maxHeight: '200px' }}
              onClick={() => setImagePreview(msg.file_url!)}
            />
          </div>
        ) : msg.file_url && !msg.file_type?.includes('image') ? (
          <a 
            href={msg.file_url} 
            target="_blank" 
            rel="noopener noreferrer"
            className="flex items-center gap-2 py-1 hover:underline"
          >
            <FileText className="w-5 h-5" />
            <span className="text-sm">{msg.file_name || 'File'}</span>
          </a>
        ) : msg.audio_url ? (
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
      </>
    );
  };

  // Sync pending messages manually
  const handleSyncPending = async () => {
    if (!isOnline || pendingMessages.length === 0) return;
    
    setIsSyncing(true);
    let successCount = 0;
    
    for (const msg of pendingMessages) {
      try {
        const { error } = await supabase.from('messages').insert({
          sender_id: msg.sender_id,
          receiver_id: msg.receiver_id,
          message_text: msg.message_text,
          reply_to_id: msg.reply_to_id,
        });
        
        if (!error) {
          await removePendingMessage(msg.id);
          successCount++;
        }
      } catch (e) {
        console.error('Sync error:', e);
      }
    }
    
    if (successCount > 0) {
      setPendingMessages(prev => prev.filter(p => !pendingMessages.slice(0, successCount).find(m => m.id === p.id)));
      toast.success(`${successCount} টি মেসেজ সিঙ্ক হয়েছে`);
    }
    
    setIsSyncing(false);
  };

  return (
    <>
      <Card className="card-white flex flex-col h-[500px]">
        <CardHeader className="pb-3 border-b">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Button variant="ghost" size="icon" onClick={onClose} className="h-8 w-8">
                <ArrowLeft className="w-4 h-4" />
              </Button>
              <div className="w-10 h-10 rounded-full bg-amber-500/10 flex items-center justify-center relative">
                <MessageSquare className="w-5 h-5 text-amber-600" />
                {!isOnline && (
                  <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-amber-500 rounded-full flex items-center justify-center">
                    <WifiOff className="w-2.5 h-2.5 text-white" />
                  </div>
                )}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <CardTitle className="text-base">{contact.contact_name}</CardTitle>
                  {!isOnline && (
                    <Badge variant="outline" className="h-5 text-[10px] border-amber-300 text-amber-600">
                      অফলাইন
                    </Badge>
                  )}
                </div>
                {contact.contact_phone && (
                  <p className="text-xs text-muted-foreground">{contact.contact_phone}</p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-1">
              {/* Pending sync button */}
              {pendingMessages.length > 0 && isOnline && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleSyncPending}
                  disabled={isSyncing}
                  className="h-8 w-8 text-blue-600 hover:bg-blue-100 relative"
                >
                  <RefreshCw className={cn("w-4 h-4", isSyncing && "animate-spin")} />
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-blue-500 text-white text-[10px] rounded-full flex items-center justify-center">
                    {pendingMessages.length}
                  </span>
                </Button>
              )}
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setShowSearch(!showSearch)}
                className={cn("h-8 w-8", showSearch && "bg-amber-100 text-amber-600")}
              >
                <Search className="w-4 h-4" />
              </Button>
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
        
        {/* Offline Mode Banner */}
        {!isOnline && (
          <div className="px-4 py-2 bg-amber-50 border-b flex items-center gap-2 text-sm text-amber-700">
            <CloudOff className="w-4 h-4" />
            <span>অফলাইন মোড - মেসেজ পেন্ডিং থাকবে</span>
          </div>
        )}
        
        {/* Pending Messages Indicator */}
        {pendingMessages.length > 0 && (
          <div className="px-4 py-2 bg-blue-50 border-b flex items-center justify-between text-sm">
            <div className="flex items-center gap-2 text-blue-700">
              <Clock className="w-4 h-4" />
              <span>{pendingMessages.length} টি মেসেজ পেন্ডিং</span>
            </div>
            {isOnline && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleSyncPending}
                disabled={isSyncing}
                className="h-6 text-xs text-blue-600 hover:text-blue-700"
              >
                {isSyncing ? (
                  <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                ) : (
                  <RefreshCw className="w-3 h-3 mr-1" />
                )}
                সিঙ্ক করুন
              </Button>
            )}
          </div>
        )}
        
        {/* Search Bar */}
        {showSearch && (
          <div className="px-4 py-2 border-b">
            <Input
              placeholder="মেসেজ সার্চ করুন..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-8 text-sm"
              autoFocus
            />
          </div>
        )}
        
        {/* Pinned Messages */}
        {pinnedMessages.length > 0 && (
          <div className="px-4 py-2 bg-amber-50 dark:bg-amber-900/20 border-b">
            <p className="text-xs font-medium text-amber-600 flex items-center gap-1 mb-1">
              <Pin className="w-3 h-3" /> পিন করা মেসেজ ({pinnedMessages.length})
            </p>
            <div className="space-y-1">
              {pinnedMessages.slice(0, 2).map(pm => (
                <p key={pm.id} className="text-xs truncate text-muted-foreground">
                  {pm.message_text}
                </p>
              ))}
            </div>
          </div>
        )}
        
        <CardContent className="flex-1 overflow-y-auto p-4 space-y-3">
          {isLoading ? (
            <div className="flex items-center justify-center h-full">
              <Loader2 className="w-6 h-6 animate-spin text-amber-500" />
            </div>
          ) : (messages.length === 0 && pendingMessages.length === 0) ? (
            <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
              <MessageSquare className="w-12 h-12 mb-2 opacity-30" />
              <p className="text-sm">এখনো কোনো মেসেজ নেই</p>
              <p className="text-xs">কথোপকথন শুরু করুন!</p>
            </div>
          ) : (
            <>
            {/* Filter messages based on search */}
            {[...messages, ...pendingMessages]
              .filter(msg => 
                !searchQuery || 
                msg.message_text.toLowerCase().includes(searchQuery.toLowerCase())
              )
              .map((msg) => {
                const isSent = msg.sender_id === user?.id;
                const canEdit = isSent && !msg.audio_url && !msg.file_url;
                const isPending = 'pending' in msg && msg.pending;
              
              return (
                <div
                  key={msg.id}
                  className={cn(
                    "flex group",
                    isSent ? "justify-end" : "justify-start"
                  )}
                >
                  <div className="flex items-start gap-1">
                    {isSent && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <MoreVertical className="w-3 h-3" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => setReplyingTo(msg)}>
                            <Reply className="w-4 h-4 mr-2" />
                            রিপ্লাই করুন
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handlePinMessage(msg.id, msg.is_pinned || false)}>
                            <Pin className="w-4 h-4 mr-2" />
                            {msg.is_pinned ? "আনপিন করুন" : "পিন করুন"}
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleStarMessage(msg.id, msg.is_starred || false)}>
                            <Star className={cn("w-4 h-4 mr-2", msg.is_starred && "fill-amber-400 text-amber-400")} />
                            {msg.is_starred ? "স্টার সরান" : "স্টার করুন"}
                          </DropdownMenuItem>
                          {canEdit && (
                            <DropdownMenuItem onClick={() => openEditDialog(msg)}>
                              <Edit2 className="w-4 h-4 mr-2" />
                              এডিট করুন
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem onClick={() => openForwardDialog(msg)}>
                            <Forward className="w-4 h-4 mr-2" />
                            ফরওয়ার্ড করুন
                          </DropdownMenuItem>
                          <DropdownMenuItem 
                            onClick={() => handleDeleteMessage(msg.id)}
                            className="text-red-600"
                          >
                            <Trash2 className="w-4 h-4 mr-2" />
                            মুছুন
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                    <div
                      className={cn(
                        "max-w-[75%] px-4 py-2 rounded-2xl relative",
                        isSent
                          ? isPending 
                            ? "bg-amber-400/80 text-white rounded-br-sm border border-dashed border-amber-600"
                            : "bg-amber-500 text-white rounded-br-sm"
                          : "bg-secondary text-foreground rounded-bl-sm"
                      )}
                    >
                      {/* Pending indicator overlay */}
                      {isPending && (
                        <div className="absolute -left-2 top-1/2 -translate-y-1/2">
                          <Clock className="w-4 h-4 text-amber-600 animate-pulse" />
                        </div>
                      )}
                      {renderMessageContent(msg)}
                      <div className={cn(
                        "flex items-center gap-1 text-[10px] mt-1",
                        isSent ? "text-white/70 justify-end" : "text-muted-foreground"
                      )}>
                        {msg.is_starred && (
                          <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        )}
                        {msg.is_edited && <span>(এডিটেড)</span>}
                        <span>
                          {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                        {isSent && (
                          isPending ? (
                            <span title="পেন্ডিং - অনলাইন হলে সিঙ্ক হবে" className="flex items-center gap-1">
                              <Clock className="w-3 h-3 text-amber-200 animate-pulse" />
                              <span className="text-amber-200">পেন্ডিং</span>
                            </span>
                          ) : msg.is_read ? (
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
                </div>
              );
            })}
            </>
          )}
          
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

        {/* Reply Preview */}
        {replyingTo && (
          <div className="px-4 py-2 bg-secondary/50 border-t flex items-center justify-between">
            <div className="flex items-center gap-2 flex-1 min-w-0">
              <Reply className="w-4 h-4 text-amber-600 flex-shrink-0" />
              <p className="text-sm truncate">
                রিপ্লাই: {replyingTo.message_text.substring(0, 40)}...
              </p>
            </div>
            <Button variant="ghost" size="icon" onClick={() => setReplyingTo(null)} className="h-6 w-6">
              <X className="w-4 h-4" />
            </Button>
          </div>
        )}

        {/* Message Input */}
        <div className="p-4 border-t">
          <div className="flex gap-2 items-center">
            <input
              type="file"
              ref={imageInputRef}
              onChange={handleImageSelect}
              accept="image/*"
              className="hidden"
            />
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileSelect}
              className="hidden"
            />
            <Button
              variant="ghost"
              size="icon"
              onClick={() => imageInputRef.current?.click()}
              disabled={isSending}
              className="h-9 w-9 text-amber-600 hover:text-amber-700 hover:bg-amber-100"
              title="ছবি পাঠান"
            >
              <Image className="w-5 h-5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => fileInputRef.current?.click()}
              disabled={isSending}
              className="h-9 w-9 text-sky-600 hover:text-sky-700 hover:bg-sky-100"
              title="ফাইল পাঠান"
            >
              <Paperclip className="w-5 h-5" />
            </Button>
            <VoiceRecorder 
              onRecordingComplete={handleSendVoiceMessage}
              disabled={isSending}
            />
            <Input
              placeholder="মেসেজ লিখুন..."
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

      {/* Edit Message Dialog */}
      <Dialog open={!!editingMessage} onOpenChange={() => setEditingMessage(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>মেসেজ এডিট করুন</DialogTitle>
          </DialogHeader>
          <Input
            value={editText}
            onChange={(e) => setEditText(e.target.value)}
            placeholder="নতুন মেসেজ..."
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingMessage(null)}>
              বাতিল
            </Button>
            <Button variant="golden" onClick={handleEditMessage}>
              সংরক্ষণ করুন
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Image Preview Dialog */}
      <Dialog open={!!imagePreview} onOpenChange={() => setImagePreview(null)}>
        <DialogContent className="max-w-3xl">
          {imagePreview && (
            <img 
              src={imagePreview} 
              alt="Preview" 
              className="w-full h-auto max-h-[80vh] object-contain"
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Forward Message Dialog */}
      <Dialog open={!!forwardingMessage} onOpenChange={() => setForwardingMessage(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Forward className="w-5 h-5" />
              মেসেজ ফরওয়ার্ড করুন
            </DialogTitle>
          </DialogHeader>
          <div className="max-h-[300px] overflow-y-auto space-y-2">
            {forwardContacts.length === 0 ? (
              <p className="text-center text-muted-foreground py-4">
                ফরওয়ার্ড করার জন্য কোনো কন্টাক্ট নেই
              </p>
            ) : (
              forwardContacts.map((fc) => {
                const contactId = fc.contact_user_id || fc.id;
                const isSelected = selectedForwardContacts.includes(contactId);
                
                return (
                  <div
                    key={contactId}
                    onClick={() => toggleForwardContact(contactId)}
                    className={cn(
                      "flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors",
                      isSelected 
                        ? "bg-amber-100 dark:bg-amber-900/30 border border-amber-500" 
                        : "bg-secondary/30 hover:bg-secondary/50"
                    )}
                  >
                    <div className="w-10 h-10 rounded-full bg-amber-500/10 flex items-center justify-center">
                      <MessageSquare className="w-5 h-5 text-amber-600" />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium">{fc.contact_name}</p>
                      {fc.contact_phone && (
                        <p className="text-xs text-muted-foreground">{fc.contact_phone}</p>
                      )}
                    </div>
                    {isSelected && (
                      <Check className="w-5 h-5 text-amber-600" />
                    )}
                  </div>
                );
              })
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setForwardingMessage(null)}>
              বাতিল
            </Button>
            <Button 
              variant="golden" 
              onClick={handleForwardMessage}
              disabled={selectedForwardContacts.length === 0 || isSending}
            >
              {isSending ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : (
                <Forward className="w-4 h-4 mr-2" />
              )}
              ফরওয়ার্ড ({selectedForwardContacts.length})
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
