import { activationTable } from '@/db/schema';
import { randomUUID } from 'crypto'
import 'dotenv/config'
import { drizzle } from 'drizzle-orm/neon-http';
import { NextResponse } from 'next/server'

const db = drizzle(process.env.DATABASE_URL!);

export async function POST() {
    const orderId = randomUUID().split("-")[4].toLowerCase()
    const res = await fetch('https://quickpayph.com/api/v1/checkouts', {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${process.env.QUICKPAY_API_KEY}`,
            'Content-Type': 'application/json',
            'Idempotency-Key': `order-${orderId}`,
        },
        body: JSON.stringify({
            amount: 14900, // 149.00 pesos, in centavos
            reference: `order-${orderId}`,
            description: 'Fudge Checkout',
            success_url: `https://fudge-app.vercel.app/activation?orderId=${orderId}`,
            cancel_url: 'https://fudge-app.vercel.app/home',
            metadata: { order_id: orderId },
        }),
    })

    const checkout = await res.json()

    if (!res.ok) {
        throw new Error(`${checkout.error}: ${checkout.message}`)
    }

    await db.insert(activationTable).values({
        id: randomUUID(),
        orderId: orderId,
        paymentUrl: checkout.url,
        checkoutId: checkout.id
    })

    return NextResponse.json({
        orderId,
        checkout
    })
}
