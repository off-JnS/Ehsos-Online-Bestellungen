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
    headers: { Authorization: `Basic ${credentials}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=client_credentials',
  })
  const data = await res.json()
  return data.access_token
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const orderId = searchParams.get('orderId')
  const paypalOrderId = searchParams.get('token')

  if (!orderId || !paypalOrderId) {
    return NextResponse.redirect(new URL('/checkout', request.url))
  }

  try {
    const accessToken = await getPayPalAccessToken()
    const baseUrl = process.env.PAYPAL_MODE === 'live'
      ? 'https://api-m.paypal.com'
      : 'https://api-m.sandbox.paypal.com'

    const capture = await fetch(`${baseUrl}/v2/checkout/orders/${paypalOrderId}/capture`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    }).then((r) => r.json())

    const supabase = await createAdminClient()

    if (capture.status === 'COMPLETED') {
      await supabase
        .from('orders')
        .update({ payment_status: 'paid', status: 'confirmed' })
        .eq('id', orderId)
      return NextResponse.redirect(new URL(`/tracking/${orderId}?payment=success`, request.url))
    } else {
      await supabase
        .from('orders')
        .update({ payment_status: 'failed', status: 'cancelled' })
        .eq('id', orderId)
      return NextResponse.redirect(new URL('/checkout?payment=cancelled', request.url))
    }
  } catch {
    return NextResponse.redirect(new URL('/checkout?payment=error', request.url))
  }
}
