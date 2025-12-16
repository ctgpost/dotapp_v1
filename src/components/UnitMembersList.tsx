import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import { Users, Loader2, Search, MessageCircle, Star, Crown, Check } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { bn } from "date-fns/locale";

interface UnitMember {
  id: string;
  user_id: string;
  unit_id: string;
  joined_at: string;
  is_new: boolean;
  profile: {
    full_name: string | null;
    phone: string | null;
  } | null;
}

interface UnitMembersListProps {
  unitId: string;
  unitName?: string;
  onSelectMember?: (member: UnitMember) => void;
}

export function UnitMembersList({
  unitId,
  unitName,
  onSelectMember,
}: UnitMembersListProps) {
  const { user, roles } = useAuth();
  const [members, setMembers] = useState<UnitMember[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);

  const userRole = roles.find((r) => r.unit_id === unitId);
  const isAmir = userRole?.role === "amir";
  const isShura = userRole?.role === "shura";
  const canManage = isAmir || isShura;

  useEffect(() => {
    if (!user || !canManage) return;
    fetchMembers();
  }, [user, unitId, canManage]);

  const fetchMembers = async () => {
    try {
      setIsLoading(true);
      const { data, error } = await supabase
        .from("unit_members")
        .select(
          `
          id,
          user_id,
          unit_id,
          joined_at,
          is_new,
          profiles(full_name, phone)
        `
        )
        .eq("unit_id", unitId)
        .order("is_new", { ascending: false })
        .order("joined_at", { ascending: false });

      if (error) throw error;

      // Flatten the data structure
      const formattedMembers = (data || []).map((member: any) => ({
        ...member,
        profile: member.profiles ? member.profiles[0] : null,
      }));

      setMembers(formattedMembers);
    } catch (error) {
      console.error("Error fetching members:", error);
      toast({
        title: "Error",
        description: "সদস্যদের তালিকা লোড করতে ব্যর্থ হয়েছে",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleMarkAsNotNew = async (memberId: string) => {
    try {
      const { error } = await supabase
        .from("unit_members")
        .update({ is_new: false })
        .eq("id", memberId)
        .eq("unit_id", unitId);

      if (error) throw error;

      // Update local state
      setMembers(
        members.map((m) => (m.id === memberId ? { ...m, is_new: false } : m))
      );

      toast({
        title: "Success",
        description: "নতুন সদস্যের স্থিতি আপডেট হয়েছে",
      });
    } catch (error) {
      console.error("Error updating member status:", error);
      toast({
        title: "Error",
        description: "স্থিতি আপডেট করতে ব্যর্থ হয়েছে",
        variant: "destructive",
      });
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    if (
      !window.confirm(
        "আপনি কি এই সদস্যকে ইউনিট থেকে সরাতে চান?"
      )
    ) {
      return;
    }

    try {
      const { error } = await supabase
        .from("unit_members")
        .delete()
        .eq("id", memberId)
        .eq("unit_id", unitId);

      if (error) throw error;

      setMembers(members.filter((m) => m.id !== memberId));

      toast({
        title: "Success",
        description: "সদস্য সফলভাবে সরানো হয়েছে",
      });
    } catch (error) {
      console.error("Error removing member:", error);
      toast({
        title: "Error",
        description: "সদস্য সরাতে ব্যর্থ হয়েছে",
        variant: "destructive",
      });
    }
  };

  const filteredMembers = members.filter((member) => {
    const searchLower = searchTerm.toLowerCase();
    return (
      (member.profile?.full_name || "").toLowerCase().includes(searchLower) ||
      (member.profile?.phone || "").toLowerCase().includes(searchLower)
    );
  });

  const newMembers = filteredMembers.filter((m) => m.is_new);
  const existingMembers = filteredMembers.filter((m) => !m.is_new);

  if (!canManage) {
    return (
      <Card className="card-white">
        <CardContent className="flex items-center justify-center py-12">
          <p className="text-muted-foreground">
            আপনার এই ইউনিটের সদস্যদের তালিকা দেখার অনুমতি নেই।
          </p>
        </CardContent>
      </Card>
    );
  }

  if (isLoading) {
    return (
      <Card className="card-white">
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="card-white">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-amber-500" />
            <div>
              <CardTitle>ইউনিট সদস্যগণ {unitName && `- ${unitName}`}</CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                মোট সদস্য: {members.length} (নতুন: {newMembers.length})
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setIsRefreshing(true);
              fetchMembers().finally(() => setIsRefreshing(false));
            }}
            disabled={isRefreshing}
          >
            {isRefreshing ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              "রিফ্রেশ"
            )}
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Search Box */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="নাম বা ফোন নম্বর খুঁজুন..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>

        {/* New Members Section */}
        {newMembers.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Star className="w-4 h-4 text-yellow-500" />
              <h3 className="font-semibold text-sm">
                নতুন সদস্য ({newMembers.length})
              </h3>
            </div>
            <div className="space-y-2">
              {newMembers.map((member) => (
                <div
                  key={member.id}
                  className="flex items-center justify-between p-3 rounded-lg bg-amber-50 border border-amber-200"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-foreground">
                        {member.profile?.full_name || "অজানা"}
                      </p>
                      <span className="px-2 py-0.5 text-xs bg-amber-500 text-white rounded-full">
                        নতুন
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      {member.profile?.phone || "-"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      যুক্ত হয়েছেন:{" "}
                      {formatDistanceToNow(new Date(member.joined_at), {
                        addSuffix: true,
                        locale: bn,
                      })}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    {onSelectMember && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => onSelectMember(member)}
                        className="gap-2"
                      >
                        <MessageCircle className="w-4 h-4" />
                        যোগাযোগ
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleMarkAsNotNew(member.id)}
                      title="নতুন হিসেবে চিহ্নিত করা সরান"
                    >
                      <Check className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Existing Members Section */}
        {existingMembers.length > 0 && (
          <div className="space-y-3">
            <h3 className="font-semibold text-sm text-muted-foreground">
              বিদ্যমান সদস্য ({existingMembers.length})
            </h3>
            <div className="space-y-2 max-h-[400px] overflow-y-auto">
              {existingMembers.map((member) => (
                <div
                  key={member.id}
                  className="flex items-center justify-between p-3 rounded-lg border hover:bg-accent transition-colors"
                >
                  <div className="flex-1">
                    <p className="font-medium text-foreground">
                      {member.profile?.full_name || "অজানা"}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {member.profile?.phone || "-"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      যুক্ত হয়েছেন:{" "}
                      {formatDistanceToNow(new Date(member.joined_at), {
                        addSuffix: true,
                        locale: bn,
                      })}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    {onSelectMember && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => onSelectMember(member)}
                        className="gap-2"
                      >
                        <MessageCircle className="w-4 h-4" />
                        যোগাযোগ
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleRemoveMember(member.id)}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      ✕
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* No Members */}
        {filteredMembers.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            <Users className="w-10 h-10 mx-auto mb-2 opacity-30" />
            <p>
              {searchTerm ? "কোনো সদস্য পাওয়া যায়নি" : "এখনো কোনো সদস্য নেই"}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
