"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CreditCard } from "lucide-react";

interface Org {
  id: string;
  name: string;
  creditsBalance: number;
}

export function CreditManager({ organizations }: { organizations: Org[] }) {
  const [selectedOrg, setSelectedOrg] = useState<string>("");
  const [amount, setAmount] = useState(100);
  const [type, setType] = useState<"grant" | "deduct" | "adjustment">("grant");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const router = useRouter();

  const handleSubmit = async () => {
    if (!selectedOrg || amount <= 0) return;

    setLoading(true);
    setMessage(null);

    try {
      const res = await fetch("/api/admin/credits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orgId: selectedOrg,
          amount,
          type,
          description: description || `Admin ${type}: ${amount} credits`,
        }),
      });

      const data = await res.json();

      if (res.ok) {
        setMessage({ type: "success", text: data.message });
        setDescription("");
        router.refresh();
      } else {
        setMessage({ type: "error", text: data.error || "Failed" });
      }
    } catch {
      setMessage({ type: "error", text: "Network error" });
    } finally {
      setLoading(false);
    }
  };

  const selectedOrgData = organizations.find((o) => o.id === selectedOrg);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CreditCard className="h-4 w-4" />
          Credit Manager
        </CardTitle>
        <CardDescription>Grant, deduct, or adjust credits for organizations</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <Label>Organization</Label>
          <Select value={selectedOrg} onValueChange={(v) => setSelectedOrg(v ?? "")}>
            <SelectTrigger className="mt-1">
              <SelectValue placeholder="Select an organization" />
            </SelectTrigger>
            <SelectContent>
              {organizations.map((org) => (
                <SelectItem key={org.id} value={org.id}>
                  {org.name} ({org.creditsBalance} credits)
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {selectedOrgData && (
          <div className="rounded-md bg-muted p-3 text-sm">
            Current balance: <strong>{selectedOrgData.creditsBalance}</strong> credits
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label>Type</Label>
            <Select value={type} onValueChange={(v) => v && setType(v as "grant" | "deduct" | "adjustment")}>
              <SelectTrigger className="mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="grant">Grant (Add)</SelectItem>
                <SelectItem value="deduct">Deduct (Remove)</SelectItem>
                <SelectItem value="adjustment">Adjustment</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>Amount</Label>
            <Input
              type="number"
              min={1}
              value={amount}
              onChange={(e) => setAmount(parseInt(e.target.value) || 0)}
              className="mt-1"
            />
          </div>
        </div>

        <div>
          <Label>Description (optional)</Label>
          <Input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Reason for adjustment"
            className="mt-1"
          />
        </div>

        <Button
          onClick={handleSubmit}
          disabled={loading || !selectedOrg || amount <= 0}
          variant={type === "deduct" ? "destructive" : "default"}
        >
          {loading
            ? "Processing..."
            : `${type === "grant" ? "Grant" : type === "deduct" ? "Deduct" : "Adjust"} ${amount} Credits`}
        </Button>

        {message && (
          <p
            className={`text-sm ${
              message.type === "success" ? "text-green-600" : "text-red-600"
            }`}
          >
            {message.text}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
