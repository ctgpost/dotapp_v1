import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { 
  FileText, Plus, Loader2, X, Check, 
  Calendar, User, CheckCircle2, Clock
} from "lucide-react";
import { format } from "date-fns";

interface Minute {
  id: string;
  meeting_date: string;
  topic: string;
  decision: string | null;
  assigned_to: string | null;
  status: "pending" | "done";
  created_at: string;
}

interface MashwaraMinutesSectionProps {
  unitId: string;
}

export function MashwaraMinutesSection({ unitId }: MashwaraMinutesSectionProps) {
  const { user } = useAuth();
  const [minutes, setMinutes] = useState<Minute[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [unitMembers, setUnitMembers] = useState<{ id: string; name: string }[]>([]);
  const [formData, setFormData] = useState({
    meeting_date: format(new Date(), "yyyy-MM-dd"),
    topic: "",
    decision: "",
    assigned_to: "",
    status: "pending" as "pending" | "done"
  });

  useEffect(() => {
    fetchMinutes();
    fetchUnitMembers();
  }, [unitId]);

  const fetchMinutes = async () => {
    setIsLoading(true);
    const { data, error } = await supabase
      .from("mashwara_minutes")
      .select("*")
      .eq("unit_id", unitId)
      .order("meeting_date", { ascending: false })
      .limit(50);

    if (error) {
      console.error("Error fetching minutes:", error);
    } else if (data) {
      setMinutes(data.map(m => ({
        ...m,
        status: m.status as "pending" | "done"
      })));
    }
    setIsLoading(false);
  };

  const fetchUnitMembers = async () => {
    // Get profiles of users who have roles in this unit
    const { data: roleData } = await supabase
      .from("user_roles")
      .select("user_id")
      .eq("unit_id", unitId);

    if (roleData && roleData.length > 0) {
      const userIds = roleData.map(r => r.user_id);
      const { data: profiles } = await supabase
        .from("profiles")
        .select("user_id, full_name")
        .in("user_id", userIds);

      if (profiles) {
        setUnitMembers(profiles.map(p => ({
          id: p.user_id,
          name: p.full_name || "Unknown"
        })));
      }
    }
  };

  const handleSubmit = async () => {
    if (!formData.topic) {
      toast.error("Please enter a topic");
      return;
    }

    setIsSubmitting(true);
    const { error } = await supabase.from("mashwara_minutes").insert({
      unit_id: unitId,
      meeting_date: formData.meeting_date,
      topic: formData.topic,
      decision: formData.decision || null,
      assigned_to: formData.assigned_to || null,
      status: formData.status,
      created_by: user?.id
    });

    if (error) {
      toast.error("Failed to add minute");
      console.error(error);
    } else {
      toast.success("Minute added");
      setFormData({
        meeting_date: format(new Date(), "yyyy-MM-dd"),
        topic: "",
        decision: "",
        assigned_to: "",
        status: "pending"
      });
      setShowForm(false);
      fetchMinutes();
    }
    setIsSubmitting(false);
  };

  const handleStatusToggle = async (minute: Minute) => {
    const newStatus = minute.status === "pending" ? "done" : "pending";
    const { error } = await supabase
      .from("mashwara_minutes")
      .update({ status: newStatus, updated_at: new Date().toISOString() })
      .eq("id", minute.id);

    if (error) {
      toast.error("Failed to update status");
    } else {
      setMinutes(prev => prev.map(m => 
        m.id === minute.id ? { ...m, status: newStatus } : m
      ));
    }
  };

  const getMemberName = (userId: string | null) => {
    if (!userId) return null;
    const member = unitMembers.find(m => m.id === userId);
    return member?.name || "Unknown";
  };

  return (
    <Card className="card-white">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <FileText className="w-5 h-5 text-amber-500" />
            Mashwara Minutes (Rai & Faisala)
          </CardTitle>
          <Button
            variant="golden"
            size="sm"
            onClick={() => setShowForm(true)}
            className="gap-1"
          >
            <Plus className="w-4 h-4" />
            Add
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Add Minute Form */}
        {showForm && (
          <div className="p-4 bg-secondary/50 rounded-lg space-y-3 animate-fade-up">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Date *</Label>
                <Input
                  type="date"
                  value={formData.meeting_date}
                  onChange={(e) => setFormData(prev => ({ ...prev, meeting_date: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label>Status</Label>
                <Select
                  value={formData.status}
                  onValueChange={(v: "pending" | "done") => setFormData(prev => ({ ...prev, status: v }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="done">Done</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Topic *</Label>
              <Input
                placeholder="e.g., Weekly Jor Plan"
                value={formData.topic}
                onChange={(e) => setFormData(prev => ({ ...prev, topic: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>Decision (Faisala)</Label>
              <Textarea
                placeholder="What was decided..."
                value={formData.decision}
                onChange={(e) => setFormData(prev => ({ ...prev, decision: e.target.value }))}
                rows={2}
              />
            </div>
            <div className="space-y-2">
              <Label>Assigned To</Label>
              <Select
                value={formData.assigned_to}
                onValueChange={(v) => setFormData(prev => ({ ...prev, assigned_to: v }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select member" />
                </SelectTrigger>
                <SelectContent>
                  {unitMembers.map(member => (
                    <SelectItem key={member.id} value={member.id}>{member.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex gap-2">
              <Button variant="golden" size="sm" onClick={handleSubmit} disabled={isSubmitting} className="gap-1">
                {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                Save
              </Button>
              <Button variant="outline" size="sm" onClick={() => setShowForm(false)}>
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}

        {/* Minutes List */}
        {isLoading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-amber-500" />
          </div>
        ) : minutes.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <FileText className="w-10 h-10 mx-auto mb-2 opacity-30" />
            <p>No minutes recorded yet</p>
          </div>
        ) : (
          <div className="space-y-3 max-h-[400px] overflow-y-auto">
            {minutes.map((m) => (
              <div
                key={m.id}
                className="p-4 bg-secondary/30 rounded-lg space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1">
                    <p className="font-semibold text-foreground">{m.topic}</p>
                    <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                      <Calendar className="w-3 h-3" />
                      {new Date(m.meeting_date).toLocaleDateString()}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleStatusToggle(m)}
                    className={`gap-1 ${m.status === "done" ? "text-green-600" : "text-amber-600"}`}
                  >
                    {m.status === "done" ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span className="text-xs">Done</span>
                      </>
                    ) : (
                      <>
                        <Clock className="w-4 h-4" />
                        <span className="text-xs">Pending</span>
                      </>
                    )}
                  </Button>
                </div>
                {m.decision && (
                  <p className="text-sm text-muted-foreground bg-background/50 p-2 rounded">
                    <span className="font-medium">Faisala:</span> {m.decision}
                  </p>
                )}
                {m.assigned_to && (
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <User className="w-3 h-3" />
                    <span>Assigned to: {getMemberName(m.assigned_to)}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}