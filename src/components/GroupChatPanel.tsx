import { useState, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";
import { 
  ArrowLeft, Send, Loader2, Users, Phone, Mic, 
  Image, Paperclip, FileText, MoreVertical, Trash2, Forward, Search, Pin, Clock, Check, Star,
  WifiOff, RefreshCw, CloudOff
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { VoiceRecorder, AudioPlayer } from "./VoiceRecorder";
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
import { cn } from "@/lib/utils";
import { useOfflineMessages, useOfflineCache } from "@/hooks/use-offline";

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
  file_url?: string | null;
  file_type?: string | null;
  file_name?: string | null;
  created_at: string;
  is_read: boolean;
  is_pinned?: boolean;
  is_starred?: boolean;
  pending?: boolean;
}

interface GroupChatPanelProps {
  contacts: Contact[];
  onClose: () => void;
}

export function GroupChatPanel({ contacts, onClose }: GroupChatPanelProps) {
  const { user } = useAuth();
  const { isOnline, savePendingMessage, getPendingMessages, removePendingMessage, syncPendingMessages } = useOfflineMessages();
  const { cacheData, getCachedData } = useOfflineCache();
  const [messages, setMessages] = useState<Message[]>([]);
  const [pendingMessages, setPendingMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const contactUserIds = contacts
    .map(c => c.contact_user_id)
    .filter(Boolean) as string[];

  // Load pending messages on mount
  useEffect(() => {
    loadPendingMessages();
  }, []);

  // Auto-sync when coming online
  useEffect(() => {
    if (isOnline && pendingMessages.length > 0) {
      handleAutoSync();
    }
  }, [isOnline]);

  const loadPendingMessages = async () => {
    const pending = await getPendingMessages();
    // Filter pending messages for this group
    const groupPending = pending.filter(msg => 
      contactUserIds.includes(msg.receiver_id)
    );
    setPendingMessages(groupPending.map(p => ({
      id: p.id,
      sender_id: p.sender_id,
      receiver_id: p.receiver_id,
      message_text: p.message_text,
      audio_url: p.audio_url || null,
      audio_duration: p.audio_duration || null,
      file_url: p.file_url || null,
      file_type: p.file_type || null,
      file_name: p.file_name || null,
      created_at: p.created_at,
      is_read: false,
      pending: true
    })));
  };

  const handleAutoSync = async () => {
    if (!user || isSyncing) return;
    
    setIsSyncing(true);
    let successCount = 0;
    let failCount = 0;

    for (const pendingMsg of pendingMessages) {
      try {
        const { error } = await supabase.from("messages").insert({
          sender_id: pendingMsg.sender_id,
          receiver_id: pendingMsg.receiver_id,
          message_text: pendingMsg.message_text,
          audio_url: pendingMsg.audio_url,
          audio_duration: pendingMsg.audio_duration,
          file_url: pendingMsg.file_url,
          file_type: pendingMsg.file_type,
          file_name: pendingMsg.file_name
        });

        if (!error) {
          await removePendingMessage(pendingMsg.id);
          successCount++;
        } else {
          failCount++;
        }
      } catch (err) {
        failCount++;
      }
    }

    // Reload pending messages
    await loadPendingMessages();
    
    if (successCount > 0) {
      toast.success(`${successCount}টি পেন্ডিং মেসেজ সিঙ্ক হয়েছে`);
    }
    if (failCount > 0) {
      toast.error(`${failCount}টি মেসেজ সিঙ্ক করতে ব্যর্থ`);
    }
    
    setIsSyncing(false);
    fetchMessages();
  };

  useEffect(() => {
    if (user && contactUserIds.length > 0) {
      fetchMessages();
      
      const channel = supabase
        .channel('group-messages')
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'messages'
          },
          (payload) => {
            if (payload.eventType === 'INSERT') {
              const newMsg = payload.new as Message;
              if (
                (newMsg.sender_id === user.id && contactUserIds.includes(newMsg.receiver_id)) ||
                (contactUserIds.includes(newMsg.sender_id) && newMsg.receiver_id === user.id)
              ) {
                setMessages(prev => [...prev, newMsg]);
                scrollToBottom();
              }
            } else if (payload.eventType === 'DELETE') {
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
    }
  }, [user, contactUserIds.join(',')]);

  const fetchMessages = async () => {
    if (!user || contactUserIds.length === 0) return;

    setIsLoading(true);
    
    const cacheKey = `group-messages-${contactUserIds.sort().join('-')}`;
    
    // Try cache first if offline
    if (!isOnline) {
      const cached = await getCachedData<Message[]>(cacheKey);
      if (cached) {
        setMessages(cached);
      }
      setIsLoading(false);
      return;
    }
    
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
      // Try cache on error
      const cached = await getCachedData<Message[]>(cacheKey);
      if (cached) {
        setMessages(cached);
      }
    } else {
      const msgs = (data || []) as Message[];
      setMessages(msgs);
      // Cache for offline
      await cacheData(cacheKey, msgs);
      scrollToBottom();
    }
    setIsLoading(false);
  };

  const scrollToBottom = () => {
    setTimeout(() => {
      scrollRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  };

  const sendMessage = async (
    text: string, 
    audioUrl?: string, 
    audioDuration?: number,
    fileUrl?: string,
    fileType?: string,
    fileName?: string
  ) => {
    if (!user || contactUserIds.length === 0) return;
    if (!text.trim() && !audioUrl && !fileUrl) return;

    setIsSending(true);
    
    const messageText = text.trim() || (audioUrl ? "🎤 Voice message" : fileUrl ? `📎 ${fileName}` : "");

    // If offline, save pending messages
    if (!isOnline) {
      for (const receiverId of contactUserIds) {
        const pendingMsg: Message = {
          id: `pending-${Date.now()}-${receiverId}`,
          sender_id: user.id,
          receiver_id: receiverId,
          message_text: messageText,
          audio_url: audioUrl || null,
          audio_duration: audioDuration || null,
          file_url: fileUrl || null,
          file_type: fileType || null,
          file_name: fileName || null,
          created_at: new Date().toISOString(),
          is_read: false,
          pending: true
        };
        
        await savePendingMessage({
          id: pendingMsg.id,
          sender_id: user.id,
          receiver_id: receiverId,
          message_text: messageText,
          is_read: false,
          audio_url: audioUrl,
          audio_duration: audioDuration,
          file_url: fileUrl,
          file_type: fileType,
          file_name: fileName,
          created_at: pendingMsg.created_at,
          pending: true
        });
        
        setPendingMessages(prev => [...prev, pendingMsg]);
      }
      
      setNewMessage("");
      toast.info("অফলাইন - মেসেজ পেন্ডিং তালিকায় যুক্ত হয়েছে");
      setIsSending(false);
      return;
    }

    const insertPromises = contactUserIds.map(receiverId => 
      supabase.from("messages").insert({
        sender_id: user.id,
        receiver_id: receiverId,
        message_text: messageText,
        audio_url: audioUrl || null,
        audio_duration: audioDuration || null,
        file_url: fileUrl || null,
        file_type: fileType || null,
        file_name: fileName || null
      })
    );

    const results = await Promise.all(insertPromises);
    const hasError = results.some(r => r.error);

    if (hasError) {
      toast.error("কিছু মেসেজ পাঠাতে ব্যর্থ");
    } else {
      setNewMessage("");
    }
    setIsSending(false);
  };

  const handleSend = () => {
    sendMessage(newMessage);
  };

  const handleVoiceSend = async (audioBlob: Blob, duration: number) => {
    setIsSending(true);
    try {
      const reader = new FileReader();
      reader.readAsDataURL(audioBlob);
      reader.onloadend = async () => {
        const base64Audio = reader.result as string;
        await sendMessage("", base64Audio, duration);
        setIsSending(false);
      };
    } catch (error) {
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

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('message-attachments')
        .getPublicUrl(fileName);

      const fileType = type === 'image' ? 'image' : file.type || 'file';
      
      await sendMessage(
        type === 'image' ? '📷 Image' : `📎 ${file.name}`,
        undefined,
        undefined,
        publicUrl,
        fileType,
        file.name
      );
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

  const handleGroupCall = () => {
    const firstWithPhone = contacts.find(c => c.contact_phone);
    if (firstWithPhone?.contact_phone) {
      window.location.href = `tel:${firstWithPhone.contact_phone}`;
    } else {
      toast.error("কোনো ফোন নম্বর নেই");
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

  const renderMessageContent = (msg: Message) => {
    // Image message
    if (msg.file_url && msg.file_type?.includes('image')) {
      return (
        <img 
          src={msg.file_url} 
          alt={msg.file_name || 'Image'} 
          className="max-w-full rounded-lg cursor-pointer hover:opacity-90 transition-opacity"
          style={{ maxHeight: '200px' }}
          onClick={() => setImagePreview(msg.file_url!)}
        />
      );
    }
    
    // File message
    if (msg.file_url && !msg.file_type?.includes('image')) {
      return (
        <a 
          href={msg.file_url} 
          target="_blank" 
          rel="noopener noreferrer"
          className="flex items-center gap-2 hover:underline"
        >
          <FileText className="w-5 h-5" />
          <span className="text-sm">{msg.file_name || 'File'}</span>
        </a>
      );
    }
    
    // Voice message
    if (msg.audio_url) {
      return (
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
      );
    }
    
    // Text message
    return <p className="text-sm">{msg.message_text}</p>;
  };

  return (
    <>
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
                <CardTitle className="text-base flex items-center gap-2">
                  গ্রুপ চ্যাট ({contacts.length})
                  {!isOnline && (
                    <Badge variant="outline" className="bg-amber-100 text-amber-700 border-amber-300 text-xs">
                      <WifiOff className="w-3 h-3 mr-1" />
                      অফলাইন
                    </Badge>
                  )}
                </CardTitle>
                <p className="text-xs text-muted-foreground truncate max-w-[150px]">
                  {contacts.map(c => c.contact_name).join(", ")}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              {pendingMessages.length > 0 && (
                <Badge variant="secondary" className="bg-amber-100 text-amber-700 text-xs">
                  <Clock className="w-3 h-3 mr-1" />
                  {pendingMessages.length}
                </Badge>
              )}
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setShowSearch(!showSearch)}
                className={cn("h-8 w-8", showSearch && "bg-amber-100 text-amber-600")}
              >
                <Search className="w-4 h-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={handleGroupCall}
                className="text-green-600 hover:text-green-700 hover:bg-green-100"
              >
                <Phone className="w-5 h-5" />
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="flex-1 flex flex-col p-0 overflow-hidden">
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
          
          <ScrollArea className="flex-1 p-4">
            {isLoading ? (
              <div className="flex items-center justify-center h-full">
                <Loader2 className="w-6 h-6 animate-spin text-amber-500" />
              </div>
            ) : messages.length === 0 && pendingMessages.length === 0 ? (
              <div className="flex items-center justify-center h-full text-muted-foreground">
                <p>এখনো কোনো মেসেজ নেই। কথোপকথন শুরু করুন!</p>
              </div>
            ) : (
              <div className="space-y-3">
                {/* Offline notice */}
                {!isOnline && (
                  <div className="flex items-center justify-center py-2">
                    <Badge variant="outline" className="bg-amber-50 border-amber-200 text-amber-700">
                      <CloudOff className="w-3 h-3 mr-1" />
                      অফলাইন মোড - মেসেজ পেন্ডিং থাকবে
                    </Badge>
                  </div>
                )}
                {[...messages, ...pendingMessages]
                  .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
                  .filter(msg => 
                    !searchQuery || 
                    msg.message_text.toLowerCase().includes(searchQuery.toLowerCase())
                  )
                  .map((msg) => {
                    const isSent = msg.sender_id === user?.id;
                    const isPending = msg.pending;
                  return (
                    <div
                      key={msg.id}
                      className={cn("flex group", isSent ? "justify-end" : "justify-start")}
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
                              <DropdownMenuItem 
                                onClick={() => handlePinMessage(msg.id, msg.is_pinned || false)}
                              >
                                <Pin className="w-4 h-4 mr-2" />
                                {msg.is_pinned ? "আনপিন করুন" : "পিন করুন"}
                              </DropdownMenuItem>
                              <DropdownMenuItem 
                                onClick={() => handleStarMessage(msg.id, msg.is_starred || false)}
                              >
                                <Star className={cn("w-4 h-4 mr-2", msg.is_starred && "fill-amber-400 text-amber-400")} />
                                {msg.is_starred ? "স্টার সরান" : "স্টার করুন"}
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
                            "max-w-[80%] rounded-2xl px-4 py-2 relative",
                            isPending
                              ? "bg-amber-400/80 text-white rounded-br-md border-2 border-dashed border-amber-300"
                              : isSent
                                ? "bg-amber-500 text-white rounded-br-md"
                                : "bg-secondary text-foreground rounded-bl-md"
                          )}
                        >
                          {isPending && (
                            <div className="absolute -top-1 -right-1 w-5 h-5 bg-white rounded-full flex items-center justify-center shadow-sm">
                              <Clock className="w-3 h-3 text-amber-600 animate-pulse" />
                            </div>
                          )}
                          {!isSent && (
                            <p className="text-xs font-medium mb-1 opacity-70">
                              {getContactName(msg.sender_id)}
                            </p>
                          )}
                          {renderMessageContent(msg)}
                          <div className="flex items-center justify-between gap-2">
                            <p className={cn(
                              "text-xs mt-1",
                              isSent ? "text-white/70" : "text-muted-foreground"
                            )}>
                              {formatTime(msg.created_at)}
                            </p>
                            {isPending && (
                              <span className="text-xs text-white/80">পেন্ডিং</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
                <div ref={scrollRef} />
              </div>
            )}
          </ScrollArea>

          {/* Message Input */}
          <div className="p-4 border-t">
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
            <div className="flex gap-2 items-center">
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
                onRecordingComplete={handleVoiceSend}
                disabled={isSending}
              />
              <Input
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="মেসেজ লিখুন..."
                onKeyPress={(e) => e.key === "Enter" && handleSend()}
                disabled={isSending}
                className="flex-1"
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
          </div>
        </CardContent>
      </Card>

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
    </>
  );
}
