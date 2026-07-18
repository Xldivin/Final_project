import { FormEvent, ReactNode, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  RefreshCw,
  AlertTriangle,
  CheckCircle,
  Clock,
  ShoppingCart,
  Send,
  Package,
  TrendingUp
} from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { ROLES } from "@/lib/roles";
import { LowStockItem, Reorder, reorderService } from "@/lib/reorderService";
import { useToast } from "@/hooks/use-toast";
import { inventoryService } from "@/lib/inventoryService";
import { supplierService } from "@/lib/supplierService";

const getUrgencyBadge = (urgency: string) => {
  switch (urgency) {
    case "critical":
      return <Badge variant="destructive">Critical</Badge>;
    case "high":
      return <Badge className="bg-warning text-warning-foreground">High</Badge>;
    case "medium":
      return <Badge variant="secondary">Medium</Badge>;
    default:
      return <Badge variant="outline">Low</Badge>;
  }
};

const getStatusBadge = (status: string) => {
  switch (status) {
    case "pending_approval":
      return <Badge variant="outline" className="gap-1"><Clock className="h-3 w-3" /> Pending</Badge>;
    case "approved":
      return <Badge className="bg-info text-info-foreground gap-1"><CheckCircle className="h-3 w-3" /> Approved</Badge>;
    case "in_transit":
      return <Badge className="bg-warning text-warning-foreground gap-1"><RefreshCw className="h-3 w-3" /> In Transit</Badge>;
    case "delivered":
      return <Badge className="bg-success text-success-foreground gap-1"><CheckCircle className="h-3 w-3" /> Delivered</Badge>;
    default:
      return <Badge variant="secondary">{status}</Badge>;
  }
};

const formatCurrency = (value: string | number) => `RWF ${Number(value).toLocaleString(undefined, { maximumFractionDigits: 0 })}`;

