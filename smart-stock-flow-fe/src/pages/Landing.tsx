import { Link } from "react-router-dom";
import { ArrowRight, BarChart3, Brain, Package, RefreshCw, ShieldCheck, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const features = [
  { icon: Brain, title: "AI Forecasting", text: "Predict demand using real inventory, reorder, and sales movement data." },
  { icon: RefreshCw, title: "Smart Reordering", text: "Recommend quantities, suppliers, and reorder points before stockouts happen." },
  { icon: Truck, title: "Supplier Workflow", text: "Suppliers receive approved orders, accept, reject, and mark deliveries as shipped." },
  { icon: BarChart3, title: "Live Analytics", text: "Managers track stock value, forecast accuracy, alerts, and supplier performance." },
];

export default function Landing() {
  return (
    <main className="min-h-screen bg-background">
      <section className="px-6 py-8">
        <nav className="mx-auto flex max-w-7xl items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Package className="h-5 w-5" />
            </div>
            <span className="text-xl font-bold">InventoryAI</span>
          </div>
          <div className="flex gap-2">
            <Button variant="ghost" asChild><Link to="/login">Login</Link></Button>
            <Button asChild><Link to="/signup">Get Started</Link></Button>
          </div>
        </nav>
        <div className="mx-auto grid max-w-7xl gap-10 py-20 lg:grid-cols-2 lg:items-center">
          <div className="space-y-6">
            <p className="text-sm font-semibold uppercase tracking-[0.3em] text-primary">Smart stock flow</p>
            <h1 className="text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
              AI-powered inventory, forecasting, reordering, and POS in one system.
            </h1>
            <p className="max-w-xl text-lg text-muted-foreground">
              Admins and managers control stock, forecasts, suppliers, reports, users, and direct sales while suppliers only manage assigned purchase orders.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button size="lg" asChild><Link to="/login">Open Dashboard <ArrowRight className="ml-2 h-4 w-4" /></Link></Button>
              <Button size="lg" variant="outline" asChild><Link to="/signup">Create Account</Link></Button>
            </div>
          </div>
          <Card className="overflow-hidden border-primary/20 bg-primary/5">
            <CardContent className="grid gap-4 p-6 sm:grid-cols-2">
              {["Forecast Accuracy", "Low Stock Alerts", "Supplier Orders", "POS Sales"].map((item, index) => (
                <div key={item} className="rounded-xl border bg-background p-5 shadow-sm">
                  <p className="text-3xl font-bold text-primary">{["92%", "18", "24", "RWF 12M"][index]}</p>
                  <p className="mt-2 text-sm text-muted-foreground">{item}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </section>

      <section className="border-y bg-muted/30 px-6 py-16">
        <div className="mx-auto grid max-w-7xl gap-4 md:grid-cols-2 lg:grid-cols-4">
          {features.map((feature) => {
            const Icon = feature.icon;
            return (
              <Card key={feature.title}>
                <CardContent className="space-y-4 p-6">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Icon className="h-6 w-6" />
                  </div>
                  <h2 className="font-semibold">{feature.title}</h2>
                  <p className="text-sm text-muted-foreground">{feature.text}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      <section className="px-6 py-16">
        <div className="mx-auto max-w-7xl">
          <h2 className="text-3xl font-bold">How the system flows</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-4">
            {["Sales reduce inventory", "AI forecasts demand", "Managers approve reorders", "Suppliers fulfill orders"].map((step, index) => (
              <div key={step} className="rounded-xl border p-5">
                <p className="text-sm font-bold text-primary">Step {index + 1}</p>
                <p className="mt-2 font-medium">{step}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="px-6 pb-20">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 rounded-3xl bg-primary p-8 text-primary-foreground md:flex-row md:items-center md:justify-between">
          <div>
            <ShieldCheck className="mb-3 h-8 w-8" />
            <h2 className="text-3xl font-bold">Role-based from the first click.</h2>
            <p className="mt-2 max-w-2xl text-primary-foreground/80">Admins manage everything, managers operate stock and POS, suppliers only see their profile and assigned orders.</p>
          </div>
          <Button variant="secondary" size="lg" asChild><Link to="/login">Sign In</Link></Button>
        </div>
      </section>
    </main>
  );
}
