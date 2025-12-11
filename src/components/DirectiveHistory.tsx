import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  History, Search, AlertTriangle, Info, MessageCircle, 
  Loader2, Check, Clock, RefreshCw, ChevronDown, ChevronUp, Trash2
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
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

interface Directive {
  id: string;
  directive_type: string;
  title: string;
  message: string | null;
  is_read: boolean;
  created_at: string;
  target_user_id: string | null;
  target_unit_id: string | null;
  target_user?: {
    full_name: string | null;
  } | null;
  target_unit?: {
    name: string;
  } | null;
}

export function DirectiveHistory() {
  const { user } = useAuth();
  const [directives, setDirectives] = useState<Directive[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (user) {
      fetchDirectives();
      
      // Subscribe to new directives
      const channel = supabase
        .channel("directive-history")
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "admin_directives",
            filter: `sender_user_id=eq.${user.id}`,
          },
          () => {
            fetchDirectives();
          }
        )
        .on(
          "postgres_changes",
          {
            event: "UPDATE",
            schema: "public",
            table: "admin_directives",
          },
          (payload) => {
            setDirectives(prev => 
              prev.map(d => d.id === payload.new.id 
                ? { ...d, is_read: (payload.new as any).is_read }
                : d
              )
            );
          }
        )
        .on(
          "postgres_changes",
          {
            event: "DELETE",
            schema: "public",
            table: "admin_directives",
          },
          (payload) => {
            setDirectives(prev => prev.filter(d => d.id !== payload.old.id));
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [user]);

  const fetchDirectives = async () => {
    if (!user) return;
    
    setIsLoading(true);
    
    const { data: directivesData, error } = await supabase
      .from("admin_directives")
      .select("*")
      .eq("sender_user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) {
      console.error("Error fetching directives:", error);
      setIsLoading(false);
      return;
    }

    if (directivesData) {
      const userIds = [...new Set(directivesData.filter(d => d.target_user_id).map(d => d.target_user_id))];
      const unitIds = [...new Set(directivesData.filter(d => d.target_unit_id).map(d => d.target_unit_id))];

      const [profilesResult, unitsResult] = await Promise.all([
        userIds.length > 0 
          ? supabase.from("profiles").select("user_id, full_name").in("user_id", userIds)
          : { data: [] },
        unitIds.length > 0
          ? supabase.from("units").select("id, name").in("id", unitIds)
          : { data: [] }
      ]);

      const profiles = profilesResult.data || [];
      const units = unitsResult.data || [];

      const combined = directivesData.map(d => ({
        ...d,
        target_user: profiles.find(p => p.user_id === d.target_user_id) || null,
        target_unit: units.find(u => u.id === d.target_unit_id) || null,
      }));

      setDirectives(combined);
    }
    
    setIsLoading(false);
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    
    setIsDeleting(true);
    
    const { error } = await supabase
      .from("admin_directives")
      .delete()
      .eq("id", deleteId);

    if (error) {
      console.error("Error deleting directive:", error);
      toast.error("ডিলিট করতে ব্যর্থ হয়েছে");
    } else {
      toast.success("ডিরেক্টিভ ডিলিট হয়েছে");
      setDirectives(prev => prev.filter(d => d.id !== deleteId));
    }
    
    setIsDeleting(false);
    setDeleteId(null);
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "warning":
        return <AlertTriangle className="w-4 h-4 text-red-500" />;
      case "instruction":
        return <MessageCircle className="w-4 h-4 text-green-500" />;
      default:
        return <Info className="w-4 h-4 text-blue-500" />;
    }
  };

  const getTypeBadge = (type: string) => {
    switch (type) {
      case "warning":
        return <Badge variant="destructive">সতর্কতা</Badge>;
      case "instruction":
        return <Badge className="bg-green-500 hover:bg-green-600 text-white">নির্দেশনা</Badge>;
      default:
        return <Badge variant="secondary">ঘোষণা</Badge>;
    }
  };

  const filteredDirectives = directives.filter(d => {
    const search = searchTerm.toLowerCase();
    const matchesSearch = 
      d.title.toLowerCase().includes(search) ||
      (d.message?.toLowerCase().includes(search) || false) ||
      (d.target_user?.full_name?.toLowerCase().includes(search) || false) ||
      (d.target_unit?.name?.toLowerCase().includes(search) || false);
    
    const matchesType = filterType === "all" || d.directive_type === filterType;
    
    const matchesStatus = 
      filterStatus === "all" || 
      (filterStatus === "read" && d.is_read) ||
      (filterStatus === "unread" && !d.is_read);
    
    return matchesSearch && matchesType && matchesStatus;
  });

  const groupedByDate = filteredDirectives.reduce((acc, directive) => {
    const date = new Date(directive.created_at).toLocaleDateString('bn-BD');
    if (!acc[date]) {
      acc[date] = [];
    }
    acc[date].push(directive);
    return acc;
  }, {} as Record<string, Directive[]>);

  const readCount = directives.filter(d => d.is_read).length;
  const unreadCount = directives.length - readCount;

  return (
    <>
      <Card className="card-white">
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <CardTitle className="flex items-center gap-2 text-foreground">
              <History className="w-5 h-5 text-amber-500" />
              ডিরেক্টিভ হিস্ট্রি
            </CardTitle>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={fetchDirectives}
              className="gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              রিফ্রেশ
            </Button>
          </div>
          
          {/* Stats */}
          <div className="flex items-center gap-4 mt-2 text-sm">
            <span className="flex items-center gap-1 text-green-600">
              <Check className="w-4 h-4" />
              পড়া হয়েছে: {readCount}
            </span>
            <span className="flex items-center gap-1 text-amber-600">
              <Clock className="w-4 h-4" />
              অপঠিত: {unreadCount}
            </span>
          </div>
          
          {/* Filters */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="টাইটেল, মেসেজ বা প্রাপক..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={filterType} onValueChange={setFilterType}>
              <SelectTrigger>
                <SelectValue placeholder="টাইপ ফিল্টার" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">সব টাইপ</SelectItem>
                <SelectItem value="announcement">
                  <span className="flex items-center gap-2">
                    <Info className="w-4 h-4 text-blue-500" />
                    ঘোষণা
                  </span>
                </SelectItem>
                <SelectItem value="warning">
                  <span className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-red-500" />
                    সতর্কতা
                  </span>
                </SelectItem>
                <SelectItem value="instruction">
                  <span className="flex items-center gap-2">
                    <MessageCircle className="w-4 h-4 text-green-500" />
                    নির্দেশনা
                  </span>
                </SelectItem>
              </SelectContent>
            </Select>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger>
                <SelectValue placeholder="স্ট্যাটাস ফিল্টার" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">সব স্ট্যাটাস</SelectItem>
                <SelectItem value="read">
                  <span className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-green-500" />
                    পড়া হয়েছে
                  </span>
                </SelectItem>
                <SelectItem value="unread">
                  <span className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-amber-500" />
                    অপঠিত
                  </span>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-amber-500" />
            </div>
          ) : directives.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <History className="w-10 h-10 mx-auto mb-2 opacity-30" />
              <p>কোনো ডিরেক্টিভ পাঠানো হয়নি</p>
            </div>
          ) : (
            <div className="space-y-6 max-h-[500px] overflow-y-auto">
              {Object.entries(groupedByDate).map(([date, dateDirectives]) => (
                <div key={date}>
                  <h4 className="text-sm font-semibold text-muted-foreground mb-3 sticky top-0 bg-card py-1 z-10">
                    {date}
                  </h4>
                  <div className="space-y-3">
                    {dateDirectives.map((directive) => (
                      <div
                        key={directive.id}
                        className="border rounded-lg overflow-hidden bg-background"
                      >
                        <div 
                          className="p-4 cursor-pointer hover:bg-secondary/50 transition-colors"
                          onClick={() => setExpandedId(expandedId === directive.id ? null : directive.id)}
                        >
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex items-start gap-3 flex-1">
                              {getTypeIcon(directive.directive_type)}
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <h4 className="font-semibold text-foreground">{directive.title}</h4>
                                  {getTypeBadge(directive.directive_type)}
                                  {directive.is_read && (
                                    <span className="flex items-center gap-1 text-xs text-green-600 bg-green-50 dark:bg-green-900/30 px-2 py-0.5 rounded">
                                      <Check className="w-3 h-3" />
                                      পড়া হয়েছে
                                    </span>
                                  )}
                                </div>
                                <p className="text-sm text-muted-foreground mt-1">
                                  প্রাপক: <span className="text-foreground">{directive.target_user?.full_name || directive.target_unit?.name || "সবাই"}</span>
                                </p>
                                <p className="text-xs text-muted-foreground mt-1">
                                  {formatDistanceToNow(new Date(directive.created_at), { addSuffix: true })}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 flex-shrink-0">
                              <Button 
                                variant="ghost" 
                                size="icon"
                                className="text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setDeleteId(directive.id);
                                }}
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                              <Button variant="ghost" size="icon">
                                {expandedId === directive.id ? (
                                  <ChevronUp className="w-4 h-4" />
                                ) : (
                                  <ChevronDown className="w-4 h-4" />
                                )}
                              </Button>
                            </div>
                          </div>
                        </div>
                        
                        {/* Expanded content */}
                        {expandedId === directive.id && directive.message && (
                          <div className="px-4 pb-4 pt-0 border-t bg-secondary/20">
                            <p className="text-sm text-foreground whitespace-pre-wrap pt-3">
                              {directive.message}
                            </p>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>ডিরেক্টিভ ডিলিট করুন</AlertDialogTitle>
            <AlertDialogDescription>
              আপনি কি নিশ্চিত যে এই ডিরেক্টিভ ডিলিট করতে চান? এটি পূর্বাবস্থায় ফেরানো যাবে না।
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>বাতিল</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={isDeleting}
              className="bg-red-500 hover:bg-red-600 text-white"
            >
              {isDeleting ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : (
                <Trash2 className="w-4 h-4 mr-2" />
              )}
              ডিলিট করুন
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}