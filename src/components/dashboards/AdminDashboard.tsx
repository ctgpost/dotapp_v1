import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Navbar } from "@/components/Navbar";
import { PublicStatsView } from "@/components/PublicStatsView";
import { ActivitiesView } from "@/components/ActivitiesView";
import { MashwaraView } from "@/components/MashwaraView";
import { SubUnitsList } from "@/components/SubUnitsList";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  LayoutDashboard, Eye, FileText, Shield, ChevronRight, 
  ArrowLeft, Building, Users
} from "lucide-react";

interface Unit {
  id: string;
  name: string;
  level: string;
}

export function AdminDashboard() {
  const { profile, roles } = useAuth();
  const [myUnit, setMyUnit] = useState<Unit | null>(null);
  const [selectedSubUnit, setSelectedSubUnit] = useState<{ id: string; name: string } | null>(null);
  const [isLoading, setIsLoading] = useState(true);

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
  };

  const handleBackToMyUnit = () => {
    setSelectedSubUnit(null);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen">
        <Navbar />
        <div className="pt-24 flex items-center justify-center">
          <p className="text-muted-foreground">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Navbar />
      
      <main className="pt-24 pb-16">
        <div className="container mx-auto px-4">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
            <div className="animate-fade-up opacity-0" style={{ animationDelay: "0ms", animationFillMode: "forwards" }}>
              <div className="flex items-center gap-2 mb-1">
                <span className="px-2.5 py-1 bg-amber-500/10 text-amber-600 rounded-full text-xs font-semibold uppercase">
                  {primaryRole?.role || "Admin"}
                </span>
              </div>
              <h1 className="text-3xl font-bold text-foreground">Admin Dashboard</h1>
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
                  <h2 className="text-2xl font-bold text-white mt-1">{myUnit.name}</h2>
                  <p className="text-white/50 text-sm mt-1 capitalize">Level: {myUnit.level}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Building className="w-10 h-10 text-white/30" />
                </div>
              </div>
            </div>
          )}

          {/* Viewing Sub-Unit Header */}
          {selectedSubUnit && (
            <div 
              className="card-white rounded-xl p-4 mb-6 flex items-center gap-4 animate-fade-up opacity-0"
              style={{ animationDelay: "0ms", animationFillMode: "forwards" }}
            >
              <Button variant="outline" size="sm" onClick={handleBackToMyUnit} className="gap-2">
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
            <div className="lg:col-span-3">
              {selectedSubUnit ? (
                // Sub-Unit View: Only Page 1 & Page 2
                <Tabs defaultValue="public" className="space-y-4">
                  <TabsList className="card-white p-1 rounded-xl shadow-soft">
                    <TabsTrigger value="public" className="gap-2 rounded-lg">
                      <Eye className="w-4 h-4" />
                      Public Stats
                    </TabsTrigger>
                    <TabsTrigger value="activities" className="gap-2 rounded-lg">
                      <FileText className="w-4 h-4" />
                      Karguzari
                    </TabsTrigger>
                    {/* Page 3 is completely hidden for sub-units */}
                  </TabsList>

                  <TabsContent value="public">
                    <PublicStatsView unitId={selectedSubUnit.id} />
                  </TabsContent>

                  <TabsContent value="activities">
                    <ActivitiesView unitId={selectedSubUnit.id} />
                  </TabsContent>
                </Tabs>
              ) : myUnit ? (
                // My Unit View: Full Access to all 3 pages
                <Tabs defaultValue="public" className="space-y-4">
                  <TabsList className="card-white p-1 rounded-xl shadow-soft">
                    <TabsTrigger value="public" className="gap-2 rounded-lg">
                      <Eye className="w-4 h-4" />
                      Public Stats
                    </TabsTrigger>
                    <TabsTrigger value="activities" className="gap-2 rounded-lg">
                      <FileText className="w-4 h-4" />
                      Karguzari
                    </TabsTrigger>
                    <TabsTrigger value="mashwara" className="gap-2 rounded-lg">
                      <Shield className="w-4 h-4" />
                      Internal Mashwara
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="public">
                    <PublicStatsView unitId={myUnit.id} />
                  </TabsContent>

                  <TabsContent value="activities">
                    <ActivitiesView unitId={myUnit.id} />
                  </TabsContent>

                  <TabsContent value="mashwara">
                    <MashwaraView unitId={myUnit.id} canAccess={true} />
                  </TabsContent>
                </Tabs>
              ) : (
                <div className="card-white rounded-xl p-8 text-center">
                  <p className="text-muted-foreground">
                    You haven't been assigned to any unit yet. Please contact your administrator.
                  </p>
                </div>
              )}
            </div>

            {/* Sub-Units Panel */}
            {myUnit && !selectedSubUnit && (
              <div 
                className="card-white rounded-xl p-6 animate-fade-up opacity-0"
                style={{ animationDelay: "200ms", animationFillMode: "forwards" }}
              >
                <div className="flex items-center gap-2 mb-4">
                  <Users className="w-5 h-5 text-amber-500" />
                  <h3 className="font-bold text-foreground">Sub-Units</h3>
                </div>
                <SubUnitsList 
                  parentUnitId={myUnit.id} 
                  onSelectUnit={handleSelectSubUnit}
                />
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
