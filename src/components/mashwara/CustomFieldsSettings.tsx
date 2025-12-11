import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Settings, Plus, Trash2, Loader2, Check, X } from "lucide-react";

export interface CustomField {
  id: string;
  name: string;
  type: "text" | "number" | "date";
}

interface CustomFieldsSettingsProps {
  unitId: string;
  customFields: CustomField[];
  onFieldsChange: (fields: CustomField[]) => void;
  isAmir: boolean;
}

export function CustomFieldsSettings({ 
  unitId, 
  customFields, 
  onFieldsChange,
  isAmir
}: CustomFieldsSettingsProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [newField, setNewField] = useState({
    name: "",
    type: "text" as "text" | "number" | "date"
  });

  const handleAddField = async () => {
    if (!newField.name.trim()) {
      toast.error("Please enter a field name");
      return;
    }

    // Check for duplicate names
    if (customFields.some(f => f.name.toLowerCase() === newField.name.trim().toLowerCase())) {
      toast.error("A field with this name already exists");
      return;
    }

    setIsSubmitting(true);

    const newCustomField: CustomField = {
      id: crypto.randomUUID(),
      name: newField.name.trim(),
      type: newField.type
    };

    const updatedFields = [...customFields, newCustomField];

    const { error } = await supabase
      .from("units")
      .update({ custom_fields: JSON.parse(JSON.stringify(updatedFields)) })
      .eq("id", unitId);

    if (error) {
      toast.error("Failed to add custom field");
      console.error(error);
    } else {
      toast.success("Custom field added");
      onFieldsChange(updatedFields);
      setNewField({ name: "", type: "text" });
    }
    setIsSubmitting(false);
  };

  const handleDeleteField = async (fieldId: string) => {
    setIsSubmitting(true);
    const updatedFields = customFields.filter(f => f.id !== fieldId);

    const { error } = await supabase
      .from("units")
      .update({ custom_fields: JSON.parse(JSON.stringify(updatedFields)) })
      .eq("id", unitId);

    if (error) {
      toast.error("Failed to delete custom field");
      console.error(error);
    } else {
      toast.success("Custom field deleted");
      onFieldsChange(updatedFields);
    }
    setIsSubmitting(false);
  };

  if (!isAmir) {
    return null;
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <Settings className="w-4 h-4" />
          Settings
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Settings className="w-5 h-5 text-amber-500" />
            Custom Fields Settings
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Add custom tracking fields that will appear in your Mashwara section. 
            Only you as the Amir can manage these fields.
          </p>

          {/* Add New Field Form */}
          <div className="p-4 bg-secondary/50 rounded-lg space-y-3">
            <p className="font-medium text-sm">Create New Field</p>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Field Name *</Label>
                <Input
                  placeholder="e.g., Blanket Count"
                  value={newField.name}
                  onChange={(e) => setNewField(prev => ({ ...prev, name: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label>Input Type</Label>
                <Select
                  value={newField.type}
                  onValueChange={(v: "text" | "number" | "date") => 
                    setNewField(prev => ({ ...prev, type: v }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="text">Text</SelectItem>
                    <SelectItem value="number">Number</SelectItem>
                    <SelectItem value="date">Date</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <Button
              variant="golden"
              size="sm"
              onClick={handleAddField}
              disabled={isSubmitting || !newField.name.trim()}
              className="gap-1"
            >
              {isSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Plus className="w-4 h-4" />
              )}
              Add Field
            </Button>
          </div>

          {/* Existing Fields List */}
          <div className="space-y-2">
            <p className="font-medium text-sm">Current Custom Fields</p>
            {customFields.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">
                No custom fields created yet
              </p>
            ) : (
              <div className="space-y-2 max-h-[200px] overflow-y-auto">
                {customFields.map((field) => (
                  <div
                    key={field.id}
                    className="flex items-center justify-between p-3 bg-secondary/30 rounded-lg"
                  >
                    <div>
                      <p className="font-medium text-sm">{field.name}</p>
                      <p className="text-xs text-muted-foreground capitalize">
                        Type: {field.type}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDeleteField(field.id)}
                      disabled={isSubmitting}
                      className="h-8 w-8 text-red-500 hover:text-red-600 hover:bg-red-100"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
