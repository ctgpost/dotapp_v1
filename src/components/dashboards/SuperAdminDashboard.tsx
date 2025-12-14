import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { AppLayout } from "@/components/AppLayout";
import { PublicStatsView } from "@/components/PublicStatsView";
import { ActivitiesView } from "@/components/ActivitiesView";
import { MashwaraView } from "@/components/MashwaraView";
import { SubUnitsList } from "@/components/SubUnitsList";
import { PublicStatsForm } from "@/components/forms/PublicStatsForm";
import { ActivitiesForm } from "@/components/forms/ActivitiesForm";
import { MashwaraForm } from "@/components/forms/MashwaraForm";
import { CommunicationPanel } from "@/components/CommunicationPanel";
import { StatsChart } from "@/components/StatsChart";
import { UnitManagement } from "@/components/UnitManagement";
import { AdminManagement } from "@/components/AdminManagement";
import { SuperAdminCommunication } from "@/components/SuperAdminCommunication";
import { DirectiveHistory } from "@/components/DirectiveHistory";
import { HomeContentManagement } from "@/components/admin/HomeContentManagement";
import { NiyatApprovalPanel } from "@/components/admin/NiyatApprovalPanel";
import { GlobalNiyatPanel } from "@/components/admin/GlobalNiyatPanel";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { ChatPanel } from "@/components/ChatPanel";
import {
  Crown, Users, Building, Send, MessageCircle, Eye, FileText, Shield,
  AlertTriangle, Info, Loader2, Phone, Search, Plus, ArrowLeft, Settings, UserCog, MessageSquare, BarChart3
} from "lucide-react";
import { UnitWiseStatistics } from "@/components/admin/UnitWiseStatistics";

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

interface Unit {
  id: string;
  name: string;
  level: string;
}

type TabType = "public" | "activities" | "mashwara";
type FormType = "none" | "public" | "activities" | "mashwara";
type ViewMode = "admin-panel" | "admin-management" | "communication" | "unit-management" | "my-unit" | "statistics";

