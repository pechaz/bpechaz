"use client";

import { disconnectGoogleCalendar } from "@/actions/admin/integrations";
import { Button } from "@/components/atomic/atoms/Button";

import { useRunAction } from "./toast";

export function DisconnectGoogle() {
  const { run, pending } = useRunAction();
  return (
    <Button
      size="sm"
      variant="secondary"
      className="text-(--danger-text)"
      disabled={pending}
      onClick={() => {
        if (confirm("Disconnect Google Calendar? New bookings will no longer get a Meet link.")) {
          run(() => disconnectGoogleCalendar(), { success: "Google Calendar disconnected" });
        }
      }}
    >
      Disconnect
    </Button>
  );
}
