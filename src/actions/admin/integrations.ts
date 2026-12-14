"use server";

import { revalidatePath } from "next/cache";

import { disconnectGoogle } from "@/lib/google/calendar";

import { guarded } from "../guard";
import { succeed } from "../types";

export async function disconnectGoogleCalendar() {
  return guarded("integrations:manage", async () => {
    await disconnectGoogle();
    revalidatePath("/admin/settings");
    return succeed();
  });
}
