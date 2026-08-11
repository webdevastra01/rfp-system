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
  Store,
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
import { SuppliersDialogProps, Vendor } from "@/lib/interfaces";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export default function SuppliersDialog({
  open,
  onOpenChange,
  vendors: initialVendors = [],
  onVendorsChange,
}: SuppliersDialogProps) {
  const supabase = createClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [vendors, setVendors] = useState<Vendor[]>(initialVendors);
  const [formOpen, setFormOpen] = useState(false);
  const [editingVendor, setEditingVendor] = useState<Vendor | null>(null);

  useEffect(() => {
    setVendors(initialVendors);
  }, [initialVendors]);

  const [formData, setFormData] = useState<Partial<Vendor>>({
    name: "",
    contact_person: "",
    payment_terms: "",
  });

  const query = (searchQuery ?? "").toString().toLowerCase();

  const filteredVendors = (vendors ?? []).filter((v) =>
    [v.name, v.vendor_id, v.contact_person].some((field) =>
      String(field ?? "")
        .toLowerCase()
        .includes(query),
    ),
  );

  const updateVendors = (newVendors: Vendor[]) => {
    setVendors(newVendors);
    onVendorsChange?.(newVendors);
  };

  const handleRemove = async (vendor_id: string) => {
    const vendorToDelete = vendors.find((v) => v.vendor_id === vendor_id);
    const vendorName = vendorToDelete?.name || "Vendor";

    const { error } = await supabase
      .from("vendors")
      .delete()
      .eq("vendor_id", vendor_id);

    if (error) {
      console.error("Error deleting vendor:", error);
      toast.error("Failed to delete vendor", {
        description:
          error.message || "An error occurred while deleting the vendor.",
      });
      return;
    }

    const newVendors = vendors.filter((v) => v.vendor_id !== vendor_id);
    updateVendors(newVendors);

    toast.success("Vendor deleted successfully", {
      description: `${vendorName} has been removed.`,
    });
  };

  const handleOpenForm = (vendor?: Vendor) => {
    if (vendor) {
      setEditingVendor(vendor);
      setFormData(vendor);
    } else {
      setEditingVendor(null);
      setFormData({
        name: "",
        contact_person: "",
        payment_terms: "",
      });
    }
    setFormOpen(true);
  };

  const handleCloseForm = () => {
    setFormOpen(false);
    setEditingVendor(null);
    setFormData({
      name: "",
      contact_person: "",
      payment_terms: "",
    });
  };

  async function createVendor() {
    const { data, error } = await supabase
      .from("vendors")
      .insert({
        name: formData.name,
        contact_person: formData.contact_person,
        payment_terms: formData.payment_terms,
      })
      .select()
      .single();

    if (error) {
      console.error("Error creating vendor:", error);
      toast.error("Failed to create vendor", {
        description:
          error.message || "An error occurred while creating the vendor.",
      });
      return;
    }

    const newVendors = [...vendors, data];
    updateVendors(newVendors);

    toast.success("Vendor created successfully", {
      description: `${formData.name} has been added with ${formData.payment_terms} payment terms.`,
    });
  }

  async function updateVendor() {
    if (!editingVendor) return;

    const previousName = editingVendor.name;
    const previousContact = editingVendor.contact_person;
    const previousTerms = editingVendor.payment_terms;

    const { data, error } = await supabase
      .from("vendors")
      .update({
        name: formData.name,
        contact_person: formData.contact_person,
        payment_terms: formData.payment_terms,
      })
      .eq("vendor_id", editingVendor.vendor_id)
      .select()
      .single();

    if (error) {
      console.error("Error updating vendor:", error);
      toast.error("Failed to update vendor", {
        description:
          error.message || "An error occurred while updating the vendor.",
      });
      return;
    }

    const newVendors = vendors.map((v) =>
      v.vendor_id === editingVendor.vendor_id ? data : v,
    );

    updateVendors(newVendors);

    const nameChanged = previousName !== formData.name;
    const contactChanged = previousContact !== formData.contact_person;
    const termsChanged = previousTerms !== formData.payment_terms;

    let description: string;
    if (nameChanged) {
      description = `${previousName} has been renamed to ${formData.name}.`;
    } else if (contactChanged && termsChanged) {
      description = `${formData.name} contact and payment terms have been updated.`;
    } else if (contactChanged) {
      description = `${formData.name} contact person has been updated.`;
    } else if (termsChanged) {
      description = `${formData.name} payment terms changed to ${formData.payment_terms}.`;
    } else {
      description = `${formData.name} has been updated.`;
    }

    toast.success("Vendor updated successfully", {
      description,
    });
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name) return;

    if (editingVendor) {
      await updateVendor();
    } else {
      await createVendor();
    }

    handleCloseForm();
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-200 lg:max-w-225 w-full max-h-[90vh] p-0 gap-0 flex flex-col overflow-hidden border border-slate-200 rounded-md shadow-sm">
          <DialogHeader className="px-6 py-5 border-b border-slate-200 bg-white shrink-0">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-md bg-slate-100 border border-slate-200">
                <Store className="h-5 w-5 text-slate-700" />
              </div>
              <div>
                <DialogTitle className="text-xl font-semibold text-slate-900 tracking-tight">
                  Suppliers & Vendors
                </DialogTitle>
                <DialogDescription className="text-sm text-slate-500 mt-0.5">
                  Manage supplier and vendor records, contacts, and payment
                  terms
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
                  placeholder="Search vendors..."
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
                Add Vendor
              </Button>
            </div>

            {/* Vendors Table */}
            <div className="border border-slate-200 rounded-md overflow-hidden bg-white">
              {/* <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-semibold text-slate-900 uppercase tracking-wider">
                    Vendor Directory
                  </h4>
                  <Badge
                    variant="outline"
                    className="text-[10px] font-medium uppercase tracking-wider border-slate-300 text-slate-600 bg-white"
                  >
                    {vendors.length}
                  </Badge>
                </div>
                <p className="text-xs text-slate-400">
                  Active suppliers and vendor partners
                </p>
              </div> */}

              <div className="overflow-x-auto">
                <Table className="border-collapse">
                  <TableHeader>
                    <TableRow className="bg-slate-100 border-b border-slate-300 hover:bg-transparent">
                      {/* <TableHead className="h-8 px-3 text-[10px] font-semibold text-slate-600 uppercase tracking-wider border-r border-slate-200">
                        Vendor ID
                      </TableHead> */}
                      <TableHead className="h-8 px-3 text-[10px] font-semibold text-slate-600 uppercase tracking-wider border-r border-slate-200">
                        Company Name
                      </TableHead>
                      <TableHead className="h-8 px-3 text-[10px] font-semibold text-slate-600 uppercase tracking-wider border-r border-slate-200">
                        Contact Person
                      </TableHead>
                      <TableHead className="h-8 px-3 text-[10px] font-semibold text-slate-600 uppercase tracking-wider border-r border-slate-200">
                        Payment Terms
                      </TableHead>
                      <TableHead className="h-8 px-3 text-[10px] font-semibold text-slate-600 uppercase tracking-wider w-20 text-center">
                        Actions
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredVendors.length === 0 ? (
                      <TableRow className="hover:bg-transparent">
                        <TableCell colSpan={5} className="h-32 text-center">
                          <div className="flex flex-col items-center gap-2 text-slate-400">
                            <div className="flex h-10 w-10 items-center justify-center rounded-md border border-slate-200 bg-slate-50">
                              <Store className="h-4 w-4 text-slate-400" />
                            </div>
                            <p className="text-sm font-medium text-slate-600">
                              No vendors found
                            </p>
                            <p className="text-xs text-slate-400">
                              Try adjusting your search
                            </p>
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredVendors.map((vendor, idx) => (
                        <TableRow
                          key={vendor.vendor_id}
                          className={cn(
                            "border-b border-slate-100 last:border-0 transition-colors",
                            idx % 2 === 0 ? "bg-white" : "bg-slate-50/70",
                            "hover:bg-slate-100/80",
                          )}
                        >
                          {/* <TableCell className="px-3 py-1.5 border-r border-slate-100">
                            <span className="font-mono text-xs font-medium text-slate-900 tabular-nums">
                              {vendor.vendor_id}
                            </span>
                          </TableCell> */}
                          <TableCell className="px-3 py-1.5 border-r border-slate-100">
                            <span className="text-xs font-medium text-slate-900">
                              {vendor.name}
                            </span>
                          </TableCell>
                          <TableCell className="px-3 py-1.5 border-r border-slate-100">
                            <span className="text-xs text-slate-700">
                              {vendor.contact_person || "—"}
                            </span>
                          </TableCell>
                          <TableCell className="px-3 py-1.5 border-r border-slate-100">
                            {vendor.payment_terms ? (
                              <Badge
                                variant="outline"
                                className="text-[10px] font-medium uppercase tracking-wider border-slate-300 text-slate-600 bg-slate-50"
                              >
                                {vendor.payment_terms}
                              </Badge>
                            ) : (
                              <span className="text-xs text-slate-400">—</span>
                            )}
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
                                  onClick={() => handleOpenForm(vendor)}
                                >
                                  <Pencil className="h-3.5 w-3.5 mr-2 text-slate-500" />
                                  Edit
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  className="text-xs text-rose-700 cursor-pointer focus:bg-rose-50 focus:text-rose-800"
                                  onClick={() => handleRemove(vendor.vendor_id)}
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

      {/* Add/Edit Vendor Form Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-120 border border-slate-200 rounded-md shadow-sm p-0 gap-0">
          <DialogHeader className="px-6 py-5 border-b border-slate-200 bg-white rounded-t-sm">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-md bg-slate-100 border border-slate-200">
                {editingVendor ? (
                  <Pencil className="h-4 w-4 text-slate-700" />
                ) : (
                  <Plus className="h-4 w-4 text-slate-700" />
                )}
              </div>
              <div>
                <DialogTitle className="text-lg font-semibold text-slate-900">
                  {editingVendor ? "Edit Vendor" : "Add New Vendor"}
                </DialogTitle>
                <DialogDescription className="text-sm text-slate-500 mt-0.5">
                  {editingVendor
                    ? "Update the vendor details below"
                    : "Fill in the details to register a new vendor"}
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
                htmlFor="name"
                className="text-xs font-medium text-slate-700 uppercase tracking-wider"
              >
                Company Name
              </Label>
              <Input
                id="name"
                placeholder="e.g., TechSupply Co."
                value={formData.name}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, name: e.target.value }))
                }
                className="h-9 bg-white border-slate-200 text-sm focus-visible:ring-1 focus-visible:ring-slate-800 focus-visible:border-slate-800"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="contact_person"
                className="text-xs font-medium text-slate-700 uppercase tracking-wider"
              >
                Contact Person
              </Label>
              <Input
                id="contact_person"
                placeholder="e.g., Sarah Johnson"
                value={formData.contact_person}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    contact_person: e.target.value,
                  }))
                }
                className="h-9 bg-white border-slate-200 text-sm focus-visible:ring-1 focus-visible:ring-slate-800 focus-visible:border-slate-800"
              />
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="payment_terms"
                className="text-xs font-medium text-slate-700 uppercase tracking-wider"
              >
                Payment Terms
              </Label>
              <Input
                id="payment_terms"
                placeholder="e.g., Net 30, Due on Receipt"
                value={formData.payment_terms || ""}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    payment_terms: e.target.value,
                  }))
                }
                className="h-9 bg-white border-slate-200 text-sm focus-visible:ring-1 focus-visible:ring-slate-800 focus-visible:border-slate-800"
              />
            </div>

            <DialogFooter className="gap-2 pt-2">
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
                {editingVendor ? (
                  <>
                    <Pencil className="h-3.5 w-3.5 mr-1.5" />
                    Update Vendor
                  </>
                ) : (
                  <>
                    <Plus className="h-3.5 w-3.5 mr-1.5" />
                    Add Vendor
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
