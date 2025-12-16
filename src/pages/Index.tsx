import { Button } from "@/components/ui/button";
import { AppLayout } from "@/components/AppLayout";
import { HierarchyNode } from "@/components/HierarchyNode";
import { DataPageCard } from "@/components/DataPageCard";
import { Globe, ArrowRight, Layers } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { TakazaListSection } from "@/components/home/TakazaListSection";
import { NiyatFormSection } from "@/components/home/NiyatFormSection";
import { BayanAudioSection } from "@/components/home/BayanAudioSection";
import { CurrentJamaatsSection } from "@/components/home/CurrentJamaatsSection";
import { GlobalStatsSection } from "@/components/home/GlobalStatsSection";
import { UpcomingEventsSection } from "@/components/home/UpcomingEventsSection";
import { UnitMamurContacts } from "@/components/home/UnitMamurContacts";
import { UnitJoinPanel } from "@/components/UnitJoinPanel";

const hierarchyLevels = [
  { level: "global", name: "Tabligh Global", count: 195 },
  { level: "country", name: "Bangladesh", count: 8 },
  { level: "division", name: "Dhaka Division", count: 17 },
  { level: "district", name: "Gazipur District", count: 5 },
];

const Index = () => {
  const { user } = useAuth();

  return (
    <AppLayout showSidebar={!!user}>
      <div className={user ? "" : "min-h-screen"}>
        {/* Hero Section */}
        <section className="relative pt-8 md:pt-16 pb-8 overflow-hidden">
          <div className="absolute inset-0 geometric-pattern opacity-40" />
          <div className="container mx-auto px-4 relative z-10">
            <div className="max-w-4xl mx-auto text-center">
              <div 
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-card text-amber-600 text-sm font-semibold mb-6 shadow-soft animate-fade-up opacity-0" 
                style={{ animationDelay: "0ms", animationFillMode: "forwards" }}
              >
                <Globe className="w-4 h-4" />
                Global Community Management
              </div>
              
              <h1 
                className="text-3xl md:text-5xl lg:text-6xl font-bold text-foreground mb-6 animate-fade-up opacity-0" 
                style={{ animationDelay: "100ms", animationFillMode: "forwards" }}
              >
                Unite & Manage Your{" "}
                <span className="text-gradient-gold">Tabligh Community</span>
              </h1>
              
              <p 
                className="text-base md:text-lg text-foreground/70 mb-8 max-w-2xl mx-auto animate-fade-up opacity-0" 
                style={{ animationDelay: "200ms", animationFillMode: "forwards" }}
              >
                From Global to Masjid level — organize, report, and collaborate across 8 hierarchical levels with role-based access control.
              </p>
              
              <div 
                className="flex flex-col sm:flex-row gap-4 justify-center animate-fade-up opacity-0" 
                style={{ animationDelay: "300ms", animationFillMode: "forwards" }}
              >
                {user ? (
                  <Link to="/dashboard">
                    <Button variant="golden" size="xl" className="gap-2 w-full sm:w-auto">
                      Go to Dashboard
                      <ArrowRight className="w-5 h-5" />
                    </Button>
                  </Link>
                ) : (
                  <Link to="/auth">
                    <Button variant="golden" size="xl" className="gap-2 w-full sm:w-auto">
                      Get Started
                      <ArrowRight className="w-5 h-5" />
                    </Button>
                  </Link>
                )}
                <Link to="/dashboard">
                  <Button variant="outline" size="xl" className="gap-2 w-full sm:w-auto">
                    <Layers className="w-5 h-5" />
                    View Hierarchy
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* New 6 Sections for logged-in users */}
        {user && (
          <section className="py-6">
            <div className="container mx-auto px-4">
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {/* 1. চলমান তাকাজা তালিকা */}
                <TakazaListSection />
                
                {/* 2. নিয়ত ফর্ম - আমিও যাবো ইনশাআল্লাহ */}
                <NiyatFormSection />
                
                {/* 3. ইজতিমা ও জোড়ের বয়ান */}
                <BayanAudioSection />
                
                {/* 4. চলমান জামাতসমূহ */}
                <CurrentJamaatsSection />
                
                {/* 5. বিশ্বব্যাপী পরিসংখ্যান */}
                <GlobalStatsSection />
                
                {/* 6. আগামী কার্যক্রম */}
                <UpcomingEventsSection />
              </div>

              {/* ইউনিটের সদস্যদের সাথে যোগাযোগ */}
              <div className="mt-4">
                <UnitMamurContacts />
              </div>

              {/* ইউনিটে যোগ দিন */}
              <div className="mt-4">
                <UnitJoinPanel />
              </div>
            </div>
          </section>
        )}

        {/* Hierarchy Preview - Show only for non-logged in users */}
        {!user && (
          <>
            <section className="py-16">
              <div className="container mx-auto px-4">
                <div className="text-center mb-12">
                  <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-4">8-Level Hierarchy Structure</h2>
                  <p className="text-foreground/70 max-w-xl mx-auto">From Global oversight to individual Masjid units, every level is connected.</p>
                </div>
                
                <div className="max-w-md mx-auto space-y-3">
                  {hierarchyLevels.map((item, i) => (
                    <HierarchyNode key={item.level} {...item} delay={i * 100} />
                  ))}
                  <div className="text-center text-foreground/60 text-sm pt-2 font-medium">
                    + 4 more levels: Upazila → Union → Village → Unit
                  </div>
                </div>
              </div>
            </section>

            {/* Data Pages */}
            <section className="py-16">
              <div className="container mx-auto px-4">
                <div className="text-center mb-12">
                  <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-4">Data Segmentation</h2>
                  <p className="text-foreground/70 max-w-xl mx-auto">Three distinct access levels ensure data security and proper visibility.</p>
                </div>
                
                <div className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto">
                  <DataPageCard
                    page="public"
                    title="Public Stats"
                    description="General statistics visible to all authenticated members globally."
                    accessLevel="Everyone"
                    delay={0}
                  />
                  <DataPageCard
                    page="activities"
                    title="Karguzari Report"
                    description="Activity reports accessible by unit members and immediate upper admins."
                    accessLevel="Unit + Upper Admin"
                    delay={100}
                  />
                  <DataPageCard
                    page="mashwara"
                    title="Internal Mashwara"
                    description="Confidential decisions and funds. Only unit Amir & Shura can access."
                    accessLevel="Amir & Shura Only"
                    delay={200}
                    variant="dark"
                  />
                </div>
              </div>
            </section>
          </>
        )}

        {/* Footer */}
        <footer className="py-8">
          <div className="container mx-auto px-4">
            <div className="card-white rounded-xl p-6 text-center">
              <p className="text-muted-foreground text-sm font-medium">
                TablighManager — Secure Community Management
              </p>
            </div>
          </div>
        </footer>
      </div>
    </AppLayout>
  );
};

export default Index;
