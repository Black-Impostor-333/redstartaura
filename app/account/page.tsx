import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountView } from "@/components/account-view";

export const metadata: Metadata = { title: "Account", description: "Sign in to AURA, see your orders, and update your profile." };

export default function AccountPage() {
  return (
    <Suspense fallback={<p className="px-6 py-20">Opening your account…</p>}>
      <AccountView />
    </Suspense>
  );
}
