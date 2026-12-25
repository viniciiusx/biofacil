// ============================================================
// BioFácil — configurações da plataforma (edite aqui)
// ============================================================
window.BIOFACIL_CONFIG = {
  nomePlataforma: "BioFácil",

  // Preços do plano Pro
  precoMensal: "R$ 14,90/mês",
  precoAnual: "R$ 119,90/ano",

  // Como o cliente paga o Pro (Pix manual por enquanto).
  // PREENCHA depois com a sua chave Pix e o WhatsApp de suporte
  // (com DDI+DDD, só números). Enquanto o WhatsApp estiver vazio,
  // o botão de enviar comprovante fica oculto no site.
  chavePix: "SUA-CHAVE-PIX-AQUI",
  whatsappSuporte: "", // <-- PREENCHER: ex. "55DDDNUMERO"

  // Painel de administração no MODO LOCAL (teste): aqui fica só o
  // hash SHA-256 da senha forte gerada — a senha em texto puro NÃO
  // vai para o repositório público (arquivo local fora do repo).
  // No modo Supabase, o admin é a sua conta com is_admin = true.
  senhaAdminLocalHash: "97ee41d151c568571224dddb43bd14246e98e786441d089b30414c2e2d343718",

  // ---- Supabase (modo nuvem / multiusuário de verdade) ----
  // Enquanto estiver vazio, o sistema roda em MODO LOCAL:
  // funciona 100% para testar, mas os dados ficam só no aparelho
  // de quem criou a conta. Para abrir para clientes de verdade:
  // 1) Crie o 2º projeto gratuito no Supabase (o 1º é a barbearia)
  // 2) Rode o arquivo supabase-schema.sql no SQL Editor
  // 3) Cole aqui a URL do projeto e a chave "anon public"
  // Passo a passo completo no LEIA-ME.md.
  supabaseUrl: "",
  supabaseAnonKey: ""
};
