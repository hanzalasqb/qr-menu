import { endSession } from "@/lib/auth";
import { api } from "@/lib/http";

export const POST = api(async () => {
  await endSession();
  return { redirect: "/login" };
});