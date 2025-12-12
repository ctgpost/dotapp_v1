import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Users, MessageCircle, Search, Loader2 } from "lucide-react";
import { ChatPanel } from "@/components/ChatPanel";

interface UnitMember {
  user_id: string;
  full_name: string;
  phone: string | null;
}

interface Contact {
  id: string;
  contact_name: string;
  contact_phone: string | null;
  contact_user_id: string | null;
}

export function UnitMamurContacts() {
  const { user, roles } = useAuth();
  const [members, setMembers] = useState<UnitMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);

  useEffect(() => {
    if (roles.length > 0 && roles[0].unit_id) {
      fetchUnitMembers(roles[0].unit_id);
    }
  }, [roles]);

  const fetchUnitMembers = async (unitId: string) => {
    try {
      // Get all users with roles in this unit (excluding current user)
      const { data: unitRoles, error: rolesError } = await supabase
        .from("user_roles")
        .select("user_id")
        .eq("unit_id", unitId);

      if (rolesError) throw rolesError;

      const userIds = unitRoles
        ?.map(r => r.user_id)
        .filter(id => id !== user?.id) || [];

      if (userIds.length === 0) {
        setMembers([]);
        setLoading(false);
        return;
      }

      // Get profiles of these users
      const { data: profiles, error: profilesError } = await supabase
        .from("profiles")
        .select("user_id, full_name, phone")
        .in("user_id", userIds);

      if (profilesError) throw profilesError;

      setMembers(profiles || []);
    } catch (error) {
      console.error("Error fetching unit members:", error);
    } finally {
      setLoading(false);
    }
  };

  const filteredMembers = members.filter(member =>
    member.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    member.phone?.includes(searchTerm)
  );

  const handleOpenChat = (member: UnitMember) => {
    setSelectedContact({
      id: member.user_id,
      contact_name: member.full_name || "Unknown",
      contact_phone: member.phone,
      contact_user_id: member.user_id
    });
  };

  if (!user) {
    return null;
  }

  if (selectedContact) {
    return (
      <ChatPanel
        contact={selectedContact}
        onClose={() => setSelectedContact(null)}
      />
    );
  }

  if (loading) {
    return (
      <Card className="bg-white/95 backdrop-blur shadow-lg border-0">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg flex items-center gap-2">
            <Users className="h-5 w-5 text-teal-600" />
            ইউনিটের সদস্যগণ
          </CardTitle>
        </CardHeader>
        <CardContent className="flex justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-teal-500" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white/95 backdrop-blur shadow-lg border-0">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-center gap-2">
          <Users className="h-5 w-5 text-teal-600" />
          ইউনিটের সদস্যগণ
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="relative mb-3">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="নাম বা নম্বর দিয়ে খুঁজুন..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9 h-9 text-sm"
          />
        </div>

        <div className="space-y-2 max-h-[250px] overflow-y-auto">
          {filteredMembers.length === 0 ? (
            <p className="text-muted-foreground text-sm text-center py-4">
              {searchTerm ? "কোন সদস্য পাওয়া যায়নি" : "এই ইউনিটে অন্য কোন সদস্য নেই"}
            </p>
          ) : (
            filteredMembers.map((member) => (
              <div 
                key={member.user_id} 
                className="flex items-center justify-between p-2 bg-gradient-to-r from-teal-50 to-cyan-50 rounded-lg"
              >
                <div className="flex items-center gap-2">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="bg-teal-100 text-teal-700 text-xs">
                      {member.full_name?.charAt(0) || "?"}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium text-sm">{member.full_name || "অজানা"}</p>
                    {member.phone && (
                      <p className="text-xs text-muted-foreground">{member.phone}</p>
                    )}
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleOpenChat(member)}
                  className="text-teal-600 hover:text-teal-700 hover:bg-teal-100"
                >
                  <MessageCircle className="h-4 w-4" />
                </Button>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}
