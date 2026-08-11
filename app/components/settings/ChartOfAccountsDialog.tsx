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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  MoreHorizontal,
  Plus,
  Search,
  BookOpen,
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
import { Account, ChartOfAccountsDialogProps } from "@/lib/interfaces";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export default function ChartOfAccountsDialog({
  open,
  onOpenChange,
  accounts: initialAccounts = [],
  onAccountsChange,
}: ChartOfAccountsDialogProps & {
  onAccountsChange?: (accounts: Account[]) => void;
}) {
  const supabase = createClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [accounts, setAccounts] = useState<Account[]>(initialAccounts);
  const [formOpen, setFormOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);

  useEffect(() => {
    setAccounts(initialAccounts);
  }, [initialAccounts]);

  const [formData, setFormData] = useState<Partial<Account>>({
    account_id: "",
    account_type: "Asset",
    name: "",
  });

  const query = (searchQuery ?? "").toString().toLowerCase();

  const filteredAccounts = (accounts ?? []).filter((a) =>
    [a.name, a.account_id, a.account_type].some((field) =>
      String(field ?? "")
        .toLowerCase()
        .includes(query),
    ),
  );

  const updateAccounts = (newAccounts: Account[]) => {
    setAccounts(newAccounts);
    onAccountsChange?.(newAccounts);
  };

  const handleRemove = async (account_id: string) => {
    const { error } = await supabase
      .from("chart_of_accounts")
      .delete()
      .eq("account_id", account_id);

    if (error) {
      console.error("Error deleting account:", error);
      toast.error("Failed to delete account", {
        description:
          error.message || "An error occurred while deleting the account.",
      });
      return;
    }

    const newAccounts = accounts.filter((a) => a.account_id !== account_id);
    updateAccounts(newAccounts);

    toast.success("Account deleted successfully", {
      description: `Account has been removed from the chart of accounts.`,
    });
  };

  const handleOpenForm = (account?: Account) => {
    if (account) {
      setEditingAccount(account);
      setFormData(account);
    } else {
      setEditingAccount(null);
      setFormData({
        account_id: "",
        account_type: "Asset",
        name: "",
      });
    }
    setFormOpen(true);
  };

  const handleCloseForm = () => {
    setFormOpen(false);
    setEditingAccount(null);
    setFormData({
      account_id: "",
      account_type: "Asset",
      name: "",
    });
  };

  async function createAccount(account_type: string, name: string) {
    const { data, error } = await supabase
      .from("chart_of_accounts")
      .insert({
        account_type,
        name,
      })
      .select()
      .single();

    if (error) {
      console.error("Error creating account:", error);
      toast.error("Failed to create account", {
        description:
          error.message || "An error occurred while creating the account.",
      });
      return;
    }

    const newAccounts = [...accounts, data];
    updateAccounts(newAccounts);

    toast.success("Account created successfully", {
      description: `${name} has been added to ${account_type}.`,
    });
  }

  async function editAccount(account_type: string, name: string) {
    if (!editingAccount) return;

    const { data, error } = await supabase
      .from("chart_of_accounts")
      .update({
        account_type,
        name,
      })
      .eq("account_id", editingAccount.account_id)
      .select()
      .single();

    if (error) {
      console.error("Error updating account:", error);
      toast.error("Failed to update account", {
        description:
          error.message || "An error occurred while updating the account.",
      });
      return;
    }

    const newAccounts = accounts.map((account) =>
      account.account_id === editingAccount.account_id ? data : account,
    );

    updateAccounts(newAccounts);

    toast.success("Account updated successfully", {
      description: `${name} has been updated.`,
    });
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name || !formData.account_type) return;

    if (editingAccount) {
      await editAccount(formData.account_type, formData.name);
    } else {
      await createAccount(formData.account_type, formData.name);
    }

    handleCloseForm();
  };

  const getTypeBadge = (account_type: string) => {
    return (
      <Badge
        variant="outline"
        className="text-[10px] font-medium uppercase tracking-wider border-slate-300 text-slate-600 bg-slate-50"
      >
        {account_type}
      </Badge>
    );
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-200 lg:max-w-225 w-full max-h-[90vh] p-0 gap-0 flex flex-col overflow-hidden border border-slate-200 rounded-md shadow-sm">
          <DialogHeader className="px-6 py-5 border-b border-slate-200 bg-white shrink-0">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-md bg-slate-100 border border-slate-200">
                <BookOpen className="h-5 w-5 text-slate-700" />
              </div>
              <div>
                <DialogTitle className="text-xl font-semibold text-slate-900 tracking-tight">
                  Chart of Accounts
                </DialogTitle>
                <DialogDescription className="text-sm text-slate-500 mt-0.5">
                  Manage account titles, types, and classifications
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
                  placeholder="Search accounts..."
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
                Add Account
              </Button>
            </div>

            {/* Accounts Table */}
            <div className="border border-slate-200 rounded-md overflow-hidden bg-white">
              {/* <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-semibold text-slate-900 uppercase tracking-wider">
                    Accounts
                  </h4>
                  <Badge
                    variant="outline"
                    className="text-[10px] font-medium uppercase tracking-wider border-slate-300 text-slate-600 bg-white"
                  >
                    {accounts.length}
                  </Badge>
                </div>
                <p className="text-xs text-slate-400">
                  Financial accounts and classifications
                </p>
              </div> */}

              <div className="overflow-x-auto">
                <Table className="border-collapse">
                  <TableHeader>
                    <TableRow className="bg-slate-100 border-b border-slate-300 hover:bg-transparent">
                      {/* <TableHead className="h-8 px-3 text-[10px] font-semibold text-slate-600 uppercase tracking-wider border-r border-slate-200">
                        Account ID
                      </TableHead> */}
                      <TableHead className="h-8 px-3 text-[10px] font-semibold text-slate-600 uppercase tracking-wider border-r border-slate-200">
                        Account Name
                      </TableHead>
                      <TableHead className="h-8 px-3 text-[10px] font-semibold text-slate-600 uppercase tracking-wider border-r border-slate-200">
                        Type
                      </TableHead>
                      <TableHead className="h-8 px-3 text-[10px] font-semibold text-slate-600 uppercase tracking-wider w-20 text-center">
                        Actions
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredAccounts.length === 0 ? (
                      <TableRow className="hover:bg-transparent">
                        <TableCell colSpan={4} className="h-32 text-center">
                          <div className="flex flex-col items-center gap-2 text-slate-400">
                            <div className="flex h-10 w-10 items-center justify-center rounded-md border border-slate-200 bg-slate-50">
                              <BookOpen className="h-4 w-4 text-slate-400" />
                            </div>
                            <p className="text-sm font-medium text-slate-600">
                              No accounts found
                            </p>
                            <p className="text-xs text-slate-400">
                              Try adjusting your search
                            </p>
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredAccounts.map((account, idx) => (
                        <TableRow
                          key={account.account_id}
                          className={cn(
                            "border-b border-slate-100 last:border-0 transition-colors",
                            idx % 2 === 0 ? "bg-white" : "bg-slate-50/70",
                            "hover:bg-slate-100/80",
                          )}
                        >
                          {/* <TableCell className="px-3 py-1.5 border-r border-slate-100">
                            <span className="font-mono text-xs font-medium text-slate-900 tabular-nums">
                              {account.account_id}
                            </span>
                          </TableCell> */}
                          <TableCell className="px-3 py-1.5 border-r border-slate-100">
                            <span className="text-xs font-medium text-slate-900">
                              {account.name}
                            </span>
                          </TableCell>
                          <TableCell className="px-3 py-1.5 border-r border-slate-100">
                            {getTypeBadge(account.account_type)}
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
                                  onClick={() => handleOpenForm(account)}
                                >
                                  <Pencil className="h-3.5 w-3.5 mr-2 text-slate-500" />
                                  Edit
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  className="text-xs text-rose-700 cursor-pointer focus:bg-rose-50 focus:text-rose-800"
                                  onClick={() =>
                                    handleRemove(account.account_id)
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

      {/* Add/Edit Account Form Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-120 border border-slate-200 rounded-md shadow-sm p-0 gap-0">
          <DialogHeader className="px-6 py-5 border-b border-slate-200 bg-white rounded-t-sm">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-md bg-slate-100 border border-slate-200">
                {editingAccount ? (
                  <Pencil className="h-4 w-4 text-slate-700" />
                ) : (
                  <Plus className="h-4 w-4 text-slate-700" />
                )}
              </div>
              <div>
                <DialogTitle className="text-lg font-semibold text-slate-900">
                  {editingAccount ? "Edit Account" : "Add New Account"}
                </DialogTitle>
                <DialogDescription className="text-sm text-slate-500 mt-0.5">
                  {editingAccount
                    ? "Update the account details below"
                    : "Fill in the details to create a new account"}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <form
            onSubmit={handleSubmit}
            className="p-6 space-y-4 rounded-sm bg-slate-50"
          >
            <div className="space-y-1.5">
              <Label
                htmlFor="name"
                className="text-xs font-medium text-slate-700 uppercase tracking-wider"
              >
                Account Name
              </Label>
              <Input
                id="name"
                placeholder="e.g., Cash and Cash Equivalents"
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
                htmlFor="account_type"
                className="text-xs font-medium text-slate-700 uppercase tracking-wider"
              >
                Account Type
              </Label>
              <Select
                value={formData.account_type}
                onValueChange={(value) =>
                  setFormData((prev) => ({
                    ...prev,
                    account_type: value,
                  }))
                }
              >
                <SelectTrigger className="h-9 bg-white border-slate-200 text-sm focus:ring-1 focus:ring-slate-800">
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent className="border-slate-200">
                  <SelectItem value="DOE" className="text-sm">
                    Direct Operating Expense
                  </SelectItem>
                  <SelectItem value="GAE" className="text-sm">
                    General Administrative Expenses
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <DialogFooter className="gap-2 pt-2 -mb-6.5 -ml-6.5 -mr-6.5">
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
                {editingAccount ? (
                  <>
                    <Pencil className="h-3.5 w-3.5 mr-1.5" />
                    Update Account
                  </>
                ) : (
                  <>
                    <Plus className="h-3.5 w-3.5 mr-1.5" />
                    Create Account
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
