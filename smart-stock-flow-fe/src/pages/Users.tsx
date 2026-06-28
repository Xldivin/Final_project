import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import { Shield, Clock, CheckCircle, AlertTriangle, Eye, MoreHorizontal, UserPlus } from "lucide-react";
import { userService, type SystemUser } from "@/lib/userService";
import { supplierService } from "@/lib/supplierService";

const roleName = (user: SystemUser) => user.role?.name ?? (user.role_id === 1 ? "admin" : user.role_id === 2 ? "manager" : "supplier");

const getRoleBadge = (role: string) => {
  switch (role.toLowerCase()) {
    case "admin":
      return <Badge className="bg-primary text-primary-foreground">Admin</Badge>;
    case "manager":
      return <Badge className="bg-info text-info-foreground">Manager</Badge>;
    case "supplier":
      return <Badge variant="secondary">Supplier</Badge>;
    default:
      return <Badge variant="outline">{role}</Badge>;
  }
};

const getStatusIndicator = (active: boolean) =>
  active ? <div className="h-2 w-2 rounded-full bg-success animate-pulse" /> : <div className="h-2 w-2 rounded-full bg-muted-foreground" />;

const lastActive = (value?: string | null) => value ? new Date(value).toLocaleString() : "Never";

export default function Users() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [activeFilter, setActiveFilter] = useState("all");
  const [selectedUser, setSelectedUser] = useState<SystemUser | null>(null);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: "",
    email: "",
    password: "",
    password_confirmation: "",
    role_id: "",
    supplier_id: "",
    department: "",
    phone: "",
  });

  const usersQuery = useQuery({
    queryKey: ["users", search, roleFilter, activeFilter],
    queryFn: () => userService.list({ search, roleId: roleFilter, isActive: activeFilter, perPage: 30 }),
  });

  const rolesQuery = useQuery({
    queryKey: ["roles"],
    queryFn: userService.roles,
  });

  const activityQuery = useQuery({
    queryKey: ["user-activity"],
    queryFn: userService.activity,
  });

  const suppliersQuery = useQuery({
    queryKey: ["user-create-suppliers"],
    queryFn: () => supplierService.list({ perPage: 100 }),
    enabled: createDialogOpen,
  });

  const createUserMutation = useMutation({
    mutationFn: () => userService.create({
      name: createForm.name,
      email: createForm.email,
      password: createForm.password,
      password_confirmation: createForm.password_confirmation,
      role_id: Number(createForm.role_id),
      supplier_id: createForm.supplier_id ? Number(createForm.supplier_id) : null,
      department: createForm.department,
      phone: createForm.phone,
      is_active: true,
    }),
    onSuccess: () => {
      toast.success("User created");
      setCreateDialogOpen(false);
      setCreateForm({ name: "", email: "", password: "", password_confirmation: "", role_id: "", supplier_id: "", department: "", phone: "" });
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
    onError: (error: { message?: string }) => toast.error(error?.message ?? "Failed to create user"),
  });

  const users = usersQuery.data?.data ?? [];
  const roles = rolesQuery.data ?? [];
  const createRoles = useMemo(() => roles.filter((role) => role.name.toLowerCase() !== "admin"), [roles]);
  const activity = activityQuery.data?.data ?? [];
  const suppliers = suppliersQuery.data?.data ?? [];
  const selectedRole = roles.find((role) => String(role.id) === createForm.role_id);
  const isSupplierRole = selectedRole?.name?.toLowerCase() === "supplier";
  const activeUsers = users.filter((user) => user.is_active).length;
  const supplierUsers = users.filter((user) => roleName(user).toLowerCase() === "supplier").length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">User Access & Authentication</h1>
          <p className="text-muted-foreground">Manage users and monitor access activity</p>
        </div>
        <Button onClick={() => setCreateDialogOpen(true)}>
          <UserPlus className="mr-2 h-4 w-4" />
          Create User
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <StatsCard icon={<Shield className="h-6 w-6 text-primary" />} value={usersQuery.data?.total ?? users.length} label="Total Users" />
        <StatsCard icon={<CheckCircle className="h-6 w-6 text-success" />} value={activeUsers} label="Active Accounts" />
        <StatsCard icon={<Shield className="h-6 w-6 text-info" />} value={supplierUsers} label="Supplier Accounts" />
        <StatsCard icon={<AlertTriangle className="h-6 w-6 text-warning" />} value={activity.length} label="Activity Events" />
      </div>

      <Tabs defaultValue="users" className="space-y-4">
        <TabsList>
          <TabsTrigger value="users">Users</TabsTrigger>
          <TabsTrigger value="activity">Activity Log</TabsTrigger>
        </TabsList>

        <TabsContent value="users" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div>
                  <CardTitle>User Directory</CardTitle>
                  <CardDescription>Manage user accounts and access</CardDescription>
                </div>
                <div className="flex gap-2">
                  <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search users..." className="w-64" />
                  <Select value={roleFilter} onValueChange={setRoleFilter}>
                    <SelectTrigger className="w-36">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Roles</SelectItem>
                      {roles.map((role) => (
                        <SelectItem key={role.id} value={String(role.id)}>{role.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select value={activeFilter} onValueChange={setActiveFilter}>
                    <SelectTrigger className="w-36">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Status</SelectItem>
                      <SelectItem value="true">Active</SelectItem>
                      <SelectItem value="false">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead>Last Active</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.map((systemUser) => (
                    <TableRow key={systemUser.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-9 w-9">
                            <AvatarFallback className="bg-primary/10 text-primary text-xs">
                              {systemUser.name.split(" ").map((name) => name[0]).join("").slice(0, 2)}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium">{systemUser.name}</p>
                            <p className="text-sm text-muted-foreground">{systemUser.email}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>{getRoleBadge(roleName(systemUser))}</TableCell>
                      <TableCell>{systemUser.department ?? "Not assigned"}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          {lastActive(systemUser.last_login_at)}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {getStatusIndicator(systemUser.is_active)}
                          <span className="text-sm">{systemUser.is_active ? "Active" : "Inactive"}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>User Actions</DropdownMenuLabel>
                            <DropdownMenuItem onClick={() => setSelectedUser(systemUser)}>
                              <Eye className="mr-2 h-4 w-4" />
                              View Details
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="activity" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Activity Log</CardTitle>
              <CardDescription>Monitor user actions and system events</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Action</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Timestamp</TableHead>
                    <TableHead>IP Address</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {activity.map((log) => (
                    <TableRow key={log.id}>
                      <TableCell className="font-medium">{log.user?.name ?? "System"}</TableCell>
                      <TableCell>{log.action}</TableCell>
                      <TableCell>{log.description ?? "No details"}</TableCell>
                      <TableCell className="text-muted-foreground">{new Date(log.created_at).toLocaleString()}</TableCell>
                      <TableCell className="font-mono text-sm">{log.ip_address ?? "N/A"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={!!selectedUser} onOpenChange={(open) => !open && setSelectedUser(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>User Details</DialogTitle>
            <DialogDescription>{selectedUser?.email}</DialogDescription>
          </DialogHeader>
          {selectedUser && (
            <div className="grid gap-3 md:grid-cols-2">
              <DetailItem label="Name" value={selectedUser.name} />
              <DetailItem label="Role" value={roleName(selectedUser)} />
              <DetailItem label="Department" value={selectedUser.department ?? "Not assigned"} />
              <DetailItem label="Phone" value={selectedUser.phone ?? "Not provided"} />
              <DetailItem label="Status" value={selectedUser.is_active ? "Active" : "Inactive"} />
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Create User Account</DialogTitle>
            <DialogDescription>Create manager or supplier logins. Supplier users must be linked to one supplier company.</DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              createUserMutation.mutate();
            }}
          >
            <div className="grid gap-4 md:grid-cols-2">
              <FormInput label="Name" value={createForm.name} onChange={(value) => setCreateForm((form) => ({ ...form, name: value }))} required />
              <FormInput label="Email" type="email" value={createForm.email} onChange={(value) => setCreateForm((form) => ({ ...form, email: value }))} required />
              <div className="space-y-2">
                <Label>Role</Label>
                <Select value={createForm.role_id} onValueChange={(value) => setCreateForm((form) => ({ ...form, role_id: value, supplier_id: "" }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select role" />
                  </SelectTrigger>
                  <SelectContent>
                    {createRoles.map((role) => (
                      <SelectItem key={role.id} value={String(role.id)}>{role.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {isSupplierRole && (
                <div className="space-y-2">
                  <Label>Supplier Company</Label>
                  <Select value={createForm.supplier_id} onValueChange={(value) => setCreateForm((form) => ({ ...form, supplier_id: value }))}>
                    <SelectTrigger>
                      <SelectValue placeholder="Link supplier account" />
                    </SelectTrigger>
                    <SelectContent>
                      {suppliers.map((supplier) => (
                        <SelectItem key={supplier.id} value={String(supplier.id)}>{supplier.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              <FormInput label="Department" value={createForm.department} onChange={(value) => setCreateForm((form) => ({ ...form, department: value }))} />
              <FormInput label="Phone" value={createForm.phone} onChange={(value) => setCreateForm((form) => ({ ...form, phone: value }))} />
              <FormInput label="Password" type="password" value={createForm.password} onChange={(value) => setCreateForm((form) => ({ ...form, password: value }))} required minLength={8} />
              <FormInput label="Confirm Password" type="password" value={createForm.password_confirmation} onChange={(value) => setCreateForm((form) => ({ ...form, password_confirmation: value }))} required minLength={8} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateDialogOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={createUserMutation.isPending || !createForm.role_id || (isSupplierRole && !createForm.supplier_id)}>Create User</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function StatsCard({ icon, value, label }: { icon: React.ReactNode; value: string | number; label: string }) {
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">{icon}</div>
          <div>
            <p className="text-2xl font-bold">{value}</p>
            <p className="text-sm text-muted-foreground">{label}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function DetailItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-sm font-medium">{value}</p>
    </div>
  );
}

function FormInput({ label, value, onChange, type = "text", required, minLength }: { label: string; value: string; onChange: (value: string) => void; type?: string; required?: boolean; minLength?: number }) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <Input type={type} value={value} onChange={(event) => onChange(event.target.value)} required={required} minLength={minLength} />
    </div>
  );
}
