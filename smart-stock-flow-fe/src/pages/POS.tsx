import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Minus, Plus, Receipt, Search, ShoppingCart, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CenteredLoader } from "@/components/ui/centered-loader";
import { inventoryService, type InventoryItem } from "@/lib/inventoryService";
import { posService, type PosTransaction } from "@/lib/posService";
import { formatApiError } from "@/lib/errorUtils";

type CartItem = {
  product: InventoryItem;
  quantity: number;
};

const currency = (value: number | string) =>
  new Intl.NumberFormat("en-RW", { style: "currency", currency: "RWF", maximumFractionDigits: 0 }).format(Number(value));

export default function POS() {
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [receipt, setReceipt] = useState<PosTransaction | null>(null);
  const queryClient = useQueryClient();

  const inventoryQuery = useQuery({
    queryKey: ["pos-inventory", search],
    queryFn: () => inventoryService.list({ search, perPage: 100 }),
  });

  const transactionsQuery = useQuery({
    queryKey: ["pos-transactions"],
    queryFn: posService.transactions,
  });

  const checkoutMutation = useMutation({
    mutationFn: () =>
      posService.checkout({
        items: cart.map((item) => ({ inventory_id: item.product.id, quantity: item.quantity })),
      }),
    onSuccess: (response) => {
      toast.success("Sale completed");
      setReceipt(response.transaction);
      setCart([]);
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      queryClient.invalidateQueries({ queryKey: ["pos-inventory"] });
      queryClient.invalidateQueries({ queryKey: ["pos-transactions"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["alerts"] });
      queryClient.invalidateQueries({ queryKey: ["alerts-unread-count"] });
      queryClient.invalidateQueries({ queryKey: ["user-activity"] });
    },
    onError: (error) => toast.error(formatApiError(error)),
  });

  const products = inventoryQuery.data?.data ?? [];
  const subtotal = useMemo(
    () => cart.reduce((total, item) => total + Number(item.product.price) * item.quantity, 0),
    [cart]
  );

  const addToCart = (product: InventoryItem) => {
    if (product.stock <= 0) {
      toast.error("This product is out of stock");
      return;
    }

    setCart((items) => {
      const existing = items.find((item) => item.product.id === product.id);

      if (!existing) {
        return [...items, { product, quantity: 1 }];
      }

      if (existing.quantity >= product.stock) {
        toast.error("Cannot sell more than available stock");
        return items;
      }

      return items.map((item) =>
        item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
      );
    });
  };

  const updateQuantity = (productId: number, quantity: number) => {
    setCart((items) =>
      items
        .map((item) =>
          item.product.id === productId
            ? { ...item, quantity: Math.min(Math.max(quantity, 1), item.product.stock) }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  if (inventoryQuery.isLoading) {
    return <CenteredLoader label="Loading POS inventory..." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Point of Sale</h1>
          <p className="text-muted-foreground">Sell products directly and update inventory automatically.</p>
        </div>
        <Badge variant="outline">{cart.length} cart items</Badge>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_420px]">
        <div className="space-y-4">
          <Card>
            <CardContent className="pt-6">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search product name or SKU..."
                  className="pl-10"
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Inventory Products</CardTitle>
              <CardDescription>Select products to add them to the sale cart.</CardDescription>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              {products.length === 0 ? (
                <p className="text-sm text-muted-foreground">No products found.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Product</TableHead>
                      <TableHead>SKU</TableHead>
                      <TableHead>Stock</TableHead>
                      <TableHead className="text-right">Price</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {products.map((product) => (
                      <TableRow key={product.id}>
                        <TableCell className="font-medium">{product.name}</TableCell>
                        <TableCell className="font-mono text-xs">{product.sku}</TableCell>
                        <TableCell>
                          <Badge variant={product.stock <= product.threshold ? "destructive" : "secondary"}>{product.stock}</Badge>
                        </TableCell>
                        <TableCell className="text-right">{currency(product.price)}</TableCell>
                        <TableCell className="text-right">
                          <Button size="sm" disabled={product.stock <= 0} onClick={() => addToCart(product)}>
                            <Plus className="mr-2 h-4 w-4" />
                            Add
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShoppingCart className="h-5 w-5" />
                Cart
              </CardTitle>
              <CardDescription>Update quantities before checkout.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {cart.length === 0 ? (
                <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                  Cart is empty. Add products from inventory.
                </p>
              ) : (
                <div className="space-y-3">
                  {cart.map((item) => (
                    <div key={item.product.id} className="rounded-lg border p-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-medium">{item.product.name}</p>
                          <p className="text-sm text-muted-foreground">{currency(item.product.price)} each</p>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setCart((items) => items.filter((cartItem) => cartItem.product.id !== item.product.id))}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="mt-3 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Button variant="outline" size="icon" onClick={() => updateQuantity(item.product.id, item.quantity - 1)}>
                            <Minus className="h-4 w-4" />
                          </Button>
                          <Input
                            type="number"
                            min="1"
                            max={item.product.stock}
                            className="w-20 text-center"
                            value={item.quantity}
                            onChange={(event) => updateQuantity(item.product.id, Number(event.target.value))}
                          />
                          <Button variant="outline" size="icon" onClick={() => updateQuantity(item.product.id, item.quantity + 1)}>
                            <Plus className="h-4 w-4" />
                          </Button>
                        </div>
                        <p className="font-semibold">{currency(Number(item.product.price) * item.quantity)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-2 border-t pt-4">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span>{currency(subtotal)}</span>
                </div>
                <div className="flex justify-between text-lg font-bold">
                  <span>Total</span>
                  <span>{currency(subtotal)}</span>
                </div>
              </div>

              <Button
                className="w-full"
                size="lg"
                disabled={cart.length === 0 || checkoutMutation.isPending}
                onClick={() => checkoutMutation.mutate()}
              >
                <Receipt className="mr-2 h-4 w-4" />
                {checkoutMutation.isPending ? "Completing sale..." : "Complete Sale"}
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recent Transactions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {(transactionsQuery.data?.data ?? []).slice(0, 5).map((transaction) => (
                <div key={transaction.id} className="flex items-center justify-between rounded-lg border p-3 text-sm">
                  <div>
                    <p className="font-medium">{transaction.transaction_number}</p>
                    <p className="text-muted-foreground">{new Date(transaction.created_at).toLocaleString()}</p>
                  </div>
                  <p className="font-semibold">{currency(transaction.total)}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={!!receipt} onOpenChange={(open) => !open && setReceipt(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Sale Receipt</DialogTitle>
            <DialogDescription>{receipt?.transaction_number}</DialogDescription>
          </DialogHeader>
          {receipt && (
            <div className="space-y-4">
              <div className="space-y-2">
                {receipt.items.map((item) => (
                  <div key={item.id} className="flex justify-between text-sm">
                    <span>{item.product_name} × {item.quantity}</span>
                    <span>{currency(item.line_total)}</span>
                  </div>
                ))}
              </div>
              <div className="flex justify-between border-t pt-3 text-lg font-bold">
                <span>Total</span>
                <span>{currency(receipt.total)}</span>
              </div>
              <Button className="w-full" onClick={() => setReceipt(null)}>Done</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
