import { useState } from "react";
import { Link } from "react-router-dom";
import { Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authService } from "@/lib/authService";
import { useToast } from "@/hooks/use-toast";
import { formatApiError } from "@/lib/errorUtils";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsLoading(true);

    try {
      const response = await authService.forgotPassword(email);
      setToken(response.reset_token ?? null);
      toast({ title: "Reset instructions created", description: response.message });
    } catch (error) {
      toast({ title: "Reset failed", description: formatApiError(error), variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30 p-6">
      <Card className="w-full max-w-md">
        <CardHeader>
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Package className="h-6 w-6" />
          </div>
          <CardTitle>Forgot password</CardTitle>
          <CardDescription>Enter your account email to generate a password reset token.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>Email address</Label>
              <Input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
            </div>
            {token && (
              <div className="rounded-lg border bg-muted p-3 text-sm">
                <p className="font-medium">Development reset token</p>
                <p className="mt-1 break-all text-muted-foreground">{token}</p>
              </div>
            )}
            <Button className="w-full" disabled={isLoading}>{isLoading ? "Sending..." : "Send reset instructions"}</Button>
            <Button variant="ghost" className="w-full" asChild><Link to="/login">Back to login</Link></Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
