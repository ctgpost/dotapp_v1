import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { 
  Building, Plus, Trash2, Loader2, ChevronDown, ChevronRight, 
  Globe, Flag, MapPin, Landmark, Home, Users, Pencil, X, Check
} from "lucide-react";

interface Unit {
  id: string;
  name: string;
  level: string;
  description: string | null;
  parent_id: string | null;
}

type UnitLevel = "global" | "country" | "division" | "district" | "upazila" | "union" | "village" | "unit";

const UNIT_LEVELS: { value: UnitLevel; label: string; icon: React.ElementType }[] = [
  { value: "global", label: "Global", icon: Globe },
  { value: "country", label: "Country (দেশ)", icon: Flag },
  { value: "division", label: "Division (বিভাগ)", icon: MapPin },
  { value: "district", label: "District (জেলা)", icon: Landmark },
  { value: "upazila", label: "Upazila (উপজেলা)", icon: Building },
  { value: "union", label: "Union (ইউনিয়ন)", icon: Home },
  { value: "village", label: "Village (গ্রাম)", icon: Home },
  { value: "unit", label: "Unit/Masjid (হালকা/মসজিদ)", icon: Users },
];

const getLevelIndex = (level: string): number => {
  return UNIT_LEVELS.findIndex(l => l.value === level);
};

const getNextLevel = (parentLevel: string): UnitLevel | null => {
  const currentIndex = getLevelIndex(parentLevel);
  if (currentIndex === -1 || currentIndex >= UNIT_LEVELS.length - 1) return null;
  return UNIT_LEVELS[currentIndex + 1].value;
};

