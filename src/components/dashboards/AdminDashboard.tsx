import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { AppLayout } from "@/components/AppLayout";
import { PublicStatsView } from "@/components/PublicStatsView";
import { ActivitiesView } from "@/components/ActivitiesView";
import { MashwaraView } from "@/components/MashwaraView";
import { SubUnitsList } from "@/components/SubUnitsList";
import { PublicStatsForm } from "@/components/forms/PublicStatsForm";
import { ActivitiesForm } from "@/components/forms/ActivitiesForm";
import { MashwaraForm } from "@/components/forms/MashwaraForm";
import { CommunicationPanel } from "@/components/CommunicationPanel";
import { UnitRoleCommunication } from "@/components/UnitRoleCommunication";
import { StatsChart } from "@/components/StatsChart";
import { AdminTransfer } from "@/components/AdminTransfer";
import { HomeContentManagement } from "@/components/admin/HomeContentManagement";
import { NiyatApprovalPanel } from "@/components/admin/NiyatApprovalPanel";
import { DirectivesDisplay } from "@/components/DirectivesDisplay";
import { UnitMembersList } from "@/components/UnitMembersList";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { 
  Eye, FileText, Shield, 
  ArrowLeft, Building, Users, Loader2, Plus, MessageCircle
} from "lucide-react";

interface Unit {
  id: string;
  name: string;
  level: string;
}

type TabType = "public" | "activities" | "mashwara";
type FormType = "none" | "public" | "activities" | "mashwara";

export function AdminDashboard() {
  const { profile, roles } = useAuth();
  const [myUnit, setMyUnit] = useState<Unit | null>(null);
  const [selectedSubUnit, setSelectedSubUnit] = useState<{ id: string; name: string } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabType>("public");
  const [showForm, setShowForm] = useState<FormType>("none");
  const [refreshKey, setRefreshKey] = useState(0);

  // Find the user's primary unit (first role's unit)
  const primaryRole = roles[0];

  useEffect(() => {
    const fetchMyUnit = async () => {
      if (!primaryRole?.unit_id) {
        setIsLoading(false);
        return;
      }

      const { data } = await supabase
        .from("units")
        .select("id, name, level")
        .eq("id", primaryRole.unit_id)
        .single();
      
      if (data) {
        setMyUnit(data as Unit);
      }
      setIsLoading(false);
    };

    fetchMyUnit();
  }, [primaryRole?.unit_id]);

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

  // Determine which tabs are available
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

  // Can add content only if viewing own unit
  const canAddContent = !selectedSubUnit && myUnit;

  if (isLoading) {
    return (
      <AppLayout>
        <div className="pt-8 flex items-center justify-center min-h-screen">
          <div className="text-center">
            <Loader2 className="w-8 h-8 animate-spin text-amber-500 mx-auto mb-4" />
            <p className="text-muted-foreground">Loading dashboard...</p>
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="p-4 md:p-8">
        {/* Directives from Super Admin */}
        <DirectivesDisplay />

        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
          <div className="animate-fade-up opacity-0" style={{ animationDelay: "0ms", animationFillMode: "forwards" }}>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-1 bg-amber-500/10 text-amber-600 rounded-full text-xs font-semibold uppercase">
                {primaryRole?.role || "Admin"}
              </span>
            </div>
            <h1 className="text-2xl md:text-3xl font-bold text-foreground">Admin Dashboard</h1>
            <p className="text-muted-foreground mt-1">
              Manage your unit and view sub-unit reports.
            </p>
          </div>
        </div>

        {/* Current Unit Card */}
        {myUnit && !selectedSubUnit && (
          <div 
            className="card-dark rounded-xl p-6 mb-8 animate-fade-up opacity-0" 
            style={{ animationDelay: "150ms", animationFillMode: "forwards" }}
          >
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
          <div 
            className="card-white rounded-xl p-4 mb-6 flex flex-col sm:flex-row sm:items-center gap-4 animate-fade-up opacity-0"
            style={{ animationDelay: "0ms", animationFillMode: "forwards" }}
          >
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
            <div 
              className="space-y-6 animate-fade-up opacity-0"
              style={{ animationDelay: "200ms", animationFillMode: "forwards" }}
            >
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

              {/* Unit Members List - Show new members */}
              <UnitMembersList 
                unitId={myUnit.id}
                unitName={myUnit.name}
              />
              
              {/* Communication Panel */}
              <CommunicationPanel />

              {/* Unit Role Communication - Amir to Shura, Shura to Mamur */}
              <UnitRoleCommunication />

              {/* Home Content Management */}
              <HomeContentManagement />

              {/* Niyat Approval Panel */}
              <NiyatApprovalPanel />
              
              {/* Admin Transfer (only for non-global amir) */}
              {primaryRole?.role === "amir" && (
                <AdminTransfer />
              )}
            </div>
          )}
        </div>

        {/* Stats Chart */}
        {myUnit && !selectedSubUnit && showForm === "none" && (
          <div 
            className="mt-6 animate-fade-up opacity-0"
            style={{ animationDelay: "300ms", animationFillMode: "forwards" }}
          >
            <StatsChart unitId={myUnit.id} />
          </div>
        )}
      </div>
    </AppLayout>
  );
}
