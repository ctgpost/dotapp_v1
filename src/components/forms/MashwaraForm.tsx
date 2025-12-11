import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { DollarSign, X } from "lucide-react";

interface MashwaraFormProps {
  unitId: string;
  onSuccess: () => void;
  onCancel: () => void;
}

export function MashwaraForm({ unitId, onSuccess, onCancel }: MashwaraFormProps) {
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

    try {
      const { error } = await supabase.from("internal_mashwara").insert({
        unit_id: unitId,
        mashwara_date: formData.mashwara_date,
        agenda: formData.agenda || null,
        decisions: formData.decisions || null,
        fund_balance: formData.fund_balance ? parseFloat(formData.fund_balance) : null,
      });

      if (error) throw error;

      toast({
        title: "Success",
        description: "Mashwara record has been saved successfully.",
      });
      onSuccess();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to save mashwara",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="card-dark rounded-xl p-6 animate-fade-up">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-bold text-white">Add Mashwara Record</h3>
        <Button variant="ghost" size="icon" onClick={onCancel} className="text-white hover:bg-white/10">
          <X className="w-5 h-5" />
        </Button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="mashwara_date" className="text-white/80">Mashwara Date</Label>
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
              Fund Balance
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
          <Label htmlFor="agenda" className="text-white/80">Agenda</Label>
          <Textarea
            id="agenda"
            placeholder="List the topics discussed in the mashwara..."
            value={formData.agenda}
            onChange={(e) => setFormData({ ...formData, agenda: e.target.value })}
            className="bg-white/10 border-white/20 text-white placeholder:text-white/40"
            rows={3}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="decisions" className="text-white/80">Decisions</Label>
          <Textarea
            id="decisions"
            placeholder="Record the decisions made..."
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
            Cancel
          </Button>
          <Button type="submit" variant="golden" disabled={isSubmitting} className="flex-1">
            {isSubmitting ? "Saving..." : "Save Mashwara"}
          </Button>
        </div>
      </form>
    </div>
  );
}
