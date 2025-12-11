import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { toast } from "sonner";
import { 
  Download, Upload, Loader2, Database, MessageSquare, 
  Users, FileText, Calendar, Shield, CheckCircle, AlertCircle
} from "lucide-react";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

interface BackupData {
  version: string;
  exportDate: string;
  userId: string;
  data: {
    profile: any;
    contacts: any[];
    messages: any[];
    notifications: any[];
    userRoles: any[];
    activitiesReports: any[];
    publicStats: any[];
    internalMashwara: any[];
    mashwaraMinutes: any[];
    baytulMal: any[];
    sensitiveNotes: any[];
    adminDirectives: any[];
  };
  metadata: {
    totalMessages: number;
    totalContacts: number;
    totalReports: number;
  };
}

export function DataBackupRestore() {
  const { user } = useAuth();
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [importProgress, setImportProgress] = useState(0);
  const [showRestoreDialog, setShowRestoreDialog] = useState(false);
  const [pendingBackup, setPendingBackup] = useState<BackupData | null>(null);
  const [backupStats, setBackupStats] = useState<BackupData['metadata'] | null>(null);

  const exportAllData = async () => {
    if (!user?.id) {
      toast.error("লগইন করুন");
      return;
    }

    setIsExporting(true);
    setExportProgress(0);

    try {
      const backup: BackupData = {
        version: "1.0",
        exportDate: new Date().toISOString(),
        userId: user.id,
        data: {
          profile: null,
          contacts: [],
          messages: [],
          notifications: [],
          userRoles: [],
          activitiesReports: [],
          publicStats: [],
          internalMashwara: [],
          mashwaraMinutes: [],
          baytulMal: [],
          sensitiveNotes: [],
          adminDirectives: [],
        },
        metadata: {
          totalMessages: 0,
          totalContacts: 0,
          totalReports: 0,
        },
      };

      // Fetch profile
      setExportProgress(5);
      const { data: profile } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();
      backup.data.profile = profile;

      // Fetch contacts
      setExportProgress(15);
      const { data: contacts } = await supabase
        .from("contacts")
        .select("*")
        .eq("owner_user_id", user.id);
      backup.data.contacts = contacts || [];
      backup.metadata.totalContacts = contacts?.length || 0;

      // Fetch messages (sent and received)
      setExportProgress(25);
      const { data: messages } = await supabase
        .from("messages")
        .select("*")
        .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`);
      backup.data.messages = messages || [];
      backup.metadata.totalMessages = messages?.length || 0;

      // Fetch notifications
      setExportProgress(35);
      const { data: notifications } = await supabase
        .from("notifications")
        .select("*")
        .eq("recipient_user_id", user.id);
      backup.data.notifications = notifications || [];

      // Fetch user roles
      setExportProgress(45);
      const { data: userRoles } = await supabase
        .from("user_roles")
        .select("*")
        .eq("user_id", user.id);
      backup.data.userRoles = userRoles || [];

      // Get unit IDs from user roles for fetching unit-specific data
      const unitIds = userRoles?.map(ur => ur.unit_id) || [];

      if (unitIds.length > 0) {
        // Fetch activities reports
        setExportProgress(55);
        const { data: activities } = await supabase
          .from("activities_report")
          .select("*")
          .in("unit_id", unitIds);
        backup.data.activitiesReports = activities || [];

        // Fetch public stats
        setExportProgress(60);
        const { data: publicStats } = await supabase
          .from("public_stats")
          .select("*")
          .in("unit_id", unitIds);
        backup.data.publicStats = publicStats || [];

        // Fetch internal mashwara
        setExportProgress(70);
        const { data: mashwara } = await supabase
          .from("internal_mashwara")
          .select("*")
          .in("unit_id", unitIds);
        backup.data.internalMashwara = mashwara || [];

        // Fetch mashwara minutes
        setExportProgress(75);
        const { data: minutes } = await supabase
          .from("mashwara_minutes")
          .select("*")
          .in("unit_id", unitIds);
        backup.data.mashwaraMinutes = minutes || [];

        // Fetch baytul mal
        setExportProgress(80);
        const { data: baytulMal } = await supabase
          .from("baytul_mal")
          .select("*")
          .in("unit_id", unitIds);
        backup.data.baytulMal = baytulMal || [];

        // Fetch sensitive notes
        setExportProgress(85);
        const { data: notes } = await supabase
          .from("sensitive_notes")
          .select("*")
          .in("unit_id", unitIds);
        backup.data.sensitiveNotes = notes || [];

        backup.metadata.totalReports = 
          (activities?.length || 0) + 
          (publicStats?.length || 0) + 
          (mashwara?.length || 0);
      }

      // Fetch admin directives
      setExportProgress(90);
      const { data: directives } = await supabase
        .from("admin_directives")
        .select("*")
        .or(`target_user_id.eq.${user.id},sender_user_id.eq.${user.id}`);
      backup.data.adminDirectives = directives || [];

      setExportProgress(100);

      // Download the backup file
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `tabligh-manager-backup-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast.success(`ব্যাকআপ সফল! ${backup.metadata.totalMessages} মেসেজ, ${backup.metadata.totalContacts} কন্টাক্ট, ${backup.metadata.totalReports} রিপোর্ট`);
    } catch (error) {
      console.error("Backup error:", error);
      toast.error("ব্যাকআপ ব্যর্থ হয়েছে");
    }

    setIsExporting(false);
    setExportProgress(0);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const backup = JSON.parse(event.target?.result as string) as BackupData;
        
        if (!backup.version || !backup.data) {
          toast.error("অবৈধ ব্যাকআপ ফাইল");
          return;
        }

        setPendingBackup(backup);
        setBackupStats(backup.metadata);
        setShowRestoreDialog(true);
      } catch (error) {
        toast.error("ফাইল পড়তে ব্যর্থ");
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const restoreData = async () => {
    if (!user?.id || !pendingBackup) return;

    setShowRestoreDialog(false);
    setIsImporting(true);
    setImportProgress(0);

    try {
      const backup = pendingBackup;

      // Restore contacts
      setImportProgress(20);
      if (backup.data.contacts.length > 0) {
        for (const contact of backup.data.contacts) {
          const { id, created_at, ...contactData } = contact;
          await supabase.from("contacts").upsert({
            ...contactData,
            owner_user_id: user.id,
          }, { onConflict: 'id' });
        }
      }

      // Restore messages (only sent messages can be restored)
      setImportProgress(40);
      const sentMessages = backup.data.messages.filter(m => m.sender_id === backup.userId);
      if (sentMessages.length > 0) {
        for (const msg of sentMessages) {
          const { id, created_at, updated_at, ...msgData } = msg;
          // Update sender_id to current user
          await supabase.from("messages").upsert({
            ...msgData,
            sender_id: user.id,
          }, { onConflict: 'id' });
        }
      }

      // Restore profile data
      setImportProgress(60);
      if (backup.data.profile) {
        const { id, user_id, created_at, updated_at, ...profileData } = backup.data.profile;
        await supabase
          .from("profiles")
          .update(profileData)
          .eq("user_id", user.id);
      }

      // Mark notifications as synced
      setImportProgress(80);

      setImportProgress(100);
      toast.success("ডেটা রিস্টোর সফল হয়েছে!");
    } catch (error) {
      console.error("Restore error:", error);
      toast.error("রিস্টোর ব্যর্থ হয়েছে");
    }

    setIsImporting(false);
    setImportProgress(0);
    setPendingBackup(null);
  };

  const exportChatOnly = async () => {
    if (!user?.id) {
      toast.error("লগইন করুন");
      return;
    }

    setIsExporting(true);
    
    try {
      const { data: messages } = await supabase
        .from("messages")
        .select("*")
        .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
        .order("created_at", { ascending: true });

      const { data: contacts } = await supabase
        .from("contacts")
        .select("*")
        .eq("owner_user_id", user.id);

      const chatBackup = {
        version: "1.0",
        type: "chat-only",
        exportDate: new Date().toISOString(),
        userId: user.id,
        contacts: contacts || [],
        messages: messages || [],
        starredMessages: messages?.filter(m => m.is_starred) || [],
        pinnedMessages: messages?.filter(m => m.is_pinned) || [],
      };

      const blob = new Blob([JSON.stringify(chatBackup, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `chat-backup-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast.success(`চ্যাট ব্যাকআপ সফল! ${messages?.length || 0} মেসেজ`);
    } catch (error) {
      toast.error("চ্যাট ব্যাকআপ ব্যর্থ");
    }

    setIsExporting(false);
  };

  return (
    <>
      <Card className="card-white">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="w-5 h-5 text-amber-600" />
            ডেটা ব্যাকআপ ও রিস্টোর
          </CardTitle>
          <CardDescription>
            আপনার সমস্ত ডেটা নিরাপদে সংরক্ষণ করুন এবং প্রয়োজনে পুনরুদ্ধার করুন
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Full Backup */}
          <div className="p-4 rounded-lg bg-gradient-to-r from-amber-50 to-amber-100 dark:from-amber-900/20 dark:to-amber-800/20 border border-amber-200 dark:border-amber-800">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-amber-500/10 flex items-center justify-center flex-shrink-0">
                <Shield className="w-5 h-5 text-amber-600" />
              </div>
              <div className="flex-1">
                <h4 className="font-medium mb-1">সম্পূর্ণ ডেটা ব্যাকআপ</h4>
                <p className="text-sm text-muted-foreground mb-3">
                  প্রোফাইল, কন্টাক্ট, মেসেজ, রিপোর্ট, মাশওয়ারা, বায়তুল মাল - সবকিছু
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button 
                    variant="golden" 
                    size="sm"
                    onClick={exportAllData}
                    disabled={isExporting || isImporting}
                  >
                    {isExporting ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <Download className="w-4 h-4 mr-2" />
                    )}
                    এক্সপোর্ট করুন
                  </Button>
                  <label>
                    <input
                      type="file"
                      accept=".json"
                      onChange={handleFileSelect}
                      className="hidden"
                      disabled={isExporting || isImporting}
                    />
                    <Button 
                      variant="outline" 
                      size="sm" 
                      asChild
                      disabled={isExporting || isImporting}
                    >
                      <span>
                        <Upload className="w-4 h-4 mr-2" />
                        ইমপোর্ট করুন
                      </span>
                    </Button>
                  </label>
                </div>
              </div>
            </div>
            {isExporting && (
              <div className="mt-3">
                <Progress value={exportProgress} className="h-2" />
                <p className="text-xs text-muted-foreground mt-1">
                  এক্সপোর্ট হচ্ছে... {exportProgress}%
                </p>
              </div>
            )}
          </div>

          {/* Chat Only Backup */}
          <div className="p-4 rounded-lg bg-secondary/30 border">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-sky-500/10 flex items-center justify-center flex-shrink-0">
                <MessageSquare className="w-5 h-5 text-sky-600" />
              </div>
              <div className="flex-1">
                <h4 className="font-medium mb-1">শুধু চ্যাট ব্যাকআপ</h4>
                <p className="text-sm text-muted-foreground mb-3">
                  সমস্ত মেসেজ, স্টার করা ও পিন করা মেসেজসহ
                </p>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={exportChatOnly}
                  disabled={isExporting || isImporting}
                >
                  <Download className="w-4 h-4 mr-2" />
                  চ্যাট এক্সপোর্ট
                </Button>
              </div>
            </div>
          </div>

          {/* Import Progress */}
          {isImporting && (
            <div className="p-4 rounded-lg bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800">
              <div className="flex items-center gap-2 mb-2">
                <Loader2 className="w-4 h-4 animate-spin text-green-600" />
                <span className="text-sm font-medium">ডেটা রিস্টোর হচ্ছে...</span>
              </div>
              <Progress value={importProgress} className="h-2" />
              <p className="text-xs text-muted-foreground mt-1">{importProgress}%</p>
            </div>
          )}

          {/* What's included */}
          <div className="pt-4 border-t">
            <h4 className="text-sm font-medium mb-3">ব্যাকআপে যা অন্তর্ভুক্ত:</h4>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="flex items-center gap-2">
                <CheckCircle className="w-3 h-3 text-green-500" />
                <span>প্রোফাইল তথ্য</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-3 h-3 text-green-500" />
                <span>কন্টাক্ট লিস্ট</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-3 h-3 text-green-500" />
                <span>সমস্ত মেসেজ</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-3 h-3 text-green-500" />
                <span>নোটিফিকেশন</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-3 h-3 text-green-500" />
                <span>একটিভিটি রিপোর্ট</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-3 h-3 text-green-500" />
                <span>পাবলিক স্ট্যাটস</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-3 h-3 text-green-500" />
                <span>মাশওয়ারা মিনিটস</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-3 h-3 text-green-500" />
                <span>বায়তুল মাল</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-3 h-3 text-green-500" />
                <span>সেনসিটিভ নোটস</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-3 h-3 text-green-500" />
                <span>এডমিন ডিরেক্টিভ</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Restore Confirmation Dialog */}
      <Dialog open={showRestoreDialog} onOpenChange={setShowRestoreDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-amber-500" />
              ডেটা রিস্টোর নিশ্চিত করুন
            </DialogTitle>
            <DialogDescription>
              ব্যাকআপ ফাইল থেকে ডেটা পুনরুদ্ধার করা হবে
            </DialogDescription>
          </DialogHeader>
          
          {backupStats && (
            <div className="py-4 space-y-3">
              <div className="p-3 rounded-lg bg-secondary/50">
                <p className="text-sm">
                  <strong>ব্যাকআপ তারিখ:</strong>{" "}
                  {pendingBackup?.exportDate ? new Date(pendingBackup.exportDate).toLocaleDateString('bn-BD') : ''}
                </p>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-900/20 text-center">
                  <p className="text-2xl font-bold text-amber-600">{backupStats.totalMessages}</p>
                  <p className="text-xs text-muted-foreground">মেসেজ</p>
                </div>
                <div className="p-3 rounded-lg bg-sky-50 dark:bg-sky-900/20 text-center">
                  <p className="text-2xl font-bold text-sky-600">{backupStats.totalContacts}</p>
                  <p className="text-xs text-muted-foreground">কন্টাক্ট</p>
                </div>
                <div className="p-3 rounded-lg bg-green-50 dark:bg-green-900/20 text-center">
                  <p className="text-2xl font-bold text-green-600">{backupStats.totalReports}</p>
                  <p className="text-xs text-muted-foreground">রিপোর্ট</p>
                </div>
              </div>
              <p className="text-sm text-amber-600 flex items-center gap-2">
                <AlertCircle className="w-4 h-4" />
                বিদ্যমান ডেটা আপডেট হতে পারে
              </p>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowRestoreDialog(false)}>
              বাতিল
            </Button>
            <Button variant="golden" onClick={restoreData}>
              <Upload className="w-4 h-4 mr-2" />
              রিস্টোর করুন
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
