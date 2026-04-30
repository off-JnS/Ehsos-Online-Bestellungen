'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Eye, EyeOff } from 'lucide-react'
import toast from 'react-hot-toast'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    const supabase = createClient()
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) {
      toast.error(error.message === 'Invalid login credentials'
        ? 'E-Mail oder Passwort falsch.'
        : error.message)
      setLoading(false)
      return
    }
    toast.success('Willkommen zurück!')
    router.push('/')
    router.refresh()
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-brand-darker">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <Link href="/" className="inline-block">
            <span className="logo text-white">EHSO'S</span>
            <span className="logo-accent logo ml-2">BURGER</span>
          </Link>
          <p className="text-zinc-400 mt-2">Melde dich an, um zu bestellen</p>
        </div>

        <div className="card p-8">
          <h1 className="text-2xl font-bold text-white mb-6">Anmelden</h1>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm text-zinc-400 mb-1.5">
                E-Mail-Adresse
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="deine@email.de"
                className="input"
                autoComplete="email"
              />
            </div>

            <div>
              <label className="block text-sm text-zinc-400 mb-1.5">
                Passwort
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="input pr-10"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full mt-2"
            >
              {loading ? 'Wird angemeldet...' : 'Anmelden'}
            </button>
          </form>

          <p className="text-center text-zinc-400 text-sm mt-6">
            Noch kein Konto?{' '}
            <Link
              href="/registrieren"
              className="text-brand-primary hover:text-brand-primaryDark font-semibold"
            >
              Jetzt registrieren
            </Link>
          </p>

          {/* Demo-Modus */}
          <div className="mt-6 pt-6 border-t border-zinc-800">
            <p className="text-center text-zinc-600 text-xs mb-3 uppercase tracking-wider">Demo-Modus</p>
            <button
              type="button"
              onClick={() => {
                localStorage.setItem('ehsos-demo', 'true')
                router.push('/')
              }}
              className="w-full py-2.5 rounded-xl border border-dashed border-zinc-600 text-zinc-400 hover:border-brand-primary hover:text-brand-primary text-sm font-medium transition-colors"
            >
              🎭 Demo überspringen – direkt zur App
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
