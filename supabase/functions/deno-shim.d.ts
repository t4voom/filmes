// Declarações mínimas para checar os tipos da Edge Function com o tsc do projeto
// (no Supabase ela roda em Deno de verdade). Não é enviado no deploy.
declare const Deno: {
  env: { get(name: string): string | undefined }
  serve(handler: (req: Request) => Response | Promise<Response>): void
}
declare module 'jsr:@supabase/supabase-js@2' {
  export * from '@supabase/supabase-js'
}
