import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { Users, BookOpen, X } from "lucide-react";

interface ActivitiesFormProps {
  unitId: string;
  onSuccess: () => void;
  onCancel: () => void;
}

export function ActivitiesForm({ unitId, onSuccess, onCancel }: ActivitiesFormProps) {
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

    try {
      const { error } = await supabase.from("activities_report").insert({
        unit_id: unitId,
        report_date: formData.report_date,
        gasht_count: parseInt(formData.gasht_count) || 0,
        taleem_sessions: parseInt(formData.taleem_sessions) || 0,
        notes: formData.notes || null,
      });

      if (error) throw error;

      toast({
        title: "Success",
        description: "Activity report has been submitted successfully.",
      });
      onSuccess();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to submit report",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="card-white rounded-xl p-6 animate-fade-up">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-bold text-foreground">Add Activity Report</h3>
        <Button variant="ghost" size="icon" onClick={onCancel}>
          <X className="w-5 h-5" />
        </Button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="report_date">Report Date</Label>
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
              Gasht Count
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
              Taleem Sessions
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
          <Label htmlFor="notes">Notes (Optional)</Label>
          <Textarea
            id="notes"
            placeholder="Add any additional notes about activities..."
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            rows={3}
          />
        </div>

        <div className="flex gap-3 pt-4">
          <Button type="button" variant="outline" onClick={onCancel} className="flex-1">
            Cancel
          </Button>
          <Button type="submit" variant="golden" disabled={isSubmitting} className="flex-1">
            {isSubmitting ? "Submitting..." : "Submit Report"}
          </Button>
        </div>
      </form>
    </div>
  );
}
