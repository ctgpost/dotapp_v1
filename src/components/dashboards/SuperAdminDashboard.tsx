import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import {
  Crown, Users, Building, Send, MessageCircle,
  AlertTriangle, Info, Loader2, Phone, Video, Search
} from "lucide-react";
import { ChatPanel } from "@/components/ChatPanel";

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

export function SuperAdminDashboard() {
  const { user } = useAuth();
  const [admins, setAdmins] = useState<UnitAdmin[]>([]);
  const [filteredAdmins, setFilteredAdmins] = useState<UnitAdmin[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  
  // Directive form
  const [directiveTitle, setDirectiveTitle] = useState("");
  const [directiveMessage, setDirectiveMessage] = useState("");
  const [directiveType, setDirectiveType] = useState<string>("announcement");
  const [targetType, setTargetType] = useState<string>("all");
  const [selectedUnit, setSelectedUnit] = useState("");
  const [selectedUser, setSelectedUser] = useState("");
  const [isSending, setIsSending] = useState(false);

  // Chat
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);

  // Units for dropdown
  const [units, setUnits] = useState<{ id: string; name: string; level: string }[]>([]);

  useEffect(() => {
    fetchAdmins();
    fetchUnits();
  }, []);

  useEffect(() => {
    const filtered = admins.filter(admin => {
      const name = admin.profile?.full_name?.toLowerCase() || "";
      const unitName = admin.unit.name.toLowerCase();
      const search = searchTerm.toLowerCase();
      return name.includes(search) || unitName.includes(search);
    });
    setFilteredAdmins(filtered);
  }, [searchTerm, admins]);

  const fetchAdmins = async () => {
    // First get all admin roles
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
      // Get all unique user_ids
      const userIds = [...new Set(rolesData.map(r => r.user_id))];
      
      // Fetch profiles for these users
      const { data: profilesData } = await supabase
        .from("profiles")
        .select("user_id, full_name, phone")
        .in("user_id", userIds);

      // Combine data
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

  const fetchUnits = async () => {
    const { data } = await supabase
      .from("units")
      .select("id, name, level")
      .neq("level", "global")
      .order("level", { ascending: true });

    if (data) {
      setUnits(data);
    }
  };

  const handleSendDirective = async () => {
    if (!directiveTitle.trim() || !user) {
      toast({
        title: "Error",
        description: "Please enter a title for the directive",
        variant: "destructive",
      });
      return;
    }

    setIsSending(true);
    try {
      if (targetType === "all") {
        // Send to all admins
        const insertData = admins.map(admin => ({
          sender_user_id: user.id,
          target_user_id: admin.user_id,
          target_unit_id: admin.unit.id,
          directive_type: directiveType,
          title: directiveTitle,
          message: directiveMessage,
        }));

        const { error } = await supabase
          .from("admin_directives")
          .insert(insertData);

        if (error) throw error;
      } else if (targetType === "unit" && selectedUnit) {
        // Send to specific unit
        const unitAdmins = admins.filter(a => a.unit.id === selectedUnit);
        const insertData = unitAdmins.map(admin => ({
          sender_user_id: user.id,
          target_user_id: admin.user_id,
          target_unit_id: selectedUnit,
          directive_type: directiveType,
          title: directiveTitle,
          message: directiveMessage,
        }));

        const { error } = await supabase
          .from("admin_directives")
          .insert(insertData);

        if (error) throw error;
      } else if (targetType === "user" && selectedUser) {
        // Send to specific user
        const targetAdmin = admins.find(a => a.user_id === selectedUser);
        const { error } = await supabase
          .from("admin_directives")
          .insert({
            sender_user_id: user.id,
            target_user_id: selectedUser,
            target_unit_id: targetAdmin?.unit.id,
            directive_type: directiveType,
            title: directiveTitle,
            message: directiveMessage,
          });

        if (error) throw error;
      }

      toast({
        title: "Directive Sent",
        description: "Your directive has been sent successfully.",
      });

      // Reset form
      setDirectiveTitle("");
      setDirectiveMessage("");
      setDirectiveType("announcement");
      setTargetType("all");
      setSelectedUnit("");
      setSelectedUser("");
    } catch (error) {
      console.error("Error sending directive:", error);
      toast({
        title: "Error",
        description: "Failed to send directive. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSending(false);
    }
  };

  const handleOpenChat = (admin: UnitAdmin) => {
    if (!admin.profile) return;
    
    setSelectedContact({
      id: admin.user_id,
      contact_name: admin.profile.full_name || "Unknown",
      contact_phone: admin.profile.phone,
      contact_user_id: admin.user_id,
    });
  };

  const handleCall = (phone: string | null) => {
    if (phone) {
      window.location.href = `tel:${phone}`;
    } else {
      toast({
        title: "No Phone",
        description: "This user has no phone number registered.",
        variant: "destructive",
      });
    }
  };

  const getRoleColor = (role: string) => {
    return role === "amir" 
      ? "bg-green-100 text-green-700" 
      : "bg-amber-100 text-amber-700";
  };

  const getLevelLabel = (level: string) => {
    const labels: Record<string, string> = {
      country: "🏳️ Country",
      division: "📍 Division",
      district: "🏢 District",
      upazila: "🏘️ Upazila",
      union: "🏡 Union",
      village: "🏠 Village",
      unit: "🕌 Unit"
    };
    return labels[level] || level;
  };

  if (selectedContact) {
    return (
      <AppLayout>
        <div className="p-4 md:p-8">
          <ChatPanel
            contact={selectedContact}
            onClose={() => setSelectedContact(null)}
          />
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="p-4 md:p-8">
        {/* Header */}
        <div className="mb-8 animate-fade-up opacity-0" style={{ animationDelay: "0ms", animationFillMode: "forwards" }}>
          <div className="flex items-center gap-2 mb-1">
            <Crown className="w-6 h-6 text-amber-500" />
            <span className="px-2.5 py-1 bg-amber-500/10 text-amber-600 rounded-full text-xs font-semibold uppercase">
              Super Admin
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-bold text-foreground">Global Control Panel</h1>
          <p className="text-muted-foreground mt-1">
            Manage all units, admins, and send directives.
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Admins List */}
          <div className="lg:col-span-2 space-y-4">
            <Card className="card-white">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="w-5 h-5 text-amber-500" />
                  All Unit Admins & Moderators
                </CardTitle>
                {/* Search */}
                <div className="relative mt-2">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="Search by name or unit..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-6 h-6 animate-spin text-amber-500" />
                  </div>
                ) : filteredAdmins.length === 0 ? (
                  <p className="text-muted-foreground text-center py-8">No admins found.</p>
                ) : (
                  <div className="space-y-3 max-h-[500px] overflow-y-auto">
                    {filteredAdmins.map((admin, index) => (
                      <div
                        key={`${admin.user_id}-${admin.unit.id}-${index}`}
                        className="p-4 border rounded-lg hover:bg-secondary/50 transition-colors"
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <span className={`px-2 py-0.5 rounded text-xs font-medium ${getRoleColor(admin.role)}`}>
                                {admin.role.toUpperCase()}
                              </span>
                              <span className="text-xs text-muted-foreground">
                                {getLevelLabel(admin.unit.level)}
                              </span>
                            </div>
                            <h4 className="font-semibold text-foreground truncate">
                              {admin.profile?.full_name || "Unknown"}
                            </h4>
                            <p className="text-sm text-muted-foreground">{admin.unit.name}</p>
                            {admin.profile?.phone && (
                              <p className="text-xs text-muted-foreground mt-1">{admin.profile.phone}</p>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <Button
                              variant="outline"
                              size="icon"
                              onClick={() => handleOpenChat(admin)}
                              title="Send Message"
                            >
                              <MessageCircle className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="icon"
                              onClick={() => handleCall(admin.profile?.phone || null)}
                              title="Call"
                            >
                              <Phone className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Send Directive Panel */}
          <div className="space-y-4">
            <Card className="card-dark">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-white">
                  <Send className="w-5 h-5" />
                  Send Directive
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Directive Type */}
                <Select value={directiveType} onValueChange={setDirectiveType}>
                  <SelectTrigger className="bg-white/10 border-white/20 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="announcement">
                      <span className="flex items-center gap-2">
                        <Info className="w-4 h-4 text-blue-500" />
                        Announcement
                      </span>
                    </SelectItem>
                    <SelectItem value="warning">
                      <span className="flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 text-red-500" />
                        Warning
                      </span>
                    </SelectItem>
                    <SelectItem value="instruction">
                      <span className="flex items-center gap-2">
                        <MessageCircle className="w-4 h-4 text-green-500" />
                        Instruction
                      </span>
                    </SelectItem>
                  </SelectContent>
                </Select>

                {/* Target Type */}
                <Select value={targetType} onValueChange={setTargetType}>
                  <SelectTrigger className="bg-white/10 border-white/20 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Admins & Moderators</SelectItem>
                    <SelectItem value="unit">Specific Unit</SelectItem>
                    <SelectItem value="user">Specific User</SelectItem>
                  </SelectContent>
                </Select>

                {targetType === "unit" && (
                  <Select value={selectedUnit} onValueChange={setSelectedUnit}>
                    <SelectTrigger className="bg-white/10 border-white/20 text-white">
                      <SelectValue placeholder="Select unit" />
                    </SelectTrigger>
                    <SelectContent>
                      {units.map((unit) => (
                        <SelectItem key={unit.id} value={unit.id}>
                          {getLevelLabel(unit.level)} - {unit.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}

                {targetType === "user" && (
                  <Select value={selectedUser} onValueChange={setSelectedUser}>
                    <SelectTrigger className="bg-white/10 border-white/20 text-white">
                      <SelectValue placeholder="Select user" />
                    </SelectTrigger>
                    <SelectContent>
                      {admins.map((admin) => (
                        <SelectItem key={admin.user_id} value={admin.user_id}>
                          {admin.profile?.full_name || "Unknown"} ({admin.unit.name})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}

                {/* Title */}
                <Input
                  placeholder="Directive title"
                  value={directiveTitle}
                  onChange={(e) => setDirectiveTitle(e.target.value)}
                  className="bg-white/10 border-white/20 text-white placeholder:text-white/50"
                />

                {/* Message */}
                <Textarea
                  placeholder="Enter your message..."
                  value={directiveMessage}
                  onChange={(e) => setDirectiveMessage(e.target.value)}
                  rows={4}
                  className="bg-white/10 border-white/20 text-white placeholder:text-white/50"
                />

                <Button
                  variant="golden"
                  className="w-full gap-2"
                  onClick={handleSendDirective}
                  disabled={isSending || !directiveTitle.trim()}
                >
                  {isSending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      Send Directive
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>

            {/* Stats Card */}
            <Card className="card-white">
              <CardContent className="pt-6">
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center p-3 bg-green-50 rounded-lg">
                    <p className="text-2xl font-bold text-green-600">
                      {admins.filter(a => a.role === "amir").length}
                    </p>
                    <p className="text-xs text-muted-foreground">Amirs</p>
                  </div>
                  <div className="text-center p-3 bg-amber-50 rounded-lg">
                    <p className="text-2xl font-bold text-amber-600">
                      {admins.filter(a => a.role === "shura").length}
                    </p>
                    <p className="text-xs text-muted-foreground">Shuras</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
