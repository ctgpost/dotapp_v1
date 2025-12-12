import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { Users, BookOpen, X, WifiOff, Cloud } from "lucide-react";
import { useOffline } from "@/hooks/use-offline";

interface ActivitiesFormProps {
  unitId: string;
  onSuccess: () => void;
  onCancel: () => void;
}

export function ActivitiesForm({ unitId, onSuccess, onCancel }: ActivitiesFormProps) {
  const { isOnline, offlineInsert } = useOffline();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    report_date: new Date().toISOString().slice(0, 10),
    gasht_count: "",
    taleem_sessions: "",
    notes: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    const data = {
      unit_id: unitId,
      report_date: formData.report_date,
      gasht_count: parseInt(formData.gasht_count) || 0,
      taleem_sessions: parseInt(formData.taleem_sessions) || 0,
      notes: formData.notes || null,
    };

    try {
      if (isOnline) {
        const { error } = await supabase.from("activities_report").insert(data);
        if (error) throw error;
        toast({
          title: "সফল",
          description: "কার্যক্রম রিপোর্ট সফলভাবে জমা হয়েছে।",
        });
      } else {
        await offlineInsert("activities_report", data);
        toast({
          title: "অফলাইন সংরক্ষিত",
          description: "ডাটা অফলাইনে সেভ হয়েছে, অনলাইন হলে সিঙ্ক হবে।",
        });
      }
      onSuccess();
    } catch (error: any) {
      try {
        await offlineInsert("activities_report", data);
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
          <h3 className="text-lg font-bold text-foreground">কার্যক্রম রিপোর্ট যুক্ত করুন</h3>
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
          <Label htmlFor="report_date">রিপোর্ট তারিখ</Label>
          <Input
            id="report_date"
            type="date"
            value={formData.report_date}
            onChange={(e) => setFormData({ ...formData, report_date: e.target.value })}
            required
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="gasht_count" className="flex items-center gap-2">
              <Users className="w-4 h-4 text-muted-foreground" />
              গাশত সংখ্যা
            </Label>
            <Input
              id="gasht_count"
              type="number"
              min="0"
              placeholder="0"
              value={formData.gasht_count}
              onChange={(e) => setFormData({ ...formData, gasht_count: e.target.value })}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="taleem_sessions" className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-muted-foreground" />
              তালিম সেশন
            </Label>
            <Input
              id="taleem_sessions"
              type="number"
              min="0"
              placeholder="0"
              value={formData.taleem_sessions}
              onChange={(e) => setFormData({ ...formData, taleem_sessions: e.target.value })}
              required
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="notes">নোট (ঐচ্ছিক)</Label>
          <Textarea
            id="notes"
            placeholder="কার্যক্রম সম্পর্কে অতিরিক্ত নোট লিখুন..."
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            rows={3}
          />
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
