import { requireStaff } from "@/lib/auth";
import { getLive } from "@/lib/data";
import { api } from "@/lib/http";

/** Polled by the dashboards whenever the live stream is down. */
export const GET = api(async () => {
  const user = await requireStaff();
  return getLive(user.hotel_id);
});