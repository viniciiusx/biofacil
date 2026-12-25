/* ============================================================
   BioFácil — Panda mascote 3D original (WebGL / Three.js)
   Personagem procedural: nenhum modelo, imagem ou animação
   externa. Corpo volumétrico montado com primitivas 3D,
   luz/sombra em tempo real e animações procedurais suaves:
   idle respirando, piscar, olhar seguindo mouse/toque,
   acenar, pular (squash-and-stretch), comemorar, pensar e
   chamar para criar a página, com transições amortecidas.
   Fallback elegante se o WebGL ou a biblioteca falharem e
   respeito a prefers-reduced-motion.
   ============================================================ */

const REDUZIR_MOVIMENTO = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const instancias = new Map(); // elemento -> instância
let THREE = null;

try {
  THREE = await import("https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js");
} catch (e) {
  THREE = null;
}

function marcarFallback(el) {
  el.classList.add("sem-webgl");
  el.dataset.panda3dPronto = "fallback";
}

/* ---------- texturas desenhadas no código (coração e brilho) ---------- */
function texturaCoracao() {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const x = c.getContext("2d");
  x.translate(64, 64); x.scale(3.4, 3.4);
  x.beginPath();
  x.moveTo(0, 10);
  x.bezierCurveTo(-16, -4, -9, -16, 0, -7);
  x.bezierCurveTo(9, -16, 16, -4, 0, 10);
  x.closePath();
  const g = x.createLinearGradient(0, -16, 0, 12);
  g.addColorStop(0, "#7dffb8"); g.addColorStop(1, "#00c853");
  x.fillStyle = g; x.fill();
  x.fillStyle = "rgba(255,255,255,.75)";
  x.beginPath(); x.ellipse(-5, -7, 3.4, 2.2, -0.6, 0, Math.PI * 2); x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function texturaBrilho() {
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const x = c.getContext("2d");
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.35, "rgba(185,255,214,.85)");
  g.addColorStop(1, "rgba(0,230,118,0)");
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/* ---------- construção do panda (primitivas 3D originais) ---------- */
function construirPanda() {
  const mat = (cor, extra = {}) => new THREE.MeshStandardMaterial(
    Object.assign({ color: cor, roughness: 0.58, metalness: 0.02 }, extra));
  const branco = mat(0xffffff, { roughness: 0.72 });
  const preto  = mat(0x1b1f27, { roughness: 0.62 });
  const verde  = mat(0x00c853, { roughness: 0.45 });
  const verdeEscuro = mat(0x008f3e, { roughness: 0.5 });
  const rosa   = mat(0xffb3c2, { roughness: 0.8, transparent: true, opacity: 0.9 });
  const dourado = mat(0xf5c542, { roughness: 0.28, metalness: 0.75 });
  const creme  = mat(0xfff4e8, { roughness: 0.78 });

  const esfera = (r, material, sx = 1, sy = 1, sz = 1) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 40, 28), material);
    m.scale.set(sx, sy, sz); m.castShadow = true; m.receiveShadow = true;
    return m;
  };
  const pos = (obj, x, y, z) => { obj.position.set(x, y, z); return obj; };

  const raiz = new THREE.Group();          // pulo + squash
  const corpo = new THREE.Group();         // balanço / respiração
  raiz.add(corpo);

  /* tronco (moletom preto) + barriga branca + bolso + zíper */
  const tronco = pos(esfera(0.96, preto, 1.02, 1.08, 0.86), 0, -0.58, 0);
  const barriga = pos(esfera(0.64, branco, 0.98, 1.12, 0.52), 0, -0.66, 0.55);
  const bolso = pos(new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.34, 0.09), verde), 0, -1.08, 0.88);
  bolso.rotation.x = -0.18; bolso.castShadow = true;
  const ziper = pos(new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.62, 0.03), verde), 0, 0.08, 0.8);
  ziper.rotation.x = 0.22;
  corpo.add(tronco, barriga, bolso, ziper);

  /* correntinha dourada com pingente de link */
  const corrente = pos(new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.026, 12, 48), dourado), 0, 0.02, 0.62);
  corrente.rotation.x = 1.18; corrente.castShadow = true;
  const pingente = pos(new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.032, 12, 32), dourado), 0, -0.34, 0.92);
  pingente.rotation.z = 0.7; pingente.castShadow = true;
  corpo.add(corrente, pingente);

  /* rabinho */
  corpo.add(pos(esfera(0.26, branco), 0, -1.05, -0.82));

  /* pernas e pés com almofadinhas */
  const pes = [];
  for (const lado of [-1, 1]) {
    const pe = new THREE.Group();
    pe.position.set(0.5 * lado, -1.42, 0.18);
    const sapato = esfera(0.34, preto, 1, 0.55, 1.35);
    const sola = pos(esfera(0.2, rosa, 1, 0.5, 0.45), 0, -0.02, 0.42);
    pe.add(sapato, sola);
    corpo.add(pe); pes.push(pe);
  }

  /* braços articulados no ombro (cápsulas volumétricas) */
  function braco(lado) {
    const ombro = new THREE.Group();
    ombro.position.set(0.92 * lado, -0.12, 0.05);
    const membro = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.58, 8, 24), preto);
    membro.position.y = -0.42; membro.castShadow = true;
    const patinha = esfera(0.25, preto, 1, 1.05, 1); patinha.position.y = -0.84;
    const almofada = esfera(0.13, rosa, 1, 1.15, 0.45);
    almofada.position.set(0, -0.86, 0.2);
    ombro.add(membro, patinha, almofada);
    corpo.add(ombro);
    return ombro;
  }
  const bracoE = braco(-1);   // segura o celular
  const bracoD = braco(1);    // acena / chama / pensa

  /* celular na patinha esquerda, tela acesa */
  const celular = new THREE.Group();
  const aparelho = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.62, 0.06),
    mat(0x0d1117, { roughness: 0.35, metalness: 0.3 }));
  aparelho.castShadow = true;
  const tela = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.52),
    new THREE.MeshStandardMaterial({ color: 0x0b3d22, emissive: 0x00e676, emissiveIntensity: 0.85, roughness: 0.4 }));
  tela.position.z = 0.035;
  const telaBarra1 = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.045),
    new THREE.MeshBasicMaterial({ color: 0xffffff }));
  telaBarra1.position.set(0, 0.12, 0.04);
  const telaBarra2 = telaBarra1.clone(); telaBarra2.scale.x = 0.7; telaBarra2.position.y = 0.02;
  const telaBotao = new THREE.Mesh(new THREE.CircleGeometry(0.055, 24),
    new THREE.MeshBasicMaterial({ color: 0xffffff }));
  telaBotao.position.set(0, -0.14, 0.04);
  celular.add(aparelho, tela, telaBarra1, telaBarra2, telaBotao);
  celular.position.set(-0.06, -0.92, 0.24);
  celular.rotation.set(-0.25, 0.35, 0.18);
  bracoE.add(celular);

  /* cabeça grande e fofa */
  const cabeca = new THREE.Group();
  cabeca.position.set(0, 0.32, 0);
  corpo.add(cabeca);
  const cranio = pos(esfera(0.92, branco, 1.06, 0.96, 0.94), 0, 0.62, 0);
  cabeca.add(cranio);

  const orelhas = [];
  for (const lado of [-1, 1]) {
    const orelha = new THREE.Group();
    orelha.position.set(0.66 * lado, 1.32, -0.05);
    const externa = esfera(0.3, preto, 1, 1, 0.72);
    const interna = pos(esfera(0.16, mat(0x454c57, { roughness: 0.8 }), 1, 1, 0.4), 0, 0, 0.16);
    orelha.add(externa, interna);
    cabeca.add(orelha); orelhas.push(orelha);
  }

  /* boné verde virado para trás */
  const bone = new THREE.Group();
  const copa = new THREE.Mesh(
    new THREE.SphereGeometry(0.97, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.46), verde);
  copa.scale.set(1.06, 0.92, 0.96); copa.castShadow = true;
  const aba = pos(new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.58, 0.07, 32), verdeEscuro), 0, 0.34, -0.98);
  aba.scale.set(1.15, 1, 0.85); aba.rotation.x = 0.16; aba.castShadow = true;
  const botaoBone = pos(esfera(0.09, preto), 0, 0.9, 0);
  bone.add(copa, aba, botaoBone);
  bone.position.set(0, 0.78, -0.04);
  bone.rotation.x = -0.1;
  cabeca.add(bone);

  /* manchas dos olhos, olhos vivos com brilho, bochechas */
  const olhos = [], pupilas = [];
  for (const lado of [-1, 1]) {
    const mancha = pos(esfera(0.3, preto, 0.72, 1.12, 0.42), 0.36 * lado, 0.68, 0.72);
    mancha.rotation.z = -0.32 * lado;
    cabeca.add(mancha);
    const olho = new THREE.Group();
    olho.position.set(0.35 * lado, 0.7, 0.86);
    const globo = esfera(0.135, branco, 1, 1.12, 0.62);
    const pupila = new THREE.Group();
    const iris = pos(esfera(0.075, mat(0x14171d, { roughness: 0.25 }), 1, 1.1, 0.55), 0, 0, 0.075);
    const brilho1 = pos(esfera(0.028, new THREE.MeshBasicMaterial({ color: 0xffffff })), 0.03, 0.04, 0.13);
    const brilho2 = pos(esfera(0.014, new THREE.MeshBasicMaterial({ color: 0xb9ffd6 })), -0.03, -0.035, 0.13);
    pupila.add(iris, brilho1, brilho2);
    olho.add(globo, pupila);
    cabeca.add(olho); olhos.push(olho); pupilas.push(pupila);
    const bochecha = pos(esfera(0.15, rosa, 1.15, 0.8, 0.35), 0.62 * lado, 0.38, 0.66);
    cabeca.add(bochecha);
  }

  /* focinho, nariz, boca sorrindo e linguinha */
  const focinho = pos(esfera(0.34, creme, 1.08, 0.78, 0.62), 0, 0.36, 0.72);
  const nariz = pos(esfera(0.11, preto, 1.25, 0.8, 0.7), 0, 0.47, 0.95);
  cabeca.add(focinho, nariz);
  const bocaMat = mat(0x1b1f27, { roughness: 0.5 });
  for (const lado of [-1, 1]) {
    const arco = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.02, 10, 28, Math.PI * 0.85), bocaMat);
    arco.position.set(0.105 * lado, 0.33, 0.94);
    arco.rotation.z = Math.PI * 1.08 + (lado > 0 ? 0 : 0);
    if (lado < 0) arco.rotation.z = Math.PI * 1.08;
    cabeca.add(arco);
  }
  const lingua = pos(esfera(0.11, mat(0xff8fab, { roughness: 0.65 }), 1.05, 0.62, 0.4), 0, 0.2, 0.9);
  cabeca.add(lingua);

  return { raiz, corpo, cabeca, bracoE, bracoD, olhos, pupilas, orelhas, pes, barriga, tela };
}

