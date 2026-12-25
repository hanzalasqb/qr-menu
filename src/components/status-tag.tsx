import { STATUS_LABEL } from "@/lib/format";
import type { OrderStatus } from "@/lib/types";

const STYLE: Record<OrderStatus, string> = {
  pending: "bg-[#fdeebf] text-[#5c4300]",
  preparing: "bg-[#dbe9fc] text-[#12417f]",
  ready: "bg-[#d3f1e1] text-[#0b5a36]",
  completed: "bg-[#e7ece9] text-[#3a4741]",
  cancelled: "bg-[#fbe0de] text-[#8a1c16]",
};

export const StatusTag = ({ status }: { status: OrderStatus }) => (
  <span className={`inline-block rounded-lg px-2 py-1 text-sm font-semibold whitespace-nowrap ${STYLE[status]}`}>{STATUS_LABEL[status]}</span>
);