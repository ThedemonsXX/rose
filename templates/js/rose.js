import { createSwirl, updateSwirl } from "./particles.js?v=text-rose-20261226d";

export class RoseScene {
  constructor(THREE, container, translations) {
    this.THREE = THREE;
    this.container = container;
    this.translations = translations;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(38, 1, .1, 100);
    this.camera.position.set(0, 1.15, 7.8);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    container.appendChild(this.renderer.domElement);

    this.root = new THREE.Group();
    this.root.position.y = .15;
    this.scene.add(this.root);
    this.petals = [];
    this.pointer = { x: 0, y: 0 };

    this.addLighting();
    this.addRose();
    this.swirl = createSwirl(THREE, container.clientWidth < 700 ? 520 : 900);
    this.scene.add(this.swirl);
    this.bind();
  }

  addLighting() {
    const THREE = this.THREE;
    const key = new THREE.PointLight(0xff80bb, 38, 18, 2);
    key.position.set(-2.8, 3.5, 4);
    this.scene.add(key);
    const rim = new THREE.PointLight(0x9968ff, 25, 16, 2);
    rim.position.set(3.5, 1.5, -2.5);
    this.scene.add(rim);
    this.scene.add(new THREE.HemisphereLight(0x9ab0ff, 0x260912, 1.1));
  }

  phraseAt(index) {
    if (!this.translations.length) return "I LOVE YOU";
    return this.translations[index % this.translations.length].text;
  }

  petalPoint(angle, u, v, length, width, baseY, rise, cup) {
    const THREE = this.THREE;
    const r = .11 + u * length;
    const taper = Math.sin(Math.PI * Math.pow(u, .82));
    const side = v * width * taper;
    const x = Math.cos(angle) * r - Math.sin(angle) * side;
    const y = Math.sin(angle) * r + Math.cos(angle) * side;
    const z = baseY + rise * Math.pow(u, 1.18) + cup * Math.pow(u, 1.7) * (1 - .48 * v * v);
    return new THREE.Vector3(x, y, z);
  }