/* ---------- instância animada ---------- */
const DURACOES = { acenar: 2.3, comemorar: 2.5, pensar: 2.9, chamar: 2.7, feliz: 1.9, pular: 1.25 };
const REACOES_TOQUE = ["comemorar", "pular", "acenar", "feliz", "chamar"];

class Panda3D {
  constructor(el) {
    this.el = el;
    this.canvas = el.querySelector("canvas");
    this.estado = "idle";
    this.estadoAte = 0;
    this.proximaAcao = performance.now() / 1000 + 4.5 + Math.random() * 2.5;
    this.olhar = { x: 0, y: 0, alvoX: 0, alvoY: 0 };
    this.pose = { bracoE: -0.48, bracoD: 0.48, cabecaZ: 0, cabecaX: 0, corpoZ: 0, olhosFelizes: 0 };
    this.pulo = { y: 0, v: 0, ativo: false };
    this.squash = 0; this.squashV = 0;
    this.piscar = { proximo: 2 + Math.random() * 2.5, fase: -1 };
    this.particulas = [];
    this.rodando = true;
    this.visivel = true;
    this.ultimoToque = 0;
    this.indiceReacao = 0;
    this.relogio = new THREE.Clock();

    const renderer = new THREE.WebGLRenderer({
      canvas: this.canvas, antialias: true, alpha: true, powerPreference: "high-performance"
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, el.dataset.tamanho === "mini" ? 1.75 : 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    this.renderer = renderer;

    this.cena = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(36, 1, 0.1, 60);
    this.camera.position.set(0, 0.25, 7.4);
    this.camera.lookAt(0, 0.05, 0);

    /* luz suave de estúdio: ambiente + principal com sombra + contorno verde */
    this.cena.add(new THREE.HemisphereLight(0xffffff, 0x1d3a28, 1.05));
    const principal = new THREE.DirectionalLight(0xffffff, 2.4);
    principal.position.set(3.2, 5.2, 4.5);
    principal.castShadow = true;
    principal.shadow.mapSize.set(1024, 1024);
    principal.shadow.camera.left = -3; principal.shadow.camera.right = 3;
    principal.shadow.camera.top = 4; principal.shadow.camera.bottom = -3;
    principal.shadow.radius = 6;
    this.cena.add(principal);
    const contorno = new THREE.PointLight(0x00e676, 14, 14);
    contorno.position.set(-3.4, 1.6, -2.6);
    this.cena.add(contorno);
    const preenchimento = new THREE.PointLight(0xb9ffd6, 5, 12);
    preenchimento.position.set(-2.6, 0.4, 4.2);
    this.cena.add(preenchimento);

    /* chão: sombra real + anel neon discreto */
    const chao = new THREE.Mesh(new THREE.CircleGeometry(1.7, 48),
      new THREE.ShadowMaterial({ opacity: 0.3 }));
    chao.rotation.x = -Math.PI / 2; chao.position.y = -1.66; chao.receiveShadow = true;
    this.cena.add(chao);
    const anel = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.022, 10, 72),
      new THREE.MeshStandardMaterial({ color: 0x00e676, emissive: 0x00e676, emissiveIntensity: 0.9, roughness: 0.4 }));
    anel.rotation.x = Math.PI / 2; anel.position.y = -1.64;
    this.anel = anel; this.cena.add(anel);

    this.panda = construirPanda();
    this.cena.add(this.panda.raiz);

    /* brilhos flutuando ao redor */
    this.texBrilho = texturaBrilho();
    this.texCoracao = texturaCoracao();
    this.brilhos = [];
    for (let i = 0; i < 14; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({
        map: this.texBrilho, transparent: true, opacity: 0.5, depthWrite: false
      }));
      const ang = (i / 14) * Math.PI * 2;
      s.userData = { ang, raio: 1.75 + Math.random() * 0.55, alt: -1.1 + Math.random() * 2.9, vel: 0.25 + Math.random() * 0.4, fase: Math.random() * 6.28 };
      const esc = 0.1 + Math.random() * 0.16; s.scale.set(esc, esc, 1);
      this.cena.add(s); this.brilhos.push(s);
    }

