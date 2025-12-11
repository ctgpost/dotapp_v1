import { Navbar } from "@/components/Navbar";
import { StatsCard } from "@/components/StatsCard";
import { DataPageCard } from "@/components/DataPageCard";
import { Button } from "@/components/ui/button";
import { Users, Layers, Calendar, TrendingUp, Plus, ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";

const Dashboard = () => {
  return (
    <div className="min-h-screen">
      <Navbar />
      
      <main className="pt-24 pb-16">
        <div className="container mx-auto px-4">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
            <div className="animate-fade-up opacity-0" style={{ animationDelay: "0ms", animationFillMode: "forwards" }}>
              <h1 className="text-3xl font-bold text-foreground">Dashboard</h1>
              <p className="text-muted-foreground mt-1">Welcome back! Here's your community overview.</p>
            </div>
            <div className="animate-fade-up opacity-0" style={{ animationDelay: "100ms", animationFillMode: "forwards" }}>
              <Button variant="golden" className="gap-2">
                <Plus className="w-4 h-4" />
                Add Report
              </Button>
            </div>
          </div>

          {/* Current Unit Card */}
          <div 
            className="card-dark rounded-xl p-6 mb-8 animate-fade-up opacity-0" 
            style={{ animationDelay: "150ms", animationFillMode: "forwards" }}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-white/60 text-sm font-semibold uppercase tracking-wide">Your Assigned Unit</p>
                <h2 className="text-2xl font-bold text-white mt-1">Masjid Al-Amin, Gazipur</h2>
                <p className="text-white/50 text-sm mt-1">District: Gazipur • Division: Dhaka • Country: Bangladesh</p>
              </div>
              <div className="hidden sm:flex items-center gap-2">
                <span className="px-3 py-1.5 bg-amber-500/20 text-amber-400 rounded-full text-sm font-semibold">
                  Amir
                </span>
                <Link to="/hierarchy">
                  <Button variant="ghost" size="sm" className="text-white/70 hover:text-white hover:bg-white/10 gap-1">
                    View Hierarchy
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </Link>
              </div>
            </div>
          </div>

          {/* Stats Grid */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <StatsCard
              title="Total Members"
              value="156"
              icon={Users}
              trend={{ value: 12, isPositive: true }}
              delay={200}
            />
            <StatsCard
              title="Active Jamaats"
              value="8"
              icon={Layers}
              trend={{ value: 2, isPositive: true }}
              delay={250}
            />
            <StatsCard
              title="This Month Reports"
              value="24"
              icon={Calendar}
              delay={300}
            />
            <StatsCard
              title="Monthly Growth"
              value="+15%"
              icon={TrendingUp}
              trend={{ value: 15, isPositive: true }}
              delay={350}
              variant="dark"
            />
          </div>

          {/* Data Pages Section */}
          <h3 className="text-xl font-bold text-foreground mb-4">Data Management</h3>
          <div className="grid md:grid-cols-3 gap-6">
            <DataPageCard
              page="public"
              title="Public Stats"
              description="View and update general statistics visible to all community members."
              accessLevel="Everyone can view"
              delay={400}
            />
            <DataPageCard
              page="activities"
              title="Karguzari Report"
              description="Submit and view activity reports for your unit and sub-units."
              accessLevel="Unit + Upper Admin"
              delay={450}
            />
            <DataPageCard
              page="mashwara"
              title="Internal Mashwara"
              description="Access confidential decisions, fund records, and meeting notes."
              accessLevel="Amir & Shura Only"
              delay={500}
              variant="dark"
            />
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
