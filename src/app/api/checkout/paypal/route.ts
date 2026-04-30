import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'

async function getPayPalAccessToken(): Promise<string> {
  const credentials = Buffer.from(
    `${process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID}:${process.env.PAYPAL_CLIENT_SECRET}`
  ).toString('base64')

  const baseUrl = process.env.PAYPAL_MODE === 'live'
    ? 'https://api-m.paypal.com'
    : 'https://api-m.sandbox.paypal.com'

  const res = await fetch(`${baseUrl}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${credentials}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  })
  const data = await res.json()
  return data.access_token
}

export async function POST(request: Request) {
  try {
    const { orderId } = await request.json()
    if (!orderId) return NextResponse.json({ error: 'orderId fehlt' }, { status: 400 })

    const supabase = await createAdminClient()
    const { data: order } = await supabase
      .from('orders')
      .select('total, delivery_fee, items:order_items(name_at_order, price_at_order, quantity)')
      .eq('id', orderId)
      .single()

    if (!order) return NextResponse.json({ error: 'Bestellung nicht gefunden' }, { status: 404 })

    const accessToken = await getPayPalAccessToken()
    const baseUrl = process.env.PAYPAL_MODE === 'live'
      ? 'https://api-m.paypal.com'
      : 'https://api-m.sandbox.paypal.com'

    const appUrl = process.env.NEXTAUTH_URL ?? 'http://localhost:3000'

    const ppOrder = await fetch(`${baseUrl}/v2/checkout/orders`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        intent: 'CAPTURE',
        purchase_units: [{
          reference_id: orderId,
          amount: {
            currency_code: 'EUR',
            value: order.total.toFixed(2),
          },
        }],
        application_context: {
          return_url: `${appUrl}/api/checkout/paypal/capture?orderId=${orderId}`,
          cancel_url: `${appUrl}/checkout?payment=cancelled`,
        },
      }),
    }).then((r) => r.json())

    const approvalUrl = ppOrder.links?.find((l: { rel: string; href: string }) => l.rel === 'approve')?.href

    await supabase.from('orders').update({ paypal_order_id: ppOrder.id }).eq('id', orderId)

    return NextResponse.json({ approvalUrl })
  } catch (err) {
    console.error('[PayPal Checkout]', err)
    return NextResponse.json({ error: 'PayPal-Fehler' }, { status: 500 })
  }
}
