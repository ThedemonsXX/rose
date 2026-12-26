import { createSwirl, updateSwirl } from "./particles.js?v=30b65c4";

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

  petalPoint(angle, u, v, length, width, baseY, rise, cup) {
    const THREE = this.THREE;
    const r = .11 + u * length;
    const taper = Math.sin(Math.PI * Math.pow(u, .82));
    const side = v * width * taper;
    const tangentAngle = angle + Math.PI / 2;
    const curl = cup * Math.pow(u, 1.7) * (1 - .48 * v * v);
    const x = Math.cos(angle) * r + Math.cos(tangentAngle) * side;
    const z = Math.sin(angle) * r + Math.sin(tangentAngle) * side;
    const y = baseY + rise * Math.pow(u, 1.18) + curl + (1 - v * v) * .055 * u;
    return new THREE.Vector3(x, y, z);
  }

  makePetal(index, ring, count, inner) {
    const THREE = this.THREE;
    const angle = (index / count) * Math.PI * 2 + ring * .34;
    const length = inner ? .82 + ring * .10 : 1.24 + ring * .11;
    const width = inner ? .30 + ring * .035 : .48 + ring * .025;
    const baseY = inner ? .42 - ring * .08 : .18 - ring * .04;
    const rise = inner ? .58 + ring * .08 : .48 - ring * .08;
    const cup = inner ? .05 : -.28;
    const segmentsU = 12;
    const segmentsV = 7;
    const positions = [];
    const indices = [];
    for (let iu = 0; iu <= segmentsU; iu++) {
      const u = iu / segmentsU;
      for (let iv = 0; iv <= segmentsV; iv++) {
        const v = iv / segmentsV * 2 - 1;
        const p = this.petalPoint(angle, u, v, length, width, baseY, rise, cup);
        positions.push(p.x, p.y, p.z);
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
    geometry.setIndex(indices);
    geometry.computeVertexNormals();

    const hue = inner ? .93 + ring * .008 : .94 + ring * .004;
    const material = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color().setHSL(hue, .68, inner ? .66 : .58),
      emissive: new THREE.Color().setHSL(hue, .85, .42),
      emissiveIntensity: .34,
      roughness: .38,
      metalness: .08,
      clearcoat: .65,
      clearcoatRoughness: .28,
      side: THREE.DoubleSide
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
    flower.position.y = .55;

    for (let ring = 0; ring < 5; ring++) {
      const count = ring < 2 ? 7 : 9;
      for (let i = 0; i < count; i++) {
        const petal = this.makePetal(i, ring, count, ring < 3);
        flower.add(petal);
        this.petals.push(petal);
      }
    }

    const budGeometry = new THREE.IcosahedronGeometry(.34, 3);
    const budMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xfa77ad,
      emissive: 0x74183f,
      emissiveIntensity: .55,
      roughness: .32,
      clearcoat: .6
    });
    const bud = new THREE.Mesh(budGeometry, budMaterial);
    bud.position.y = .68;
    bud.scale.set(.04, .04, .04);
    bud.name = "bud";
    flower.add(bud);
    this.bud = bud;

    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, .12, 0),
      new THREE.Vector3(.08, -.65, .02),
      new THREE.Vector3(-.05, -1.55, .04),
      new THREE.Vector3(.14, -2.45, 0)
    ]);
    const stem = new THREE.Mesh(
      new THREE.TubeGeometry(stemCurve, 28, .055, 8, false),
      new THREE.MeshPhysicalMaterial({ color: 0x4e9c62, emissive: 0x173a20, roughness: .45, clearcoat: .35 })
    );
    flower.add(stem);

    const leafShape = new THREE.Shape();
    leafShape.moveTo(0, 0);
    leafShape.bezierCurveTo(.45, .32, 1.12, .22, 1.42, 0);
    leafShape.bezierCurveTo(1.08, -.28, .42, -.28, 0, 0);
    const leafGeometry = new THREE.ShapeGeometry(leafShape, 16);
    const leafMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x65a96f,
      emissive: 0x18391f,
      emissiveIntensity: .22,
      roughness: .38,
      side: THREE.DoubleSide
    });
    const leaf1 = new THREE.Mesh(leafGeometry, leafMaterial);
    leaf1.position.set(.04, -1.42, .06);
    leaf1.rotation.set(.15, -.15, -.55);
    leaf1.scale.set(.04, .04, .04);
    flower.add(leaf1);
    this.leaf1 = leaf1;

    const leaf2 = leaf1.clone();
    leaf2.position.set(-.04, -1.95, -.02);
    leaf2.rotation.set(-.12, Math.PI + .2, .62);
    leaf2.scale.set(.035, .035, .035);
    flower.add(leaf2);
    this.leaf2 = leaf2;

    this.createTextParticles(flower);
    this.root.add(flower);
  }

  makeTextSprite(text, scale = .16) {
    const THREE = this.THREE;
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = "600 48px 'Cormorant Garamond', serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "rgba(255, 110, 180, .95)";
    ctx.shadowBlur = 18;
    ctx.fillStyle = "rgba(255, 222, 239, .95)";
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

  createTextParticles(flower) {
    const THREE = this.THREE;
    const total = window.innerWidth < 700 ? 2200 : 4200;
    const positions = new Float32Array(total * 3);
    const colors = new Float32Array(total * 3);
    for (let i = 0; i < total; i++) {
      const ring = i % 5;
      const count = ring < 3 ? 7 : 9;
      const index = Math.floor((i * 1.618) % count);
      const angle = index / count * Math.PI * 2 + ring * .34;
      const u = .08 + Math.pow(Math.random(), .58) * .92;
      const v = Math.random() * 2 - 1;
      const length = ring < 3 ? .82 + ring * .10 : 1.24 + ring * .11;
      const width = ring < 3 ? .30 + ring * .035 : .48 + ring * .025;
      const baseY = ring < 3 ? .42 - ring * .08 : .18 - ring * .04;
      const rise = ring < 3 ? .58 + ring * .08 : .48 - ring * .08;
      const cup = ring < 3 ? .05 : -.28;
      const p = this.petalPoint(angle, u, v, length, width, baseY, rise, cup);
      positions[i * 3] = p.x;
      positions[i * 3 + 1] = p.y;
      positions[i * 3 + 2] = p.z;
      const hot = i % 8 === 0;
      colors[i * 3] = hot ? 1 : .96;
      colors[i * 3 + 1] = hot ? .86 : .42 + ring * .04;
      colors[i * 3 + 2] = .76 + ring * .04;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    const material = new THREE.PointsMaterial({
      size: window.innerWidth < 700 ? .025 : .021,
      vertexColors: true,
      transparent: true,
      opacity: .9,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const points = new THREE.Points(geometry, material);
    points.name = "word-particles";
    flower.add(points);
    this.wordParticles = points;

    const sprites = Math.min(window.innerWidth < 700 ? 80 : 180, this.translations.length * 2);
    this.wordSprites = [];
    for (let i = 0; i < sprites; i++) {
      const phrase = this.translations[i % this.translations.length].text;
      const sprite = this.makeTextSprite(phrase, .11 + (i % 7) * .012);
      const ring = i % 5;
      const u = .18 + ((i * 37) % 100) / 100 * .72;
      const v = ((i * 53) % 100) / 50 - 1;
      const angle = ((i * 2.399) % (Math.PI * 2)) + ring * .12;
      const length = ring < 3 ? .82 + ring * .10 : 1.24 + ring * .11;
      const width = ring < 3 ? .30 + ring * .035 : .48 + ring * .025;
      const baseY = ring < 3 ? .42 - ring * .08 : .18 - ring * .04;
      const rise = ring < 3 ? .58 + ring * .08 : .48 - ring * .08;
      const cup = ring < 3 ? .05 : -.28;
      const p = this.petalPoint(angle, u, v, length, width, baseY, rise, cup);
      sprite.position.copy(p);
      sprite.userData.delay = i * .006;
      sprite.material.opacity = 0;
      flower.add(sprite);
      this.wordSprites.push(sprite);
    }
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
    if (this.wordParticles) {
      this.wordParticles.material.opacity = eased * .9;
    }
    if (this.leaf1) this.leaf1.scale.set(.04 + eased * 0.96, .04 + eased * 0.96, .04 + eased * 0.96);
    if (this.leaf2) this.leaf2.scale.set(.035 + eased * .965, .035 + eased * .965, .035 + eased * .965);
  }

  render(elapsed, bloom = 1) {
    const targetX = this.pointer.x * .12;
    const targetY = this.pointer.y * .08;
    this.root.rotation.y += (targetX - this.root.rotation.y) * .018;
    this.root.rotation.x += (-targetY - this.root.rotation.x) * .018;
    this.root.position.y = .15 + Math.sin(elapsed * .00055) * .055;
    this.root.rotation.z = Math.sin(elapsed * .00023) * .018;
    updateSwirl(this.swirl, elapsed, bloom);
    for (const sprite of this.wordSprites) {
      sprite.material.opacity = Math.max(0, Math.min(.82, bloom * 1.3 - sprite.userData.delay));
    }
    this.camera.lookAt(0, -.15, 0);
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.renderer.dispose();
  }
}
