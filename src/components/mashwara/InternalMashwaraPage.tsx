import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { BaytulMalSection } from "./BaytulMalSection";
import { MashwaraMinutesSection } from "./MashwaraMinutesSection";
import { SensitiveNotesSection } from "./SensitiveNotesSection";
import { CustomFieldsSettings, CustomField } from "./CustomFieldsSettings";
import { CustomFieldsForm } from "./CustomFieldsForm";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  Shield, Loader2, WifiOff, RefreshCw
} from "lucide-react";
import { useOfflineData } from "@/hooks/use-offline-data";

interface InternalMashwaraPageProps {
  unitId: string;
}

export function InternalMashwaraPage({ unitId }: InternalMashwaraPageProps) {
  const { roles } = useAuth();
  const [customFields, setCustomFields] = useState<CustomField[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isFromCache, setIsFromCache] = useState(false);
  const [customData, setCustomData] = useState<Record<string, string | number>>({});
  const { fetchUnit, isOnline } = useOfflineData();

  // Check if current user is Amir of this unit
  const isAmir = roles.some(r => r.unit_id === unitId && r.role === "amir");
  const isShura = roles.some(r => r.unit_id === unitId && r.role === "shura");

  useEffect(() => {
    fetchUnitCustomFields();
  }, [unitId]);

  const fetchUnitCustomFields = async () => {
    setIsLoading(true);
    const result = await fetchUnit(unitId);
    setIsFromCache(result.fromCache);
    
    if (result.data?.custom_fields) {
      // Safely parse custom_fields from JSON
      const rawFields = result.data.custom_fields as unknown[];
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
          {!isOnline && (
            <Badge variant="outline" className="text-amber-600 border-amber-300 bg-amber-50 ml-2">
              <WifiOff className="w-3 h-3 mr-1" />
              অফলাইন
            </Badge>
          )}
          {isFromCache && isOnline && (
            <Badge variant="outline" className="text-sky-600 border-sky-300 bg-sky-50 ml-2 text-xs">
              ক্যাশ
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={fetchUnitCustomFields}
            className="h-8"
          >
            <RefreshCw className="w-4 h-4" />
          </Button>
          <CustomFieldsSettings
            unitId={unitId}
            customFields={customFields}
            onFieldsChange={handleCustomFieldsChange}
            isAmir={isAmir}
          />
        </div>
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