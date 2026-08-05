import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Search,
  Plus,
  Download,
  Filter,
  MoreHorizontal,
  Package,
  Edit,
  Trash2,
  Eye,
  TrendingUp,
  TrendingDown,
  DollarSign,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/AuthContext";
import { ROLES } from "@/lib/roles";
import { InventoryItem, inventoryService } from "@/lib/inventoryService";
import { useToast } from "@/hooks/use-toast";
import { CenteredLoader } from "@/components/ui/centered-loader";

const getStatus = (stock: number, threshold: number) => {
  const ratio = threshold > 0 ? stock / threshold : 1;
  if (ratio < 0.5) return "critical";
  if (ratio < 1) return "low";
  return "optimal";
};

const getStatusBadge = (status: string) => {
  switch (status) {
    case "critical":
      return <Badge variant="destructive">Critical</Badge>;
    case "low":
      return <Badge className="bg-warning text-warning-foreground">Low Stock</Badge>;
    case "optimal":
      return <Badge className="bg-success text-success-foreground">Optimal</Badge>;
    default:
      return <Badge variant="secondary">{status}</Badge>;
  }
};

const getSold30Days = (item: InventoryItem) => item.metadata?.sold_30_days ?? 0;

export default function Inventory() {
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [addProductOpen, setAddProductOpen] = useState(false);
  const [viewProduct, setViewProduct] = useState<InventoryItem | null>(null);
  const [editProduct, setEditProduct] = useState<InventoryItem | null>(null);
  const [productForm, setProductForm] = useState({
    name: "",
    category: "",
    stock: "",
    threshold: "",
    price: "",
    trend: "stable" as InventoryItem["trend"],
  });
  const [editForm, setEditForm] = useState({
    name: "",
    category: "",
    stock: "",
    threshold: "",
    price: "",
    trend: "stable" as InventoryItem["trend"],
  });
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const canManageInventory = user?.role_id === ROLES.ADMIN || user?.role_id === ROLES.MANAGER;
  const canViewFinancials = canManageInventory;

  const inventoryQuery = useQuery({
    queryKey: ["inventory", searchQuery, categoryFilter, statusFilter],
    queryFn: () => inventoryService.list({ search: searchQuery, category: categoryFilter, status: statusFilter, perPage: 50 }),
  });

  const deleteMutation = useMutation({
    mutationFn: inventoryService.remove,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      toast({ title: "Product deleted", description: "Inventory item removed successfully." });
    },
    onError: () => {
      toast({ title: "Delete failed", description: "Could not remove the item.", variant: "destructive" });
    },
  });

  const createMutation = useMutation({
    mutationFn: () => inventoryService.create({
      name: productForm.name,
      category: productForm.category,
      stock: Number(productForm.stock),
      threshold: Number(productForm.threshold),
      price: Number(productForm.price),
      trend: productForm.trend,
      metadata: { sold_30_days: 0 },
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      toast({ title: "Product added", description: "Inventory item created successfully." });
      setAddProductOpen(false);
      setProductForm({ name: "", category: "", stock: "", threshold: "", price: "", trend: "stable" });
    },
    onError: () => {
      toast({ title: "Create failed", description: "Could not add product.", variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: () => inventoryService.update(editProduct!.id, {
      name: editForm.name,
      category: editForm.category,
      stock: Number(editForm.stock),
      threshold: Number(editForm.threshold),
      price: Number(editForm.price),
      trend: editForm.trend,
      metadata: editProduct?.metadata ?? { sold_30_days: 0 },
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      toast({ title: "Product updated", description: "Inventory item updated successfully." });
      setEditProduct(null);
    },
    onError: () => {
      toast({ title: "Update failed", description: "Could not update product.", variant: "destructive" });
    },
  });

  const inventoryData = inventoryQuery.data?.data ?? [];
  const categories = [...new Set(inventoryData.map((item) => item.category))];
  const totalSold = inventoryData.reduce((total, item) => total + getSold30Days(item), 0);
  const salesRevenue = inventoryData.reduce((total, item) => total + getSold30Days(item) * Number(item.price), 0);
  const criticalCount = inventoryData.filter((item) => getStatus(item.stock, item.threshold) === "critical").length;

  if (inventoryQuery.isLoading) {
    return <CenteredLoader label="Loading inventory data..." />;
  }

  const handleExport = async () => {
    const response = await inventoryService.export();
    const rows = response.data ?? [];
    const headers = ["sku", "name", "category", "stock", "threshold", "price", "trend"];
    const csv = [
      headers.join(","),
      ...rows.map((item) => headers.map((header) => JSON.stringify(item[header as keyof InventoryItem] ?? "")).join(",")),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "inventory-products.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const openEditProduct = (item: InventoryItem) => {
    setEditProduct(item);
    setEditForm({
      name: item.name,
      category: item.category,
      stock: String(item.stock),
      threshold: String(item.threshold),
      price: String(item.price),
      trend: item.trend,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Sales Data & Inventory Management</h1>
          <p className="text-muted-foreground">Track stock levels, sales movement, and product performance</p>
        </div>
        {canManageInventory && (
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleExport}>
              <Download className="mr-2 h-4 w-4" />
              Export
            </Button>
            <Button size="sm" className="gradient-primary" onClick={() => setAddProductOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Add Product
            </Button>
          </div>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                <Package className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total SKUs</p>
                <p className="text-2xl font-bold">{inventoryQuery.data?.total ?? inventoryData.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-success/10">
                <TrendingUp className="h-6 w-6 text-success" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Units Sold (30d)</p>
                <p className="text-2xl font-bold">{totalSold}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        {canViewFinancials && (
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-warning/10">
                  <DollarSign className="h-6 w-6 text-warning" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Sales Revenue (30d)</p>
                  <p className="text-2xl font-bold">RWF {Math.round(salesRevenue / 1000)}k</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-destructive/10">
                <Package className="h-6 w-6 text-destructive" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Critical</p>
                <p className="text-2xl font-bold">{criticalCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-1 items-center gap-4">
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search products or SKU..."
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="w-[180px]">
                  <Filter className="mr-2 h-4 w-4" />
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {categories.map((category) => (
                    <SelectItem key={category} value={category}>{category}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[180px]">
                  <Filter className="mr-2 h-4 w-4" />
                  <SelectValue placeholder="Stock Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="critical">Critical</SelectItem>
                  <SelectItem value="low">Low Stock</SelectItem>
                  <SelectItem value="optimal">Optimal</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <p className="text-sm text-muted-foreground">
              Showing {inventoryData.length} of {inventoryQuery.data?.total ?? inventoryData.length} products
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[100px]">SKU</TableHead>
                <TableHead>Product</TableHead>
                <TableHead>Category</TableHead>
                <TableHead className="text-center">Stock Level</TableHead>
                <TableHead className="text-right">Sold 30d</TableHead>
                {canViewFinancials && <TableHead className="text-right">Price</TableHead>}
                <TableHead>Trend</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-[50px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {inventoryData.map((item) => {
                const status = getStatus(item.stock, item.threshold);

                return (
                  <TableRow key={item.id} className="group">
                    <TableCell className="font-mono text-sm">{item.sku}</TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium">{item.name}</span>
                        <span className="text-xs text-muted-foreground">Updated {new Date(item.updated_at).toLocaleDateString()}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{item.category}</Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-3 justify-center">
                        <Progress
                          value={Math.min((item.stock / Math.max(item.threshold * 2, 1)) * 100, 100)}
                          className={cn(
                            "h-2 w-24",
                            status === "critical" && "[&>div]:bg-destructive",
                            status === "low" && "[&>div]:bg-warning",
                            status === "optimal" && "[&>div]:bg-success"
                          )}
                        />
                        <span className="text-sm font-medium w-16 text-right">
                          {item.stock} / {item.threshold}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-medium">{getSold30Days(item)}</TableCell>
                    {canViewFinancials && <TableCell className="text-right font-medium">RWF {Number(item.price).toLocaleString()}</TableCell>}
                    <TableCell>
                      {item.trend === "up" && <TrendingUp className="h-4 w-4 text-success" />}
                      {item.trend === "down" && <TrendingDown className="h-4 w-4 text-destructive" />}
                      {item.trend === "stable" && <div className="h-[2px] w-4 bg-muted-foreground rounded" />}
                    </TableCell>
                    <TableCell>{getStatusBadge(status)}</TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="opacity-0 group-hover:opacity-100 transition-opacity">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Actions</DropdownMenuLabel>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => setViewProduct(item)}>
                            <Eye className="mr-2 h-4 w-4" />
                            View Details
                          </DropdownMenuItem>
                          {canManageInventory && (
                            <>
                              <DropdownMenuItem onClick={() => openEditProduct(item)}>
                                <Edit className="mr-2 h-4 w-4" />
                                Edit Product
                              </DropdownMenuItem>
                              <DropdownMenuItem className="text-destructive" onClick={() => deleteMutation.mutate(item.id)}>
                                <Trash2 className="mr-2 h-4 w-4" />
                                Delete
                              </DropdownMenuItem>
                            </>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={addProductOpen} onOpenChange={setAddProductOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Add Product</DialogTitle>
            <DialogDescription>Create a new inventory product in the backend.</DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              createMutation.mutate();
            }}
          >
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-lg border border-dashed p-3 text-sm text-muted-foreground md:col-span-2">
                SKU will be generated automatically using the PROD### format, for example PROD099.
              </div>
              <div className="space-y-2">
                <Label>Name</Label>
                <Input value={productForm.name} onChange={(event) => setProductForm((form) => ({ ...form, name: event.target.value }))} required />
              </div>
              <div className="space-y-2">
                <Label>Category</Label>
                <Input value={productForm.category} onChange={(event) => setProductForm((form) => ({ ...form, category: event.target.value }))} required />
              </div>
              <div className="space-y-2">
                <Label>Trend</Label>
                <Select value={productForm.trend} onValueChange={(value) => setProductForm((form) => ({ ...form, trend: value as InventoryItem["trend"] }))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="stable">Stable</SelectItem>
                    <SelectItem value="up">Up</SelectItem>
                    <SelectItem value="down">Down</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Stock</Label>
                <Input type="number" min="0" value={productForm.stock} onChange={(event) => setProductForm((form) => ({ ...form, stock: event.target.value }))} required />
              </div>
              <div className="space-y-2">
                <Label>Threshold</Label>
                <Input type="number" min="0" value={productForm.threshold} onChange={(event) => setProductForm((form) => ({ ...form, threshold: event.target.value }))} required />
              </div>
              <div className="space-y-2">
                <Label>Price</Label>
                <Input type="number" min="0" step="0.01" value={productForm.price} onChange={(event) => setProductForm((form) => ({ ...form, price: event.target.value }))} required />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAddProductOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={createMutation.isPending}>Add Product</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!viewProduct} onOpenChange={(open) => !open && setViewProduct(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Product Details</DialogTitle>
            <DialogDescription>{viewProduct?.sku} - {viewProduct?.name}</DialogDescription>
          </DialogHeader>
          {viewProduct && (
            <div className="grid gap-3 md:grid-cols-2">
              <InventoryDetail label="SKU" value={viewProduct.sku} />
              <InventoryDetail label="Name" value={viewProduct.name} />
              <InventoryDetail label="Category" value={viewProduct.category} />
              <InventoryDetail label="Stock" value={String(viewProduct.stock)} />
              <InventoryDetail label="Threshold" value={String(viewProduct.threshold)} />
              <InventoryDetail label="Price" value={`RWF ${Number(viewProduct.price).toLocaleString()}`} />
              <InventoryDetail label="Sold 30 Days" value={String(getSold30Days(viewProduct))} />
              <InventoryDetail label="Status" value={getStatus(viewProduct.stock, viewProduct.threshold)} />
              <InventoryDetail label="Trend" value={viewProduct.trend} />
              <InventoryDetail label="Last Updated" value={new Date(viewProduct.updated_at).toLocaleString()} />
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!editProduct} onOpenChange={(open) => !open && setEditProduct(null)}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit Product</DialogTitle>
            <DialogDescription>Update {editProduct?.sku} in the backend inventory.</DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              updateMutation.mutate();
            }}
          >
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label>Name</Label>
                <Input value={editForm.name} onChange={(event) => setEditForm((form) => ({ ...form, name: event.target.value }))} required />
              </div>
              <div className="space-y-2">
                <Label>Category</Label>
                <Input value={editForm.category} onChange={(event) => setEditForm((form) => ({ ...form, category: event.target.value }))} required />
              </div>
              <div className="space-y-2">
                <Label>Trend</Label>
                <Select value={editForm.trend} onValueChange={(value) => setEditForm((form) => ({ ...form, trend: value as InventoryItem["trend"] }))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="stable">Stable</SelectItem>
                    <SelectItem value="up">Up</SelectItem>
                    <SelectItem value="down">Down</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Stock</Label>
                <Input type="number" min="0" value={editForm.stock} onChange={(event) => setEditForm((form) => ({ ...form, stock: event.target.value }))} required />
              </div>
              <div className="space-y-2">
                <Label>Threshold</Label>
                <Input type="number" min="0" value={editForm.threshold} onChange={(event) => setEditForm((form) => ({ ...form, threshold: event.target.value }))} required />
              </div>
              <div className="space-y-2">
                <Label>Price</Label>
                <Input type="number" min="0" step="0.01" value={editForm.price} onChange={(event) => setEditForm((form) => ({ ...form, price: event.target.value }))} required />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditProduct(null)}>Cancel</Button>
              <Button type="submit" disabled={updateMutation.isPending || !editProduct}>Save Changes</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function InventoryDetail({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-sm font-medium capitalize">{value}</p>
    </div>
  );
}
