import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/hooks/use-toast";
import { Users, Layers, X, WifiOff, Cloud } from "lucide-react";
import { useOffline } from "@/hooks/use-offline";

interface PublicStatsFormProps {
  unitId: string;
  onSuccess: () => void;
  onCancel: () => void;
}

export function PublicStatsForm({ unitId, onSuccess, onCancel }: PublicStatsFormProps) {
  const { isOnline, offlineInsert } = useOffline();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    total_members: "",
    total_jamaats: "",
    report_month: new Date().toISOString().slice(0, 7),
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    const data = {
      unit_id: unitId,
      total_members: parseInt(formData.total_members) || 0,
      total_jamaats: parseInt(formData.total_jamaats) || 0,
      report_month: formData.report_month + "-01",
    };

    try {
      if (isOnline) {
        const { error } = await supabase.from("public_stats").insert(data);
        if (error) throw error;
        toast({
          title: "সফল",
          description: "পাবলিক স্ট্যাটস সফলভাবে জমা হয়েছে।",
        });
      } else {
        await offlineInsert("public_stats", data);
        toast({
          title: "অফলাইন সংরক্ষিত",
          description: "ডাটা অফলাইনে সেভ হয়েছে, অনলাইন হলে সিঙ্ক হবে।",
        });
      }
      onSuccess();
    } catch (error: any) {
      // Try offline save on error
      try {
        await offlineInsert("public_stats", data);
        toast({
          title: "পেন্ডিং সংরক্ষিত",
          description: "সার্ভার ত্রুটি, অফলাইনে সেভ হয়েছে।",
        });
        onSuccess();
      } catch {
        toast({
          title: "ত্রুটি",
          description: error.message || "জমা দিতে ব্যর্থ",
          variant: "destructive",
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="card-white rounded-xl p-6 animate-fade-up">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <h3 className="text-lg font-bold text-foreground">পাবলিক স্ট্যাটস যুক্ত করুন</h3>
          {!isOnline && <WifiOff className="w-4 h-4 text-amber-500" />}
        </div>
        <Button variant="ghost" size="icon" onClick={onCancel}>
          <X className="w-5 h-5" />
        </Button>
      </div>

      {!isOnline && (
        <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-lg flex items-center gap-2 text-sm text-amber-700">
          <Cloud className="w-4 h-4" />
          অফলাইন মোডে ডাটা লোকালি সেভ হবে
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="report_month">রিপোর্ট মাস</Label>
          <Input
            id="report_month"
            type="month"
            value={formData.report_month}
            onChange={(e) => setFormData({ ...formData, report_month: e.target.value })}
            required
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="total_members" className="flex items-center gap-2">
              <Users className="w-4 h-4 text-muted-foreground" />
              মোট সদস্য
            </Label>
            <Input
              id="total_members"
              type="number"
              min="0"
              placeholder="0"
              value={formData.total_members}
              onChange={(e) => setFormData({ ...formData, total_members: e.target.value })}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="total_jamaats" className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-muted-foreground" />
              সক্রিয় জামাত
            </Label>
            <Input
              id="total_jamaats"
              type="number"
              min="0"
              placeholder="0"
              value={formData.total_jamaats}
              onChange={(e) => setFormData({ ...formData, total_jamaats: e.target.value })}
              required
            />
          </div>
        </div>

        <div className="flex gap-3 pt-4">
          <Button type="button" variant="outline" onClick={onCancel} className="flex-1">
            বাতিল
          </Button>
          <Button type="submit" variant="golden" disabled={isSubmitting} className="flex-1">
            {isSubmitting ? "জমা হচ্ছে..." : isOnline ? "জমা দিন" : "অফলাইনে সেভ করুন"}
          </Button>
        </div>
      </form>
    </div>
  );
}
