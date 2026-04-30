import { NextResponse } from 'next/server'
import { stripe } from '@/lib/stripe'
import { createAdminClient } from '@/lib/supabase/server'

export async function POST(request: Request) {
  try {
    const { orderId } = await request.json()
    if (!orderId) return NextResponse.json({ error: 'orderId fehlt' }, { status: 400 })

    const supabase = await createAdminClient()
    const { data: order } = await supabase
      .from('orders')
      .select('*, items:order_items(*, menu_item:menu_items(name))')
      .eq('id', orderId)
      .single()

    if (!order) return NextResponse.json({ error: 'Bestellung nicht gefunden' }, { status: 404 })

    const lineItems = order.items.map((item: { name_at_order: string; price_at_order: number; quantity: number }) => ({
      price_data: {
        currency: 'eur',
        product_data: { name: item.name_at_order },
        unit_amount: Math.round(item.price_at_order * 100),
      },
      quantity: item.quantity,
    }))

    if (order.delivery_fee > 0) {
      lineItems.push({
        price_data: {
          currency: 'eur',
          product_data: { name: 'Liefergebühr' },
          unit_amount: Math.round(order.delivery_fee * 100),
        },
        quantity: 1,
      })
    }

    const baseUrl = process.env.NEXTAUTH_URL ?? 'http://localhost:3000'

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: lineItems,
      mode: 'payment',
      success_url: `${baseUrl}/tracking/${orderId}?payment=success`,
      cancel_url: `${baseUrl}/checkout?payment=cancelled`,
      metadata: { orderId },
    })

    await supabase
      .from('orders')
      .update({ stripe_payment_intent_id: session.payment_intent as string })
      .eq('id', orderId)

    return NextResponse.json({ url: session.url })
  } catch (err) {
    console.error('[Stripe Checkout]', err)
    return NextResponse.json({ error: 'Stripe-Fehler' }, { status: 500 })
  }
}
