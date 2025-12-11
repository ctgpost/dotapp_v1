import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { MamurDashboard } from "@/components/dashboards/MamurDashboard";
import { AdminDashboard } from "@/components/dashboards/AdminDashboard";
import { AppLayout } from "@/components/AppLayout";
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
      <AppLayout>
        <div className="pt-8 flex items-center justify-center min-h-screen">
          <div className="text-center">
            <Loader2 className="w-8 h-8 animate-spin text-amber-500 mx-auto mb-4" />
            <p className="text-muted-foreground">Loading your dashboard...</p>
          </div>
        </div>
      </AppLayout>
    );
  }

  if (!user) {
    return null;
  }

  // Show Admin Dashboard for Amir/Shura, Mamur Dashboard for general members
  return isAdmin ? <AdminDashboard /> : <MamurDashboard />;
};

export default Dashboard;
