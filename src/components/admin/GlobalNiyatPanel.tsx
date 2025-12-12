import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Heart, Check, X, Loader2, Calendar, Phone, User, Search, Globe, Building } from "lucide-react";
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
  unitName?: string;
}

interface Unit {
  id: string;
  name: string;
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

export function GlobalNiyatPanel() {
  const [submissions, setSubmissions] = useState<NiyatSubmission[]>([]);
  const [filteredSubmissions, setFilteredSubmissions] = useState<NiyatSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [filterJamaatType, setFilterJamaatType] = useState<string>("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [units, setUnits] = useState<Unit[]>([]);
  const [filterUnit, setFilterUnit] = useState<string>("all");

  // Stats
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    completed: 0,
    totalDeposit: 0
  });

  useEffect(() => {
    fetchSubmissions();
    fetchUnits();
  }, []);

  useEffect(() => {
    filterData();
    calculateStats();
  }, [submissions, filterStatus, filterJamaatType, searchTerm, filterUnit]);

  const fetchUnits = async () => {
    const { data } = await supabase
      .from("units")
      .select("id, name")
      .order("name");
    
    if (data) {
      setUnits(data);
    }
  };

  const fetchSubmissions = async () => {
    try {
      const { data: niyatData, error } = await supabase
        .from("jamaat_niyat")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;

      // Fetch unit names
      const unitIds = [...new Set((niyatData || []).map(n => n.unit_id))];
      const { data: unitsData } = await supabase
        .from("units")
        .select("id, name")
        .in("id", unitIds);

      const unitMap = new Map((unitsData || []).map(u => [u.id, u.name]));

      const enrichedData = (niyatData || []).map(n => ({
        ...n,
        unitName: unitMap.get(n.unit_id) || "Unknown Unit"
      }));

      setSubmissions(enrichedData as NiyatSubmission[]);
    } catch (error) {
      console.error("Error fetching niyat submissions:", error);
    } finally {
      setLoading(false);
    }
  };

  const filterData = () => {
    let filtered = [...submissions];

    if (filterStatus !== "all") {
      filtered = filtered.filter(s => s.status === filterStatus);
    }

    if (filterJamaatType !== "all") {
      filtered = filtered.filter(s => s.jamaat_type === filterJamaatType);
    }

    if (filterUnit !== "all") {
      filtered = filtered.filter(s => s.unit_id === filterUnit);
    }

    if (searchTerm) {
      const search = searchTerm.toLowerCase();
      filtered = filtered.filter(s => 
        s.full_name.toLowerCase().includes(search) ||
        s.phone.includes(search) ||
        s.unitName?.toLowerCase().includes(search)
      );
    }

    setFilteredSubmissions(filtered);
  };

  const calculateStats = () => {
    setStats({
      total: submissions.length,
      pending: submissions.filter(s => s.status === "pending").length,
      approved: submissions.filter(s => s.status === "approved").length,
      completed: submissions.filter(s => s.status === "completed").length,
      totalDeposit: submissions.reduce((sum, s) => sum + (s.deposit_amount || 0), 0)
    });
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
      return format(new Date(dateStr), "d MMM, yyyy", { locale: bn });
    } catch {
      return dateStr;
    }
  };

  if (loading) {
    return (
      <Card className="bg-card/50 backdrop-blur border-border/50">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg flex items-center gap-2">
            <Globe className="h-5 w-5 text-green-600" />
            সকল ইউনিটের নিয়ত তালিকা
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
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center gap-2">
          <Globe className="h-5 w-5 text-green-600" />
          সকল ইউনিটের নিয়ত তালিকা
        </CardTitle>

        {/* Stats Row */}
        <div className="grid grid-cols-5 gap-2 mt-4">
          <div className="text-center p-2 bg-gray-100 dark:bg-gray-800 rounded-lg">
            <p className="text-lg font-bold">{stats.total}</p>
            <p className="text-xs text-muted-foreground">মোট</p>
          </div>
          <div className="text-center p-2 bg-yellow-50 dark:bg-yellow-900/30 rounded-lg">
            <p className="text-lg font-bold text-yellow-600">{stats.pending}</p>
            <p className="text-xs text-muted-foreground">অপেক্ষমাণ</p>
          </div>
          <div className="text-center p-2 bg-green-50 dark:bg-green-900/30 rounded-lg">
            <p className="text-lg font-bold text-green-600">{stats.approved}</p>
            <p className="text-xs text-muted-foreground">অনুমোদিত</p>
          </div>
          <div className="text-center p-2 bg-blue-50 dark:bg-blue-900/30 rounded-lg">
            <p className="text-lg font-bold text-blue-600">{stats.completed}</p>
            <p className="text-xs text-muted-foreground">সম্পন্ন</p>
          </div>
          <div className="text-center p-2 bg-amber-50 dark:bg-amber-900/30 rounded-lg">
            <p className="text-lg font-bold text-amber-600">৳{stats.totalDeposit}</p>
            <p className="text-xs text-muted-foreground">জমা</p>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        {/* Filters */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-4">
          <div className="relative col-span-2 md:col-span-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="নাম/নম্বর খুঁজুন..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 h-9 text-sm"
            />
          </div>
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="h-9 text-xs">
              <SelectValue placeholder="স্ট্যাটাস" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">সব স্ট্যাটাস</SelectItem>
              <SelectItem value="pending">অপেক্ষমাণ</SelectItem>
              <SelectItem value="approved">অনুমোদিত</SelectItem>
              <SelectItem value="completed">সম্পন্ন</SelectItem>
              <SelectItem value="cancelled">বাতিল</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filterJamaatType} onValueChange={setFilterJamaatType}>
            <SelectTrigger className="h-9 text-xs">
              <SelectValue placeholder="জামাত ধরন" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">সব ধরন</SelectItem>
              <SelectItem value="3_days">৩ দিন</SelectItem>
              <SelectItem value="40_days">৪০ দিন</SelectItem>
              <SelectItem value="ijtema">ইজতিমা</SelectItem>
              <SelectItem value="jor">জোড়</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filterUnit} onValueChange={setFilterUnit}>
            <SelectTrigger className="h-9 text-xs">
              <SelectValue placeholder="ইউনিট" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">সব ইউনিট</SelectItem>
              {units.map(unit => (
                <SelectItem key={unit.id} value={unit.id}>{unit.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Results count */}
        <p className="text-xs text-muted-foreground mb-3">
          {filteredSubmissions.length} টি ফলাফল পাওয়া গেছে
        </p>

        {/* Submissions List */}
        {filteredSubmissions.length === 0 ? (
          <p className="text-muted-foreground text-sm text-center py-6">
            কোন নিয়ত আবেদন নেই
          </p>
        ) : (
          <div className="space-y-3 max-h-[500px] overflow-y-auto">
            {filteredSubmissions.map((submission) => (
              <div 
                key={submission.id} 
                className="p-3 bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-950/30 dark:to-emerald-950/30 rounded-lg border border-green-100 dark:border-green-900"
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge className={`text-xs ${statusLabels[submission.status]?.color || "bg-gray-100"}`}>
                      {statusLabels[submission.status]?.label || submission.status}
                    </Badge>
                    <Badge variant="outline" className="text-xs">
                      {jamaatTypeLabels[submission.jamaat_type] || submission.jamaat_type}
                    </Badge>
                    <Badge variant="secondary" className="text-xs flex items-center gap-1">
                      <Building className="h-3 w-3" />
                      {submission.unitName}
                    </Badge>
                  </div>
                  {submission.deposit_amount > 0 && (
                    <span className="text-xs font-medium text-green-700 whitespace-nowrap">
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
