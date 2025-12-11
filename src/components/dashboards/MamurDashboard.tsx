import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { AppLayout } from "@/components/AppLayout";
import { UnitSearch } from "@/components/UnitSearch";
import { PublicStatsView } from "@/components/PublicStatsView";
import { CommunicationPanel } from "@/components/CommunicationPanel";
import { Button } from "@/components/ui/button";
import { Search, User, Clock, Calendar } from "lucide-react";
import { Link } from "react-router-dom";

interface Unit {
  id: string;
  name: string;
  level: string;
}

export function MamurDashboard() {
  const { profile } = useAuth();
  const [selectedUnit, setSelectedUnit] = useState<Unit | null>(null);

  return (
    <AppLayout>
      <div className="p-4 md:p-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
          <div className="animate-fade-up opacity-0" style={{ animationDelay: "0ms", animationFillMode: "forwards" }}>
            <h1 className="text-2xl md:text-3xl font-bold text-foreground">Welcome, {profile?.full_name || "Member"}</h1>
            <p className="text-muted-foreground mt-1">Search and view public statistics from any unit globally.</p>
          </div>
          <div className="animate-fade-up opacity-0" style={{ animationDelay: "100ms", animationFillMode: "forwards" }}>
            <Link to="/profile">
              <Button variant="golden" className="gap-2">
                <User className="w-4 h-4" />
                My Profile
              </Button>
            </Link>
          </div>
        </div>

        {/* Personal Stats Card */}
        <div 
          className="card-dark rounded-xl p-6 mb-8 animate-fade-up opacity-0" 
          style={{ animationDelay: "150ms", animationFillMode: "forwards" }}
        >
          <h3 className="text-lg font-bold text-white mb-4">My Journey</h3>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 bg-white/10 rounded-xl">
              <div className="flex items-center gap-2 mb-2">
                <Clock className="w-5 h-5 text-amber-400" />
                <span className="text-white/60 text-sm">Chilla Days</span>
              </div>
              <p className="text-2xl font-bold text-white">{profile?.chilla_days || 0}</p>
            </div>
            <div className="p-4 bg-white/10 rounded-xl">
              <div className="flex items-center gap-2 mb-2">
                <Calendar className="w-5 h-5 text-sky-400" />
                <span className="text-white/60 text-sm">3-Day Counts</span>
              </div>
              <p className="text-2xl font-bold text-white">{profile?.three_day_counts || 0}</p>
            </div>
            <div className="p-4 bg-white/10 rounded-xl">
              <div className="flex items-center gap-2 mb-2">
                <Calendar className="w-5 h-5 text-amber-400" />
                <span className="text-white/60 text-sm">Last Chilla</span>
              </div>
              <p className="text-sm font-semibold text-white">
                {profile?.last_chilla_date 
                  ? new Date(profile.last_chilla_date).toLocaleDateString() 
                  : "Not recorded"}
              </p>
            </div>
            <div className="p-4 bg-white/10 rounded-xl">
              <div className="flex items-center gap-2 mb-2">
                <Calendar className="w-5 h-5 text-sky-400" />
                <span className="text-white/60 text-sm">Last 3-Day</span>
              </div>
              <p className="text-sm font-semibold text-white">
                {profile?.last_three_day_date 
                  ? new Date(profile.last_three_day_date).toLocaleDateString() 
                  : "Not recorded"}
              </p>
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Search Panel */}
          <div 
            className="card-white rounded-xl p-6 animate-fade-up opacity-0"
            style={{ animationDelay: "200ms", animationFillMode: "forwards" }}
          >
            <div className="flex items-center gap-2 mb-4">
              <Search className="w-5 h-5 text-amber-500" />
              <h2 className="text-lg font-bold text-foreground">Search Units</h2>
            </div>
            <UnitSearch 
              onSelectUnit={setSelectedUnit}
              selectedUnitId={selectedUnit?.id}
            />
          </div>

          {/* Stats View */}
          <div className="lg:col-span-2">
            {selectedUnit ? (
              <div className="space-y-4">
                <div 
                  className="card-white rounded-xl p-4 animate-fade-up opacity-0"
                  style={{ animationDelay: "250ms", animationFillMode: "forwards" }}
                >
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Viewing Public Stats for
                  </p>
                  <h2 className="text-xl font-bold text-foreground">{selectedUnit.name}</h2>
                  <p className="text-sm text-muted-foreground capitalize">{selectedUnit.level}</p>
                </div>
                <PublicStatsView unitId={selectedUnit.id} />
              </div>
            ) : (
              <div 
                className="card-white rounded-xl p-12 text-center animate-fade-up opacity-0"
                style={{ animationDelay: "250ms", animationFillMode: "forwards" }}
              >
                <Search className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
                <h3 className="text-lg font-bold text-foreground mb-2">Select a Unit</h3>
                <p className="text-muted-foreground">
                  Search and select any unit from the left panel to view their public statistics.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Communication Panel */}
        <div 
          className="mt-6 animate-fade-up opacity-0"
          style={{ animationDelay: "300ms", animationFillMode: "forwards" }}
        >
          <CommunicationPanel />
        </div>
      </div>
    </AppLayout>
  );
}
