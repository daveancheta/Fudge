import { activationTable } from "@/db/schema";
import { db } from "@/index";
import { randomUUID } from "crypto";
import { and, eq, ne } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const { id } = await params
    const activationCode = randomUUID().split("-")[1].toLowerCase()

    const [activation] = await db.select().from(activationTable)
        .where(eq(activationTable.orderId, id))
        .limit(1)

    if (!activation) {
        return NextResponse.json({ error: "Order not found" }, { status: 404 })
    }

    const res = await fetch(`https://quickpayph.com/api/v1/checkouts/${activation.checkoutId}`, {
        headers: { Authorization: `Bearer ${process.env.QUICKPAY_API_KEY}` },
    })

    const checkout = await res.json()

    if (!res.ok) {
        throw new Error(`${checkout.error}: ${checkout.message}`)
    }

    if (checkout.status === 'paid' && checkout.amount === 14900) {
        await db.update(activationTable).set({
            activationCode: activationCode,
            status: 'paid'
        }).where(and(eq(activationTable.orderId, id), ne(activationTable.status, "paid")))
    }

    const [updatedActivation] = await db.select().from(activationTable)
        .where(eq(activationTable.orderId, id))
        .limit(1)

    return NextResponse.json({
        updatedActivation,
        checkout
    })
}