import { createClient } from '@supabase/supabase-js'

// Projeto Supabase próprio do TCC (separado do banco do acervo do HUB).
// A URL não é segredo; a anon key é pública por design e vem da variável
// TCC_SUPABASE_ANON_KEY configurada na Vercel. A segurança está na RLS.
const url = import.meta.env.TCC_SUPABASE_URL || import.meta.env.VITE_SUPABASE_URL || 'https://hcedifmptpznhgjrzwha.supabase.co'
const key = import.meta.env.TCC_SUPABASE_ANON_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY

export const configurado = Boolean(url && key)
export const supabase = configurado ? createClient(url, key) : null
