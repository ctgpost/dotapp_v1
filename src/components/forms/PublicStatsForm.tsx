import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/hooks/use-toast";
import { Users, Layers, X } from "lucide-react";

interface PublicStatsFormProps {
  unitId: string;
  onSuccess: () => void;
  onCancel: () => void;
}

export function PublicStatsForm({ unitId, onSuccess, onCancel }: PublicStatsFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    total_members: "",
    total_jamaats: "",
    report_month: new Date().toISOString().slice(0, 7), // YYYY-MM format
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const { error } = await supabase.from("public_stats").insert({
        unit_id: unitId,
        total_members: parseInt(formData.total_members) || 0,
        total_jamaats: parseInt(formData.total_jamaats) || 0,
        report_month: formData.report_month + "-01", // Convert to full date
      });

      if (error) throw error;

      toast({
        title: "Success",
        description: "Public stats have been submitted successfully.",
      });
      onSuccess();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to submit stats",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="card-white rounded-xl p-6 animate-fade-up">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-bold text-foreground">Add Public Stats</h3>
        <Button variant="ghost" size="icon" onClick={onCancel}>
          <X className="w-5 h-5" />
        </Button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="report_month">Report Month</Label>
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
              Total Members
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
              Active Jamaats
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
            Cancel
          </Button>
          <Button type="submit" variant="golden" disabled={isSubmitting} className="flex-1">
            {isSubmitting ? "Submitting..." : "Submit Stats"}
          </Button>
        </div>
      </form>
    </div>
  );
}
