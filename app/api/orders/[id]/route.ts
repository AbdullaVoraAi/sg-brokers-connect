import { NextResponse } from "next/server";
import { deleteOrder, updateOrder } from "@/lib/store";
import type { OrderStatus, UpdateOrderInput } from "@/lib/types";

const ALLOWED_STATUSES: OrderStatus[] = [
  "OPEN",
  "EXECUTED",
  "PARTIAL",
  "CANCELLED",
  "REJECTED",
];

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const body = (await request.json()) as UpdateOrderInput;

    if (body.status && !ALLOWED_STATUSES.includes(body.status)) {
      return NextResponse.json(
        { error: "Invalid order status." },
        { status: 400 },
      );
    }

    if (
      body.quantity !== undefined &&
      (!Number.isInteger(Number(body.quantity)) || Number(body.quantity) <= 0)
    ) {
      return NextResponse.json(
        { error: "Quantity must be a positive whole number." },
        { status: 400 },
      );
    }

    if (body.price !== undefined && Number(body.price) <= 0) {
      return NextResponse.json(
        { error: "Price must be greater than 0." },
        { status: 400 },
      );
    }

    const updated = await updateOrder(id, {
      quantity: body.quantity !== undefined ? Number(body.quantity) : undefined,
      price: body.price !== undefined ? Number(body.price) : undefined,
      triggerPrice:
        body.triggerPrice !== undefined ? Number(body.triggerPrice) : undefined,
      status: body.status,
    });

    if (!updated) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    return NextResponse.json({ order: updated });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unable to update order.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const removed = await deleteOrder(id);
  if (!removed) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }
  return NextResponse.json({ success: true });
}
