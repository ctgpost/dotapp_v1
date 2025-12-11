import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { toast } from "sonner";
import { 
  Download, Upload, Loader2, Database, MessageSquare, 
  Shield, CheckCircle, Lock, Crown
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
  isSuperAdminBackup?: boolean;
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
    // Super Admin only
    allProfiles?: any[];
    allUnits?: any[];
    allUserRoles?: any[];
  };
  metadata: {
    totalMessages: number;
    totalContacts: number;
    totalReports: number;
    totalUsers?: number;
    totalUnits?: number;
  };
}

export function DataBackupRestore() {
  const { user, roles } = useAuth();
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [importProgress, setImportProgress] = useState(0);
  const [showRestoreDialog, setShowRestoreDialog] = useState(false);
  const [pendingBackup, setPendingBackup] = useState<BackupData | null>(null);
  const [backupStats, setBackupStats] = useState<BackupData['metadata'] | null>(null);

  // Check if user is Super Admin (Global Amir)
  const isSuperAdmin = roles.some(r => {
    return r.role === 'amir';
  });

  // Check if user is Admin (Amir/Shura)
  const isAdmin = roles.some(r => r.role === 'amir' || r.role === 'shura');

  // Mamur cannot use backup/restore
  const isMamur = !isAdmin;

  const checkIfGlobalAdmin = async () => {
    if (!user) return false;
    const { data } = await supabase
      .from('user_roles')
      .select('role, unit:units!user_roles_unit_id_fkey(level)')
      .eq('user_id', user.id)
      .eq('role', 'amir');
    
    return data?.some((r: any) => r.unit?.level === 'global') || false;
  };

  const exportAllData = async () => {
    if (!user?.id) {
      toast.error("লগইন করুন");
      return;
    }

    const isGlobalAdmin = await checkIfGlobalAdmin();

    setIsExporting(true);
    setExportProgress(0);

    try {
      const backup: BackupData = {
        version: "1.0",
        exportDate: new Date().toISOString(),
        userId: user.id,
        isSuperAdminBackup: isGlobalAdmin,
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

      if (isGlobalAdmin) {
        // Super Admin: Export ALL data
        setExportProgress(5);
        const { data: allProfiles } = await supabase.from("profiles").select("*");
        backup.data.allProfiles = allProfiles || [];

        setExportProgress(10);
        const { data: allUnits } = await supabase.from("units").select("*");
        backup.data.allUnits = allUnits || [];

        setExportProgress(15);
        const { data: allUserRoles } = await supabase.from("user_roles").select("*");
        backup.data.allUserRoles = allUserRoles || [];

        setExportProgress(20);
        const { data: allContacts } = await supabase.from("contacts").select("*");
        backup.data.contacts = allContacts || [];

        setExportProgress(30);
        const { data: allMessages } = await supabase.from("messages").select("*");
        backup.data.messages = allMessages || [];
        backup.metadata.totalMessages = allMessages?.length || 0;

        setExportProgress(40);
        const { data: allNotifications } = await supabase.from("notifications").select("*");
        backup.data.notifications = allNotifications || [];

        setExportProgress(50);
        const { data: allActivities } = await supabase.from("activities_report").select("*");
        backup.data.activitiesReports = allActivities || [];

        setExportProgress(60);
        const { data: allPublicStats } = await supabase.from("public_stats").select("*");
        backup.data.publicStats = allPublicStats || [];

        setExportProgress(70);
        const { data: allMashwara } = await supabase.from("internal_mashwara").select("*");
        backup.data.internalMashwara = allMashwara || [];

        setExportProgress(75);
        const { data: allMinutes } = await supabase.from("mashwara_minutes").select("*");
        backup.data.mashwaraMinutes = allMinutes || [];

        setExportProgress(80);
        const { data: allBaytulMal } = await supabase.from("baytul_mal").select("*");
        backup.data.baytulMal = allBaytulMal || [];

        setExportProgress(85);
        const { data: allNotes } = await supabase.from("sensitive_notes").select("*");
        backup.data.sensitiveNotes = allNotes || [];

        setExportProgress(90);
        const { data: allDirectives } = await supabase.from("admin_directives").select("*");
        backup.data.adminDirectives = allDirectives || [];

        backup.metadata.totalContacts = allContacts?.length || 0;
        backup.metadata.totalUsers = allProfiles?.length || 0;
        backup.metadata.totalUnits = allUnits?.length || 0;
        backup.metadata.totalReports = (allActivities?.length || 0) + (allPublicStats?.length || 0) + (allMashwara?.length || 0);

      } else {
        // Regular Admin: Export only own data
        setExportProgress(5);
        const { data: profile } = await supabase
          .from("profiles")
          .select("*")
          .eq("user_id", user.id)
          .maybeSingle();
        backup.data.profile = profile;

        setExportProgress(15);
        const { data: contacts } = await supabase
          .from("contacts")
          .select("*")
          .eq("owner_user_id", user.id);
        backup.data.contacts = contacts || [];
        backup.metadata.totalContacts = contacts?.length || 0;

        setExportProgress(25);
        const { data: messages } = await supabase
          .from("messages")
          .select("*")
          .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`);
        backup.data.messages = messages || [];
        backup.metadata.totalMessages = messages?.length || 0;

        setExportProgress(35);
        const { data: notifications } = await supabase
          .from("notifications")
          .select("*")
          .eq("recipient_user_id", user.id);
        backup.data.notifications = notifications || [];

        setExportProgress(45);
        const { data: userRoles } = await supabase
          .from("user_roles")
          .select("*")
          .eq("user_id", user.id);
        backup.data.userRoles = userRoles || [];

        const unitIds = userRoles?.map(ur => ur.unit_id) || [];

        if (unitIds.length > 0) {
          setExportProgress(55);
          const { data: activities } = await supabase
            .from("activities_report")
            .select("*")
            .in("unit_id", unitIds);
          backup.data.activitiesReports = activities || [];

          setExportProgress(60);
          const { data: publicStats } = await supabase
            .from("public_stats")
            .select("*")
            .in("unit_id", unitIds);
          backup.data.publicStats = publicStats || [];

          setExportProgress(70);
          const { data: mashwara } = await supabase
            .from("internal_mashwara")
            .select("*")
            .in("unit_id", unitIds);
          backup.data.internalMashwara = mashwara || [];

          setExportProgress(75);
          const { data: minutes } = await supabase
            .from("mashwara_minutes")
            .select("*")
            .in("unit_id", unitIds);
          backup.data.mashwaraMinutes = minutes || [];

          setExportProgress(80);
          const { data: baytulMal } = await supabase
            .from("baytul_mal")
            .select("*")
            .in("unit_id", unitIds);
          backup.data.baytulMal = baytulMal || [];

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

        setExportProgress(90);
        const { data: directives } = await supabase
          .from("admin_directives")
          .select("*")
          .or(`target_user_id.eq.${user.id},sender_user_id.eq.${user.id}`);
        backup.data.adminDirectives = directives || [];
      }

      setExportProgress(100);

      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const prefix = isGlobalAdmin ? "full-system-backup" : "tabligh-manager-backup";
      a.download = `${prefix}-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      const msg = isGlobalAdmin 
        ? `সম্পূর্ণ সিস্টেম ব্যাকআপ সফল! ${backup.metadata.totalUsers || 0} ইউজার, ${backup.metadata.totalUnits || 0} ইউনিট`
        : `ব্যাকআপ সফল! ${backup.metadata.totalMessages} মেসেজ, ${backup.metadata.totalContacts} কন্টাক্ট`;
      toast.success(msg);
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

    const isGlobalAdmin = await checkIfGlobalAdmin();

    // Only Super Admin can restore Super Admin backups
    if (pendingBackup.isSuperAdminBackup && !isGlobalAdmin) {
      toast.error("শুধুমাত্র সুপার অ্যাডমিন সম্পূর্ণ সিস্টেম ব্যাকআপ রিস্টোর করতে পারবেন");
      setShowRestoreDialog(false);
      setPendingBackup(null);
      return;
    }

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
            owner_user_id: isGlobalAdmin && backup.isSuperAdminBackup ? contactData.owner_user_id : user.id,
          }, { onConflict: 'id' });
        }
      }

      // Restore messages (only sent messages can be restored for regular users)
      setImportProgress(40);
      if (isGlobalAdmin && backup.isSuperAdminBackup) {
        // Super Admin restores all messages
        for (const msg of backup.data.messages) {
          const { id, created_at, updated_at, ...msgData } = msg;
          await supabase.from("messages").upsert({
            id,
            ...msgData,
          }, { onConflict: 'id' });
        }
      } else {
        const sentMessages = backup.data.messages.filter(m => m.sender_id === backup.userId);
        for (const msg of sentMessages) {
          const { id, created_at, updated_at, ...msgData } = msg;
          await supabase.from("messages").upsert({
            ...msgData,
            sender_id: user.id,
          }, { onConflict: 'id' });
        }
      }

      // Restore profile data
      setImportProgress(60);
      if (isGlobalAdmin && backup.isSuperAdminBackup && backup.data.allProfiles) {
        for (const prof of backup.data.allProfiles) {
          const { id, created_at, updated_at, ...profData } = prof;
          await supabase.from("profiles").upsert({
            id,
            ...profData,
          }, { onConflict: 'id' });
        }
      } else if (backup.data.profile) {
        const { id, user_id, created_at, updated_at, ...profileData } = backup.data.profile;
        await supabase
          .from("profiles")
          .update(profileData)
          .eq("user_id", user.id);
      }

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

  // Mamur cannot use this feature
  if (isMamur) {
    return (
      <Card className="card-white">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lock className="w-5 h-5 text-muted-foreground" />
            ডেটা ব্যাকআপ ও রিস্টোর
          </CardTitle>
          <CardDescription>
            এই ফিচার শুধুমাত্র অ্যাডমিন (আমির/শুরা) ব্যবহার করতে পারবেন
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8 text-muted-foreground">
            <div className="text-center">
              <Lock className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p>আপনার রোলে এই ফিচার ব্যবহার করার অনুমতি নেই</p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card className="card-white">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="w-5 h-5 text-amber-600" />
            ডেটা ব্যাকআপ ও রিস্টোর
            {isSuperAdmin && (
              <span className="ml-2 px-2 py-0.5 bg-amber-500/10 text-amber-600 text-xs rounded-full flex items-center gap-1">
                <Crown className="w-3 h-3" />
                সুপার অ্যাডমিন
              </span>
            )}
          </CardTitle>
          <CardDescription>
            {isSuperAdmin 
              ? "সম্পূর্ণ সিস্টেমের সকল ডেটা ব্যাকআপ ও রিস্টোর করুন"
              : "আপনার অ্যাকাউন্টের সমস্ত ডেটা নিরাপদে সংরক্ষণ করুন"
            }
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
                <h4 className="font-medium mb-1">
                  {isSuperAdmin ? "সম্পূর্ণ সিস্টেম ব্যাকআপ" : "আমার ডেটা ব্যাকআপ"}
                </h4>
                <p className="text-sm text-muted-foreground mb-3">
                  {isSuperAdmin 
                    ? "সকল ইউজার, ইউনিট, মেসেজ, রিপোর্ট - সম্পূর্ণ সিস্টেম"
                    : "প্রোফাইল, কন্টাক্ট, মেসেজ, রিপোর্ট - আপনার সবকিছু"
                  }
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
                <span>মাশওয়ারা রেকর্ড</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-3 h-3 text-green-500" />
                <span>বায়তুল মাল</span>
              </div>
              {isSuperAdmin && (
                <>
                  <div className="flex items-center gap-2 col-span-2 mt-2 pt-2 border-t">
                    <Crown className="w-3 h-3 text-amber-500" />
                    <span className="font-medium text-amber-600">সুপার অ্যাডমিন অতিরিক্ত:</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-3 h-3 text-amber-500" />
                    <span>সকল ইউজার প্রোফাইল</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-3 h-3 text-amber-500" />
                    <span>সকল ইউনিট</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-3 h-3 text-amber-500" />
                    <span>সকল রোল অ্যাসাইনমেন্ট</span>
                  </div>
                </>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Restore Confirmation Dialog */}
      <Dialog open={showRestoreDialog} onOpenChange={setShowRestoreDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>ডেটা রিস্টোর নিশ্চিত করুন</DialogTitle>
            <DialogDescription>
              {pendingBackup?.isSuperAdminBackup 
                ? "এটি একটি সম্পূর্ণ সিস্টেম ব্যাকআপ। রিস্টোর করলে সিস্টেমের ডেটা আপডেট হবে।"
                : "রিস্টোর করলে আপনার বর্তমান ডেটা আপডেট হবে।"
              }
            </DialogDescription>
          </DialogHeader>
          
          {backupStats && (
            <div className="py-4 space-y-2 text-sm">
              <p>📅 ব্যাকআপ তারিখ: {new Date(pendingBackup?.exportDate || "").toLocaleDateString('bn-BD')}</p>
              <p>💬 মেসেজ: {backupStats.totalMessages}</p>
              <p>👥 কন্টাক্ট: {backupStats.totalContacts}</p>
              <p>📊 রিপোর্ট: {backupStats.totalReports}</p>
              {backupStats.totalUsers && <p>👤 ইউজার: {backupStats.totalUsers}</p>}
              {backupStats.totalUnits && <p>🏢 ইউনিট: {backupStats.totalUnits}</p>}
              {pendingBackup?.isSuperAdminBackup && (
                <p className="text-amber-600 font-medium mt-2">⚠️ সুপার অ্যাডমিন ব্যাকআপ</p>
              )}
            </div>
          )}
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowRestoreDialog(false)}>
              বাতিল
            </Button>
            <Button variant="golden" onClick={restoreData}>
              রিস্টোর করুন
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}