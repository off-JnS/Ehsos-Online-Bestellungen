import { createBrowserClient } from '@supabase/ssr'

const FALLBACK_URL = 'http://localhost:54321'
const FALLBACK_KEY = 'placeholder'

export function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  return createBrowserClient(
    url && url.startsWith('http') ? url : FALLBACK_URL,
    key && !key.startsWith('your_') ? key : FALLBACK_KEY
  )
}
