import { randomUUID } from 'crypto'
import 'dotenv/config'
import { NextResponse } from 'next/server'

export async function POST() {
    const res = await fetch('https://quickpayph.com/api/v1/checkouts', {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${process.env.QUICKPAY_API_KEY}`,
            'Content-Type': 'application/json',
            'Idempotency-Key': `order-${randomUUID()}`,
        },
        body: JSON.stringify({
            amount: 14900, // 149.00 pesos, in centavos
            reference: `order-${randomUUID()}`,
            description: 'Fudge Checkout',
            success_url: 'https://fudge-app.vercel.app/hom',
            cancel_url: 'https://fudge-app.vercel.app/home',
            metadata: { order_id: randomUUID() },
        }),
    })
    const checkout = await res.json()

    if (!res.ok) {
        throw new Error(`${checkout.error}: ${checkout.message}`)
    }

    console.log(checkout.url) // open this URL to pay

    return NextResponse.json({
        checkout
    })
}