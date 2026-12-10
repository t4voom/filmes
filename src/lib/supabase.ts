import { createClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/** false quando as variáveis VITE_SUPABASE_* não foram configuradas (veja SETUP-SUPABASE.md). */
export const supabaseConfigured = Boolean(url && key)

export const supabase = createClient<Database>(url || 'https://nao-configurado.supabase.co', key || 'nao-configurado', {
  auth: {
    flowType: 'pkce', // links de recuperação de senha voltam como ?code=, compatível com HashRouter
    detectSessionInUrl: true,
    persistSession: true,
    autoRefreshToken: true,
  },
  realtime: { params: { eventsPerSecond: 10 } },
})

/** URL de retorno de links do Supabase (respeita o caminho do GitHub Pages). */
export function authRedirectUrl() {
  return `${window.location.origin}${import.meta.env.BASE_URL}`
}
