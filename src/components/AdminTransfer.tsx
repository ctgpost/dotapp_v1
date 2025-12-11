import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import { ArrowRightLeft, Loader2, Shield, AlertTriangle } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface ShuraMember {
  user_id: string;
  profile: {
    full_name: string | null;
    phone: string | null;
  } | null;
}

export function AdminTransfer() {
  const { user, roles, profile } = useAuth();
  const [shuraMembers, setShuraMembers] = useState<ShuraMember[]>([]);
  const [selectedShura, setSelectedShura] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isGlobalAmir, setIsGlobalAmir] = useState(false);

  const primaryRole = roles[0];

  useEffect(() => {
    const checkGlobalAmir = async () => {
      if (!primaryRole?.unit_id) return;
      
      const { data: unit } = await supabase
        .from("units")
        .select("level")
        .eq("id", primaryRole.unit_id)
        .single();
      
      setIsGlobalAmir(unit?.level === "global");
    };

    const fetchShuraMembers = async () => {
      if (!primaryRole?.unit_id) return;

      // Get shura user_ids first
      const { data: rolesData } = await supabase
        .from("user_roles")
        .select("user_id")
        .eq("unit_id", primaryRole.unit_id)
        .eq("role", "shura");

      if (rolesData && rolesData.length > 0) {
        const userIds = rolesData.map(r => r.user_id);
        
        // Get profiles for these users
        const { data: profilesData } = await supabase
          .from("profiles")
          .select("user_id, full_name, phone")
          .in("user_id", userIds);

        const combined = rolesData.map(role => ({
          user_id: role.user_id,
          profile: profilesData?.find(p => p.user_id === role.user_id) || null
        }));

        setShuraMembers(combined as unknown as ShuraMember[]);
      }
    };

    checkGlobalAmir();
    fetchShuraMembers();
  }, [primaryRole?.unit_id]);

  const handleTransfer = async () => {
    if (!selectedShura || !user || !primaryRole?.unit_id) return;

    setIsLoading(true);
    try {
      // Update the selected shura to amir
      const { error: updateShuraError } = await supabase
        .from("user_roles")
        .update({ role: "amir" })
        .eq("user_id", selectedShura)
        .eq("unit_id", primaryRole.unit_id);

      if (updateShuraError) throw updateShuraError;

      // Update current amir to shura
      const { error: updateAmirError } = await supabase
        .from("user_roles")
        .update({ role: "shura" })
        .eq("user_id", user.id)
        .eq("unit_id", primaryRole.unit_id);

      if (updateAmirError) throw updateAmirError;

      toast({
        title: "Transfer Successful",
        description: "Your admin role has been transferred. You are now a Shura member.",
      });

      // Refresh the page to reflect changes
      window.location.reload();
    } catch (error) {
      console.error("Transfer error:", error);
      toast({
        title: "Error",
        description: "Failed to transfer admin role. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
      setShowConfirm(false);
    }
  };

  // Don't show for global amir
  if (isGlobalAmir) {
    return null;
  }

  // Only show for amirs
  if (primaryRole?.role !== "amir") {
    return null;
  }

  return (
    <>
      <Card className="card-white">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <ArrowRightLeft className="w-5 h-5 text-amber-500" />
            Transfer Admin Role
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Transfer your Amir role to a Shura member. You will become a Shura member after transfer.
          </p>

          {shuraMembers.length === 0 ? (
            <div className="p-4 bg-amber-50 rounded-lg text-amber-700 text-sm flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>No Shura members available. Add a Shura member first to transfer your role.</span>
            </div>
          ) : (
            <>
              <Select value={selectedShura} onValueChange={setSelectedShura}>
                <SelectTrigger>
                  <SelectValue placeholder="Select Shura member" />
                </SelectTrigger>
                <SelectContent>
                  {shuraMembers.map((member) => (
                    <SelectItem key={member.user_id} value={member.user_id}>
                      <span className="flex items-center gap-2">
                        <Shield className="w-4 h-4 text-amber-500" />
                        {member.profile?.full_name || member.profile?.phone || "Unknown"}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Button
                variant="outline"
                className="w-full gap-2"
                onClick={() => setShowConfirm(true)}
                disabled={!selectedShura || isLoading}
              >
                {isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <ArrowRightLeft className="w-4 h-4" />
                    Transfer Role
                  </>
                )}
              </Button>
            </>
          )}
        </CardContent>
      </Card>

      <AlertDialog open={showConfirm} onOpenChange={setShowConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm Role Transfer</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to transfer your Amir role? This action cannot be undone.
              You will become a Shura member after this transfer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleTransfer} className="bg-amber-500 hover:bg-amber-600">
              Confirm Transfer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
