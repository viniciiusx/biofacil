/* ============================================================
   BioFácil — Panda mascote 3D real (WebGL / Three.js)
   Modelo GLB texturizado gerado no TRELLIS (Hugging Face) a
   partir da imagem de conceito aprovada, riggado e animado
   no Blender (ossos: quadril, torso, cabeca, braços,
   antebraços, pernas e canelas). Clipes: idle, acenar,
   comemorar, pular, feliz, pensar e chamar.
   Interações: olhar seguindo mouse/toque, ações automáticas
   ocasionais, toque alternando reações com corações/brilhos,
   pulo com squash-and-stretch. Fallback elegante se o
   WebGL, a CDN ou o GLB falharem; respeita
   prefers-reduced-motion e pausa fora da tela/aba oculta.
   ============================================================ */

const REDUZIR_MOVIMENTO = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const instancias = new Map(); // elemento -> instância
let THREE = null, GLTFLoader = null;

try {
  THREE = await import("three");
  ({ GLTFLoader } = await import("three/addons/loaders/GLTFLoader.js"));
} catch (e) {
  THREE = null;
}

function marcarFallback(el) {
  el.classList.remove("carregando");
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

/* ---------- instância animada ---------- */
const REACOES_TOQUE = ["comemorar", "pular", "acenar", "feliz", "chamar"];
const ACOES_AUTO = ["acenar", "pensar", "chamar", "feliz"];

class Panda3D {
  constructor(el) {
    this.el = el;
    this.canvas = el.querySelector("canvas");
    this.estado = "idle";
    this.proximaAcao = performance.now() / 1000 + 5 + Math.random() * 3;
    this.olhar = { x: 0, y: 0, alvoX: 0, alvoY: 0 };
    this.pulo = { y: 0, v: 0, ativo: false };
    this.squash = 0; this.squashV = 0;
    this.particulas = [];
    this.visivel = true;
    this.indiceReacao = 0;
    this.relogio = new THREE.Clock();
    this.mixer = null; this.acoes = {}; this.acaoAtual = null;
    this.cabeca = null; this.raiz = null;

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
    chao.rotation.x = -Math.PI / 2; chao.position.y = -1.47; chao.receiveShadow = true;
    this.cena.add(chao);
    const anel = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.022, 10, 72),
      new THREE.MeshStandardMaterial({ color: 0x00e676, emissive: 0x00e676, emissiveIntensity: 0.9, roughness: 0.4 }));
    anel.rotation.x = Math.PI / 2; anel.position.y = -1.45;
    this.anel = anel; this.cena.add(anel);

    /* brilhos flutuando ao redor */
    this.texBrilho = texturaBrilho();
    this.texCoracao = texturaCoracao();
    this.brilhos = [];
    for (let i = 0; i < 14; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({
        map: this.texBrilho, transparent: true, opacity: 0.5, depthWrite: false
      }));
      const ang = (i / 14) * Math.PI * 2;
      s.userData = { ang, raio: 1.7 + Math.random() * 0.55, alt: -1.1 + Math.random() * 2.9, vel: 0.25 + Math.random() * 0.4, fase: Math.random() * 6.28 };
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

    el.classList.add("carregando");
    el.dataset.panda3dPronto = "carregando";
    this.carregarModelo();
  }

  carregarModelo() {
    const url = new URL("panda.glb", import.meta.url).href;
    new GLTFLoader().load(url, gltf => {
      if (!this.el.isConnected) return;
      const modelo = gltf.scene;
      modelo.traverse(obj => {
        if (obj.isMesh) { obj.castShadow = true; obj.receiveShadow = false; obj.frustumCulled = false; }
        if (obj.isBone && obj.name === "cabeca") this.cabeca = obj;
      });
      /* modelo tem ~1 unidade de altura, centrado na origem */
      this.raiz = new THREE.Group();
      modelo.scale.setScalar(2.9);
      this.raiz.add(modelo);
      this.cena.add(this.raiz);

      this.mixer = new THREE.AnimationMixer(modelo);
      for (const clipe of gltf.animations) {
        const acao = this.mixer.clipAction(clipe);
        if (clipe.name === "idle") {
          acao.setLoop(THREE.LoopRepeat, Infinity);
        } else {
          acao.setLoop(THREE.LoopOnce, 1);
          acao.clampWhenFinished = true;
        }
        this.acoes[clipe.name] = acao;
      }
      this.mixer.addEventListener("finished", () => {
        if (this.estado !== "idle") this.tocar("idle");
      });

      this.el.classList.remove("carregando", "sem-webgl");
      this.el.dataset.panda3dPronto = "3d";

      if (REDUZIR_MOVIMENTO) {
        /* pose simpática parada: aceno congelado */
        const aceno = this.acoes.acenar;
        if (aceno) { aceno.play(); this.mixer.update(0.45); aceno.paused = true; }
        this.renderer.render(this.cena, this.camera);
      } else {
        this.tocar("idle", 0);
        this.definirEstado("acenar");
        this.animar = this.animar.bind(this);
        requestAnimationFrame(this.animar);
      }
    }, undefined, () => marcarFallback(this.el));
  }

  redimensionar() {
    const w = this.el.clientWidth || 260, h = this.el.clientHeight || w;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    if (REDUZIR_MOVIMENTO && this.raiz) this.renderer.render(this.cena, this.camera);
  }

  tocar(nome, fade = 0.35) {
    const proxima = this.acoes[nome];
    if (!proxima) return;
    proxima.reset().setEffectiveWeight(1).play();
    if (this.acaoAtual && this.acaoAtual !== proxima) {
      this.acaoAtual.crossFadeTo(proxima, fade, false);
    }
    this.acaoAtual = proxima;
    this.estado = nome;
  }
  definirEstado(estado) {
    if (!this.mixer) { this.estado = estado; return; }
    this.tocar(estado);
    if (estado === "pular") this.iniciarPulo(4.1);
    if (estado === "comemorar") this.iniciarPulo(3.0);
  }
  iniciarPulo(forca) {
    if (!this.pulo.ativo) { this.pulo.ativo = true; this.pulo.v = forca; this.squashV -= 2.2; }
  }
  reagir() {
    const estado = REACOES_TOQUE[this.indiceReacao++ % REACOES_TOQUE.length];
    if (!REDUZIR_MOVIMENTO && this.mixer) {
      this.definirEstado(estado);
      this.soltarCoracoes(estado === "comemorar" ? 16 : 10);
      this.proximaAcao = performance.now() / 1000 + 7 + Math.random() * 3;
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

  animar() {
    if (!this.el.isConnected) { this.destruir(); return; }
    requestAnimationFrame(this.animar);
    if (!this.visivel || document.hidden) { this.relogio.getDelta(); return; }
    const dt = Math.min(this.relogio.getDelta(), 0.05);
    const t = this.relogio.elapsedTime;
    const agora = performance.now() / 1000;

    /* ação automática ocasional quando está parado */
    if (this.estado === "idle" && agora > this.proximaAcao) {
      this.definirEstado(ACOES_AUTO[Math.floor(Math.random() * ACOES_AUTO.length)]);
      this.proximaAcao = agora + 8 + Math.random() * 4;
    }

    if (this.mixer) this.mixer.update(dt);

    /* cabeça segue mouse/toque dentro de limites (por cima do clipe) */
    this.olhar.x = THREE.MathUtils.damp(this.olhar.x, this.olhar.alvoX, 6, dt);
    this.olhar.y = THREE.MathUtils.damp(this.olhar.y, this.olhar.alvoY, 6, dt);
    if (this.cabeca) {
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(
        -this.olhar.y * 0.28, this.olhar.x * 0.5, this.olhar.x * 0.05, "YXZ"));
      this.cabeca.quaternion.multiply(q);
    }

    /* pulo com gravidade + squash-and-stretch com mola */
    if (this.pulo.ativo) {
      this.pulo.v -= 11.5 * dt;
      this.pulo.y += this.pulo.v * dt;
      if (this.pulo.y <= 0) {
        this.pulo.y = 0; this.pulo.ativo = false;
        this.squashV -= 5.2; // amassa ao pousar
      }
    }
    const rigidez = 90, amortecimento = 9;
    this.squashV += (-rigidez * this.squash - amortecimento * this.squashV) * dt;
    this.squash += this.squashV * dt;
    const estica = this.pulo.ativo ? THREE.MathUtils.clamp(this.pulo.v * 0.028, -0.08, 0.13) : 0;
    const sy = 1 + estica + this.squash * 0.16;
    if (this.raiz) {
      this.raiz.position.y = this.pulo.y;
      this.raiz.scale.set(1 / Math.sqrt(sy), sy, 1 / Math.sqrt(sy));
      this.raiz.rotation.y = Math.sin(t * 0.55) * 0.06 + this.olhar.x * 0.14;
    }

    this.anel.scale.setScalar(1 + Math.sin(t * 2.15) * 0.035);
    this.anel.material.emissiveIntensity = 0.75 + Math.sin(t * 2.15) * 0.3;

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
      if (obj.material) (Array.isArray(obj.material) ? obj.material : [obj.material]).forEach(m => {
        if (m.map) m.map.dispose();
        m.dispose();
      });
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
