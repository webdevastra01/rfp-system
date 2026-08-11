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
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  MoreHorizontal,
  Plus,
  Search,
  Car,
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
import { AssetVehiclesDialogProps, Vehicle } from "@/lib/interfaces";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export default function AssetVehiclesDialog({
  open,
  onOpenChange,
  vehicles: initialVehicles = [],
  onVehiclesChange,
}: AssetVehiclesDialogProps) {
  const supabase = createClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [vehicles, setVehicles] = useState<Vehicle[]>(initialVehicles);
  const [formOpen, setFormOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);

  useEffect(() => {
    setVehicles(initialVehicles);
  }, [initialVehicles]);

  const [formData, setFormData] = useState<Partial<Vehicle>>({
    plate_number: "",
    car_type: "",
    owners_first_name: "",
    owners_last_name: "",
  });

  const query = (searchQuery ?? "").toString().toLowerCase();

  const filteredVehicles = (vehicles ?? []).filter((v) =>
    [v.plate_number, v.car_type, v.owners_first_name, v.owners_last_name].some(
      (field) =>
        String(field ?? "")
          .toLowerCase()
          .includes(query),
    ),
  );

  const updateVehicles = (newVehicles: Vehicle[]) => {
    setVehicles(newVehicles);
    onVehiclesChange?.(newVehicles);
  };

  const handleRemove = async (vehicle_id: string) => {
    const vehicleToDelete = vehicles.find((v) => v.vehicle_id === vehicle_id);
    const vehicleIdentifier =
      vehicleToDelete?.plate_number || vehicleToDelete?.car_type || "Vehicle";

    const { error } = await supabase
      .from("vehicles")
      .delete()
      .eq("vehicle_id", vehicle_id);

    if (error) {
      console.error("Error deleting vehicle:", error);
      toast.error("Failed to delete vehicle", {
        description:
          error.message || "An error occurred while deleting the vehicle.",
      });
      return;
    }

    const newVehicles = vehicles.filter((v) => v.vehicle_id !== vehicle_id);
    updateVehicles(newVehicles);

    toast.success("Vehicle deleted successfully", {
      description: `${vehicleIdentifier} has been removed.`,
    });
  };

  const handleOpenForm = (vehicle?: Vehicle) => {
    if (vehicle) {
      setEditingVehicle(vehicle);
      setFormData(vehicle);
    } else {
      setEditingVehicle(null);
      setFormData({
        plate_number: "",
        car_type: "",
        owners_first_name: "",
        owners_last_name: "",
      });
    }
    setFormOpen(true);
  };

  const handleCloseForm = () => {
    setFormOpen(false);
    setEditingVehicle(null);
    setFormData({
      plate_number: "",
      car_type: "",
      owners_first_name: "",
      owners_last_name: "",
    });
  };

  async function createAssetVehicle({
    plate_number,
    car_type,
    owners_first_name,
    owners_last_name,
  }: Vehicle) {
    const { data, error } = await supabase
      .from("vehicles")
      .insert({
        plate_number,
        car_type,
        owners_first_name,
        owners_last_name,
      })
      .select()
      .single();

    if (error) {
      console.error("Error creating vehicle:", error);
      toast.error("Failed to create vehicle", {
        description:
          error.message || "An error occurred while creating the vehicle.",
      });
      return;
    }

    const newVehicles = [...vehicles, data];
    updateVehicles(newVehicles);

    toast.success("Vehicle created successfully", {
      description: `${plate_number} (${car_type}) has been added for ${owners_first_name} ${owners_last_name}.`,
    });
  }

  async function updateAssetVehicle({
    plate_number,
    car_type,
    owners_first_name,
    owners_last_name,
  }: Vehicle) {
    if (!editingVehicle) return;

    const previousPlate = editingVehicle.plate_number;
    const previousType = editingVehicle.car_type;

    const { data, error } = await supabase
      .from("vehicles")
      .update({
        plate_number,
        car_type,
        owners_first_name,
        owners_last_name,
      })
      .eq("vehicle_id", editingVehicle.vehicle_id)
      .select()
      .single();

    if (error) {
      console.error("Error updating vehicle:", error);
      toast.error("Failed to update vehicle", {
        description:
          error.message || "An error occurred while updating the vehicle.",
      });
      return;
    }

    const newVehicles = vehicles.map((v) =>
      v.vehicle_id === editingVehicle.vehicle_id ? data : v,
    );

    updateVehicles(newVehicles);

    const plateChanged = previousPlate !== plate_number;
    const typeChanged = previousType !== car_type;

    let description: string;
    if (plateChanged && typeChanged) {
      description = `${previousPlate} (${previousType}) has been updated to ${plate_number} (${car_type}).`;
    } else if (plateChanged) {
      description = `Plate number changed from ${previousPlate} to ${plate_number}.`;
    } else if (typeChanged) {
      description = `Vehicle type changed from ${previousType} to ${car_type}.`;
    } else {
      description = `${plate_number} (${car_type}) has been updated.`;
    }

    toast.success("Vehicle updated successfully", {
      description,
    });
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (
      !formData.plate_number ||
      !formData.car_type ||
      !formData.owners_first_name ||
      !formData.owners_last_name
    )
      return;

    if (editingVehicle) {
      await updateAssetVehicle(formData as Vehicle);
    } else {
      await createAssetVehicle(formData as Vehicle);
    }

    handleCloseForm();
  };

  const getOwnerFullName = (vehicle: Vehicle) => {
    return `${vehicle.owners_first_name} ${vehicle.owners_last_name}`.trim();
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-225 lg:max-w-250 w-full max-h-[90vh] p-0 gap-0 flex flex-col overflow-hidden border border-slate-200 rounded-md shadow-sm">
          <DialogHeader className="px-6 py-5 border-b border-slate-200 bg-white shrink-0">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-md bg-slate-100 border border-slate-200">
                <Car className="h-5 w-5 text-slate-700" />
              </div>
              <div>
                <DialogTitle className="text-xl font-semibold text-slate-900 tracking-tight">
                  Asset Vehicles
                </DialogTitle>
                <DialogDescription className="text-sm text-slate-500 mt-0.5">
                  Track and manage company or partner vehicles registered as
                  assets
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="p-6 space-y-4 overflow-y-auto flex-1 bg-slate-50">
            {/* Header Actions */}
            <div className="flex items-center justify-between gap-3">
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <Input
                  placeholder="Search vehicles..."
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
                Add Vehicle
              </Button>
            </div>

            {/* Vehicles Table */}
            <div className="border border-slate-200 rounded-md overflow-hidden bg-white">
              {/* <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-semibold text-slate-900 uppercase tracking-wider">
                    Vehicle Assets
                  </h4>
                  <Badge
                    variant="outline"
                    className="text-[10px] font-medium uppercase tracking-wider border-slate-300 text-slate-600 bg-white"
                  >
                    {vehicles.length}
                  </Badge>
                </div>
                <p className="text-xs text-slate-400">
                  Company, partner, and rental vehicles
                </p>
              </div> */}

              <div className="overflow-x-auto">
                <Table className="border-collapse">
                  <TableHeader>
                    <TableRow className="bg-slate-100 border-b border-slate-300 hover:bg-transparent">
                      {/* <TableHead className="h-8 px-3 text-[10px] font-semibold text-slate-600 uppercase tracking-wider border-r border-slate-200">
                        Vehicle ID
                      </TableHead> */}
                      <TableHead className="h-8 px-3 text-[10px] font-semibold text-slate-600 uppercase tracking-wider border-r border-slate-200">
                        Plate Number
                      </TableHead>
                      <TableHead className="h-8 px-3 text-[10px] font-semibold text-slate-600 uppercase tracking-wider border-r border-slate-200">
                        Type
                      </TableHead>
                      <TableHead className="h-8 px-3 text-[10px] font-semibold text-slate-600 uppercase tracking-wider border-r border-slate-200">
                        Owner
                      </TableHead>
                      <TableHead className="h-8 px-3 text-[10px] font-semibold text-slate-600 uppercase tracking-wider w-20 text-center">
                        Actions
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredVehicles.length === 0 ? (
                      <TableRow className="hover:bg-transparent">
                        <TableCell colSpan={5} className="h-32 text-center">
                          <div className="flex flex-col items-center gap-2 text-slate-400">
                            <div className="flex h-10 w-10 items-center justify-center rounded-md border border-slate-200 bg-slate-50">
                              <Car className="h-4 w-4 text-slate-400" />
                            </div>
                            <p className="text-sm font-medium text-slate-600">
                              No vehicles found
                            </p>
                            <p className="text-xs text-slate-400">
                              Try adjusting your search
                            </p>
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredVehicles.map((vehicle, idx) => (
                        <TableRow
                          key={vehicle.vehicle_id}
                          className={cn(
                            "border-b border-slate-100 last:border-0 transition-colors",
                            idx % 2 === 0 ? "bg-white" : "bg-slate-50/70",
                            "hover:bg-slate-100/80",
                          )}
                        >
                          {/* <TableCell className="px-3 py-1.5 border-r border-slate-100">
                            <span className="font-mono text-xs font-medium text-slate-900 tabular-nums">
                              {vehicle.vehicle_id}
                            </span>
                          </TableCell> */}
                          <TableCell className="px-3 py-1.5 border-r border-slate-100">
                            <span className="font-mono text-xs font-medium text-slate-900 tabular-nums uppercase">
                              {vehicle.plate_number}
                            </span>
                          </TableCell>
                          <TableCell className="px-3 py-1.5 border-r border-slate-100">
                            <Badge
                              variant="outline"
                              className="text-[10px] font-medium uppercase tracking-wider border-slate-300 text-slate-600 bg-slate-50"
                            >
                              {vehicle.car_type}
                            </Badge>
                          </TableCell>
                          <TableCell className="px-3 py-1.5 border-r border-slate-100">
                            <span className="text-xs font-medium text-slate-900">
                              {getOwnerFullName(vehicle)}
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
                                  onClick={() => handleOpenForm(vehicle)}
                                >
                                  <Pencil className="h-3.5 w-3.5 mr-2 text-slate-500" />
                                  Edit
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  className="text-xs text-rose-700 cursor-pointer focus:bg-rose-50 focus:text-rose-800"
                                  onClick={() =>
                                    handleRemove(vehicle.vehicle_id)
                                  }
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

      {/* Add/Edit Vehicle Form Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-120 border border-slate-200 rounded-md shadow-sm p-0 gap-0">
          <DialogHeader className="px-6 py-5 border-b border-slate-200 bg-white rounded-t-sm">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-md bg-slate-100 border border-slate-200">
                {editingVehicle ? (
                  <Pencil className="h-4 w-4 text-slate-700" />
                ) : (
                  <Plus className="h-4 w-4 text-slate-700" />
                )}
              </div>
              <div>
                <DialogTitle className="text-lg font-semibold text-slate-900">
                  {editingVehicle ? "Edit Vehicle" : "Add New Vehicle"}
                </DialogTitle>
                <DialogDescription className="text-sm text-slate-500 mt-0.5">
                  {editingVehicle
                    ? "Update the vehicle details below"
                    : "Fill in the details to register a new vehicle"}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <form
            onSubmit={handleSubmit}
            className="p-6 space-y-4 bg-gray-100 rounded-b-sm"
          >
            <div className="space-y-1.5">
              <Label
                htmlFor="plate_number"
                className="text-xs font-medium text-slate-700 uppercase tracking-wider"
              >
                Plate Number
              </Label>
              <Input
                id="plate_number"
                placeholder="e.g., ABC-1234"
                value={formData.plate_number}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    plate_number: e.target.value,
                  }))
                }
                className="h-9 bg-white border-slate-200 text-sm font-mono uppercase focus-visible:ring-1 focus-visible:ring-slate-800 focus-visible:border-slate-800"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="car_type"
                className="text-xs font-medium text-slate-700 uppercase tracking-wider"
              >
                Car Type
              </Label>
              <Input
                id="car_type"
                placeholder="e.g., Company, Partner, Rental"
                value={formData.car_type}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    car_type: e.target.value,
                  }))
                }
                className="h-9 bg-white border-slate-200 text-sm focus-visible:ring-1 focus-visible:ring-slate-800 focus-visible:border-slate-800"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label
                  htmlFor="owners_first_name"
                  className="text-xs font-medium text-slate-700 uppercase tracking-wider"
                >
                  First Name
                </Label>
                <Input
                  id="owners_first_name"
                  placeholder="e.g., John"
                  value={formData.owners_first_name}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      owners_first_name: e.target.value,
                    }))
                  }
                  className="h-9 bg-white border-slate-200 text-sm focus-visible:ring-1 focus-visible:ring-slate-800 focus-visible:border-slate-800"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="owners_last_name"
                  className="text-xs font-medium text-slate-700 uppercase tracking-wider"
                >
                  Last Name
                </Label>
                <Input
                  id="owners_last_name"
                  placeholder="e.g., Doe"
                  value={formData.owners_last_name}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      owners_last_name: e.target.value,
                    }))
                  }
                  className="h-9 bg-white border-slate-200 text-sm focus-visible:ring-1 focus-visible:ring-slate-800 focus-visible:border-slate-800"
                  required
                />
              </div>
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
                {editingVehicle ? (
                  <>
                    <Pencil className="h-3.5 w-3.5 mr-1.5" />
                    Update Vehicle
                  </>
                ) : (
                  <>
                    <Plus className="h-3.5 w-3.5 mr-1.5" />
                    Add Vehicle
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
