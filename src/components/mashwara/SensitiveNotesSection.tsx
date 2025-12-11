import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { ShieldAlert, Save, Loader2, Lock } from "lucide-react";

interface SensitiveNotesSectionProps {
  unitId: string;
  isAmir: boolean;
}

export function SensitiveNotesSection({ unitId, isAmir }: SensitiveNotesSectionProps) {
  const { user } = useAuth();
  const [noteContent, setNoteContent] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [hasExistingNote, setHasExistingNote] = useState(false);

  useEffect(() => {
    if (isAmir) {
      fetchNote();
    } else {
      setIsLoading(false);
    }
  }, [unitId, isAmir]);

  const fetchNote = async () => {
    setIsLoading(true);
    const { data, error } = await supabase
      .from("sensitive_notes")
      .select("*")
      .eq("unit_id", unitId)
      .maybeSingle();

    if (error) {
      console.error("Error fetching note:", error);
    } else if (data) {
      setNoteContent(data.note_content || "");
      setHasExistingNote(true);
    }
    setIsLoading(false);
  };

  const handleSave = async () => {
    setIsSaving(true);

    if (hasExistingNote) {
      const { error } = await supabase
        .from("sensitive_notes")
        .update({ 
          note_content: noteContent,
          updated_at: new Date().toISOString()
        })
        .eq("unit_id", unitId);

      if (error) {
        toast.error("Failed to save notes");
        console.error(error);
      } else {
        toast.success("Notes saved securely");
      }
    } else {
      const { error } = await supabase.from("sensitive_notes").insert({
        unit_id: unitId,
        note_content: noteContent,
        created_by: user?.id
      });

      if (error) {
        toast.error("Failed to save notes");
        console.error(error);
      } else {
        toast.success("Notes saved securely");
        setHasExistingNote(true);
      }
    }
    setIsSaving(false);
  };

  // Only show to Amir
  if (!isAmir) {
    return (
      <Card className="card-white border-2 border-dashed border-muted">
        <CardContent className="flex flex-col items-center justify-center py-12 text-muted-foreground">
          <Lock className="w-12 h-12 mb-3 opacity-30" />
          <p className="font-semibold">Restricted Access</p>
          <p className="text-sm text-center mt-1">
            Sensitive Notes are only visible to the Amir
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="card-white border-l-4 border-l-red-500">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-red-500" />
            Khususi Fikr (Sensitive Notes)
          </CardTitle>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Lock className="w-3 h-3" />
            <span>Amir Only</span>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-xs text-muted-foreground bg-red-500/10 p-3 rounded-lg">
          ⚠️ These notes are highly confidential and only visible to you as the Amir. 
          Use this for sensitive matters or individuals requiring special attention (Hikmah).
        </p>

        {isLoading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-amber-500" />
          </div>
        ) : (
          <>
            <Textarea
              placeholder="Write your private notes here. This content is encrypted and only visible to you..."
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
              rows={6}
              className="resize-none font-mono text-sm"
            />
            <Button
              variant="golden"
              onClick={handleSave}
              disabled={isSaving}
              className="gap-2"
            >
              {isSaving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              Save Notes
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  );
}