export default function Reordering() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const canManageReorders = user?.role_id === ROLES.ADMIN || user?.role_id === ROLES.MANAGER;
  const [manualDialogOpen, setManualDialogOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Reorder | null>(null);
  const [manualForm, setManualForm] = useState({
    inventory_id: "",
    supplier_id: "",
    quantity: "",
    unit_price: "",
    expected_delivery: "",
    notes: "",
  });

  const lowStockQuery = useQuery({
    queryKey: ["reorders", "low-stock"],
    queryFn: reorderService.lowStock,
  });

  const ordersQuery = useQuery({
    queryKey: ["reorders", "list"],
    queryFn: reorderService.list,
  });

  const historyQuery = useQuery({
    queryKey: ["reorders", "history"],
    queryFn: reorderService.history,
  });

  const inventoryQuery = useQuery({
    queryKey: ["reorders", "manual-inventory"],
    queryFn: () => inventoryService.list({ perPage: 100 }),
    enabled: canManageReorders && manualDialogOpen,
  });

  const suppliersQuery = useQuery({
    queryKey: ["reorders", "manual-suppliers"],
    queryFn: () => supplierService.list({ perPage: 100 }),
    enabled: canManageReorders && manualDialogOpen,
  });

  const createMutation = useMutation({
    mutationFn: (item: LowStockItem) => reorderService.create({
      inventory_id: item.inventory_id,
      supplier_id: item.supplier_id!,
      quantity: item.suggested_qty,
      unit_price: Number(item.unit_price),
      notes: "Created from low stock suggestion",
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reorders"] });
      toast({ title: "Order created", description: "A reorder request was created." });
    },
    onError: () => {
      toast({ title: "Order failed", description: "Could not create reorder.", variant: "destructive" });
    },
  });

  const manualCreateMutation = useMutation({
    mutationFn: () => reorderService.create({
      inventory_id: Number(manualForm.inventory_id),
      supplier_id: Number(manualForm.supplier_id),
      quantity: Number(manualForm.quantity),
      unit_price: Number(manualForm.unit_price),
      expected_delivery: manualForm.expected_delivery || undefined,
      notes: manualForm.notes || "Created manually",
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reorders"] });
      toast({ title: "Manual order created", description: "The reorder was added to the approval queue." });
      setManualDialogOpen(false);
      setManualForm({ inventory_id: "", supplier_id: "", quantity: "", unit_price: "", expected_delivery: "", notes: "" });
    },
    onError: () => {
      toast({ title: "Order failed", description: "Could not create manual reorder.", variant: "destructive" });
    },
  });

  const approveMutation = useMutation({
    mutationFn: reorderService.approve,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reorders"] });
      queryClient.invalidateQueries({ queryKey: ["suppliers"] });
      queryClient.invalidateQueries({ queryKey: ["supplier-orders"] });
      toast({ title: "Order approved", description: "The approved reorder is now visible in supplier orders." });
    },
    onError: () => {
      toast({ title: "Approval failed", description: "Could not approve reorder.", variant: "destructive" });
    },
  });

  const lowStockItems = lowStockQuery.data ?? [];
  const orders = ordersQuery.data?.data ?? [];
  const history = historyQuery.data ?? [];
  const inventory = inventoryQuery.data?.data ?? [];
  const suppliers = suppliersQuery.data?.data ?? [];
  const pendingCount = orders.filter((order) => order.status === "pending_approval").length;
  const inTransitCount = orders.filter((order) => order.status === "in_transit").length;
  const fillRate = orders.length ? Math.round((orders.filter((order) => order.status === "delivered").length / orders.length) * 100) : 0;
  const orderDetail = selectedOrder;
  const selectedInventory = useMemo(
    () => inventory.find((item) => String(item.id) === manualForm.inventory_id),
    [inventory, manualForm.inventory_id]
  );

  const submitManualOrder = (event: FormEvent) => {
    event.preventDefault();
    manualCreateMutation.mutate();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Smart Reordering</h1>
          <p className="text-muted-foreground">Automated purchase orders and inventory optimization</p>
        </div>
        {canManageReorders && (
          <div className="flex gap-2">
            <Button onClick={() => setManualDialogOpen(true)}>
              <ShoppingCart className="mr-2 h-4 w-4" />
              Create Manual Order
            </Button>
          </div>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-destructive/10">
                <AlertTriangle className="h-6 w-6 text-destructive" />
              </div>
              <div>
                <p className="text-2xl font-bold">{lowStockItems.length}</p>
                <p className="text-sm text-muted-foreground">Items Need Reorder</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-warning/10">
                <Clock className="h-6 w-6 text-warning" />
              </div>
              <div>
                <p className="text-2xl font-bold">{pendingCount}</p>
                <p className="text-sm text-muted-foreground">Pending Approval</p>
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
                <p className="text-2xl font-bold">{inTransitCount}</p>
                <p className="text-sm text-muted-foreground">In Transit</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-success/10">
                <TrendingUp className="h-6 w-6 text-success" />
              </div>
              <div>
                <p className="text-2xl font-bold">{fillRate}%</p>
                <p className="text-sm text-muted-foreground">Fill Rate</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="alerts" className="space-y-4">
        <TabsList>
          <TabsTrigger value="alerts">Low Stock Alerts</TabsTrigger>
          <TabsTrigger value="orders">Order Queue</TabsTrigger>
          <TabsTrigger value="history">Order History</TabsTrigger>
        </TabsList>

        <TabsContent value="alerts" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Items Below Reorder Point</CardTitle>
              <CardDescription>{canManageReorders ? "Review and approve suggested reorders" : "View products that need restocking"}</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>SKU</TableHead>
                    <TableHead>Product</TableHead>
                    <TableHead>Current Stock</TableHead>
                    <TableHead>Reorder Point</TableHead>
                    <TableHead>Supplier</TableHead>
                    <TableHead>Urgency</TableHead>
                    <TableHead>Suggested Qty</TableHead>
                    {canManageReorders && <TableHead className="text-right">Action</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {lowStockItems.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-mono text-sm">{item.sku}</TableCell>
                      <TableCell className="font-medium">{item.name}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium">{item.current_stock}</span>
                          <Progress value={(item.current_stock / item.reorder_point) * 100} className="w-16 h-2" />
                        </div>
                      </TableCell>
                      <TableCell>{item.reorder_point}</TableCell>
                      <TableCell>{item.supplier}</TableCell>
                      <TableCell>{getUrgencyBadge(item.urgency)}</TableCell>
                      <TableCell>
                        {canManageReorders ? <Input type="number" defaultValue={item.suggested_qty} className="w-20 h-8" /> : item.suggested_qty}
                      </TableCell>
                      {canManageReorders && (
                        <TableCell className="text-right">
                          <Button size="sm" disabled={!item.supplier_id || createMutation.isPending} onClick={() => createMutation.mutate(item)}>
                            <Send className="mr-1 h-3 w-3" />
                            Order
                          </Button>
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="orders" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Pending Orders</CardTitle>
              <CardDescription>Orders awaiting approval or in progress</CardDescription>
            </CardHeader>
            <CardContent>
              <ReorderTable orders={orders} canApprove={canManageReorders} onApprove={(id) => approveMutation.mutate(id)} onView={setSelectedOrder} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Order History</CardTitle>
              <CardDescription>Completed orders and fulfillment records</CardDescription>
            </CardHeader>
            <CardContent>
              {history.length ? (
                <ReorderTable orders={history} canApprove={false} onView={setSelectedOrder} />
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  <Package className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No completed order history yet</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={manualDialogOpen} onOpenChange={setManualDialogOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Create Manual Reorder</DialogTitle>
            <DialogDescription>Select product, supplier, quantity, and delivery details.</DialogDescription>
          </DialogHeader>
          <form onSubmit={submitManualOrder} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label>Product</Label>
                <Select
                  value={manualForm.inventory_id}
                  onValueChange={(value) => {
                    const item = inventory.find((inventoryItem) => String(inventoryItem.id) === value);
                    setManualForm((form) => ({
                      ...form,
                      inventory_id: value,
                      unit_price: item ? String(item.price) : form.unit_price,
                    }));
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select product" />
                  </SelectTrigger>
                  <SelectContent>
                    {inventory.map((item) => (
                      <SelectItem key={item.id} value={String(item.id)}>
                        {item.sku} - {item.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Supplier</Label>
                <Select value={manualForm.supplier_id} onValueChange={(value) => setManualForm((form) => ({ ...form, supplier_id: value }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select supplier" />
                  </SelectTrigger>
                  <SelectContent>
                    {suppliers.map((supplier) => (
                      <SelectItem key={supplier.id} value={String(supplier.id)}>
                        {supplier.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Quantity</Label>
                <Input
                  type="number"
                  min="1"
                  value={manualForm.quantity}
                  onChange={(event) => setManualForm((form) => ({ ...form, quantity: event.target.value }))}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Unit Price</Label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={manualForm.unit_price}
                  onChange={(event) => setManualForm((form) => ({ ...form, unit_price: event.target.value }))}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Expected Delivery</Label>
                <Input
                  type="date"
                  value={manualForm.expected_delivery}
                  onChange={(event) => setManualForm((form) => ({ ...form, expected_delivery: event.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label>Estimated Total</Label>
                <Input readOnly value={formatCurrency(Number(manualForm.quantity || 0) * Number(manualForm.unit_price || 0))} />
              </div>
            </div>
            {selectedInventory && (
              <p className="text-sm text-muted-foreground">
                Current stock: {selectedInventory.stock} · Reorder point: {selectedInventory.threshold}
              </p>
            )}
            <div className="space-y-2">
              <Label>Notes</Label>
              <Textarea value={manualForm.notes} onChange={(event) => setManualForm((form) => ({ ...form, notes: event.target.value }))} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setManualDialogOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={manualCreateMutation.isPending || !manualForm.inventory_id || !manualForm.supplier_id || !manualForm.quantity || !manualForm.unit_price}>
                Create Order
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!orderDetail} onOpenChange={(open) => !open && setSelectedOrder(null)}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Order Details</DialogTitle>
            <DialogDescription>{orderDetail?.order_number}</DialogDescription>
          </DialogHeader>
          {orderDetail && (
            <div className="space-y-4">
              <div className="grid gap-3 md:grid-cols-2">
                <DetailItem label="Status" value={getStatusBadge(orderDetail.status)} />
                <DetailItem label="Urgency" value={getUrgencyBadge(orderDetail.urgency)} />
                <DetailItem label="Product" value={`${orderDetail.inventory?.sku ?? "N/A"} - ${orderDetail.inventory?.name ?? "Unknown"}`} />
                <DetailItem label="Supplier" value={orderDetail.supplier?.name ?? "No supplier"} />
                <DetailItem label="Quantity" value={orderDetail.quantity} />
                <DetailItem label="Unit Price" value={formatCurrency(orderDetail.unit_price)} />
                <DetailItem label="Total Amount" value={formatCurrency(orderDetail.total_amount)} />
                <DetailItem label="Created" value={new Date(orderDetail.created_at).toLocaleString()} />
                <DetailItem label="Expected Delivery" value={orderDetail.expected_delivery ? new Date(orderDetail.expected_delivery).toLocaleDateString() : "Not set"} />
                <DetailItem label="Actual Delivery" value={orderDetail.actual_delivery ? new Date(orderDetail.actual_delivery).toLocaleDateString() : "Not delivered"} />
              </div>
              <div className="rounded-lg border p-3">
                <p className="text-sm font-medium">Notes</p>
                <p className="text-sm text-muted-foreground">{orderDetail.notes || "No notes provided"}</p>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ReorderTable({ orders, canApprove, onApprove, onView }: { orders: Reorder[]; canApprove: boolean; onApprove?: (id: number) => void; onView: (order: Reorder) => void }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Order ID</TableHead>
          <TableHead>Supplier</TableHead>
          <TableHead>Product</TableHead>
          <TableHead>Total</TableHead>
          <TableHead>Date</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {orders.map((order) => (
          <TableRow key={order.id}>
            <TableCell className="font-mono text-sm">{order.order_number}</TableCell>
            <TableCell className="font-medium">{order.supplier?.name ?? "No supplier"}</TableCell>
            <TableCell>{order.inventory?.name ?? "Unknown product"}</TableCell>
            <TableCell>{formatCurrency(order.total_amount)}</TableCell>
            <TableCell>{new Date(order.created_at).toLocaleDateString()}</TableCell>
            <TableCell>{getStatusBadge(order.status)}</TableCell>
            <TableCell className="text-right">
              <div className="flex justify-end gap-2">
                <Button variant="outline" size="sm" onClick={() => onView(order)}>View</Button>
                {canApprove && order.status === "pending_approval" && (
                  <Button size="sm" className="bg-success hover:bg-success/90" onClick={() => onApprove?.(order.id)}>Approve</Button>
                )}
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function DetailItem({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="rounded-lg border p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <div className="mt-1 text-sm font-medium">{value}</div>
    </div>
  );
}
