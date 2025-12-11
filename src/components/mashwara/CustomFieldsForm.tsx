import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Sparkles } from "lucide-react";
import { CustomField } from "./CustomFieldsSettings";

interface CustomFieldsFormProps {
  customFields: CustomField[];
  customData: Record<string, string | number>;
  onChange: (data: Record<string, string | number>) => void;
}

export function CustomFieldsForm({ customFields, customData, onChange }: CustomFieldsFormProps) {
  if (customFields.length === 0) {
    return null;
  }

  const handleFieldChange = (fieldId: string, value: string | number) => {
    onChange({
      ...customData,
      [fieldId]: value
    });
  };

  return (
    <Card className="card-white border-l-4 border-l-purple-500">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-purple-500" />
          Custom Fields
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid sm:grid-cols-2 gap-4">
          {customFields.map((field) => (
            <div key={field.id} className="space-y-2">
              <Label>{field.name}</Label>
              <Input
                type={field.type === "number" ? "number" : field.type === "date" ? "date" : "text"}
                placeholder={`Enter ${field.name.toLowerCase()}`}
                value={customData[field.id] || ""}
                onChange={(e) => handleFieldChange(
                  field.id, 
                  field.type === "number" ? parseFloat(e.target.value) || 0 : e.target.value
                )}
              />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}