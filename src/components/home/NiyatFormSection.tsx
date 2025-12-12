import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useOfflineData } from "@/hooks/use-offline-data";
import { toast } from "sonner";
import { Heart, Calendar, Loader2, WifiOff } from "lucide-react";

interface NiyatFormData {
  full_name: string;
  phone: string;
  unit_name: string;
  amir_name: string;
  jamaat_type: string;
  deposit_amount: string;
  intended_date: string;
  notes: string;
}

export function NiyatFormSection() {
  const { user, profile, roles } = useAuth();
  const { saveNiyat, isOnline } = useOfflineData();
  const [loading, setLoading] = useState(false);
  const [unitInfo, setUnitInfo] = useState<{ name: string; amirName: string }>({ name: "", amirName: "" });
  const [formData, setFormData] = useState<NiyatFormData>({
    full_name: "",
    phone: "",
    unit_name: "",
    amir_name: "",
    jamaat_type: "",
    deposit_amount: "",
    intended_date: "",
    notes: ""
  });

  useEffect(() => {
    if (profile) {
      setFormData(prev => ({
        ...prev,
        full_name: profile.full_name || "",
        phone: profile.phone || ""
      }));
    }
    if (roles.length > 0 && roles[0].unit_id) {
      fetchUnitInfo(roles[0].unit_id);
    }
  }, [profile, roles]);

  const fetchUnitInfo = async (unitId: string) => {
    try {
      const { data: unit } = await supabase
        .from("units")
        .select("name")
        .eq("id", unitId)
        .single();

      const { data: amirRole } = await supabase
        .from("user_roles")
        .select("user_id")
        .eq("unit_id", unitId)
        .eq("role", "amir")
        .single();

      let amirName = "";
      if (amirRole?.user_id) {
        const { data: amirProfile } = await supabase
          .from("profiles")
          .select("full_name")
          .eq("user_id", amirRole.user_id)
          .single();
        amirName = amirProfile?.full_name || "";
      }

      setUnitInfo({
        name: unit?.name || "",
        amirName
      });

      setFormData(prev => ({
        ...prev,
        unit_name: unit?.name || "",
        amir_name: amirName
      }));
    } catch (error) {
      console.error("Error fetching unit info:", error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !roles[0]?.unit_id) {
      toast.error("লগইন করুন এবং ইউনিট নির্বাচন করুন");
      return;
    }

    if (!formData.jamaat_type) {
      toast.error("জামাতের ধরন নির্বাচন করুন");
      return;
    }

    setLoading(true);
    try {
      const niyatData = {
        user_id: user.id,
        unit_id: roles[0].unit_id,
        full_name: formData.full_name,
        phone: formData.phone,
        amir_name: formData.amir_name,
        jamaat_type: formData.jamaat_type,
        deposit_amount: parseFloat(formData.deposit_amount) || 0,
        intended_date: formData.intended_date || null,
        notes: formData.notes || null
      };

      const result = await saveNiyat(niyatData);

      if (result.success) {
        toast.success(result.offline 
          ? "নিয়ত অফলাইনে সেভ হয়েছে, অনলাইনে সিঙ্ক হবে" 
          : "আলহামদুলিল্লাহ! আপনার নিয়ত জমা হয়েছে"
        );
        setFormData(prev => ({
          ...prev,
          jamaat_type: "",
          deposit_amount: "",
          intended_date: "",
          notes: ""
        }));
      }
    } catch (error) {
      console.error("Error submitting niyat:", error);
      toast.error("নিয়ত জমা দিতে সমস্যা হয়েছে");
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
  return (
    <Card className="bg-white/95 backdrop-blur shadow-lg border-0">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-center gap-2">
          <Heart className="h-5 w-5 text-green-600" />
          আমিও যাবো ইনশাআল্লাহ
          {!isOnline && <WifiOff className="h-3 w-3 text-yellow-500" />}
        </CardTitle>
      </CardHeader>
        <CardContent>
          <p className="text-muted-foreground text-sm text-center py-4">
            নিয়ত জমা দিতে লগইন করুন
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white/95 backdrop-blur shadow-lg border-0">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-center gap-2">
          <Heart className="h-5 w-5 text-green-600" />
          আমিও যাবো ইনশাআল্লাহ
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">নাম</Label>
              <Input
                value={formData.full_name}
                onChange={(e) => setFormData(prev => ({ ...prev, full_name: e.target.value }))}
                className="h-9 text-sm"
                required
              />
            </div>
            <div>
              <Label className="text-xs">মোবাইল</Label>
              <Input
                value={formData.phone}
                onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                className="h-9 text-sm"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">ইউনিটের নাম</Label>
              <Input value={unitInfo.name} className="h-9 text-sm bg-gray-50" readOnly />
            </div>
            <div>
              <Label className="text-xs">আমীরের নাম</Label>
              <Input value={unitInfo.amirName} className="h-9 text-sm bg-gray-50" readOnly />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">জামাতের ধরন</Label>
              <Select value={formData.jamaat_type} onValueChange={(v) => setFormData(prev => ({ ...prev, jamaat_type: v }))}>
                <SelectTrigger className="h-9 text-sm">
                  <SelectValue placeholder="নির্বাচন করুন" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="3_days">৩ দিন</SelectItem>
                  <SelectItem value="40_days">৪০ দিন (চিল্লা)</SelectItem>
                  <SelectItem value="ijtema">ইজতিমা</SelectItem>
                  <SelectItem value="jor">জোড়</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">অগ্রিম জমা (টাকা)</Label>
              <Input
                type="number"
                value={formData.deposit_amount}
                onChange={(e) => setFormData(prev => ({ ...prev, deposit_amount: e.target.value }))}
                className="h-9 text-sm"
                placeholder="০"
              />
            </div>
          </div>

          <div>
            <Label className="text-xs">সম্ভাব্য তারিখ</Label>
            <Input
              type="date"
              value={formData.intended_date}
              onChange={(e) => setFormData(prev => ({ ...prev, intended_date: e.target.value }))}
              className="h-9 text-sm"
            />
          </div>

          <div>
            <Label className="text-xs">মন্তব্য (ঐচ্ছিক)</Label>
            <Textarea
              value={formData.notes}
              onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
              className="text-sm min-h-[60px]"
              placeholder="কোন বিশেষ মন্তব্য থাকলে লিখুন..."
            />
          </div>

          <Button 
            type="submit" 
            className="w-full bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700"
            disabled={loading}
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <Heart className="h-4 w-4 mr-2" />
            )}
            আমিও যাবো ইনশাআল্লাহ
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
