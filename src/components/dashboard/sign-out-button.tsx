"use client";

import { RiLogoutBoxRLine } from "@remixicon/react";
import { useState } from "react";
import { Button } from "@/components/base/buttons/button";
import { signOut } from "@/lib/save";

export function SignOutButton() {
  const [pending, setPending] = useState(false);

  async function leave() {
    setPending(true);
    if (await signOut()) setPending(false); // It didn't work: they can try again.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- a full load, so nothing stays in memory
    else window.location.assign("/login");
  }

  return (
    <Button variant="secondary" disabled={pending} onClick={leave}>
      <span className="max-[359px]:sr-only">Sign out</span>
      <RiLogoutBoxRLine className="size-5 min-[360px]:hidden" aria-hidden />
    </Button>
  );
}
