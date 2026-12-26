# BioFácil — plataforma de link na bio do Antonio

Sistema tipo Beacons/Linktree para negócio local, com plano grátis e
plano Pro (R$ 14,90/mês ou R$ 119,90/ano, Pix manual).
Nome provisório: **BioFácil** (troca fácil no `config.js`).

## Arquivos

- `index.html` — o sistema inteiro (página de vendas, cadastro, painel
  do cliente, página pública e administração)
- `config.js` — preços, chave Pix, WhatsApp de suporte, senha do admin
  local e ligação com o Supabase
- `supabase-schema.sql` — banco de dados pronto pra colar no Supabase
- `panda3d.js` + `panda.glb` — mascote panda **3D real**
  (WebGL/Three.js via CDN, com import map no `index.html`). O modelo
  foi gerado no **TRELLIS** (demo do Hugging Face, conta
  **Viniciiusx**) a partir da imagem de conceito aprovada
  (`conceito-panda/`), baixado como GLB texturizado
  (`modelo-panda/panda-trellis.glb`) e depois **riggado e animado no
  Blender** por código: 11 ossos (quadril, torso, cabeca, braços e
  antebraços esquerdo/direito, pernas e canelas) com pesos por
  região suaves e 7 clipes (`idle`, `acenar`, `comemorar`, `pular`,
  `feliz`, `pensar`, `chamar`). O `panda.glb` publicado tem ~816 KB
  (textura WebP 1024, sombreamento suave). No site ele respira no
  idle, olha seguindo mouse/toque (rotação extra no osso `cabeca`
  por cima do clipe), faz ações automáticas ocasionais e ao tocar
  alterna comemorar/pular/acenar/feliz/chamar com corações e
  squash-and-stretch no pulo. Se o WebGL, a CDN ou o GLB falharem,
  mostra um fallback elegante; respeita `prefers-reduced-motion`
  (pose de aceno parada) e pausa fora da tela/aba oculta. Ao
  publicar, subir `index.html`, `panda3d.js` e `panda.glb` na raiz
  do repositório.

## Como funciona hoje (modo local / teste)

Sem Supabase ligado, o sistema funciona 100% **neste aparelho**:
cadastro, editor, página pública, estatísticas e ativação Pro — mas os
dados ficam só no navegador de quem criou a conta. Serve pra testar e
mostrar pra cliente. **Não serve pra vender ainda** (o link do cliente
só abriria no aparelho dele).

- Administração no modo local: abrir o site com `#/admin`.
  A senha forte gerada fica **fora do repositório**, no arquivo local
  `SENHA-ADMIN-NAO-PUBLICAR.txt` (**não publicar esse arquivo**);
  no `config.js` público vai só o hash SHA-256 dela.

## Pra abrir pra clientes de verdade (modo nuvem, grátis)

1. Entrar em supabase.com com a conta do Antonio e criar um **projeto
   novo** (ex.: `biofacil`). É o 2º projeto gratuito — o 1º é a
   barbearia; o plano grátis permite 2.
2. No projeto novo: **SQL Editor** → colar todo o
   `supabase-schema.sql` → **Run**.
3. Em **Settings → API**, copiar a **Project URL** e a chave
   **anon public** e colar no `config.js`
   (`supabaseUrl` e `supabaseAnonKey`). Republicar o site.
4. Criar a própria conta na plataforma e rodar no SQL Editor a linha
   comentada no fim do `supabase-schema.sql` (trocar pelo e-mail) pra
   virar administrador.
5. Recomendado: em **Authentication → Providers → Email**, desligar
   "Confirm email" pra cliente entrar direto após cadastrar.
6. Preencher no `config.js`: `chavePix` com a chave Pix de verdade e
   `whatsappSuporte` com o WhatsApp de suporte (enquanto estiver
   vazio, o botão de enviar comprovante fica oculto).

A partir daí: qualquer pessoa cria conta, a página dela abre em
qualquer aparelho pelo link `?u=nome`, e o Antonio ativa o Pro em
`#/admin` quando o Pix cair (+30 dias ou +1 ano). Pro vencido volta
pro grátis sozinho, sem apagar nada.

## Grátis x Pro (como está no sistema)

A página pública de cada cliente é uma **landing page**: capa/banner
do negócio (foto grande no topo; sem capa, usa a 1ª foto da galeria
ou fundo do tema), avatar, botão principal de contato, seções
Sobre / Contato e links / Serviços e preços / Galeria, carrossel de
fotos com toque pra ampliar (lightbox), animações de entrada,
botão de compartilhar e barra fixa de contato no celular.

| Recurso | Grátis | Pro |
|---|---|---|
| Landing page com capa | ✅ | ✅ |
| Botões | até 5 | ilimitados |
| Temas | 3 | 10 + cor própria |
| Marca da plataforma no rodapé | aparece | removida |
| Estatísticas | total de visitas | por dia e por botão |
| Botão de agendamento | ❌ | ✅ |
| Tabela de preços | ❌ | ✅ |
| Galeria de fotos | até 3 | até 12, em destaque |
| QR Code pra loja | ❌ | ✅ |

## Limites honestos

- Link público é `.../biofacil/?u=nome` (GitHub Pages não faz
  `biofacil.com.br/nome` sem domínio próprio + hospedagem com
  redirecionamento — entra quando comprar o domínio, ~R$ 40/ano).
- Cobrança é manual (Pix + ativação na mão). Automatizar depois de
  20–30 pagantes.
- Foto da galeria/avatar fica guardada como imagem embutida no banco:
  funciona, mas com centenas de clientes vale migrar pro Storage do
  Supabase (1 GB grátis).
- QR Code é gerado por serviço gratuito externo (api.qrserver.com).
- Supabase grátis: 500 MB de banco, 2 projetos por conta. Sobra pra
  centenas de páginas de links.
