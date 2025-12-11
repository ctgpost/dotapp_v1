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
  Globe, Flag, MapPin, Landmark, Home, Users, Pencil, X, Check, Search, GripVertical
} from "lucide-react";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  useSortable,
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

interface Unit {
  id: string;
  name: string;
  level: string;
  description: string | null;
  parent_id: string | null;
  display_order: number;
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

interface SortableUnitItemProps {
  unit: Unit;
  depth: number;
  hasChildren: boolean;
  isExpanded: boolean;
  isEditing: boolean;
  canAddChild: boolean;
  editName: string;
  editDescription: string;
  editParentId: string | null;
  isSaving: boolean;
  allUnits: Unit[];
  onToggleExpand: () => void;
  onEdit: () => void;
  onSaveEdit: () => void;
  onCancelEdit: () => void;
  onAddChild: () => void;
  onDelete: () => void;
  onEditNameChange: (value: string) => void;
  onEditDescriptionChange: (value: string) => void;
  onEditParentChange: (value: string | null) => void;
  getLevelIcon: (level: string) => React.ElementType;
  getLevelLabel: (level: string) => string;
}

function SortableUnitItem({
  unit,
  depth,
  hasChildren,
  isExpanded,
  isEditing,
  canAddChild,
  editName,
  editDescription,
  editParentId,
  isSaving,
  allUnits,
  onToggleExpand,
  onEdit,
  onSaveEdit,
  onCancelEdit,
  onAddChild,
  onDelete,
  onEditNameChange,
  onEditDescriptionChange,
  onEditParentChange,
  getLevelIcon,
  getLevelLabel,
}: SortableUnitItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: unit.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    marginLeft: `${depth * 20}px`,
    opacity: isDragging ? 0.5 : 1,
  };

  const LevelIcon = getLevelIcon(unit.level);