  makePetalTexture(index, ring) {
    const THREE = this.THREE;
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext("2d");
    for (let row = 0; row < 6; row++) {
      const phrase = this.phraseAt(index * 13 + ring * 29 + row * 7);
      const y = 28 + row * 40;
      const rtl = /[\u0590-\u08ff]/.test(phrase);
      const fontSize = phrase.length > 24 ? 18 : phrase.length > 15 ? 21 : 24;
      ctx.font = `600 ${fontSize}px "Cormorant Garamond", serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.direction = rtl ? "rtl" : "ltr";
      ctx.shadowColor = row % 3 === 0 ? "rgba(255, 164, 220, .95)" : "rgba(255, 95, 173, .8)";
      ctx.shadowBlur = 12;
      const gradient = ctx.createLinearGradient(0, y - 10, 512, y + 10);
      gradient.addColorStop(0, "rgba(255, 190, 225, .74)");
      gradient.addColorStop(.5, row % 2 ? "rgba(255, 246, 252, .98)" : "rgba(255, 133, 198, .98)");
      gradient.addColorStop(1, "rgba(226, 163, 255, .76)");
      ctx.fillStyle = gradient;
      ctx.fillText(phrase, 256, y, 500);
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
    return texture;
  }

  makePetal(index, ring, count, inner) {
    const THREE = this.THREE;
    const angle = (index / count) * Math.PI * 2 + ring * .34;
    const length = inner ? .52 + ring * .12 : 1.34 + (ring - 3) * .11;
    const width = inner ? .34 + ring * .04 : .5 + (ring - 3) * .025;
    const baseY = ring * .025;
    const rise = inner ? .08 : .03;
    const cup = inner ? .05 : -.28;
    const segmentsU = 12;
    const segmentsV = 7;
    const positions = [];
    const uvs = [];
    const indices = [];
    for (let iu = 0; iu <= segmentsU; iu++) {
      const u = iu / segmentsU;
      for (let iv = 0; iv <= segmentsV; iv++) {
        const across = iv / segmentsV;
        const v = across * 2 - 1;
        const p = this.petalPoint(angle, u, v, length, width, baseY, rise, cup);
        positions.push(p.x, p.y, p.z);
        uvs.push(u, across);
      }
    }
    for (let iu = 0; iu < segmentsU; iu++) {
      for (let iv = 0; iv < segmentsV; iv++) {
        const a = iu * (segmentsV + 1) + iv;
        const b = a + segmentsV + 1;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();

    const material = new THREE.MeshBasicMaterial({
      map: this.makePetalTexture(index + ring * count, ring),
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.userData = { ring, inner, index, delay: ring * .16 + (index % count) * .012 };
    mesh.scale.set(.04, .04, .04);
    return mesh;
  }

  addRose() {
    const THREE = this.THREE;
    const flower = new THREE.Group();
    flower.name = "rose";
    flower.position.y = .5;

    for (let ring = 0; ring < 5; ring++) {
      const count = ring < 2 ? 7 : 9;
      for (let i = 0; i < count; i++) {
        const petal = this.makePetal(i, ring, count, ring < 3);
        flower.add(petal);
        this.petals.push(petal);
      }
    }

    const bud = new THREE.Group();
    bud.position.y = .02;
    bud.scale.setScalar(.04);
    bud.name = "bud-words";
    for (let row = 0; row < 7; row++) {
      const text = row === 3 ? "I LOVE YOU" : this.phraseAt(row);
      const sprite = this.makeTextSprite(text, row === 3 ? .19 : .14);
      sprite.position.set(0, (3 - row) * .095, .3);
      bud.add(sprite);
    }
    flower.add(bud);
    this.bud = bud;

    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, .12, 0),
      new THREE.Vector3(.08, -.65, .02),
      new THREE.Vector3(-.05, -1.55, .04),
      new THREE.Vector3(.14, -2.45, 0)
    ]);
    this.greenWords = new THREE.Group();
    for (let i = 0; i < 19; i++) {
      const sprite = this.makeTextSprite(this.phraseAt(i + 11), .064, "#c8ffd8");
      sprite.position.copy(stemCurve.getPoint(i / 18));
      sprite.position.z += .3;
      sprite.material.opacity = 0;
      this.greenWords.add(sprite);
    }

    const leaves = [
      { x: .03, y: -1.45, direction: 1 },
      { x: -.02, y: -1.93, direction: -1 }
    ];
    let leafWordIndex = 23;
    for (const leaf of leaves) {
      for (let row = -1; row <= 1; row++) {
        for (let column = 0; column < 5; column++) {
          const t = .1 + column * .2;
          const spread = Math.sin(Math.PI * t) * .14;
          const sprite = this.makeTextSprite(
            this.phraseAt(leafWordIndex++),
            .05,
            "#c8ffd8"
          );
          sprite.position.set(
            leaf.x + leaf.direction * (t - .5) * .78,
            leaf.y + row * spread,
            .25
          );
          sprite.material.opacity = 0;
          this.greenWords.add(sprite);
        }
      }
    }
    flower.add(this.greenWords);
    this.root.add(flower);
  }

  makeTextSprite(text, scale = .16, tint = null) {
    const THREE = this.THREE;
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = "600 64px 'Cormorant Garamond', serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = tint || "rgba(255, 110, 180, .95)";
    ctx.shadowBlur = 22;
    ctx.fillStyle = tint || "rgba(255, 222, 239, .98)";
    ctx.fillText(text, 256, 64, 480);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const material = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: .82
    });
    const sprite = new THREE.Sprite(material);
    sprite.scale.set(scale * 4, scale, 1);
    return sprite;
  }

  bind() {
    window.addEventListener("resize", () => this.resize());
    window.addEventListener("pointermove", (event) => {
      this.pointer.x = (event.clientX / window.innerWidth - .5) * 2;
      this.pointer.y = (event.clientY / window.innerHeight - .5) * 2;
    }, { passive: true });
  }

  resize() {
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
  }

  bloom(progress) {
    const eased = 1 - Math.pow(1 - Math.max(0, Math.min(1, progress)), 3);
    for (const petal of this.petals) {
      const local = Math.max(0, Math.min(1, (progress - petal.userData.delay) / .82));
      const scale = 1 - Math.pow(1 - local, 3);
      petal.scale.set(scale, scale, scale);
      petal.rotation.z = (1 - scale) * .18 * (petal.userData.index % 2 ? 1 : -1);
    }
    if (this.bud) this.bud.scale.setScalar(.04 + eased * .96);
    if (this.greenWords) {
      for (const word of this.greenWords.children) {
        word.material.opacity = eased * .88;
      }
    }
  }

  render(elapsed, bloom = 1) {
    const targetX = this.pointer.x * .12;
    const targetY = this.pointer.y * .08;
    this.root.rotation.y += (targetX - this.root.rotation.y) * .018;
    this.root.rotation.x += (-targetY - this.root.rotation.x) * .018;
    this.root.position.y = .15 + Math.sin(elapsed * .00055) * .055;
    this.root.rotation.z = Math.sin(elapsed * .00023) * .018;
    updateSwirl(this.swirl, elapsed, bloom);
    for (const petal of this.petals) {
      petal.material.opacity = Math.min(.96, Math.max(0, bloom * 1.2 - petal.userData.delay));
    }
    this.camera.lookAt(0, -.15, 0);
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.renderer.dispose();
  }
}