export function SuperAdminDashboard() {
  const { user, roles, profile } = useAuth();
  const [admins, setAdmins] = useState<UnitAdmin[]>([]);
  const [filteredAdmins, setFilteredAdmins] = useState<UnitAdmin[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [viewMode, setViewMode] = useState<ViewMode>("admin-panel");
  
  // My Unit State (like AdminDashboard)
  const [myUnit, setMyUnit] = useState<Unit | null>(null);
  const [selectedSubUnit, setSelectedSubUnit] = useState<{ id: string; name: string } | null>(null);
  const [activeTab, setActiveTab] = useState<TabType>("public");
  const [showForm, setShowForm] = useState<FormType>("none");
  const [refreshKey, setRefreshKey] = useState(0);
  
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
  const [units, setUnits] = useState<Unit[]>([]);
  
  const primaryRole = roles[0];

  useEffect(() => {
    fetchAdmins();
    fetchUnits();
    fetchMyUnit();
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

  const fetchMyUnit = async () => {
    if (!primaryRole?.unit_id) return;

    const { data } = await supabase
      .from("units")
      .select("id, name, level")
      .eq("id", primaryRole.unit_id)
      .maybeSingle();
    
    if (data) {
      setMyUnit(data as Unit);
    }
  };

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

  const handleSelectSubUnit = (unitId: string, unitName: string) => {
    setSelectedSubUnit({ id: unitId, name: unitName });
    setActiveTab("public");
    setShowForm("none");
  };

  const handleBackToMyUnit = () => {
    setSelectedSubUnit(null);
    setActiveTab("public");
    setShowForm("none");
  };

  const handleFormSuccess = () => {
    setShowForm("none");
    setRefreshKey(prev => prev + 1);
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
      global: "🌍 Global",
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

  const tabs = selectedSubUnit 
    ? [
        { id: "public" as TabType, label: "Public Stats", icon: Eye },
        { id: "activities" as TabType, label: "Karguzari", icon: FileText },
      ]
    : [
        { id: "public" as TabType, label: "Public Stats", icon: Eye },
        { id: "activities" as TabType, label: "Karguzari", icon: FileText },
        { id: "mashwara" as TabType, label: "Internal Mashwara", icon: Shield },
      ];

  const canAddContent = !selectedSubUnit && myUnit;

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
        <div className="mb-6 animate-fade-up opacity-0" style={{ animationDelay: "0ms", animationFillMode: "forwards" }}>
          <div className="flex items-center gap-2 mb-1">
            <Crown className="w-6 h-6 text-amber-500" />
            <span className="px-2.5 py-1 bg-amber-500/10 text-amber-600 rounded-full text-xs font-semibold uppercase">
              Super Admin
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-bold text-foreground">Global Control Panel</h1>
          <p className="text-muted-foreground mt-1">
            Manage all units, admins, and your own unit data.
          </p>
        </div>

        {/* View Mode Tabs */}
        <Tabs value={viewMode} onValueChange={(v) => setViewMode(v as ViewMode)} className="mb-6">
          <TabsList className="grid w-full max-w-5xl grid-cols-6">
            <TabsTrigger value="admin-panel" className="gap-2">
              <Users className="w-4 h-4" />
              <span className="hidden sm:inline">Admin Panel</span>
            </TabsTrigger>
            <TabsTrigger value="statistics" className="gap-2">
              <BarChart3 className="w-4 h-4" />
              <span className="hidden sm:inline">স্ট্যাটিস্টিক্স</span>
            </TabsTrigger>
            <TabsTrigger value="admin-management" className="gap-2">
              <UserCog className="w-4 h-4" />
              <span className="hidden sm:inline">Admin Manage</span>
            </TabsTrigger>
            <TabsTrigger value="communication" className="gap-2">
              <MessageSquare className="w-4 h-4" />
              <span className="hidden sm:inline">যোগাযোগ</span>
            </TabsTrigger>
            <TabsTrigger value="unit-management" className="gap-2">
              <Settings className="w-4 h-4" />
              <span className="hidden sm:inline">Unit Manage</span>
            </TabsTrigger>
            <TabsTrigger value="my-unit" className="gap-2">
              <Building className="w-4 h-4" />
              <span className="hidden sm:inline">My Unit</span>
            </TabsTrigger>
          </TabsList>

          {/* Statistics View */}
          <TabsContent value="statistics" className="mt-6">
            <UnitWiseStatistics />
          </TabsContent>

          {/* Admin Panel View */}
          <TabsContent value="admin-panel" className="mt-6">
            <div className="grid lg:grid-cols-3 gap-6">
              {/* Admins List */}
              <div className="lg:col-span-2 space-y-4">
                <Card className="card-white">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Users className="w-5 h-5 text-amber-500" />
                      All Unit Admins & Moderators
                    </CardTitle>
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
                <Card className="border-2 border-amber-200 dark:border-amber-800 bg-gradient-to-br from-amber-50 to-white dark:from-amber-950/50 dark:to-background">
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-foreground">
                      <Send className="w-5 h-5 text-amber-600" />
                      ডিরেক্টিভ পাঠান
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <Select value={directiveType} onValueChange={setDirectiveType}>
                      <SelectTrigger className="bg-background border-input">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-background z-50">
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

                    <Select value={targetType} onValueChange={setTargetType}>
                      <SelectTrigger className="bg-background border-input">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-background z-50">
                        <SelectItem value="all">সকল অ্যাডমিন ও মডারেটর</SelectItem>
                        <SelectItem value="unit">নির্দিষ্ট ইউনিট</SelectItem>
                        <SelectItem value="user">নির্দিষ্ট ইউজার</SelectItem>
                      </SelectContent>
                    </Select>

                    {targetType === "unit" && (
                      <Select value={selectedUnit} onValueChange={setSelectedUnit}>
                        <SelectTrigger className="bg-background border-input">
                          <SelectValue placeholder="ইউনিট নির্বাচন করুন" />
                        </SelectTrigger>
                        <SelectContent className="bg-background z-50">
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
                        <SelectTrigger className="bg-background border-input">
                          <SelectValue placeholder="ইউজার নির্বাচন করুন" />
                        </SelectTrigger>
                        <SelectContent className="bg-background z-50">
                          {admins.map((admin) => (
                            <SelectItem key={admin.user_id} value={admin.user_id}>
                              {admin.profile?.full_name || "Unknown"} ({admin.unit.name})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}

                    <Input
                      placeholder="ডিরেক্টিভ টাইটেল"
                      value={directiveTitle}
                      onChange={(e) => setDirectiveTitle(e.target.value)}
                      className="bg-background border-input"
                    />

                    <Textarea
                      placeholder="আপনার মেসেজ লিখুন..."
                      value={directiveMessage}
                      onChange={(e) => setDirectiveMessage(e.target.value)}
                      rows={4}
                      className="bg-background border-input"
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
            
            {/* Directive History */}
            <div className="mt-6">
              <DirectiveHistory />
            </div>

            {/* Home Content Management & Niyat Approval */}
            <div className="grid lg:grid-cols-2 gap-6 mt-6">
              <HomeContentManagement />
              <GlobalNiyatPanel />
            </div>
          </TabsContent>

          {/* Admin Management View */}
          <TabsContent value="admin-management" className="mt-6">
            <AdminManagement />
          </TabsContent>

          {/* Communication View */}
          <TabsContent value="communication" className="mt-6">
            <div className="grid lg:grid-cols-2 gap-6">
              {/* Admin Communication */}
              <SuperAdminCommunication />
              
              {/* Personal Contacts */}
              <CommunicationPanel />
            </div>
          </TabsContent>

          {/* Unit Management View */}
          <TabsContent value="unit-management" className="mt-6">
            <UnitManagement />
          </TabsContent>

          {/* My Unit View (Same as AdminDashboard) */}
          <TabsContent value="my-unit" className="mt-6">
            {/* Current Unit Card */}
            {myUnit && !selectedSubUnit && (
              <div className="card-dark rounded-xl p-6 mb-8">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-white/60 text-sm font-semibold uppercase tracking-wide">Your Unit</p>
                    <h2 className="text-xl md:text-2xl font-bold text-white mt-1">{myUnit.name}</h2>
                    <p className="text-white/50 text-sm mt-1 capitalize">Level: {myUnit.level}</p>
                  </div>
                  <div className="hidden sm:flex items-center gap-2">
                    <Building className="w-10 h-10 text-white/30" />
                  </div>
                </div>
              </div>
            )}

            {/* Viewing Sub-Unit Header */}
            {selectedSubUnit && (
              <div className="card-white rounded-xl p-4 mb-6 flex flex-col sm:flex-row sm:items-center gap-4">
                <Button variant="outline" size="sm" onClick={handleBackToMyUnit} className="gap-2 w-fit">
                  <ArrowLeft className="w-4 h-4" />
                  Back
                </Button>
                <div className="flex-1">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Viewing Sub-Unit
                  </p>
                  <h2 className="text-lg font-bold text-foreground">{selectedSubUnit.name}</h2>
                </div>
                <div className="px-3 py-1.5 bg-sky-500/10 text-sky-600 rounded-full text-xs font-semibold">
                  Page 3 Hidden
                </div>
              </div>
            )}

            <div className="grid lg:grid-cols-4 gap-6">
              {/* My Unit Data Panel */}
              <div className="lg:col-span-3 space-y-4">
                {/* Custom Tabs with Golden Border */}
                <div className="card-white rounded-xl p-1 flex gap-1 overflow-x-auto">
                  {tabs.map((tab) => {
                    const Icon = tab.icon;
                    const isActive = activeTab === tab.id;
                    
                    return (
                      <button
                        key={tab.id}
                        onClick={() => {
                          setActiveTab(tab.id);
                          setShowForm("none");
                        }}
                        className={cn(
                          "flex items-center gap-2 px-4 py-2.5 rounded-lg font-medium text-sm transition-all whitespace-nowrap",
                          isActive 
                            ? "bg-amber-500/10 text-amber-700 border-b-2 border-amber-500" 
                            : "text-muted-foreground hover:bg-secondary"
                        )}
                      >
                        <Icon className="w-4 h-4" />
                        <span className="hidden sm:inline">{tab.label}</span>
                      </button>
                    );
                  })}

                  {/* Add Button */}
                  {canAddContent && (
                    <Button
                      variant="golden"
                      size="sm"
                      className="ml-auto gap-2"
                      onClick={() => setShowForm(activeTab)}
                    >
                      <Plus className="w-4 h-4" />
                      <span className="hidden sm:inline">Add {tabs.find(t => t.id === activeTab)?.label}</span>
                    </Button>
                  )}
                </div>

                {/* Form Panels */}
                {showForm === "public" && myUnit && (
                  <PublicStatsForm
                    unitId={myUnit.id}
                    onSuccess={handleFormSuccess}
                    onCancel={() => setShowForm("none")}
                  />
                )}
                {showForm === "activities" && myUnit && (
                  <ActivitiesForm
                    unitId={myUnit.id}
                    onSuccess={handleFormSuccess}
                    onCancel={() => setShowForm("none")}
                  />
                )}
                {showForm === "mashwara" && myUnit && (
                  <MashwaraForm
                    unitId={myUnit.id}
                    onSuccess={handleFormSuccess}
                    onCancel={() => setShowForm("none")}
                  />
                )}

                {/* Tab Content */}
                {showForm === "none" && (
                  <div>
                    {activeTab === "public" && (
                      <PublicStatsView key={`public-${refreshKey}`} unitId={selectedSubUnit?.id || myUnit?.id || ""} />
                    )}
                    {activeTab === "activities" && (
                      <ActivitiesView key={`activities-${refreshKey}`} unitId={selectedSubUnit?.id || myUnit?.id || ""} />
                    )}
                    {activeTab === "mashwara" && !selectedSubUnit && myUnit && (
                      <MashwaraView key={`mashwara-${refreshKey}`} unitId={myUnit.id} canAccess={true} />
                    )}
                  </div>
                )}
              </div>

              {/* Sub-Units Panel */}
              {myUnit && !selectedSubUnit && (
                <div className="space-y-6">
                  <div className="card-white rounded-xl p-6 h-fit">
                    <div className="flex items-center gap-2 mb-4">
                      <Users className="w-5 h-5 text-amber-500" />
                      <h3 className="font-bold text-foreground">Sub-Units</h3>
                    </div>
                    <SubUnitsList 
                      parentUnitId={myUnit.id} 
                      onSelectUnit={handleSelectSubUnit}
                    />
                  </div>
                  
                  {/* Communication Panel */}
                  <CommunicationPanel />
                </div>
              )}
            </div>

            {/* Stats Chart */}
            {myUnit && !selectedSubUnit && showForm === "none" && (
              <div className="mt-6">
                <StatsChart unitId={myUnit.id} />
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
