import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { ChatPanel } from "@/components/ChatPanel";
import { GroupChatPanel } from "@/components/GroupChatPanel";
import { toast } from "@/hooks/use-toast";
import { 
  Users, Phone, MessageCircle, Video, Search, 
  Loader2, Crown, Shield, Building, UserPlus, X, Bell
} from "lucide-react";

interface UnitAdmin {
  user_id: string;
  role: string;
  unit: {
    id: string;
    name: string;
    level: string;
  };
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

export function SuperAdminCommunication() {
  const { user } = useAuth();
  const [admins, setAdmins] = useState<UnitAdmin[]>([]);
  const [filteredAdmins, setFilteredAdmins] = useState<UnitAdmin[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedAdmins, setSelectedAdmins] = useState<string[]>([]);
  const [isGroupMode, setIsGroupMode] = useState(false);
  const [newAdminsCount, setNewAdminsCount] = useState(0);
  
  // Chat state
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [groupContacts, setGroupContacts] = useState<Contact[]>([]);

  useEffect(() => {
    fetchAdmins();

    // Subscribe to real-time updates for new admin roles
    const channel = supabase
      .channel('admin-roles-changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'user_roles',
        },
        async (payload) => {
          const newRole = payload.new as { user_id: string; role: string; unit_id: string };
          if (newRole.role === 'amir' || newRole.role === 'shura') {
            // Fetch the new admin details
            const { data: unitData } = await supabase
              .from('units')
              .select('id, name, level')
              .eq('id', newRole.unit_id)
              .single();
            
            const { data: profileData } = await supabase
              .from('profiles')
              .select('full_name, phone')
              .eq('user_id', newRole.user_id)
              .single();

            if (unitData && unitData.level !== 'global') {
              const newAdmin: UnitAdmin = {
                user_id: newRole.user_id,
                role: newRole.role,
                unit: unitData,
                profile: profileData
              };
              
              setAdmins(prev => [newAdmin, ...prev]);
              setNewAdminsCount(prev => prev + 1);
              
              toast({
                title: "নতুন এডমিন যুক্ত হয়েছে",
                description: `${profileData?.full_name || 'নতুন'} ${newRole.role === 'amir' ? 'আমীর' : 'শুরা'} হিসেবে যুক্ত হয়েছেন`,
              });
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    const filtered = admins.filter(admin => {
      const name = admin.profile?.full_name?.toLowerCase() || "";
      const unitName = admin.unit.name.toLowerCase();
      const phone = admin.profile?.phone?.toLowerCase() || "";
      const search = searchTerm.toLowerCase();
      return name.includes(search) || unitName.includes(search) || phone.includes(search);
    });
    setFilteredAdmins(filtered);
  }, [searchTerm, admins]);

  const fetchAdmins = async () => {
    const { data: rolesData } = await supabase
      .from("user_roles")
      .select(`
        user_id,
        role,
        unit:units!user_roles_unit_id_fkey(id, name, level)
      `)
      .in("role", ["amir", "shura"])
      .order("role", { ascending: true });

    if (rolesData) {
      const userIds = [...new Set(rolesData.map(r => r.user_id))];
      
      const { data: profilesData } = await supabase
        .from("profiles")
        .select("user_id, full_name, phone")
        .in("user_id", userIds);

      const combined = rolesData
        .filter((admin: any) => admin.unit?.level !== "global")
        .map((admin: any) => ({
          ...admin,
          profile: profilesData?.find(p => p.user_id === admin.user_id) || null
        }));

      setAdmins(combined as unknown as UnitAdmin[]);
      setFilteredAdmins(combined as unknown as UnitAdmin[]);
    }
    setIsLoading(false);
  };

  const getRoleIcon = (role: string) => {
    return role === "amir" ? Crown : Shield;
  };

  const getRoleColor = (role: string) => {
    return role === "amir" 
      ? "bg-green-100 text-green-700" 
      : "bg-amber-100 text-amber-700";
  };

  const getLevelLabel = (level: string) => {
    const labels: Record<string, string> = {
      country: "🏳️",
      division: "📍",
      district: "🏢",
      upazila: "🏘️",
      union: "🏡",
      village: "🏠",
      unit: "🕌"
    };
    return labels[level] || "";
  };

  const toggleAdminSelection = (userId: string) => {
    setSelectedAdmins(prev => 
      prev.includes(userId) 
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    );
  };

  const handleOpenChat = (admin: UnitAdmin) => {
    setSelectedContact({
      id: admin.user_id,
      contact_name: admin.profile?.full_name || "Unknown",
      contact_phone: admin.profile?.phone || null,
      contact_user_id: admin.user_id,
    });
  };

  const handleGroupChat = () => {
    const selected = admins.filter(a => selectedAdmins.includes(a.user_id));
    if (selected.length === 0) {
      toast({
        title: "ত্রুটি",
        description: "অন্তত একজন এডমিন নির্বাচন করুন",
        variant: "destructive",
      });
      return;
    }

    const contacts: Contact[] = selected.map(admin => ({
      id: admin.user_id,
      contact_name: admin.profile?.full_name || "Unknown",
      contact_phone: admin.profile?.phone || null,
      contact_user_id: admin.user_id,
    }));

    setGroupContacts(contacts);
    setSelectedAdmins([]);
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

  const handleGroupCall = () => {
    const selected = admins.filter(a => selectedAdmins.includes(a.user_id));
    const firstWithPhone = selected.find(a => a.profile?.phone);
    if (firstWithPhone?.profile?.phone) {
      handleCall(firstWithPhone.profile.phone);
    } else {
      toast({
        title: "ত্রুটি",
        description: "নির্বাচিতদের কোনো ফোন নম্বর নেই",
        variant: "destructive",
      });
    }
  };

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

  return (
    <Card className="card-white">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <Users className="w-5 h-5 text-amber-500" />
            এডমিনদের সাথে যোগাযোগ
            {newAdminsCount > 0 && (
              <Badge variant="destructive" className="ml-2 animate-pulse">
                <Bell className="w-3 h-3 mr-1" />
                {newAdminsCount} নতুন
              </Badge>
            )}
          </CardTitle>
          <div className="flex gap-2">
            {newAdminsCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setNewAdminsCount(0)}
                className="text-xs"
              >
                সব দেখা হয়েছে
              </Button>
            )}
            <Button
              variant={isGroupMode ? "default" : "outline"}
              size="sm"
              onClick={() => {
                setIsGroupMode(!isGroupMode);
                setSelectedAdmins([]);
              }}
              className="gap-1"
            >
              <Users className="w-4 h-4" />
              {isGroupMode ? "বাতিল" : "গ্রুপ"}
            </Button>
          </div>
        </div>
        
        {/* Search */}
        <div className="relative mt-3">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="নাম, ইউনিট বা ফোন দিয়ে খুঁজুন..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </CardHeader>
      
      <CardContent className="space-y-3">
        {/* Group Action Bar */}
        {isGroupMode && selectedAdmins.length > 0 && (
          <div className="flex items-center justify-between p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg animate-fade-up">
            <span className="text-sm font-medium">
              {selectedAdmins.length} জন নির্বাচিত
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleGroupChat}
                className="gap-1"
              >
                <MessageCircle className="w-4 h-4" />
                গ্রুপ চ্যাট
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleGroupCall}
                className="gap-1"
              >
                <Phone className="w-4 h-4" />
                কল
              </Button>
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-amber-500" />
          </div>
        ) : filteredAdmins.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Users className="w-10 h-10 mx-auto mb-2 opacity-30" />
            <p>কোনো এডমিন পাওয়া যায়নি</p>
          </div>
        ) : (
          <div className="space-y-2 max-h-[400px] overflow-y-auto">
            {filteredAdmins.map((admin, index) => {
              const RoleIcon = getRoleIcon(admin.role);
              return (
                <div
                  key={`${admin.user_id}-${admin.unit.id}-${index}`}
                  className={`flex items-center justify-between p-3 rounded-lg transition-colors ${
                    selectedAdmins.includes(admin.user_id) 
                      ? 'bg-amber-100 dark:bg-amber-900/30' 
                      : 'bg-secondary/30 hover:bg-secondary/50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {isGroupMode && (
                      <Checkbox
                        checked={selectedAdmins.includes(admin.user_id)}
                        onCheckedChange={() => toggleAdminSelection(admin.user_id)}
                      />
                    )}
                    <div className="w-10 h-10 rounded-full bg-amber-500/10 flex items-center justify-center">
                      <RoleIcon className="w-5 h-5 text-amber-600" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-foreground">
                          {admin.profile?.full_name || "অজানা"}
                        </p>
                        <span className={`px-1.5 py-0.5 rounded text-xs font-medium ${getRoleColor(admin.role)}`}>
                          {admin.role === "amir" ? "আমীর" : "শুরা"}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {getLevelLabel(admin.unit.level)} {admin.unit.name}
                      </p>
                      {admin.profile?.phone && (
                        <p className="text-xs text-muted-foreground">{admin.profile.phone}</p>
                      )}
                    </div>
                  </div>
                  {!isGroupMode && (
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleOpenChat(admin)}
                        className="h-8 w-8 text-sky-600 hover:text-sky-700 hover:bg-sky-100"
                        title="মেসেজ"
                      >
                        <MessageCircle className="w-4 h-4" />
                      </Button>
                      {admin.profile?.phone && (
                        <>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleCall(admin.profile?.phone || null)}
                            className="h-8 w-8 text-green-600 hover:text-green-700 hover:bg-green-100"
                            title="ভয়েস কল"
                          >
                            <Phone className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleVideoCall(admin.profile?.phone || null)}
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
        <div className="pt-3 border-t text-sm text-muted-foreground flex items-center gap-4">
          <span className="flex items-center gap-1">
            <Crown className="w-4 h-4 text-green-600" />
            আমীর: {admins.filter(a => a.role === "amir").length}
          </span>
          <span className="flex items-center gap-1">
            <Shield className="w-4 h-4 text-amber-600" />
            শুরা: {admins.filter(a => a.role === "shura").length}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