    this.redimensionar();
    this.observadorTamanho = new ResizeObserver(() => this.redimensionar());
    this.observadorTamanho.observe(el);
    this.observadorVisibilidade = new IntersectionObserver(entradas => {
      this.visivel = entradas[0].isIntersecting;
    }, { threshold: 0.05 });
    this.observadorVisibilidade.observe(el);

    el.classList.remove("sem-webgl");
    el.dataset.panda3dPronto = "3d";

    if (REDUZIR_MOVIMENTO) {
      this.pose.bracoD = 2.35; // pose simpática, parada
      this.aplicarPose(0, 0);
      this.renderer.render(this.cena, this.camera);
    } else {
      this.acenar();
      this.animar = this.animar.bind(this);
      requestAnimationFrame(this.animar);
    }
  }

  redimensionar() {
    const w = this.el.clientWidth || 260, h = this.el.clientHeight || w;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    if (REDUZIR_MOVIMENTO) this.renderer.render(this.cena, this.camera);
  }

  definirEstado(estado, agora) {
    this.estado = estado;
    this.estadoAte = agora + (DURACOES[estado] || 2);
    if (estado === "pular" || estado === "comemorar") this.iniciarPulo(estado === "comemorar" ? 3.4 : 4.1);
  }
  acenar() { this.definirEstado("acenar", performance.now() / 1000); }
  iniciarPulo(forca) {
    if (!this.pulo.ativo) { this.pulo.ativo = true; this.pulo.v = forca; this.squashV -= 2.2; }
  }
  reagir() {
    const agora = performance.now() / 1000;
    const estado = REACOES_TOQUE[this.indiceReacao++ % REACOES_TOQUE.length];
    if (!REDUZIR_MOVIMENTO) {
      this.definirEstado(estado, agora);
      this.soltarCoracoes(estado === "comemorar" ? 16 : 10);
      this.ultimoToque = agora;
      this.proximaAcao = agora + 6 + Math.random() * 3;
    }
    return estado;
  }
  soltarCoracoes(qtd) {
    for (let i = 0; i < qtd; i++) {
      const coracao = Math.random() < 0.72;
      const s = new THREE.Sprite(new THREE.SpriteMaterial({
        map: coracao ? this.texCoracao : this.texBrilho,
        transparent: true, opacity: 0, depthWrite: false
      }));
      const esc = coracao ? 0.3 + Math.random() * 0.24 : 0.22 + Math.random() * 0.2;
      s.scale.set(esc, esc, 1);
      s.position.set((Math.random() - 0.5) * 1.5, 0.55 + Math.random() * 0.7, 0.9);
      s.userData = {
        vx: (Math.random() - 0.5) * 1.15, vy: 1.25 + Math.random() * 0.9,
        vida: 0, duracao: 1.25 + Math.random() * 0.55, giro: (Math.random() - 0.5) * 2.4
      };
      this.cena.add(s); this.particulas.push(s);
    }
  }

  poseAlvo(t) {
    const p = { bracoE: -0.48 + Math.sin(t * 1.7) * 0.07, bracoD: 0.48, cabecaZ: Math.sin(t * 0.9) * 0.045,
                cabecaX: 0, corpoZ: Math.sin(t * 1.15) * 0.025, olhosFelizes: 0, balanco: 0.035 };
    switch (this.estado) {
      case "acenar":
        p.bracoD = 2.42 + Math.sin(t * 9.5) * 0.42;
        p.cabecaZ = -0.1; p.olhosFelizes = 0.55; p.balanco = 0.07;
        break;
      case "comemorar":
        p.bracoE = -2.42 + Math.sin(t * 10) * 0.3;
        p.bracoD = 2.42 - Math.sin(t * 10) * 0.3;
        p.cabecaZ = Math.sin(t * 7) * 0.09; p.olhosFelizes = 1; p.balanco = 0.1;
        break;
      case "feliz":
        p.bracoE = -1.25; p.bracoD = 1.25;
        p.cabecaZ = Math.sin(t * 5.5) * 0.11; p.olhosFelizes = 1; p.balanco = 0.085;
        break;
      case "pensar":
        p.bracoD = 3.62;               // patinha no queixo
        p.bracoE = -0.72;
        p.cabecaZ = 0.21; p.cabecaX = 0.14; p.corpoZ = 0.05; p.balanco = 0.012;
        break;
      case "chamar":
        p.bracoD = 1.52 + Math.sin(t * 8.5) * 0.38;  // vem cá, vem cá
        p.cabecaZ = -0.07; p.corpoZ = -0.045; p.olhosFelizes = 0.45; p.balanco = 0.075;
        break;
      case "pular":
        p.bracoE = -1.7; p.bracoD = 1.7; p.olhosFelizes = 0.8; p.balanco = 0;
        break;
    }
    return p;
  }

  aplicarPose(t, dt) {
    const alvo = this.poseAlvo(t);
    const amortecer = (atual, destino, lambda) =>
      dt > 0 ? THREE.MathUtils.damp(atual, destino, lambda, dt) : destino;
    for (const chave of ["bracoE", "bracoD", "cabecaZ", "cabecaX", "corpoZ", "olhosFelizes"]) {
      this.pose[chave] = amortecer(this.pose[chave], alvo[chave], chave.startsWith("braco") ? 9 : 7);
    }
    this.olhar.x = amortecer(this.olhar.x, this.olhar.alvoX, 6);
    this.olhar.y = amortecer(this.olhar.y, this.olhar.alvoY, 6);

    const p = this.panda;
    p.bracoE.rotation.z = this.pose.bracoE;
    p.bracoD.rotation.z = this.pose.bracoD;
    p.bracoE.rotation.x = Math.sin(t * 1.7) * 0.06;
    p.bracoD.rotation.x = Math.sin(t * 1.7 + 1) * 0.06;

    /* cabeça segue mouse/toque + inclinação do estado */
    p.cabeca.rotation.y = this.olhar.x * 0.55;
    p.cabeca.rotation.x = this.pose.cabecaX - this.olhar.y * 0.34;
    p.cabeca.rotation.z = this.pose.cabecaZ + this.olhar.x * 0.06;

    /* respiração, balanço e pezinhos */
    const respira = 1 + Math.sin(t * 2.15) * 0.022;
    p.barriga.scale.set(0.98 * respira, 1.12 * (2 - respira), 0.52);
    p.corpo.rotation.z = this.pose.corpoZ;
    p.corpo.position.y = Math.sin(t * 2.15) * alvo.balanco;
    p.pes[0].rotation.x = Math.max(0, Math.sin(t * 3.4)) * 0.16;
    p.pes[1].rotation.x = Math.max(0, Math.sin(t * 3.4 + Math.PI)) * 0.16;
    p.orelhas[0].rotation.z = Math.sin(t * 2.6) * 0.05;
    p.orelhas[1].rotation.z = Math.sin(t * 2.6 + 1.4) * 0.05;
    p.tela.material.emissiveIntensity = 0.75 + Math.sin(t * 3.2) * 0.22;

    /* olhos: piscar natural, olhar e olhinho feliz */
    let abertura = 1 - this.pose.olhosFelizes * 0.55;
    if (this.piscar.fase >= 0) {
      const f = this.piscar.fase;
      abertura *= f < 0.5 ? 1 - f * 1.9 : 0.05 + (f - 0.5) * 1.9;
    }
    for (const olho of p.olhos) olho.scale.y = Math.max(0.06, abertura);
    for (const pupila of p.pupilas) {
      pupila.position.x = this.olhar.x * 0.045;
      pupila.position.y = this.olhar.y * 0.04 + (this.estado === "pensar" ? 0.035 : 0);
    }

    /* pulo com gravidade + squash-and-stretch com mola */
    if (this.pulo.ativo && dt > 0) {
      this.pulo.v -= 11.5 * dt;
      this.pulo.y += this.pulo.v * dt;
      if (this.pulo.y <= 0) {
        this.pulo.y = 0; this.pulo.ativo = false;
        this.squashV -= 5.2; // amassa ao pousar
      }
    }
    if (dt > 0) {
      const rigidez = 90, amortecimento = 9;
      this.squashV += (-rigidez * this.squash - amortecimento * this.squashV) * dt;
      this.squash += this.squashV * dt;
    }
    const estica = this.pulo.ativo ? THREE.MathUtils.clamp(this.pulo.v * 0.028, -0.08, 0.13) : 0;
    const sy = 1 + estica + this.squash * 0.16;
    p.raiz.position.y = this.pulo.y;
    p.raiz.scale.set(1 / Math.sqrt(sy), sy, 1 / Math.sqrt(sy));
    p.raiz.rotation.y = Math.sin(t * 0.55) * 0.07 + this.olhar.x * 0.16;

    this.anel.scale.setScalar(1 + Math.sin(t * 2.15) * 0.035);
    this.anel.material.emissiveIntensity = 0.75 + Math.sin(t * 2.15) * 0.3;
  }

  animar() {
    if (!this.el.isConnected) { this.destruir(); return; }
    requestAnimationFrame(this.animar);
    if (!this.visivel || document.hidden) { this.relogio.getDelta(); return; }
    const dt = Math.min(this.relogio.getDelta(), 0.05);
    const t = this.relogio.elapsedTime;
    const agora = performance.now() / 1000;

    /* máquina de estados intuitiva */
    if (this.estado !== "idle" && agora > this.estadoAte) {
      this.estado = "idle";
      this.proximaAcao = agora + 5 + Math.random() * 3.5;
    } else if (this.estado === "idle" && agora > this.proximaAcao) {
      const acoes = ["acenar", "pensar", "chamar", "feliz"];
      this.definirEstado(acoes[Math.floor(Math.random() * acoes.length)], agora);
    }

    /* piscar */
    if (this.piscar.fase < 0 && t > this.piscar.proximo) this.piscar.fase = 0;
    if (this.piscar.fase >= 0) {
      this.piscar.fase += dt / 0.19;
      if (this.piscar.fase >= 1) {
        this.piscar.fase = -1;
        this.piscar.proximo = t + 2.2 + Math.random() * 2.8;
        if (Math.random() < 0.18) this.piscar.proximo = t + 0.28; // piscada dupla
      }
    }

    this.aplicarPose(t, dt);

    /* brilhos orbitando devagar */
    for (const s of this.brilhos) {
      const u = s.userData;
      u.ang += dt * u.vel * 0.35;
      s.position.set(Math.cos(u.ang) * u.raio, u.alt + Math.sin(t * 1.3 + u.fase) * 0.14, Math.sin(u.ang) * 0.8 - 0.4);
      s.material.opacity = 0.32 + Math.abs(Math.sin(t * 1.8 + u.fase)) * 0.5;
    }

    /* corações/partículas do toque */
    for (let i = this.particulas.length - 1; i >= 0; i--) {
      const s = this.particulas[i], u = s.userData;
      u.vida += dt;
      const f = u.vida / u.duracao;
      if (f >= 1) {
        this.cena.remove(s); s.material.dispose();
        this.particulas.splice(i, 1); continue;
      }
      s.position.x += u.vx * dt + Math.sin(u.vida * 6 + i) * dt * 0.35;
      s.position.y += u.vy * dt;
      s.material.rotation += u.giro * dt;
      s.material.opacity = f < 0.18 ? f / 0.18 : 1 - (f - 0.18) / 0.82;
      const esc = s.scale.x * (1 + dt * 0.35); s.scale.set(esc, esc, 1);
    }

    this.renderer.render(this.cena, this.camera);
  }

  destruir() {
    this.observadorTamanho.disconnect();
    this.observadorVisibilidade.disconnect();
    this.cena.traverse(obj => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) (Array.isArray(obj.material) ? obj.material : [obj.material]).forEach(m => m.dispose());
    });
    this.texBrilho.dispose(); this.texCoracao.dispose();
    this.renderer.dispose();
    instancias.delete(this.el);
  }
}

