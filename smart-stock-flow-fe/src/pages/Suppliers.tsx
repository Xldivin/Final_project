import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Users, Plus, Star, CheckCircle, Mail, MapPin, Package } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { ROLES } from "@/lib/roles";
import { supplierService, type Supplier } from "@/lib/supplierService";
import { reorderService, type Reorder } from "@/lib/reorderService";
import { CenteredLoader } from "@/components/ui/centered-loader";

const numberValue = (value: number | string | null | undefined) => Number(value ?? 0);

const getStatusBadge = (status: string) => {
  switch (status) {
    case "preferred":
      return <Badge className="bg-success text-success-foreground">Preferred</Badge>;
    case "active":
      return <Badge variant="secondary">Active</Badge>;
    case "under_review":
      return <Badge className="bg-warning text-warning-foreground">Under Review</Badge>;
    case "inactive":
      return <Badge variant="outline">Inactive</Badge>;
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
};

const getRatingStars = (rating: number | string) => (
  <div className="flex items-center gap-1">
    <Star className="h-4 w-4 fill-warning text-warning" />
    <span className="font-medium">{numberValue(rating).toFixed(1)}</span>
  </div>
);

const locationLabel = (supplier: Supplier) =>
  [supplier.city, supplier.country].filter(Boolean).join(", ") || "Not provided";

const formatCurrency = (value: string | number) => `RWF ${Number(value).toLocaleString(undefined, { maximumFractionDigits: 0 })}`;

const getOrderStatusBadge = (status: string) => {
  switch (status) {
    case "approved":
      return <Badge className="bg-info text-info-foreground">Pending</Badge>;
    case "accepted":
      return <Badge className="bg-success text-success-foreground">Accepted</Badge>;
    case "rejected":
      return <Badge variant="destructive">Rejected</Badge>;
    case "shipped":
      return <Badge className="bg-warning text-warning-foreground">Shipped</Badge>;
    case "in_transit":
      return <Badge className="bg-warning text-warning-foreground">In Transit</Badge>;
    case "delivered":
      return <Badge className="bg-success text-success-foreground">Delivered</Badge>;
    case "pending_approval":
      return <Badge variant="outline">Pending</Badge>;
    default:
      return <Badge variant="secondary">{status}</Badge>;
  }
};

export default function Suppliers() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [rejectOrder, setRejectOrder] = useState<Reorder | null>(null);
  const [shipOrder, setShipOrder] = useState<Reorder | null>(null);
  const [emailSupplier, setEmailSupplier] = useState<Supplier | null>(null);
  const [addSupplierOpen, setAddSupplierOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const [shippingForm, setShippingForm] = useState({ shipping_date: "" });
  const [emailForm, setEmailForm] = useState({ subject: "", content: "" });
  const [supplierForm, setSupplierForm] = useState({
    name: "",
    contact_person: "",
    phone: "",
    address: "",
    city: "",
    country: "",
    status: "active" as Supplier["status"],
  });
  const canManageSuppliers = user?.role_id === ROLES.ADMIN || user?.role_id === ROLES.MANAGER;
  const isSupplier = user?.role_id === ROLES.SUPPLIER;

  const suppliersQuery = useQuery({
    queryKey: ["suppliers", search, status],
    queryFn: () => supplierService.list({ search, status, perPage: 20 }),
  });

  const metricsQuery = useQuery({
    queryKey: ["supplier-metrics"],
    queryFn: supplierService.metrics,
  });

  const communicationsQuery = useQuery({
    queryKey: ["supplier-communications"],
    queryFn: supplierService.communications,
    enabled: canManageSuppliers,
  });

  const supplierOrdersQuery = useQuery({
    queryKey: ["supplier-orders"],
    queryFn: reorderService.list,
  });

  const contactMutation = useMutation({
    mutationFn: ({ supplier, subject, content }: { supplier: Supplier; subject: string; content: string }) =>
      supplierService.contact(supplier.id, {
        type: "email",
        subject,
        content,
      }),
    onSuccess: () => {
      toast.success("Communication logged");
      setEmailSupplier(null);
      setEmailForm({ subject: "", content: "" });
      queryClient.invalidateQueries({ queryKey: ["supplier-communications"] });
    },
    onError: () => toast.error("Failed to log communication"),
  });

  const createSupplierMutation = useMutation({
    mutationFn: () => supplierService.create(supplierForm),
    onSuccess: () => {
      toast.success("Supplier created");
      setAddSupplierOpen(false);
      setSupplierForm({ name: "", contact_person: "", phone: "", address: "", city: "", country: "", status: "active" });
      queryClient.invalidateQueries({ queryKey: ["suppliers"] });
      queryClient.invalidateQueries({ queryKey: ["supplier-metrics"] });
    },
    onError: () => toast.error("Failed to create supplier"),
  });

  const acceptMutation = useMutation({
    mutationFn: reorderService.accept,
    onSuccess: () => {
      toast.success("Order accepted");
      queryClient.invalidateQueries({ queryKey: ["supplier-orders"] });
      queryClient.invalidateQueries({ queryKey: ["suppliers"] });
      queryClient.invalidateQueries({ queryKey: ["supplier-metrics"] });
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      queryClient.invalidateQueries({ queryKey: ["alerts"] });
    },
    onError: () => toast.error("Failed to accept order"),
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) => reorderService.reject(id, reason),
    onSuccess: () => {
      toast.success("Order rejected");
      setRejectOrder(null);
      setRejectionReason("");
      queryClient.invalidateQueries({ queryKey: ["supplier-orders"] });
      queryClient.invalidateQueries({ queryKey: ["alerts"] });
    },
    onError: () => toast.error("Failed to reject order"),
  });

  const shipMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: { shipping_date: string } }) => reorderService.ship(id, data),
    onSuccess: () => {
      toast.success("Order marked as shipped");
      setShipOrder(null);
      setShippingForm({ shipping_date: "" });
      queryClient.invalidateQueries({ queryKey: ["supplier-orders"] });
      queryClient.invalidateQueries({ queryKey: ["alerts"] });
    },
    onError: () => toast.error("Failed to mark order as shipped"),
  });

  const suppliers = suppliersQuery.data?.data ?? [];
  const metrics = metricsQuery.data;
  const activeSuppliers = metrics?.active_suppliers ?? suppliers.filter((supplier) => ["active", "preferred"].includes(supplier.status)).length;
  const averageDelivery = metrics?.average_on_time_delivery ?? Math.round(suppliers.reduce((total, supplier) => total + numberValue(supplier.on_time_delivery), 0) / Math.max(suppliers.length, 1));
  const averageRating = metrics?.average_rating ?? suppliers.reduce((total, supplier) => total + numberValue(supplier.rating), 0) / Math.max(suppliers.length, 1);
  const activeOrders = metrics?.active_orders ?? suppliers.reduce((total, supplier) => total + supplier.active_orders, 0);

  const performanceSuppliers = useMemo(() => suppliers.slice(0, 6), [suppliers]);
  const supplierOrders = useMemo(() => {
    const orders = supplierOrdersQuery.data?.data ?? [];
    return orders.filter((order) => ["approved", "accepted", "rejected", "shipped", "in_transit", "delivered"].includes(order.status));
  }, [supplierOrdersQuery.data?.data]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{isSupplier ? "Supplier Dashboard" : "Supplier Management"}</h1>
          <p className="text-muted-foreground">{isSupplier ? "View your supplier profile and purchase orders" : "Manage vendor relationships and performance"}</p>
        </div>
        {canManageSuppliers && (
          <Button onClick={() => setAddSupplierOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Add Supplier
          </Button>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
                <Users className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{activeSuppliers}</p>
                <p className="text-sm text-muted-foreground">Active Suppliers</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-success/10">
                <CheckCircle className="h-6 w-6 text-success" />
              </div>
              <div>
                <p className="text-2xl font-bold">{averageDelivery}%</p>
                <p className="text-sm text-muted-foreground">Avg. On-Time Delivery</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-warning/10">
                <Star className="h-6 w-6 text-warning" />
              </div>
              <div>
                <p className="text-2xl font-bold">{numberValue(averageRating).toFixed(1)}</p>
                <p className="text-sm text-muted-foreground">Avg. Rating</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-info/10">
                <Package className="h-6 w-6 text-info" />
              </div>
              <div>
                <p className="text-2xl font-bold">{activeOrders}</p>
                <p className="text-sm text-muted-foreground">Active Orders</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="directory" className="space-y-4">
        <TabsList>
          <TabsTrigger value="directory">{isSupplier ? "My Supplier Profile" : "Supplier Directory"}</TabsTrigger>
          <TabsTrigger value="orders">Supplier Orders</TabsTrigger>
          {!isSupplier && <TabsTrigger value="performance">Performance</TabsTrigger>}
          {canManageSuppliers && <TabsTrigger value="communications">Communications</TabsTrigger>}
        </TabsList>

        <TabsContent value="directory" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div>
                  <CardTitle>{isSupplier ? "My Supplier Information" : "All Suppliers"}</CardTitle>
                  <CardDescription>{isSupplier ? "Only your supplier account is visible here" : "View supplier information from the backend"}</CardDescription>
                </div>
                {!isSupplier && <div className="flex gap-2">
                  <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search suppliers..." className="w-64" />
                  <Select value={status} onValueChange={setStatus}>
                    <SelectTrigger className="w-40">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Statuses</SelectItem>
                      <SelectItem value="preferred">Preferred</SelectItem>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="under_review">Under Review</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>}
              </div>
            </CardHeader>
            <CardContent>
              {suppliersQuery.isLoading ? (
                <CenteredLoader label="Loading suppliers..." className="min-h-[260px]" />
              ) : suppliers.length === 0 ? (
                <p className="text-sm text-muted-foreground">No suppliers found.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Supplier</TableHead>
                      <TableHead>Contact</TableHead>
                      <TableHead>Location</TableHead>
                      <TableHead>Rating</TableHead>
                      <TableHead>On-Time %</TableHead>
                      <TableHead>Active Orders</TableHead>
                      <TableHead>Status</TableHead>
                      {canManageSuppliers && <TableHead className="text-right">Actions</TableHead>}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {suppliers.map((supplier) => (
                      <TableRow key={supplier.id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Avatar className="h-9 w-9">
                              <AvatarFallback className="bg-primary/10 text-primary text-xs">
                                {supplier.name.split(" ").map((name) => name[0]).join("").slice(0, 2)}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-medium">{supplier.name}</p>
                              <p className="text-sm text-muted-foreground">{supplier.total_orders} orders</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            <p className="text-sm">{supplier.contact_person}</p>
                            <p className="text-xs text-muted-foreground">
                              {supplier.email?.endsWith("@pending.local") ? "Linked when supplier user is created" : supplier.email}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1 text-sm text-muted-foreground">
                            <MapPin className="h-3 w-3" />
                            {locationLabel(supplier)}
                          </div>
                        </TableCell>
                        <TableCell>{getRatingStars(supplier.rating)}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Progress value={numberValue(supplier.on_time_delivery)} className="w-16 h-2" />
                            <span className="text-sm">{numberValue(supplier.on_time_delivery)}%</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{supplier.active_orders}</Badge>
                        </TableCell>
                        <TableCell>{getStatusBadge(supplier.status)}</TableCell>
                        {canManageSuppliers && (
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-2">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => {
                                  setEmailSupplier(supplier);
                                  setEmailForm({ subject: `Follow up with ${supplier.name}`, content: "" });
                                }}
                              >
                                <Mail className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        )}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="orders" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Supplier Orders</CardTitle>
              <CardDescription>{isSupplier ? "Review, accept, reject, or ship orders assigned to you" : "Approved reorders assigned to suppliers for fulfillment"}</CardDescription>
            </CardHeader>
            <CardContent>
              {supplierOrders.length === 0 ? (
                <p className="text-sm text-muted-foreground">No approved supplier orders yet.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Order</TableHead>
                      <TableHead>Supplier</TableHead>
                      <TableHead>Product</TableHead>
                      <TableHead>Quantity</TableHead>
                      <TableHead>Total</TableHead>
                      <TableHead>Expected Delivery</TableHead>
                      <TableHead>Status</TableHead>
                      {isSupplier && <TableHead className="text-right">Actions</TableHead>}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {supplierOrders.map((order: Reorder) => (
                      <TableRow key={order.id}>
                        <TableCell className="font-mono text-sm">{order.order_number}</TableCell>
                        <TableCell className="font-medium">{order.supplier?.name ?? "No supplier"}</TableCell>
                        <TableCell>{order.inventory?.name ?? "Unknown product"}</TableCell>
                        <TableCell>{order.quantity}</TableCell>
                        <TableCell>{formatCurrency(order.total_amount)}</TableCell>
                        <TableCell>{order.expected_delivery ? new Date(order.expected_delivery).toLocaleDateString() : "Not set"}</TableCell>
                        <TableCell>{getOrderStatusBadge(order.status)}</TableCell>
                        {isSupplier && (
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-2">
                              {order.status === "approved" && (
                                <>
                                  <Button size="sm" onClick={() => acceptMutation.mutate(order.id)}>Accept</Button>
                                  <Button size="sm" variant="outline" onClick={() => setRejectOrder(order)}>Reject</Button>
                                </>
                              )}
                              {order.status === "accepted" && (
                                <Button size="sm" onClick={() => setShipOrder(order)}>Mark Shipped</Button>
                              )}
                            </div>
                          </TableCell>
                        )}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {!isSupplier && <TabsContent value="performance" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            {performanceSuppliers.map((supplier) => (
              <Card key={supplier.id}>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">{supplier.name}</CardTitle>
                    {getStatusBadge(supplier.status)}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-3 gap-4 text-center">
                    <div>
                      <p className="text-2xl font-bold text-primary">{numberValue(supplier.rating).toFixed(1)}</p>
                      <p className="text-xs text-muted-foreground">Rating</p>
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-success">{numberValue(supplier.on_time_delivery)}%</p>
                      <p className="text-xs text-muted-foreground">On-Time</p>
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-info">{numberValue(supplier.quality_score)}%</p>
                      <p className="text-xs text-muted-foreground">Quality</p>
                    </div>
                  </div>
                  <Progress value={numberValue(supplier.on_time_delivery)} />
                  <Progress value={numberValue(supplier.quality_score)} />
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>}

        {canManageSuppliers && (
          <TabsContent value="communications" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Communication Log</CardTitle>
                <CardDescription>Recent supplier communications from the backend</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Supplier</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Subject</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(communicationsQuery.data?.data ?? []).map((log) => (
                      <TableRow key={log.id}>
                        <TableCell className="font-medium">{log.supplier?.name ?? "Supplier"}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="capitalize">{log.type}</Badge>
                        </TableCell>
                        <TableCell>{log.subject}</TableCell>
                        <TableCell>{new Date(log.created_at).toLocaleDateString()}</TableCell>
                        <TableCell>
                          <Badge variant="secondary" className="capitalize">{log.status}</Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>

      <Dialog open={addSupplierOpen} onOpenChange={setAddSupplierOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Add Supplier</DialogTitle>
            <DialogDescription>Create a supplier company that can later be linked to supplier users and purchase orders.</DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              createSupplierMutation.mutate();
            }}
          >
            <div className="grid gap-4 md:grid-cols-2">
              <SupplierInput label="Company Name" value={supplierForm.name} onChange={(value) => setSupplierForm((form) => ({ ...form, name: value }))} required />
              <SupplierInput label="Contact Person" value={supplierForm.contact_person} onChange={(value) => setSupplierForm((form) => ({ ...form, contact_person: value }))} required />
              <SupplierInput label="Phone" value={supplierForm.phone} onChange={(value) => setSupplierForm((form) => ({ ...form, phone: value }))} />
              <SupplierInput label="City" value={supplierForm.city} onChange={(value) => setSupplierForm((form) => ({ ...form, city: value }))} />
              <SupplierInput label="Country" value={supplierForm.country} onChange={(value) => setSupplierForm((form) => ({ ...form, country: value }))} />
              <div className="space-y-2">
                <Label>Status</Label>
                <Select value={supplierForm.status} onValueChange={(value) => setSupplierForm((form) => ({ ...form, status: value as Supplier["status"] }))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="preferred">Preferred</SelectItem>
                    <SelectItem value="under_review">Under Review</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label>Address</Label>
                <Textarea value={supplierForm.address} onChange={(event) => setSupplierForm((form) => ({ ...form, address: event.target.value }))} />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAddSupplierOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={createSupplierMutation.isPending}>Create Supplier</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!emailSupplier} onOpenChange={(open) => !open && setEmailSupplier(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Email Supplier</DialogTitle>
            <DialogDescription>
              Send and log a supplier communication for {emailSupplier?.name}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>To</Label>
              <Input value={emailSupplier?.email ?? ""} disabled />
            </div>
            <div className="space-y-2">
              <Label>Subject</Label>
              <Input value={emailForm.subject} onChange={(event) => setEmailForm((form) => ({ ...form, subject: event.target.value }))} />
            </div>
            <div className="space-y-2">
              <Label>Message</Label>
              <Textarea
                value={emailForm.content}
                onChange={(event) => setEmailForm((form) => ({ ...form, content: event.target.value }))}
                placeholder="Write the email message..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEmailSupplier(null)}>Cancel</Button>
            <Button
              disabled={!emailForm.subject.trim() || !emailForm.content.trim() || contactMutation.isPending}
              onClick={() => emailSupplier && contactMutation.mutate({ supplier: emailSupplier, ...emailForm })}
            >
              Send Email
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!rejectOrder} onOpenChange={(open) => !open && setRejectOrder(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Purchase Order</DialogTitle>
            <DialogDescription>Provide a reason so the manager can choose another supplier.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label>Reason</Label>
            <Textarea
              value={rejectionReason}
              onChange={(event) => setRejectionReason(event.target.value)}
              placeholder="Out of stock, price changed, product discontinued..."
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectOrder(null)}>Cancel</Button>
            <Button
              variant="destructive"
              disabled={!rejectionReason.trim() || rejectMutation.isPending}
              onClick={() => rejectOrder && rejectMutation.mutate({ id: rejectOrder.id, reason: rejectionReason })}
            >
              Reject Order
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!shipOrder} onOpenChange={(open) => !open && setShipOrder(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Mark Order as Shipped</DialogTitle>
            <DialogDescription>Enter dispatch details for this purchase order.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4">
            <div className="space-y-2">
              <Label>Shipping Date</Label>
              <Input
                type="date"
                value={shippingForm.shipping_date}
                onChange={(event) => setShippingForm((form) => ({ ...form, shipping_date: event.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShipOrder(null)}>Cancel</Button>
            <Button
              disabled={!shippingForm.shipping_date || shipMutation.isPending}
              onClick={() => shipOrder && shipMutation.mutate({ id: shipOrder.id, data: shippingForm })}
            >
              Mark as Shipped
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function SupplierInput({ label, value, onChange, type = "text", required }: { label: string; value: string; onChange: (value: string) => void; type?: string; required?: boolean }) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <Input type={type} value={value} onChange={(event) => onChange(event.target.value)} required={required} />
    </div>
  );
}
