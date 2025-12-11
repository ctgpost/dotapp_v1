import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { MamurDashboard } from "@/components/dashboards/MamurDashboard";
import { AdminDashboard } from "@/components/dashboards/AdminDashboard";
import { SuperAdminDashboard } from "@/components/dashboards/SuperAdminDashboard";
import { AppLayout } from "@/components/AppLayout";
import { Loader2 } from "lucide-react";

const Dashboard = () => {
  const { user, isLoading, isAdmin, roles } = useAuth();
  const navigate = useNavigate();
  const [isGlobalAmir, setIsGlobalAmir] = useState(false);
  const [checkingGlobal, setCheckingGlobal] = useState(true);

  useEffect(() => {
    if (!isLoading && !user) {
      navigate("/auth");
    }
  }, [user, isLoading, navigate]);

  useEffect(() => {
    const checkGlobalAmir = async () => {
      if (!roles[0]?.unit_id) {
        setCheckingGlobal(false);
        return;
      }

      const { data: unit } = await supabase
        .from("units")
        .select("level")
        .eq("id", roles[0].unit_id)
        .single();

      setIsGlobalAmir(unit?.level === "global" && roles[0]?.role === "amir");
      setCheckingGlobal(false);
    };

    if (roles.length > 0) {
      checkGlobalAmir();
    } else if (!isLoading) {
      setCheckingGlobal(false);
    }
  }, [roles, isLoading]);

  if (isLoading || checkingGlobal) {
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

  // Show Super Admin Dashboard for Global Amir
  if (isGlobalAmir) {
    return <SuperAdminDashboard />;
  }

  // Show Admin Dashboard for Amir/Shura, Mamur Dashboard for general members
  return isAdmin ? <AdminDashboard /> : <MamurDashboard />;
};

export default Dashboard;
