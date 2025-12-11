import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { BaytulMalSection } from "./BaytulMalSection";
import { MashwaraMinutesSection } from "./MashwaraMinutesSection";
import { SensitiveNotesSection } from "./SensitiveNotesSection";
import { CustomFieldsSettings, CustomField } from "./CustomFieldsSettings";
import { CustomFieldsForm } from "./CustomFieldsForm";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { 
  Shield, Loader2, Save, Plus, Calendar
} from "lucide-react";
import { format } from "date-fns";

interface InternalMashwaraPageProps {
  unitId: string;
}

export function InternalMashwaraPage({ unitId }: InternalMashwaraPageProps) {
  const { roles } = useAuth();
  const [customFields, setCustomFields] = useState<CustomField[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [customData, setCustomData] = useState<Record<string, string | number>>({});

  // Check if current user is Amir of this unit
  const isAmir = roles.some(r => r.unit_id === unitId && r.role === "amir");
  const isShura = roles.some(r => r.unit_id === unitId && r.role === "shura");

  useEffect(() => {
    fetchUnitCustomFields();
  }, [unitId]);

  const fetchUnitCustomFields = async () => {
    setIsLoading(true);
    const { data, error } = await supabase
      .from("units")
      .select("custom_fields")
      .eq("id", unitId)
      .single();

    if (error) {
      console.error("Error fetching custom fields:", error);
    } else if (data?.custom_fields) {
      // Safely parse custom_fields from JSON
      const rawFields = data.custom_fields as unknown[];
      const fields: CustomField[] = Array.isArray(rawFields) 
        ? rawFields.map((f: any) => ({
            id: f.id || '',
            name: f.name || '',
            type: f.type || 'text'
          }))
        : [];
      setCustomFields(fields);
    }
    setIsLoading(false);
  };

  const handleCustomFieldsChange = (fields: CustomField[]) => {
    setCustomFields(fields);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with Settings */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Shield className="w-6 h-6 text-amber-500" />
          <h2 className="text-xl font-bold text-foreground">Internal Mashwara</h2>
        </div>
        <CustomFieldsSettings
          unitId={unitId}
          customFields={customFields}
          onFieldsChange={handleCustomFieldsChange}
          isAmir={isAmir}
        />
      </div>

      <p className="text-sm text-muted-foreground bg-amber-500/10 p-3 rounded-lg">
        🔒 This section is confidential and only accessible to the Amir and Shura of this unit. 
        All data here is protected and not visible to parent units.
      </p>

      {/* Main Sections Grid */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Left Column */}
        <div className="space-y-6">
          <BaytulMalSection unitId={unitId} />
          {customFields.length > 0 && (
            <CustomFieldsForm
              customFields={customFields}
              customData={customData}
              onChange={setCustomData}
            />
          )}
        </div>

        {/* Right Column */}
        <div className="space-y-6">
          <MashwaraMinutesSection unitId={unitId} />
          <SensitiveNotesSection unitId={unitId} isAmir={isAmir} />
        </div>
      </div>
    </div>
  );
}