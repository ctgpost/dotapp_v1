import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { Button } from "@/components/ui/button";

type AppRole = Database["public"]["Enums"]["app_role"];
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "@/hooks/use-toast";
import { 
  Search, Users, Edit, Trash2, Loader2, UserCog, Building,
  Shield, Crown, RefreshCw
} from "lucide-react";

interface UnitAdmin {
  user_id: string;
  role_id: string;
  role: string;
  unit_id: string;
  unit: {
    id: string;
    name: string;
    level: string;
  };
  profile: {
    full_name: string | null;
    phone: string | null;
  } | null;
}

interface Unit {
  id: string;
  name: string;
  level: string;
}

export function AdminManagement() {
  const [admins, setAdmins] = useState<UnitAdmin[]>([]);
  const [filteredAdmins, setFilteredAdmins] = useState<UnitAdmin[]>([]);
  const [units, setUnits] = useState<Unit[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterRole, setFilterRole] = useState<string>("all");
  const [filterLevel, setFilterLevel] = useState<string>("all");

  // Edit Dialog
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState<UnitAdmin | null>(null);
  const [newRole, setNewRole] = useState<string>("");
  const [newUnitId, setNewUnitId] = useState<string>("");
  const [isSaving, setIsSaving] = useState(false);

  // Delete Dialog
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingAdmin, setDeletingAdmin] = useState<UnitAdmin | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Note about Amir promotion rules
  useEffect(() => {
    fetchAdmins();
    fetchUnits();
  }, []);

  useEffect(() => {
    let filtered = admins;
    
    // Search filter
    if (searchTerm) {
      const search = searchTerm.toLowerCase();
      filtered = filtered.filter(admin => {
        const name = admin.profile?.full_name?.toLowerCase() || "";
        const unitName = admin.unit.name.toLowerCase();
        const phone = admin.profile?.phone?.toLowerCase() || "";
        return name.includes(search) || unitName.includes(search) || phone.includes(search);
      });
    }
    
    // Role filter
    if (filterRole !== "all") {
      filtered = filtered.filter(admin => admin.role === filterRole);
    }
    
    // Level filter
    if (filterLevel !== "all") {
      filtered = filtered.filter(admin => admin.unit.level === filterLevel);
    }
    
    setFilteredAdmins(filtered);
  }, [searchTerm, filterRole, filterLevel, admins]);

  const fetchAdmins = async () => {
    setIsLoading(true);
    const { data: rolesData, error } = await supabase
      .from("user_roles")
      .select(`
        id,
        user_id,
        role,
        unit_id,
        unit:units!user_roles_unit_id_fkey(id, name, level)
      `)
      .in("role", ["amir", "shura"])
      .order("role", { ascending: true });

    if (error) {
      console.error("Error fetching admins:", error);
      toast({
        title: "Error",
        description: "Failed to load admins",
        variant: "destructive",
      });
      setIsLoading(false);
      return;
    }

    if (rolesData) {
      const userIds = [...new Set(rolesData.map(r => r.user_id))];
      
      const { data: profilesData } = await supabase
        .from("profiles")
        .select("user_id, full_name, phone")
        .in("user_id", userIds);

      const combined = rolesData
        .filter((admin: any) => admin.unit?.level !== "global")
        .map((admin: any) => ({
          user_id: admin.user_id,
          role_id: admin.id,
          role: admin.role,
          unit_id: admin.unit_id,
          unit: admin.unit,
          profile: profilesData?.find(p => p.user_id === admin.user_id) || null
        }));

      setAdmins(combined as UnitAdmin[]);
      setFilteredAdmins(combined as UnitAdmin[]);
    }
    setIsLoading(false);
  };

  const fetchUnits = async () => {
    const { data } = await supabase
      .from("units")
      .select("id, name, level")
      .neq("level", "global")
      .order("level", { ascending: true });

    if (data) {
      setUnits(data);
    }
  };

  const handleEdit = (admin: UnitAdmin) => {
    setEditingAdmin(admin);
    setNewRole(admin.role);
    setNewUnitId(admin.unit_id);
    setEditDialogOpen(true);
  };

  const handleSaveEdit = async () => {
    if (!editingAdmin) return;
    
    setIsSaving(true);
    try {
      // If promoting someone to Amir, check if unit already has one
      if (newRole === "amir" && editingAdmin.role !== "amir") {
        // First, demote the existing Amir (if any) to Shura
        const { data: existingAmir } = await supabase
          .from("user_roles")
          .select("id")
          .eq("unit_id", newUnitId)
          .eq("role", "amir")
          .maybeSingle();
          
        if (existingAmir) {
          // Demote existing Amir to Shura
          await supabase
            .from("user_roles")
            .update({ role: "shura" })
            .eq("id", existingAmir.id);
            
          toast({
            title: "পূর্ববর্তী আমির পদান্নত",
            description: "পূর্ববর্তী আমির শুরায় পদান্নত করা হয়েছে",
          });
        }
      }

      // Update the role
      const { error } = await supabase
        .from("user_roles")
        .update({
          role: newRole as AppRole,
          unit_id: newUnitId,
        })
        .eq("id", editingAdmin.role_id);

      if (error) throw error;

      toast({
        title: "সফল",
        description: "এডমিনের তথ্য আপডেট হয়েছে",
      });

      setEditDialogOpen(false);
      setEditingAdmin(null);
      fetchAdmins();
    } catch (error) {
      console.error("Error updating admin:", error);
      toast({
        title: "Error",
        description: "Failed to update admin",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = (admin: UnitAdmin) => {
    setDeletingAdmin(admin);
    setDeleteDialogOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!deletingAdmin) return;
    
    setIsDeleting(true);
    try {
      const { error } = await supabase
        .from("user_roles")
        .delete()
        .eq("id", deletingAdmin.role_id);

      if (error) throw error;

      toast({
        title: "সফল",
        description: "এডমিনের রোল মুছে ফেলা হয়েছে",
      });

      setDeleteDialogOpen(false);
      setDeletingAdmin(null);
      fetchAdmins();
    } catch (error) {
      console.error("Error deleting admin:", error);
      toast({
        title: "Error",
        description: "Failed to delete admin role",
        variant: "destructive",
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const getRoleIcon = (role: string) => {
    return role === "amir" ? Crown : Shield;
  };

  const getRoleColor = (role: string) => {
    return role === "amir" 
      ? "bg-green-100 text-green-700" 
      : "bg-amber-100 text-amber-700";
  };

  const getLevelLabel = (level: string) => {
    const labels: Record<string, string> = {
      global: "🌍 Global",
      country: "🏳️ Country",
      division: "📍 Division",
      district: "🏢 District",
      upazila: "🏘️ Upazila",
      union: "🏡 Union",
      village: "🏠 Village",
      unit: "🕌 Unit"
    };
    return labels[level] || level;
  };

  const uniqueLevels = [...new Set(admins.map(a => a.unit.level))];

  return (
    <div className="space-y-4">
      <Card className="card-white">
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <CardTitle className="flex items-center gap-2">
              <UserCog className="w-5 h-5 text-amber-500" />
              এডমিন ম্যানেজমেন্ট
            </CardTitle>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={fetchAdmins}
              className="gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              রিফ্রেশ
            </Button>
          </div>
          
          {/* Filters */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="নাম, ইউনিট বা ফোন দিয়ে খুঁজুন..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={filterRole} onValueChange={setFilterRole}>
              <SelectTrigger>
                <SelectValue placeholder="রোল ফিল্টার" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">সব রোল</SelectItem>
                <SelectItem value="amir">আমীর</SelectItem>
                <SelectItem value="shura">শুরা</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filterLevel} onValueChange={setFilterLevel}>
              <SelectTrigger>
                <SelectValue placeholder="লেভেল ফিল্টার" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">সব লেভেল</SelectItem>
                {uniqueLevels.map(level => (
                  <SelectItem key={level} value={level}>
                    {getLevelLabel(level)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-amber-500" />
            </div>
          ) : filteredAdmins.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">কোনো এডমিন পাওয়া যায়নি।</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>নাম</TableHead>
                    <TableHead>রোল</TableHead>
                    <TableHead>ইউনিট</TableHead>
                    <TableHead>লেভেল</TableHead>
                    <TableHead>ফোন</TableHead>
                    <TableHead className="text-right">অ্যাকশন</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAdmins.map((admin) => {
                    const RoleIcon = getRoleIcon(admin.role);
                    return (
                      <TableRow key={admin.role_id}>
                        <TableCell className="font-medium">
                          {admin.profile?.full_name || "অজানা"}
                        </TableCell>
                        <TableCell>
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium ${getRoleColor(admin.role)}`}>
                            <RoleIcon className="w-3 h-3" />
                            {admin.role === "amir" ? "আমীর" : "শুরা"}
                          </span>
                        </TableCell>
                        <TableCell>{admin.unit.name}</TableCell>
                        <TableCell>
                          <span className="text-xs text-muted-foreground">
                            {getLevelLabel(admin.unit.level)}
                          </span>
                        </TableCell>
                        <TableCell>{admin.profile?.phone || "-"}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              variant="outline"
                              size="icon"
                              onClick={() => handleEdit(admin)}
                              title="এডিট করুন"
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="icon"
                              onClick={() => handleDelete(admin)}
                              title="ডিলিট করুন"
                              className="text-destructive hover:text-destructive"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
          
          {/* Summary */}
          <div className="mt-4 pt-4 border-t">
            <div className="flex items-center gap-6 text-sm text-muted-foreground">
              <span className="flex items-center gap-2">
                <Crown className="w-4 h-4 text-green-600" />
                মোট আমীর: {admins.filter(a => a.role === "amir").length}
              </span>
              <span className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-amber-600" />
                মোট শুরা: {admins.filter(a => a.role === "shura").length}
              </span>
              <span className="flex items-center gap-2">
                <Building className="w-4 h-4" />
                মোট ইউনিট: {new Set(admins.map(a => a.unit_id)).size}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Edit Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>এডমিন এডিট করুন</DialogTitle>
            <DialogDescription>
              {editingAdmin?.profile?.full_name || "অজানা"} এর রোল ও ইউনিট পরিবর্তন করুন
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">রোল</label>
              <Select value={newRole} onValueChange={setNewRole}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="amir">
                    <span className="flex items-center gap-2">
                      <Crown className="w-4 h-4 text-green-600" />
                      আমীর
                    </span>
                  </SelectItem>
                  <SelectItem value="shura">
                    <span className="flex items-center gap-2">
                      <Shield className="w-4 h-4 text-amber-600" />
                      শুরা
                    </span>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium">ইউনিট</label>
              <Select value={newUnitId} onValueChange={setNewUnitId}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {units.map((unit) => (
                    <SelectItem key={unit.id} value={unit.id}>
                      {getLevelLabel(unit.level)} - {unit.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialogOpen(false)}>
              বাতিল
            </Button>
            <Button variant="golden" onClick={handleSaveEdit} disabled={isSaving}>
              {isSaving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                "সংরক্ষণ করুন"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>রোল ডিলিট নিশ্চিত করুন</DialogTitle>
            <DialogDescription>
              আপনি কি নিশ্চিত যে <strong>{deletingAdmin?.profile?.full_name || "অজানা"}</strong> এর 
              <strong> {deletingAdmin?.role === "amir" ? "আমীর" : "শুরা"}</strong> রোল মুছে ফেলতে চান?
              এই অ্যাকশন পূর্বাবস্থায় ফেরানো যাবে না।
            </DialogDescription>
          </DialogHeader>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              বাতিল
            </Button>
            <Button 
              variant="destructive" 
              onClick={handleConfirmDelete} 
              disabled={isDeleting}
            >
              {isDeleting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                "ডিলিট করুন"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
