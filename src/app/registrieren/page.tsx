'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Eye, EyeOff } from 'lucide-react'
import toast from 'react-hot-toast'

export default function RegisterPage() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    if (password.length < 8) {
      toast.error('Passwort muss mindestens 8 Zeichen lang sein.')
      return
    }
    setLoading(true)
    const supabase = createClient()
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { name, phone, role: 'customer' },
      },
    })
    if (error) {
      toast.error(error.message)
      setLoading(false)
      return
    }
    toast.success('Konto erstellt! Du wirst weitergeleitet...')
    router.push('/')
    router.refresh()
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-brand-darker">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link href="/" className="inline-block">
            <span className="logo text-white">EHSO'S</span>
            <span className="logo-accent logo ml-2">BURGER</span>
          </Link>
          <p className="text-zinc-400 mt-2">Erstelle dein Konto und bestelle los</p>
        </div>

        <div className="card p-8">
          <h1 className="text-2xl font-bold text-white mb-6">Registrieren</h1>

          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label className="block text-sm text-zinc-400 mb-1.5">
                Vollständiger Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Max Mustermann"
                className="input"
                autoComplete="name"
              />
            </div>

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
                Telefonnummer{' '}
                <span className="text-zinc-600">(optional)</span>
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+49 123 456789"
                className="input"
                autoComplete="tel"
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
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mindestens 8 Zeichen"
                  className="input pr-10"
                  autoComplete="new-password"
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
              {loading ? 'Wird erstellt...' : 'Konto erstellen'}
            </button>
          </form>

          <p className="text-center text-zinc-400 text-sm mt-6">
            Schon ein Konto?{' '}
            <Link
              href="/login"
              className="text-brand-primary hover:text-brand-primaryDark font-semibold"
            >
              Anmelden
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
