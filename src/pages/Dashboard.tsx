import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { MamurDashboard } from "@/components/dashboards/MamurDashboard";
import { AdminDashboard } from "@/components/dashboards/AdminDashboard";
import { Navbar } from "@/components/Navbar";
import { Loader2 } from "lucide-react";

const Dashboard = () => {
  const { user, isLoading, isAdmin } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isLoading && !user) {
      navigate("/auth");
    }
  }, [user, isLoading, navigate]);

  if (isLoading) {
    return (
      <div className="min-h-screen">
        <Navbar />
        <div className="pt-24 flex items-center justify-center">
          <div className="text-center">
            <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto mb-4" />
            <p className="text-muted-foreground">Loading your dashboard...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  // Show Admin Dashboard for Amir/Shura, Mamur Dashboard for general members
  if (isAdmin) {
    return <AdminDashboard />;
  }

  return <MamurDashboard />;
};

export default Dashboard;
