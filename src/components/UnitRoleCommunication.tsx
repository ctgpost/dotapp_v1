import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ChatPanel } from "@/components/ChatPanel";
import { GroupChatPanel } from "@/components/GroupChatPanel";
import { toast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { 
  Users, Phone, MessageCircle, Video, Search, 
  Loader2, Crown, Shield, User, WifiOff
} from "lucide-react";
import { useOnlineStatus } from "@/hooks/use-offline";

interface UnitMember {
  user_id: string;
  role: string;
  profile: {
    full_name: string | null;
    phone: string | null;
  } | null;
}

interface Contact {
  id: string;
  contact_name: string;
  contact_phone: string | null;
  contact_user_id: string | null;
}

export function UnitRoleCommunication() {
  const { user, roles } = useAuth();
  const isOnline = useOnlineStatus();
  const [members, setMembers] = useState<UnitMember[]>([]);
  const [filteredMembers, setFilteredMembers] = useState<UnitMember[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
  const [isGroupMode, setIsGroupMode] = useState(false);
  
  // Chat state
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [groupContacts, setGroupContacts] = useState<Contact[]>([]);

  // Get current user's role and unit
  const currentRole = roles.find(r => r.role === 'amir' || r.role === 'shura');
  const isAmir = roles.some(r => r.role === 'amir');
  const isShura = roles.some(r => r.role === 'shura');
  const unitId = currentRole?.unit_id;

  useEffect(() => {
    if (unitId) {
      fetchMembers();

      // Real-time subscription for new members
      const channel = supabase
        .channel('unit-members-changes')
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'user_roles',
            filter: `unit_id=eq.${unitId}`,
          },
          async (payload) => {
            const newRole = payload.new as { user_id: string; role: string };
            if (newRole.user_id !== user?.id) {
              const { data: profileData } = await supabase
                .from('profiles')
                .select('full_name, phone')
                .eq('user_id', newRole.user_id)
                .single();

              const newMember: UnitMember = {
                user_id: newRole.user_id,
                role: newRole.role,
                profile: profileData
              };
              
              setMembers(prev => [newMember, ...prev]);
              toast({
                title: "নতুন সদস্য যুক্ত হয়েছে",
                description: `${profileData?.full_name || 'নতুন সদস্য'} যুক্ত হয়েছেন`,
              });
            }
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [unitId, user?.id]);

  useEffect(() => {
    const filtered = members.filter(member => {
      const name = member.profile?.full_name?.toLowerCase() || "";
      const phone = member.profile?.phone?.toLowerCase() || "";
      const search = searchTerm.toLowerCase();
      return name.includes(search) || phone.includes(search);
    });
    setFilteredMembers(filtered);
  }, [searchTerm, members]);

  const fetchMembers = async () => {
    if (!unitId) return;
    setIsLoading(true);

    // Determine which roles to fetch based on current user's role
    let targetRoles: ("amir" | "shura" | "mamur")[] = [];
    if (isAmir) {
      targetRoles = ['shura']; // Amir can communicate with Shura
    } else if (isShura) {
      targetRoles = ['mamur']; // Shura can communicate with Mamur
    }

    const { data: rolesData } = await supabase
      .from("user_roles")
      .select("user_id, role")
      .eq("unit_id", unitId)
      .in("role", targetRoles)
      .neq("user_id", user?.id);

    if (rolesData) {
      const userIds = [...new Set(rolesData.map(r => r.user_id))];
      
      const { data: profilesData } = await supabase
        .from("profiles")
        .select("user_id, full_name, phone")
        .in("user_id", userIds);

      const combined = rolesData.map((member) => ({
        ...member,
        profile: profilesData?.find(p => p.user_id === member.user_id) || null
      }));

      setMembers(combined);
      setFilteredMembers(combined);
    }
    setIsLoading(false);
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'amir': return Crown;
      case 'shura': return Shield;
      default: return User;
    }
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'amir': return "bg-green-100 text-green-700";
      case 'shura': return "bg-amber-100 text-amber-700";
      default: return "bg-sky-100 text-sky-700";
    }
  };

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'amir': return "আমীর";
      case 'shura': return "শুরা";
      default: return "মামুর";
    }
  };

  const toggleMemberSelection = (userId: string) => {
    setSelectedMembers(prev => 
      prev.includes(userId) 
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    );
  };

  const handleOpenChat = (member: UnitMember) => {
    setSelectedContact({
      id: member.user_id,
      contact_name: member.profile?.full_name || "Unknown",
      contact_phone: member.profile?.phone || null,
      contact_user_id: member.user_id,
    });
  };

  const handleGroupChat = () => {
    const selected = members.filter(m => selectedMembers.includes(m.user_id));
    if (selected.length === 0) {
      toast({
        title: "ত্রুটি",
        description: "অন্তত একজন সদস্য নির্বাচন করুন",
        variant: "destructive",
      });
      return;
    }

    const contacts: Contact[] = selected.map(member => ({
      id: member.user_id,
      contact_name: member.profile?.full_name || "Unknown",
      contact_phone: member.profile?.phone || null,
      contact_user_id: member.user_id,
    }));

    setGroupContacts(contacts);
    setSelectedMembers([]);
    setIsGroupMode(false);
  };

  const handleCall = (phone: string | null) => {
    if (phone) {
      window.location.href = `tel:${phone}`;
    } else {
      toast({
        title: "ত্রুটি",
        description: "ফোন নম্বর নেই",
        variant: "destructive",
      });
    }
  };

  const handleVideoCall = (phone: string | null) => {
    if (phone) {
      window.open(`https://wa.me/${phone.replace(/\D/g, '')}?video=true`, '_blank');
    } else {
      toast({
        title: "ত্রুটি",
        description: "ফোন নম্বর নেই",
        variant: "destructive",
      });
    }
  };

  // If not Amir or Shura, don't show this component
  if (!isAmir && !isShura) {
    return null;
  }

  // Show individual chat
  if (selectedContact) {
    return (
      <ChatPanel
        contact={selectedContact}
        onClose={() => setSelectedContact(null)}
      />
    );
  }

  // Show group chat
  if (groupContacts.length > 0) {
    return (
      <GroupChatPanel
        contacts={groupContacts}
        onClose={() => setGroupContacts([])}
      />
    );
  }

  const title = isAmir ? "শুরা সদস্যদের সাথে যোগাযোগ" : "মামুরদের সাথে যোগাযোগ";

  return (
    <Card className="card-white">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <Users className="w-5 h-5 text-teal-500" />
            {title}
            {!isOnline && (
              <Badge variant="outline" className="text-amber-600 border-amber-300 bg-amber-50 ml-2">
                <WifiOff className="w-3 h-3 mr-1" />
                অফলাইন
              </Badge>
            )}
          </CardTitle>
          <Button
            variant={isGroupMode ? "default" : "outline"}
            size="sm"
            onClick={() => {
              setIsGroupMode(!isGroupMode);
              setSelectedMembers([]);
            }}
            className="gap-1"
          >
            <Users className="w-4 h-4" />
            {isGroupMode ? "বাতিল" : "গ্রুপ"}
          </Button>
        </div>
        
        {/* Search */}
        <div className="relative mt-3">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="নাম বা ফোন দিয়ে খুঁজুন..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </CardHeader>
      
      <CardContent className="space-y-3">
        {/* Group Action Bar */}
        {isGroupMode && selectedMembers.length > 0 && (
          <div className="flex items-center justify-between p-3 bg-teal-50 dark:bg-teal-900/20 rounded-lg animate-fade-up">
            <span className="text-sm font-medium">
              {selectedMembers.length} জন নির্বাচিত
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={handleGroupChat}
              className="gap-1"
            >
              <MessageCircle className="w-4 h-4" />
              গ্রুপ চ্যাট
            </Button>
          </div>
        )}

        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-teal-500" />
          </div>
        ) : filteredMembers.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Users className="w-10 h-10 mx-auto mb-2 opacity-30" />
            <p>{isAmir ? "কোনো শুরা সদস্য নেই" : "কোনো মামুর নেই"}</p>
          </div>
        ) : (
          <div className="space-y-2 max-h-[300px] overflow-y-auto">
            {filteredMembers.map((member) => {
              const RoleIcon = getRoleIcon(member.role);
              return (
                <div
                  key={member.user_id}
                  className={`flex items-center justify-between p-3 rounded-lg transition-colors ${
                    selectedMembers.includes(member.user_id) 
                      ? 'bg-teal-100 dark:bg-teal-900/30' 
                      : 'bg-secondary/30 hover:bg-secondary/50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {isGroupMode && (
                      <Checkbox
                        checked={selectedMembers.includes(member.user_id)}
                        onCheckedChange={() => toggleMemberSelection(member.user_id)}
                      />
                    )}
                    <div className="w-10 h-10 rounded-full bg-teal-500/10 flex items-center justify-center">
                      <RoleIcon className="w-5 h-5 text-teal-600" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-foreground">
                          {member.profile?.full_name || "অজানা"}
                        </p>
                        <span className={`px-1.5 py-0.5 rounded text-xs font-medium ${getRoleColor(member.role)}`}>
                          {getRoleLabel(member.role)}
                        </span>
                      </div>
                      {member.profile?.phone && (
                        <p className="text-xs text-muted-foreground">{member.profile.phone}</p>
                      )}
                    </div>
                  </div>
                  {!isGroupMode && (
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleOpenChat(member)}
                        className="h-8 w-8 text-sky-600 hover:text-sky-700 hover:bg-sky-100"
                        title="মেসেজ"
                      >
                        <MessageCircle className="w-4 h-4" />
                      </Button>
                      {member.profile?.phone && (
                        <>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleCall(member.profile?.phone || null)}
                            className="h-8 w-8 text-green-600 hover:text-green-700 hover:bg-green-100"
                            title="ভয়েস কল"
                          >
                            <Phone className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleVideoCall(member.profile?.phone || null)}
                            className="h-8 w-8 text-purple-600 hover:text-purple-700 hover:bg-purple-100"
                            title="ভিডিও কল"
                          >
                            <Video className="w-4 h-4" />
                          </Button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
        
        {/* Summary */}
        <div className="pt-3 border-t text-sm text-muted-foreground">
          মোট: {members.length} জন {isAmir ? "শুরা সদস্য" : "মামুর"}
        </div>
      </CardContent>
    </Card>
  );
}