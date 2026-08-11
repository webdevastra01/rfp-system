"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  MoreHorizontal,
  Plus,
  Search,
  Ruler,
  Trash2,
  Pencil,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import React, { useState, useEffect } from "react";
import { Unit, UnitsDialogProps } from "@/lib/interfaces";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export default function UnitsDialog({
  open,
  onOpenChange,
  units: initialUnits = [],
  onUnitsChange,
}: UnitsDialogProps) {
  const supabase = createClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [units, setUnits] = useState<Unit[]>(initialUnits);
  const [formOpen, setFormOpen] = useState(false);
  const [editingUnit, setEditingUnit] = useState<Unit | null>(null);
  const [unitName, setUnitName] = useState("");

  useEffect(() => {
    setUnits(initialUnits);
  }, [initialUnits]);

  const query = (searchQuery ?? "").toString().toLowerCase();

  const filteredUnits = (units ?? []).filter((u) =>
    [u.name, u.unit_id].some((field) =>
      String(field ?? "")
        .toLowerCase()
        .includes(query),
    ),
  );

  const updateUnits = (newUnits: Unit[]) => {
    setUnits(newUnits);
    onUnitsChange?.(newUnits);
  };

  const handleRemove = async (unit_id: string) => {
    const unitToDelete = units.find((u) => u.unit_id === unit_id);
    const name = unitToDelete?.name || "Unit";

    const { error } = await supabase
      .from("units")
      .delete()
      .eq("unit_id", unit_id);

    if (error) {
      console.error("Error deleting unit:", error);
      toast.error("Failed to delete unit", {
        description:
          error.message || "An error occurred while deleting the unit.",
      });
      return;
    }

    const newUnits = units.filter((u) => u.unit_id !== unit_id);
    updateUnits(newUnits);

    toast.success("Unit deleted successfully", {
      description: `${name} has been removed.`,
    });
  };

  const handleOpenForm = (unit?: Unit) => {
    if (unit) {
      setEditingUnit(unit);
      setUnitName(unit.name);
    } else {
      setEditingUnit(null);
      setUnitName("");
    }
    setFormOpen(true);
  };

  const handleCloseForm = () => {
    setFormOpen(false);
    setEditingUnit(null);
    setUnitName("");
  };

  async function createUnit(name: string) {
    const { data, error } = await supabase
      .from("units")
      .insert({ name })
      .select()
      .single();

    if (error) {
      console.error("Error creating unit:", error);
      toast.error("Failed to create unit", {
        description:
          error.message || "An error occurred while creating the unit.",
      });
      return;
    }

    const newUnits = [...units, data];
    updateUnits(newUnits);

    toast.success("Unit created successfully", {
      description: `${name} has been added.`,
    });
  }

  async function updateUnit(name: string) {
    if (!editingUnit) return;

    const previousName = editingUnit.name;

    const { data, error } = await supabase
      .from("units")
      .update({ name })
      .eq("unit_id", editingUnit.unit_id)
      .select()
      .single();

    if (error) {
      console.error("Error updating unit:", error);
      toast.error("Failed to update unit", {
        description:
          error.message || "An error occurred while updating the unit.",
      });
      return;
    }

    const newUnits = units.map((u) =>
      u.unit_id === editingUnit.unit_id ? data : u,
    );

    updateUnits(newUnits);

    const nameChanged = previousName !== name;
    toast.success("Unit updated successfully", {
      description: nameChanged
        ? `${previousName} has been renamed to ${name}.`
        : `${name} has been updated.`,
    });
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!unitName) return;

    if (editingUnit) {
      await updateUnit(unitName);
    } else {
      await createUnit(unitName);
    }

    handleCloseForm();
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-175 lg:max-w-200 w-full max-h-[90vh] p-0 gap-0 flex flex-col overflow-hidden border border-slate-200 rounded-md shadow-sm">
          <DialogHeader className="px-6 py-5 border-b border-slate-200 bg-white shrink-0">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-md bg-slate-100 border border-slate-200">
                <Ruler className="h-5 w-5 text-slate-700" />
              </div>
              <div>
                <DialogTitle className="text-xl font-semibold text-slate-900 tracking-tight">
                  Units
                </DialogTitle>
                <DialogDescription className="text-sm text-slate-500 mt-0.5">
                  Manage units of measurement for products, services, and
                  inventory
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="p-6 space-y-4 overflow-y-auto flex-1 bg-gray-100">
            {/* Header Actions */}
            <div className="flex items-center justify-between gap-3">
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <Input
                  placeholder="Search units..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 h-8 text-xs bg-white border-slate-200 focus-visible:ring-1 focus-visible:ring-slate-800 focus-visible:border-slate-800"
                />
              </div>
              <Button
                className="h-8 bg-slate-900 hover:bg-slate-800 text-white text-xs shadow-sm transition-all duration-200"
                onClick={() => handleOpenForm()}
              >
                <Plus className="h-3.5 w-3.5 mr-1.5" />
                Add Unit
              </Button>
            </div>

            {/* Units Table */}
            <div className="border border-slate-200 rounded-md overflow-hidden bg-white">
              {/* <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-semibold text-slate-900 uppercase tracking-wider">
                    Measurement Units
                  </h4>
                  <Badge
                    variant="outline"
                    className="text-[10px] font-medium uppercase tracking-wider border-slate-300 text-slate-600 bg-white"
                  >
                    {units.length}
                  </Badge>
                </div>
                <p className="text-xs text-slate-400">
                  Units for inventory, products, and services
                </p>
              </div> */}

              <div className="overflow-x-auto">
                <Table className="border-collapse">
                  <TableHeader>
                    <TableRow className="bg-slate-100 border-b border-slate-300 hover:bg-transparent">
                      {/* <TableHead className="h-8 px-3 text-[10px] font-semibold text-slate-600 uppercase tracking-wider border-r border-slate-200">
                        Unit ID
                      </TableHead> */}
                      <TableHead className="h-8 px-3 text-[10px] font-semibold text-slate-600 uppercase tracking-wider border-r border-slate-200">
                        Unit Name
                      </TableHead>
                      <TableHead className="h-8 px-3 text-[10px] font-semibold text-slate-600 uppercase tracking-wider w-20 text-center">
                        Actions
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredUnits.length === 0 ? (
                      <TableRow className="hover:bg-transparent">
                        <TableCell colSpan={3} className="h-32 text-center">
                          <div className="flex flex-col items-center gap-2 text-slate-400">
                            <div className="flex h-10 w-10 items-center justify-center rounded-md border border-slate-200 bg-slate-50">
                              <Ruler className="h-4 w-4 text-slate-400" />
                            </div>
                            <p className="text-sm font-medium text-slate-600">
                              No units found
                            </p>
                            <p className="text-xs text-slate-400">
                              Try adjusting your search
                            </p>
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredUnits.map((unit, idx) => (
                        <TableRow
                          key={unit.unit_id}
                          className={cn(
                            "border-b border-slate-100 last:border-0 transition-colors",
                            idx % 2 === 0 ? "bg-white" : "bg-slate-50/70",
                            "hover:bg-slate-100/80",
                          )}
                        >
                          {/* <TableCell className="px-3 py-1.5 border-r border-slate-100">
                            <span className="font-mono text-xs font-medium text-slate-900 tabular-nums">
                              {unit.unit_id}
                            </span>
                          </TableCell> */}
                          <TableCell className="px-3 py-1.5 border-r border-slate-100">
                            <span className="text-xs font-medium text-slate-900">
                              {unit.name}
                            </span>
                          </TableCell>
                          <TableCell className="px-3 py-1.5 text-center">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                                >
                                  <MoreHorizontal className="h-3.5 w-3.5" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent
                                align="end"
                                className="w-36 border-slate-200 shadow-sm"
                              >
                                <DropdownMenuLabel className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                                  Actions
                                </DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  className="text-xs text-slate-700 cursor-pointer focus:bg-slate-50 focus:text-slate-900"
                                  onClick={() => handleOpenForm(unit)}
                                >
                                  <Pencil className="h-3.5 w-3.5 mr-2 text-slate-500" />
                                  Edit
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  className="text-xs text-rose-700 cursor-pointer focus:bg-rose-50 focus:text-rose-800"
                                  onClick={() => handleRemove(unit.unit_id)}
                                >
                                  <Trash2 className="h-3.5 w-3.5 mr-2" />
                                  Remove
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Add/Edit Unit Form Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-120 border border-slate-200 rounded-md shadow-sm p-0 gap-0">
          <DialogHeader className="px-6 py-5 border-b border-slate-200 bg-white rounded-t-sm">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-md bg-slate-100 border border-slate-200">
                {editingUnit ? (
                  <Pencil className="h-4 w-4 text-slate-700" />
                ) : (
                  <Plus className="h-4 w-4 text-slate-700" />
                )}
              </div>
              <div>
                <DialogTitle className="text-lg font-semibold text-slate-900">
                  {editingUnit ? "Edit Unit" : "Add New Unit"}
                </DialogTitle>
                <DialogDescription className="text-sm text-slate-500 mt-0.5">
                  {editingUnit
                    ? "Update the unit details below"
                    : "Fill in the details to create a new measurement unit"}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <form
            onSubmit={handleSubmit}
            className="p-6 space-y-4 bg-slate-50 rounded-b-sm"
          >
            <div className="space-y-1.5">
              <Label
                htmlFor="name"
                className="text-xs font-medium text-slate-700 uppercase tracking-wider"
              >
                Unit Name
              </Label>
              <Input
                id="name"
                placeholder="e.g., Kilogram"
                value={unitName}
                onChange={(e) => setUnitName(e.target.value)}
                className="h-9 bg-white border-slate-200 text-sm focus-visible:ring-1 focus-visible:ring-slate-800 focus-visible:border-slate-800"
                required
              />
            </div>

            <DialogFooter className="gap-2 pt-2 -mb-6.5 -mx-6.5">
              <Button
                type="button"
                variant="outline"
                onClick={handleCloseForm}
                className="h-9 border-slate-200 text-slate-700 hover:bg-white hover:border-slate-300 transition-all duration-200"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="h-9 bg-slate-900 hover:bg-slate-800 text-white transition-all duration-200"
              >
                {editingUnit ? (
                  <>
                    <Pencil className="h-3.5 w-3.5 mr-1.5" />
                    Update Unit
                  </>
                ) : (
                  <>
                    <Plus className="h-3.5 w-3.5 mr-1.5" />
                    Add Unit
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
