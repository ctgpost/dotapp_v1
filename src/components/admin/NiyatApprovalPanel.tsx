import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { Heart, Check, X, Loader2, Calendar, Phone, User, MapPin } from "lucide-react";
import { format } from "date-fns";
import { bn } from "date-fns/locale";

interface NiyatSubmission {
  id: string;
  user_id: string;
  unit_id: string;
  full_name: string;
  phone: string;
  amir_name: string | null;
  jamaat_type: string;
  deposit_amount: number;
  intended_date: string | null;
  notes: string | null;
  status: string;
  created_at: string;
  unit?: { name: string } | null;
}

const jamaatTypeLabels: Record<string, string> = {
  "3_days": "৩ দিন",
  "40_days": "৪০ দিন (চিল্লা)",
  "ijtema": "ইজতিমা",
  "jor": "জোড়"
};

const statusLabels: Record<string, { label: string; color: string }> = {
  pending: { label: "অপেক্ষমাণ", color: "bg-yellow-100 text-yellow-700" },
  approved: { label: "অনুমোদিত", color: "bg-green-100 text-green-700" },
  completed: { label: "সম্পন্ন", color: "bg-blue-100 text-blue-700" },
  cancelled: { label: "বাতিল", color: "bg-red-100 text-red-700" }
};

export function NiyatApprovalPanel() {
  const { roles } = useAuth();
  const [submissions, setSubmissions] = useState<NiyatSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>("pending");

  const unitId = roles[0]?.unit_id;

  useEffect(() => {
    if (unitId) {
      fetchSubmissions();
    }
  }, [unitId, filterStatus]);

  const fetchSubmissions = async () => {
    try {
      let query = supabase
        .from("jamaat_niyat")
        .select("*")
        .eq("unit_id", unitId)
        .order("created_at", { ascending: false });

      if (filterStatus !== "all") {
        query = query.eq("status", filterStatus);
      }

      const { data, error } = await query;

      if (error) throw error;
      setSubmissions((data || []) as NiyatSubmission[]);
    } catch (error) {
      console.error("Error fetching niyat submissions:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (id: string, newStatus: string) => {
    setUpdating(id);
    try {
      const { error } = await supabase
        .from("jamaat_niyat")
        .update({ status: newStatus, updated_at: new Date().toISOString() })
        .eq("id", id);

      if (error) throw error;

      setSubmissions(prev => 
        prev.map(s => s.id === id ? { ...s, status: newStatus } : s)
      );
      toast.success(`স্ট্যাটাস "${statusLabels[newStatus]?.label}" এ পরিবর্তন হয়েছে`);
    } catch (error) {
      console.error("Error updating status:", error);
      toast.error("স্ট্যাটাস আপডেট করতে সমস্যা হয়েছে");
    } finally {
      setUpdating(null);
    }
  };

  const formatDate = (dateStr: string) => {
    try {
      return format(new Date(dateStr), "d MMMM, yyyy", { locale: bn });
    } catch {
      return dateStr;
    }
  };

  if (loading) {
    return (
      <Card className="bg-card/50 backdrop-blur border-border/50">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg flex items-center gap-2">
            <Heart className="h-5 w-5 text-green-600" />
            নিয়ত অনুমোদন
          </CardTitle>
        </CardHeader>
        <CardContent className="flex justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-green-500" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-card/50 backdrop-blur border-border/50">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <Heart className="h-5 w-5 text-green-600" />
            নিয়ত অনুমোদন
          </CardTitle>
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="w-[140px] h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">সব</SelectItem>
              <SelectItem value="pending">অপেক্ষমাণ</SelectItem>
              <SelectItem value="approved">অনুমোদিত</SelectItem>
              <SelectItem value="completed">সম্পন্ন</SelectItem>
              <SelectItem value="cancelled">বাতিল</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent>
        {submissions.length === 0 ? (
          <p className="text-muted-foreground text-sm text-center py-6">
            কোন নিয়ত আবেদন নেই
          </p>
        ) : (
          <div className="space-y-3 max-h-[400px] overflow-y-auto">
            {submissions.map((submission) => (
              <div 
                key={submission.id} 
                className="p-3 bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-950/30 dark:to-emerald-950/30 rounded-lg border border-green-100 dark:border-green-900"
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <Badge className={`text-xs ${statusLabels[submission.status]?.color || "bg-gray-100"}`}>
                      {statusLabels[submission.status]?.label || submission.status}
                    </Badge>
                    <Badge variant="outline" className="text-xs">
                      {jamaatTypeLabels[submission.jamaat_type] || submission.jamaat_type}
                    </Badge>
                  </div>
                  {submission.deposit_amount > 0 && (
                    <span className="text-xs font-medium text-green-700">
                      ৳{submission.deposit_amount}
                    </span>
                  )}
                </div>

                <div className="space-y-1 mb-3">
                  <div className="flex items-center gap-2 text-sm">
                    <User className="h-3 w-3 text-muted-foreground" />
                    <span className="font-medium">{submission.full_name}</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Phone className="h-3 w-3" />
                    <span>{submission.phone}</span>
                  </div>
                  {submission.intended_date && (
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Calendar className="h-3 w-3" />
                      <span>{formatDate(submission.intended_date)}</span>
                    </div>
                  )}
                  {submission.notes && (
                    <p className="text-xs text-muted-foreground italic mt-1">
                      "{submission.notes}"
                    </p>
                  )}
                </div>

                {/* Action Buttons */}
                {submission.status === "pending" && (
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="default"
                      className="flex-1 h-7 text-xs bg-green-600 hover:bg-green-700"
                      onClick={() => handleUpdateStatus(submission.id, "approved")}
                      disabled={updating === submission.id}
                    >
                      {updating === submission.id ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Check className="h-3 w-3 mr-1" />
                      )}
                      অনুমোদন
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      className="flex-1 h-7 text-xs"
                      onClick={() => handleUpdateStatus(submission.id, "cancelled")}
                      disabled={updating === submission.id}
                    >
                      <X className="h-3 w-3 mr-1" />
                      বাতিল
                    </Button>
                  </div>
                )}

                {submission.status === "approved" && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full h-7 text-xs"
                    onClick={() => handleUpdateStatus(submission.id, "completed")}
                    disabled={updating === submission.id}
                  >
                    {updating === submission.id ? (
                      <Loader2 className="h-3 w-3 animate-spin mr-1" />
                    ) : (
                      <Check className="h-3 w-3 mr-1" />
                    )}
                    সম্পন্ন হিসেবে চিহ্নিত করুন
                  </Button>
                )}

                <p className="text-xs text-muted-foreground mt-2">
                  জমা: {formatDate(submission.created_at)}
                </p>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
