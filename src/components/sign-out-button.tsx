"use client";

import { signOut } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { LogOut } from "lucide-react";

export function SignOutButton() {
  return (
    <form action="/api/auth/signout" method="POST">
      <input type="hidden" name="csrfToken" value="" />
      <Button
        variant="ghost"
        size="sm"
        type="button"
        onClick={() => signOut({ callbackUrl: "/login" })}
      >
        <LogOut className="h-4 w-4 mr-1" />
        Sign Out
      </Button>
    </form>
  );
}
