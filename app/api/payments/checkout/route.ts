import { usersTable } from '@/db/schema';
import { randomUUID } from 'crypto'
import 'dotenv/config'
import { drizzle } from 'drizzle-orm/neon-http';
import { NextResponse } from 'next/server'

const db = drizzle(process.env.DATABASE_URL!);

export async function POST() {
    const id = randomUUID().split("-")[1].toLowerCase()
    const res = await fetch('https://quickpayph.com/api/v1/checkouts', {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${process.env.QUICKPAY_API_KEY}`,
            'Content-Type': 'application/json',
            'Idempotency-Key': `order-${id}`,
        },
        body: JSON.stringify({
            amount: 14900, // 149.00 pesos, in centavos
            reference: `order-${id}`,
            description: 'Fudge Checkout',
            success_url: `https://fudge-app.vercel.app/actvation/${id}`,
            cancel_url: 'https://fudge-app.vercel.app/home',
            metadata: { order_id: id },
        }),
    })
    const checkout = await res.json()

    if (!res.ok) {
        throw new Error(`${checkout.error}: ${checkout.message}`)
    }

    await db.insert(usersTable).values({ id: randomUUID(), activationCode: id, paymentUrl: checkout.url })

    console.log(checkout.url) // open this URL to pay

    return NextResponse.json({
        id,
        checkout
    })
}