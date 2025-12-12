import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { DollarSign, X, WifiOff, Cloud } from "lucide-react";
import { useOffline } from "@/hooks/use-offline";

interface MashwaraFormProps {
  unitId: string;
  onSuccess: () => void;
  onCancel: () => void;
}

export function MashwaraForm({ unitId, onSuccess, onCancel }: MashwaraFormProps) {
  const { isOnline, offlineInsert } = useOffline();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    mashwara_date: new Date().toISOString().slice(0, 10),
    agenda: "",
    decisions: "",
    fund_balance: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    const data = {
      unit_id: unitId,
      mashwara_date: formData.mashwara_date,
      agenda: formData.agenda || null,
      decisions: formData.decisions || null,
      fund_balance: formData.fund_balance ? parseFloat(formData.fund_balance) : null,
    };

    try {
      if (isOnline) {
        const { error } = await supabase.from("internal_mashwara").insert(data);
        if (error) throw error;
        toast({
          title: "সফল",
          description: "মাশওয়ারা রেকর্ড সফলভাবে সংরক্ষিত হয়েছে।",
        });
      } else {
        await offlineInsert("internal_mashwara", data);
        toast({
          title: "অফলাইন সংরক্ষিত",
          description: "ডাটা অফলাইনে সেভ হয়েছে, অনলাইন হলে সিঙ্ক হবে।",
        });
      }
      onSuccess();
    } catch (error: any) {
      try {
        await offlineInsert("internal_mashwara", data);
        toast({
          title: "পেন্ডিং সংরক্ষিত",
          description: "সার্ভার ত্রুটি, অফলাইনে সেভ হয়েছে।",
        });
        onSuccess();
      } catch {
        toast({
          title: "ত্রুটি",
          description: error.message || "সংরক্ষণ করতে ব্যর্থ",
          variant: "destructive",
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="card-dark rounded-xl p-6 animate-fade-up">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <h3 className="text-lg font-bold text-white">মাশওয়ারা রেকর্ড যুক্ত করুন</h3>
          {!isOnline && <WifiOff className="w-4 h-4 text-amber-400" />}
        </div>
        <Button variant="ghost" size="icon" onClick={onCancel} className="text-white hover:bg-white/10">
          <X className="w-5 h-5" />
        </Button>
      </div>

      {!isOnline && (
        <div className="mb-4 p-3 bg-amber-500/20 border border-amber-400/30 rounded-lg flex items-center gap-2 text-sm text-amber-200">
          <Cloud className="w-4 h-4" />
          অফলাইন মোডে ডাটা লোকালি সেভ হবে
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="mashwara_date" className="text-white/80">মাশওয়ারা তারিখ</Label>
            <Input
              id="mashwara_date"
              type="date"
              value={formData.mashwara_date}
              onChange={(e) => setFormData({ ...formData, mashwara_date: e.target.value })}
              className="bg-white/10 border-white/20 text-white"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="fund_balance" className="text-white/80 flex items-center gap-2">
              <DollarSign className="w-4 h-4" />
              ফান্ড ব্যালেন্স
            </Label>
            <Input
              id="fund_balance"
              type="number"
              min="0"
              step="0.01"
              placeholder="0.00"
              value={formData.fund_balance}
              onChange={(e) => setFormData({ ...formData, fund_balance: e.target.value })}
              className="bg-white/10 border-white/20 text-white placeholder:text-white/40"
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="agenda" className="text-white/80">এজেন্ডা</Label>
          <Textarea
            id="agenda"
            placeholder="মাশওয়ারায় আলোচিত বিষয়সমূহ লিখুন..."
            value={formData.agenda}
            onChange={(e) => setFormData({ ...formData, agenda: e.target.value })}
            className="bg-white/10 border-white/20 text-white placeholder:text-white/40"
            rows={3}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="decisions" className="text-white/80">সিদ্ধান্তসমূহ</Label>
          <Textarea
            id="decisions"
            placeholder="গৃহীত সিদ্ধান্তসমূহ লিখুন..."
            value={formData.decisions}
            onChange={(e) => setFormData({ ...formData, decisions: e.target.value })}
            className="bg-white/10 border-white/20 text-white placeholder:text-white/40"
            rows={3}
          />
        </div>

        <div className="flex gap-3 pt-4">
          <Button 
            type="button" 
            variant="outline" 
            onClick={onCancel} 
            className="flex-1 border-white/20 text-white hover:bg-white/10"
          >
            বাতিল
          </Button>
          <Button type="submit" variant="golden" disabled={isSubmitting} className="flex-1">
            {isSubmitting ? "সংরক্ষণ হচ্ছে..." : isOnline ? "সংরক্ষণ করুন" : "অফলাইনে সেভ করুন"}
          </Button>
        </div>
      </form>
    </div>
  );
}