export function UnitManagement() {
  const [units, setUnits] = useState<Unit[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [expandedUnits, setExpandedUnits] = useState<Set<string>>(new Set());
  
  // Form state for adding
  const [showForm, setShowForm] = useState(false);
  const [selectedParent, setSelectedParent] = useState<Unit | null>(null);
  const [newUnitName, setNewUnitName] = useState("");
  const [newUnitDescription, setNewUnitDescription] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  // Edit state
  const [editingUnit, setEditingUnit] = useState<Unit | null>(null);
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");

  useEffect(() => {
    fetchUnits();
  }, []);

  const fetchUnits = async () => {
    setIsLoading(true);
    const { data, error } = await supabase
      .from("units")
      .select("id, name, level, description, parent_id")
      .order("level", { ascending: true })
      .order("name", { ascending: true });

    if (error) {
      console.error("Error fetching units:", error);
      toast({ title: "Error", description: "Failed to load units", variant: "destructive" });
    } else {
      setUnits(data || []);
      const globalUnit = data?.find(u => u.level === "global");
      if (globalUnit) {
        setExpandedUnits(new Set([globalUnit.id]));
      }
    }
    setIsLoading(false);
  };

  const toggleExpand = (unitId: string) => {
    setExpandedUnits(prev => {
      const newSet = new Set(prev);
      if (newSet.has(unitId)) {
        newSet.delete(unitId);
      } else {
        newSet.add(unitId);
      }
      return newSet;
    });
  };

  const handleAddChild = (parent: Unit) => {
    setSelectedParent(parent);
    setNewUnitName("");
    setNewUnitDescription("");
    setShowForm(true);
    setEditingUnit(null);
  };

  const handleCreateUnit = async () => {
    if (!newUnitName.trim()) {
      toast({ title: "Error", description: "Please enter a unit name", variant: "destructive" });
      return;
    }

    if (!selectedParent) {
      toast({ title: "Error", description: "Please select a parent unit", variant: "destructive" });
      return;
    }

    const newLevel = getNextLevel(selectedParent.level);
    if (!newLevel) {
      toast({ title: "Error", description: "Cannot add more levels below this unit", variant: "destructive" });
      return;
    }

    setIsSaving(true);
    const { error } = await supabase
      .from("units")
      .insert({
        name: newUnitName.trim(),
        level: newLevel,
        description: newUnitDescription.trim() || null,
        parent_id: selectedParent.id,
      });

    if (error) {
      console.error("Error creating unit:", error);
      toast({ title: "Error", description: "Failed to create unit. Make sure you have permission.", variant: "destructive" });
    } else {
      toast({ title: "Success", description: `${newUnitName} created successfully` });
      setShowForm(false);
      setNewUnitName("");
      setNewUnitDescription("");
      setSelectedParent(null);
      setExpandedUnits(prev => new Set([...prev, selectedParent.id]));
      fetchUnits();
    }
    setIsSaving(false);
  };

  const handleEditUnit = (unit: Unit) => {
    setEditingUnit(unit);
    setEditName(unit.name);
    setEditDescription(unit.description || "");
    setShowForm(false);
  };

  const handleCancelEdit = () => {
    setEditingUnit(null);
    setEditName("");
    setEditDescription("");
  };

  const handleSaveEdit = async () => {
    if (!editingUnit || !editName.trim()) {
      toast({ title: "Error", description: "Please enter a unit name", variant: "destructive" });
      return;
    }

    setIsSaving(true);
    const { error } = await supabase
      .from("units")
      .update({
        name: editName.trim(),
        description: editDescription.trim() || null,
      })
      .eq("id", editingUnit.id);

    if (error) {
      console.error("Error updating unit:", error);
      toast({ title: "Error", description: "Failed to update unit", variant: "destructive" });
    } else {
      toast({ title: "Updated", description: `${editName} updated successfully` });
      setEditingUnit(null);
      setEditName("");
      setEditDescription("");
      fetchUnits();
    }
    setIsSaving(false);
  };

  const handleDeleteUnit = async (unit: Unit) => {
    if (unit.level === "global") {
      toast({ title: "Error", description: "Cannot delete the global unit", variant: "destructive" });
      return;
    }

    const children = units.filter(u => u.parent_id === unit.id);
    if (children.length > 0) {
      toast({ 
        title: "Error", 
        description: "Cannot delete unit with sub-units. Delete sub-units first.", 
        variant: "destructive" 
      });
      return;
    }

    const confirmed = window.confirm(`Are you sure you want to delete "${unit.name}"?`);
    if (!confirmed) return;

    const { error } = await supabase
      .from("units")
      .delete()
      .eq("id", unit.id);

    if (error) {
      console.error("Error deleting unit:", error);
      toast({ title: "Error", description: "Failed to delete unit", variant: "destructive" });
    } else {
      toast({ title: "Deleted", description: `${unit.name} has been deleted` });
      fetchUnits();
    }
  };

  const getLevelIcon = (level: string) => {
    const levelInfo = UNIT_LEVELS.find(l => l.value === level);
    return levelInfo?.icon || Building;
  };

  const getLevelLabel = (level: string) => {
    const levelInfo = UNIT_LEVELS.find(l => l.value === level);
    return levelInfo?.label || level;
  };

  const renderUnitTree = (parentId: string | null, depth: number = 0) => {
    const children = units.filter(u => u.parent_id === parentId);
    
    return children.map(unit => {
      const hasChildren = units.some(u => u.parent_id === unit.id);
      const isExpanded = expandedUnits.has(unit.id);
      const LevelIcon = getLevelIcon(unit.level);
      const canAddChild = getLevelIndex(unit.level) < UNIT_LEVELS.length - 1;
      const isEditing = editingUnit?.id === unit.id;

      return (
        <div key={unit.id} className="select-none">
          <div 
            className={`flex items-center gap-2 py-2 px-3 rounded-lg hover:bg-secondary/50 transition-colors ${
              depth === 0 ? 'bg-amber-50 dark:bg-amber-900/20' : ''
            } ${isEditing ? 'ring-2 ring-amber-500' : ''}`}
            style={{ marginLeft: `${depth * 20}px` }}
          >
            {/* Expand/Collapse Button */}
            <button
              onClick={() => toggleExpand(unit.id)}
              className={`p-1 rounded hover:bg-secondary ${!hasChildren && 'invisible'}`}
            >
              {isExpanded ? (
                <ChevronDown className="w-4 h-4" />
              ) : (
                <ChevronRight className="w-4 h-4" />
              )}
            </button>

            {/* Level Icon */}
            <LevelIcon className="w-4 h-4 text-muted-foreground flex-shrink-0" />

            {/* Unit Info or Edit Form */}
            {isEditing ? (
              <div className="flex-1 flex flex-col sm:flex-row gap-2">
                <Input
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="Unit name"
                  className="flex-1 h-8"
                  autoFocus
                />
                <Input
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  placeholder="Description (optional)"
                  className="flex-1 h-8"
                />
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={handleSaveEdit}
                    disabled={isSaving || !editName.trim()}
                  >
                    {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4 text-green-600" />}
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={handleCancelEdit}
                    disabled={isSaving}
                  >
                    <X className="w-4 h-4 text-red-500" />
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-foreground truncate">{unit.name}</span>
                    <span className="text-xs px-1.5 py-0.5 rounded bg-secondary text-muted-foreground">
                      {getLevelLabel(unit.level)}
                    </span>
                  </div>
                  {unit.description && (
                    <p className="text-xs text-muted-foreground truncate">{unit.description}</p>
                  )}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1 flex-shrink-0">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => handleEditUnit(unit)}
                    title="Edit unit"
                  >
                    <Pencil className="w-4 h-4 text-blue-600" />
                  </Button>
                  {canAddChild && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => handleAddChild(unit)}
                      title={`Add ${getNextLevel(unit.level)} under ${unit.name}`}
                    >
                      <Plus className="w-4 h-4 text-green-600" />
                    </Button>
                  )}
                  {unit.level !== "global" && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => handleDeleteUnit(unit)}
                      title="Delete unit"
                    >
                      <Trash2 className="w-4 h-4 text-red-500" />
                    </Button>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Render Children */}
          {isExpanded && hasChildren && (
            <div className="border-l-2 border-secondary ml-6">
              {renderUnitTree(unit.id, depth + 1)}
            </div>
          )}
        </div>
      );
    });
  };

  if (isLoading) {
    return (
      <Card className="card-white">
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Add Unit Form Modal */}
      {showForm && selectedParent && (
        <Card className="card-dark">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-white">
              <Plus className="w-5 h-5" />
              Add New {getLevelLabel(getNextLevel(selectedParent.level) || "")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-white/70">
              Adding under: <span className="font-medium text-white">{selectedParent.name}</span>
            </p>
            
            <div className="space-y-2">
              <Label className="text-white">Name *</Label>
              <Input
                value={newUnitName}
                onChange={(e) => setNewUnitName(e.target.value)}
                placeholder="Enter unit name"
                className="bg-white/10 border-white/20 text-white placeholder:text-white/50"
              />
            </div>

            <div className="space-y-2">
              <Label className="text-white">Description (Optional)</Label>
              <Textarea
                value={newUnitDescription}
                onChange={(e) => setNewUnitDescription(e.target.value)}
                placeholder="Enter description"
                className="bg-white/10 border-white/20 text-white placeholder:text-white/50"
                rows={2}
              />
            </div>

            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => setShowForm(false)}
                className="flex-1 bg-white/10 border-white/20 text-white hover:bg-white/20"
              >
                Cancel
              </Button>
              <Button
                variant="golden"
                onClick={handleCreateUnit}
                disabled={isSaving || !newUnitName.trim()}
                className="flex-1"
              >
                {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : "Create"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Units Tree */}
      <Card className="card-white">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building className="w-5 h-5 text-amber-500" />
            Unit Hierarchy
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Manage all organizational units. Click ✏️ to edit, + to add sub-units.
          </p>
        </CardHeader>
        <CardContent>
          <div className="max-h-[500px] overflow-y-auto">
            {units.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">
                No units found. The global unit should be created automatically.
              </p>
            ) : (
              renderUnitTree(null)
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}