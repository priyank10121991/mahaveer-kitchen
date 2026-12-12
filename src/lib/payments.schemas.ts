import { z } from "zod";
const orderId = z.string().regex(/^order_[A-Za-z0-9]+$/).max(64);
export const razorpayEventSchema = z.object({
  event: z.string().max(100).optional(),
  payload: z.object({
    payment: z.object({ entity: z.object({ order_id: orderId.optional() }).optional() }).optional(),
    order: z.object({ entity: z.object({ id: orderId.optional() }).optional() }).optional(),
  }).optional(),
});
