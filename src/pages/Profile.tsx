import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/hooks/use-toast";
import { User, Calendar, Clock, Save, Loader2 } from "lucide-react";
import { DataBackupRestore } from "@/components/DataBackupRestore";

const Profile = () => {
  const navigate = useNavigate();
  const { user, profile, refreshProfile, isLoading: authLoading } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [chillaDays, setChillaDays] = useState("0");
  const [threeDayCounts, setThreeDayCounts] = useState("0");
  const [lastChillaDate, setLastChillaDate] = useState("");
  const [lastThreeDayDate, setLastThreeDayDate] = useState("");

  useEffect(() => {
    if (!authLoading && !user) {
      navigate("/auth");
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || "");
      setPhone(profile.phone || "");
      setChillaDays(profile.chilla_days?.toString() || "0");
      setThreeDayCounts(profile.three_day_counts?.toString() || "0");
      setLastChillaDate(profile.last_chilla_date || "");
      setLastThreeDayDate(profile.last_three_day_date || "");
    }
  }, [profile]);

  const handleSave = async () => {
    if (!user) return;
    
    setIsLoading(true);
    
    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: fullName,
        phone: phone,
        chilla_days: parseInt(chillaDays) || 0,
        three_day_counts: parseInt(threeDayCounts) || 0,
        last_chilla_date: lastChillaDate || null,
        last_three_day_date: lastThreeDayDate || null,
      })
      .eq("user_id", user.id);

    if (error) {
      toast({ title: "Error", description: "Failed to update profile", variant: "destructive" });
    } else {
      toast({ title: "Success", description: "Profile updated successfully" });
      await refreshProfile();
    }
    
    setIsLoading(false);
  };

  if (authLoading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center min-h-screen">
          <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
        </div>
      </AppLayout>
    );
  }

  if (!user) return null;

  return (
    <AppLayout>
      <div className="p-4 md:p-8 max-w-2xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center mb-8 animate-fade-up opacity-0" style={{ animationDelay: "0ms", animationFillMode: "forwards" }}>
          <div className="w-20 h-20 mx-auto rounded-2xl btn-golden flex items-center justify-center mb-4">
            <User className="w-10 h-10" />
          </div>
          <h1 className="text-2xl md:text-3xl font-bold text-foreground">My Profile</h1>
          <p className="text-muted-foreground mt-1">Manage your personal information and track your journey</p>
        </div>

        {/* Profile Form */}
        <div 
          className="card-white rounded-2xl p-6 md:p-8 space-y-6 animate-fade-up opacity-0"
          style={{ animationDelay: "100ms", animationFillMode: "forwards" }}
        >
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="fullName">Full Name</Label>
              <Input
                id="fullName"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Enter your full name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Phone Number</Label>
              <Input
                id="phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Enter your phone"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email (Read-only)</Label>
            <Input
              id="email"
              value={user?.email || ""}
              disabled
              className="bg-secondary/50"
            />
          </div>

          <hr className="border-border" />

          <h3 className="font-bold text-foreground flex items-center gap-2">
            <Clock className="w-5 h-5 text-amber-500" />
            Time Tracking (Chilla/3 Days)
          </h3>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="chillaDays">Total Chilla Days</Label>
              <Input
                id="chillaDays"
                type="number"
                value={chillaDays}
                onChange={(e) => setChillaDays(e.target.value)}
                placeholder="0"
                min="0"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="threeDayCounts">Total 3-Day Counts</Label>
              <Input
                id="threeDayCounts"
                type="number"
                value={threeDayCounts}
                onChange={(e) => setThreeDayCounts(e.target.value)}
                placeholder="0"
                min="0"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="lastChillaDate">Last Chilla Date</Label>
              <Input
                id="lastChillaDate"
                type="date"
                value={lastChillaDate}
                onChange={(e) => setLastChillaDate(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="lastThreeDayDate">Last 3-Day Date</Label>
              <Input
                id="lastThreeDayDate"
                type="date"
                value={lastThreeDayDate}
                onChange={(e) => setLastThreeDayDate(e.target.value)}
              />
            </div>
          </div>

          <Button 
            variant="golden" 
            className="w-full gap-2" 
            onClick={handleSave}
            disabled={isLoading}
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <Save className="w-4 h-4" />
                Save Changes
              </>
            )}
          </Button>
        </div>

        {/* Data Backup & Restore */}
        <div 
          className="animate-fade-up opacity-0"
          style={{ animationDelay: "200ms", animationFillMode: "forwards" }}
        >
          <DataBackupRestore />
        </div>
      </div>
    </AppLayout>
  );
};

export default Profile;