/* ---------- olhar seguindo mouse e toque na tela inteira ---------- */
function atualizarOlhar(x, y) {
  const nx = THREE ? THREE.MathUtils.clamp((x / window.innerWidth) * 2 - 1, -1, 1) : 0;
  const ny = THREE ? THREE.MathUtils.clamp(1 - (y / window.innerHeight) * 2, -1, 1) : 0;
  for (const inst of instancias.values()) {
    inst.olhar.alvoX = nx;
    inst.olhar.alvoY = ny;
  }
}
window.addEventListener("pointermove", e => atualizarOlhar(e.clientX, e.clientY), { passive: true });
window.addEventListener("pointerdown", e => atualizarOlhar(e.clientX, e.clientY), { passive: true });

/* ---------- inicialização automática (a SPA troca de tela) ---------- */
function inicializar(el) {
  if (instancias.has(el) || el.dataset.panda3dPronto) return;
  if (!THREE) { marcarFallback(el); return; }
  try {
    instancias.set(el, new Panda3D(el));
  } catch (e) {
    marcarFallback(el);
  }
}
function varrer() {
  document.querySelectorAll("[data-panda3d]").forEach(inicializar);
}
new MutationObserver(varrer).observe(document.body, { childList: true, subtree: true });
varrer();

/* API usada pelo index.html ao tocar no mascote */
window.Panda3D = {
  reagir(el) {
    const alvo = el.matches("[data-panda3d]") ? el : el.querySelector("[data-panda3d]");
    const inst = alvo && instancias.get(alvo);
    return inst ? inst.reagir() : null;
  }
};