  return (
    <div ref={setNodeRef} style={style} className="select-none">
      <div 
        className={`flex items-center gap-2 py-3 px-4 rounded-lg transition-colors ${
          depth === 0 ? 'bg-amber-100 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-800' : 'bg-card hover:bg-secondary/50 border border-border'
        } ${isEditing ? 'ring-2 ring-amber-500' : ''} ${isDragging ? 'shadow-lg' : ''}`}
      >
        {/* Drag Handle */}
        {unit.level !== "global" && (
          <button
            {...attributes}
            {...listeners}
            className="p-1 rounded hover:bg-secondary cursor-grab active:cursor-grabbing"
          >
            <GripVertical className="w-4 h-4 text-muted-foreground" />
          </button>
        )}

        {/* Expand/Collapse Button */}
        <button
          onClick={onToggleExpand}
          className={`p-1 rounded hover:bg-secondary ${!hasChildren && 'invisible'}`}
        >
          {isExpanded ? (
            <ChevronDown className="w-4 h-4 text-foreground" />
          ) : (
            <ChevronRight className="w-4 h-4 text-foreground" />
          )}
        </button>

        {/* Level Icon */}
        <LevelIcon className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0" />

        {/* Unit Info or Edit Form */}
        {isEditing ? (
          <div className="flex-1 flex flex-col gap-2">
            <div className="flex flex-col sm:flex-row gap-2">
              <Input
                value={editName}
                onChange={(e) => onEditNameChange(e.target.value)}
                placeholder="Unit name"
                className="flex-1 h-9 bg-background border-border text-foreground"
                autoFocus
              />
              <Input
                value={editDescription}
                onChange={(e) => onEditDescriptionChange(e.target.value)}
                placeholder="Description (optional)"
                className="flex-1 h-9 bg-background border-border text-foreground"
              />
            </div>
            {unit.level !== "global" && (
              <div className="flex flex-col sm:flex-row gap-2 items-start sm:items-center">
                <Label className="text-sm text-muted-foreground whitespace-nowrap">Move to:</Label>
                <select
                  value={editParentId || ""}
                  onChange={(e) => onEditParentChange(e.target.value || null)}
                  className="flex-1 h-9 px-3 rounded-md border border-border bg-background text-foreground text-sm"
                >
                  {allUnits
                    .filter(u => {
                      // Can only move to units one level above
                      const targetLevelIndex = getLevelIndex(unit.level) - 1;
                      const parentLevel = UNIT_LEVELS[targetLevelIndex]?.value;
                      return u.level === parentLevel && u.id !== unit.id;
                    })
                    .map(u => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({getLevelLabel(u.level)})
                      </option>
                    ))}
                </select>
              </div>
            )}
            <div className="flex gap-1">
              <Button
                variant="default"
                size="sm"
                className="h-9 px-3 bg-green-600 hover:bg-green-700 text-white"
                onClick={onSaveEdit}
                disabled={isSaving || !editName.trim()}
              >
                {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              </Button>
              <Button
                variant="destructive"
                size="sm"
                className="h-9 px-3"
                onClick={onCancelEdit}
                disabled={isSaving}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-foreground">{unit.name}</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300 font-medium">
                  {getLevelLabel(unit.level)}
                </span>
              </div>
              {unit.description && (
                <p className="text-sm text-muted-foreground mt-0.5">{unit.description}</p>
              )}
            </div>

            {/* Actions */}
            <div className="flex items-center gap-1 flex-shrink-0">
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8 border-blue-300 hover:bg-blue-50 dark:hover:bg-blue-900/30"
                onClick={onEdit}
                title="Edit unit"
              >
                <Pencil className="w-4 h-4 text-blue-600" />
              </Button>
              {canAddChild && (
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8 border-green-300 hover:bg-green-50 dark:hover:bg-green-900/30"
                  onClick={onAddChild}
                  title={`Add sub-unit`}
                >
                  <Plus className="w-4 h-4 text-green-600" />
                </Button>
              )}
              {unit.level !== "global" && (
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8 border-red-300 hover:bg-red-50 dark:hover:bg-red-900/30"
                  onClick={onDelete}
                  title="Delete unit"
                >
                  <Trash2 className="w-4 h-4 text-red-500" />
                </Button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export function UnitManagement() {
  const [units, setUnits] = useState<Unit[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [expandedUnits, setExpandedUnits] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState("");
  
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
  const [editParentId, setEditParentId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    })
  );

  useEffect(() => {
    fetchUnits();
  }, []);

  const fetchUnits = async () => {
    setIsLoading(true);
    const { data, error } = await supabase
      .from("units")
      .select("id, name, level, description, parent_id, display_order")
      .order("display_order", { ascending: true })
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
    setEditParentId(unit.parent_id);
    setShowForm(false);
  };

  const handleCancelEdit = () => {
    setEditingUnit(null);
    setEditName("");
    setEditDescription("");
    setEditParentId(null);
  };

  const handleSaveEdit = async () => {
    if (!editingUnit || !editName.trim()) {
      toast({ title: "Error", description: "Please enter a unit name", variant: "destructive" });
      return;
    }

    setIsSaving(true);
    
    const updateData: { name: string; description: string | null; parent_id?: string | null } = {
      name: editName.trim(),
      description: editDescription.trim() || null,
    };

    // If parent changed, update parent_id
    if (editParentId !== editingUnit.parent_id && editingUnit.level !== "global") {
      updateData.parent_id = editParentId;
    }

    const { error } = await supabase
      .from("units")
      .update(updateData)
      .eq("id", editingUnit.id);

    if (error) {
      console.error("Error updating unit:", error);
      toast({ title: "Error", description: "Failed to update unit", variant: "destructive" });
    } else {
      const movedMessage = editParentId !== editingUnit.parent_id ? " and moved" : "";
      toast({ title: "Updated", description: `${editName} updated${movedMessage} successfully` });
      setEditingUnit(null);
      setEditName("");
      setEditDescription("");
      setEditParentId(null);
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

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    
    if (!over || active.id === over.id) return;

    const draggedUnit = units.find(u => u.id === active.id);
    const targetUnit = units.find(u => u.id === over.id);

    if (!draggedUnit || !targetUnit) return;

    // Only allow moving within same parent (reordering siblings)
    if (draggedUnit.parent_id !== targetUnit.parent_id) {
      toast({ 
        title: "Info", 
        description: "Units can only be reordered within the same level. Use edit to change parent.", 
      });
      return;
    }

    // Get all siblings and reorder them
    const siblings = units
      .filter(u => u.parent_id === draggedUnit.parent_id)
      .sort((a, b) => a.display_order - b.display_order);
    
    const oldIndex = siblings.findIndex(u => u.id === draggedUnit.id);
    const newIndex = siblings.findIndex(u => u.id === targetUnit.id);
    
    if (oldIndex === -1 || newIndex === -1) return;

    // Reorder the array
    const reorderedSiblings = [...siblings];
    reorderedSiblings.splice(oldIndex, 1);
    reorderedSiblings.splice(newIndex, 0, draggedUnit);

    // Update display_order for all affected units
    const updates = reorderedSiblings.map((unit, index) => ({
      id: unit.id,
      display_order: index + 1,
    }));

    // Optimistically update local state
    setUnits(prev => prev.map(u => {
      const update = updates.find(upd => upd.id === u.id);
      return update ? { ...u, display_order: update.display_order } : u;
    }));

    // Persist to database
    for (const update of updates) {
      const { error } = await supabase
        .from("units")
        .update({ display_order: update.display_order })
        .eq("id", update.id);
      
      if (error) {
        console.error("Error updating order:", error);
        toast({ title: "Error", description: "Failed to save order", variant: "destructive" });
        fetchUnits(); // Revert to DB state
        return;
      }
    }

    toast({ title: "Reordered", description: "Unit order saved" });
  };

  const getLevelIcon = (level: string) => {
    const levelInfo = UNIT_LEVELS.find(l => l.value === level);
    return levelInfo?.icon || Building;
  };

  const getLevelLabel = (level: string) => {
    const levelInfo = UNIT_LEVELS.find(l => l.value === level);
    return levelInfo?.label || level;
  };

  // Filter units based on search
  const getFilteredUnits = () => {
    if (!searchQuery.trim()) return units;
    
    const query = searchQuery.toLowerCase();
    const matchingIds = new Set<string>();
    
    // Find all matching units and their ancestors
    units.forEach(unit => {
      if (unit.name.toLowerCase().includes(query) || 
          unit.description?.toLowerCase().includes(query)) {
        matchingIds.add(unit.id);
        // Add all ancestors
        let currentUnit = unit;
        while (currentUnit.parent_id) {
          matchingIds.add(currentUnit.parent_id);
          const parent = units.find(u => u.id === currentUnit.parent_id);
          if (parent) currentUnit = parent;
          else break;
        }
      }
    });
    
    return units.filter(u => matchingIds.has(u.id));
  };

  const filteredUnits = getFilteredUnits();

  // Auto-expand all when searching
  useEffect(() => {
    if (searchQuery.trim()) {
      setExpandedUnits(new Set(filteredUnits.map(u => u.id)));
    }
  }, [searchQuery, filteredUnits.length]);

  const renderUnitTree = (parentId: string | null, depth: number = 0) => {
    const children = filteredUnits.filter(u => u.parent_id === parentId);
    
    return (
      <SortableContext items={children.map(c => c.id)} strategy={verticalListSortingStrategy}>
        {children.map(unit => {
          const hasChildren = filteredUnits.some(u => u.parent_id === unit.id);
          const isExpanded = expandedUnits.has(unit.id);
          const canAddChild = getLevelIndex(unit.level) < UNIT_LEVELS.length - 1;
          const isEditing = editingUnit?.id === unit.id;

          return (
            <div key={unit.id} className="mb-2">
              <SortableUnitItem
                unit={unit}
                depth={depth}
                hasChildren={hasChildren}
                isExpanded={isExpanded}
                isEditing={isEditing}
                canAddChild={canAddChild}
                editName={editName}
                editDescription={editDescription}
                editParentId={editParentId}
                isSaving={isSaving}
                allUnits={units}
                onToggleExpand={() => toggleExpand(unit.id)}
                onEdit={() => handleEditUnit(unit)}
                onSaveEdit={handleSaveEdit}
                onCancelEdit={handleCancelEdit}
                onAddChild={() => handleAddChild(unit)}
                onDelete={() => handleDeleteUnit(unit)}
                onEditNameChange={setEditName}
                onEditDescriptionChange={setEditDescription}
                onEditParentChange={setEditParentId}
                getLevelIcon={getLevelIcon}
                getLevelLabel={getLevelLabel}
              />

              {/* Render Children */}
              {isExpanded && hasChildren && (
                <div className="border-l-2 border-amber-200 dark:border-amber-800 ml-8 mt-2">
                  {renderUnitTree(unit.id, depth + 1)}
                </div>
              )}
            </div>
          );
        })}
      </SortableContext>
    );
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
      {/* Add Unit Form */}
      {showForm && selectedParent && (
        <Card className="bg-gradient-to-br from-slate-800 to-slate-900 border-slate-700">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 text-white text-lg">
              <Plus className="w-5 h-5 text-amber-400" />
              Add New {getLevelLabel(getNextLevel(selectedParent.level) || "")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="px-3 py-2 rounded-lg bg-slate-700/50 border border-slate-600">
              <p className="text-sm text-slate-300">
                Parent: <span className="font-semibold text-white">{selectedParent.name}</span>
              </p>
            </div>
            
            <div className="space-y-2">
              <Label className="text-slate-200 font-medium">Name *</Label>
              <Input
                value={newUnitName}
                onChange={(e) => setNewUnitName(e.target.value)}
                placeholder="Enter unit name"
                className="bg-slate-700 border-slate-600 text-white placeholder:text-slate-400 focus:border-amber-500 focus:ring-amber-500"
              />
            </div>

            <div className="space-y-2">
              <Label className="text-slate-200 font-medium">Description (Optional)</Label>
              <Textarea
                value={newUnitDescription}
                onChange={(e) => setNewUnitDescription(e.target.value)}
                placeholder="Enter description"
                className="bg-slate-700 border-slate-600 text-white placeholder:text-slate-400 focus:border-amber-500 focus:ring-amber-500"
                rows={2}
              />
            </div>

            <div className="flex gap-3 pt-2">
              <Button
                variant="outline"
                onClick={() => setShowForm(false)}
                className="flex-1 bg-transparent border-slate-500 text-slate-200 hover:bg-slate-700 hover:text-white"
              >
                Cancel
              </Button>
              <Button
                variant="golden"
                onClick={handleCreateUnit}
                disabled={isSaving || !newUnitName.trim()}
                className="flex-1"
              >
                {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : "Create Unit"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Search and Units Tree */}
      <Card className="card-white">
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Building className="w-5 h-5 text-amber-500" />
            Unit Hierarchy
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Manage all organizational units. Click ✏️ to edit, ➕ to add sub-units, drag to reorder.
          </p>
          
          {/* Search Input */}
          <div className="relative mt-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search units by name..."
              className="pl-10"
            />
          </div>
        </CardHeader>
        <CardContent>
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <div className="max-h-[500px] overflow-y-auto pr-2">
              {filteredUnits.length === 0 ? (
                <div className="text-center py-12">
                  <Building className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                  <p className="text-muted-foreground">
                    {searchQuery ? "No units match your search." : "No units found."}
                  </p>
                </div>
              ) : (
                renderUnitTree(null)
              )}
            </div>
          </DndContext>
        </CardContent>
      </Card>
    </div>
  );
}