import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

/* =====================================================================
   ✦ EDITA AQUÍ ✦  — tus recuerdos, frases y la canción
   centro: punto de la foto que queda en medio del planeta (0 a 1, x y)
   ancho:  qué tanto de la foto entra en el planeta (0 a 1)
   ===================================================================== */
const RECUERDOS = [
  {
    foto: "img/grado.jpeg",
    centro: [0.52, 0.37],
    ancho: 0.44,
    color: 0xffd28c,
    titulo: "Tu grado",
    texto: "Te vi con tu toga verde y no podía dejar de sonreír. Promoción 2026… y yo, el más orgulloso de todos.",
  },
  {
    foto: "img/sonrisa.jpeg",
    centro: [0.64, 0.36],
    ancho: 0.72,
    color: 0xff96d2,
    titulo: "Tu sonrisa",
    texto: "Esa carita es mi lugar favorito. Si pudiera, la vería todos los días de mi vida.",
  },
  {
    foto: "img/abrazados.jpeg",
    centro: [0.46, 0.44],
    ancho: 0.48,
    color: 0xb59bff,
    titulo: "Nuestro lugar",
    texto: "Entre árboles y atardecer, el mundo se quedó quieto un ratito solo para nosotros.",
  },
  {
    foto: "img/cargada.jpeg",
    centro: [0.45, 0.47],
    ancho: 0.6,
    color: 0x82c8ff,
    titulo: "Te tengo",
    texto: "Así quiero llevarte siempre: cerquita, en mis brazos y riéndote conmigo.",
  },
];

// Frases que van pasando por el espacio como estrellas
const FRASES = [
  "te amo",
  "te quiero mucho",
  "mi amor",
  "mi vida",
  "mi universo",
  "eres mi todo",
  "siempre tú",
  "mi lugar favorito",
  "Tu ING 💜",
  "te amo 💜",
];

// Colores de los corazones (los moraditos se repiten: son nuestro corazón 💜)
const COLORES_CORAZON = [0x9d4edd, 0xb366ff, 0xc77dff, 0xe0aaff, 0x9d4edd, 0xc77dff, 0xff4d6d, 0xff8fab, 0xffb3c6, 0xffd60a, 0xffffff];

const FINAL = {
  foto: "img/final.jpeg",
  centro: [0.46, 0.45],
  ancho: 0.62,
  arriba: "En un universo con billones de estrellas…",
  abajo: "mi lugar favorito siempre va a ser a tu lado.",
  firma: "Tu ING 💜",
};

const MUSICA = "musica/la-promesa.m4a";

// Foto que sale flotando en forma de corazón, explota y suelta más corazoncitos con la foto
const FOTO_CORAZONES = { foto: "img/pequenas.jpeg", centro: [0.41, 0.4], ancho: 0.46 };

/* ===================================================================== */

const $ = (id) => document.getElementById(id);
const ES_CEL = matchMedia("(pointer: coarse)").matches || Math.min(innerWidth, innerHeight) < 600;
const rand = Math.random;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const mezcla = (a, b, t) => a + (b - a) * t;
const suave = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const salida = (t) => 1 - Math.pow(1 - t, 3);
function smoothstep(a, b, x) {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}
function gauss() {
  let u = 0;
  while (!u) u = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand());
}

/* ---------- renderer ---------- */
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
} catch (e) {
  document.body.innerHTML = '<p class="sin-webgl">Abre esta página en Chrome o Safari actualizado para ver nuestro universo 💛</p>';
  throw e;
}
const PR = Math.min(window.devicePixelRatio || 1, ES_CEL ? 1.5 : 2);
renderer.setPixelRatio(PR);
renderer.setSize(innerWidth, innerHeight);
renderer.setClearColor(0x020108, 1);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.autoClear = false;
$("escena").appendChild(renderer.domElement);

const escena = new THREE.Scene();
const escenaFotos = new THREE.Scene(); // fotos nítidas, sin resplandor
const camara = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.05, 1200);

const composer = new EffectComposer(renderer);
composer.setPixelRatio(PR);
composer.setSize(innerWidth, innerHeight);
composer.addPass(new RenderPass(escena, camara));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth * PR, innerHeight * PR), 1.0, 0.5, 0.2);
composer.addPass(bloom);
composer.addPass(new OutputPass());
composer.setSize(innerWidth, innerHeight); // el resplandor a la resolución real de la pantalla (si no, salen cuadritos)

const fovBase = () => (camara.aspect < 1 ? 72 : 60);
function ajustarLente() {
  camara.aspect = innerWidth / innerHeight;
  camara.fov = fovBase();
  camara.updateProjectionMatrix();
}
ajustarLente();
// Mitad del alto/ancho visible a una distancia d (con el lente normal)
const mitadAlto = (d) => d * Math.tan(THREE.MathUtils.degToRad(fovBase() / 2));
const mitadAncho = (d) => mitadAlto(d) * camara.aspect;

/* ---------- texturas ---------- */
function canvasTex(cv) {
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function nuevoCanvas(w, h = w) {
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  return [cv, cv.getContext("2d")];
}

function texturaBrillo(paradas, tam = 128) {
  const [cv, x] = nuevoCanvas(tam);
  const g = x.createRadialGradient(tam / 2, tam / 2, 0, tam / 2, tam / 2, tam / 2);
  for (const [p, c] of paradas) g.addColorStop(p, c);
  x.fillStyle = g;
  x.fillRect(0, 0, tam, tam);
  return canvasTex(cv);
}
const TEX_BRILLO = texturaBrillo([
  [0, "rgba(255,255,255,1)"],
  [0.25, "rgba(255,255,255,0.35)"],
  [1, "rgba(255,255,255,0)"],
]);

function trazoCorazon(x, cx, cy, s) {
  // corazón con curvas de Bézier, centrado en (cx, cy), ancho ≈ 2s
  x.beginPath();
  x.moveTo(cx, cy + s * 0.92);
  x.bezierCurveTo(cx - s * 0.2, cy + s * 0.72, cx - s * 1.0, cy + s * 0.2, cx - s * 1.0, cy - s * 0.32);
  x.bezierCurveTo(cx - s * 1.0, cy - s * 0.8, cx - s * 0.55, cy - s * 1.0, cx - s * 0.5, cy - s * 1.0);
  x.bezierCurveTo(cx - s * 0.22, cy - s * 1.0, cx, cy - s * 0.82, cx, cy - s * 0.58);
  x.bezierCurveTo(cx, cy - s * 0.82, cx + s * 0.22, cy - s * 1.0, cx + s * 0.5, cy - s * 1.0);
  x.bezierCurveTo(cx + s * 0.55, cy - s * 1.0, cx + s * 1.0, cy - s * 0.8, cx + s * 1.0, cy - s * 0.32);
  x.bezierCurveTo(cx + s * 1.0, cy + s * 0.2, cx + s * 0.2, cy + s * 0.72, cx, cy + s * 0.92);
  x.closePath();
}

const TEX_CORAZON = (() => {
  const tam = 256;
  const [cv, x] = nuevoCanvas(tam);
  x.shadowColor = "rgba(255,255,255,0.9)";
  x.shadowBlur = 26;
  x.fillStyle = "#fff";
  trazoCorazon(x, tam / 2, tam / 2 + 6, tam * 0.3);
  x.fill();
  x.shadowBlur = 0;
  const g = x.createRadialGradient(tam * 0.4, tam * 0.36, 2, tam * 0.5, tam * 0.5, tam * 0.38);
  g.addColorStop(0, "rgba(255,255,255,0.55)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  x.globalCompositeOperation = "source-atop";
  x.fillStyle = g;
  x.fillRect(0, 0, tam, tam);
  return canvasTex(cv);
})();

const TEX_ANILLO = (() => {
  const tam = 256;
  const [cv, x] = nuevoCanvas(tam);
  x.strokeStyle = "#fff";
  x.lineWidth = 5;
  x.shadowColor = "#fff";
  x.shadowBlur = 18;
  x.beginPath();
  x.arc(tam / 2, tam / 2, tam * 0.4, 0, Math.PI * 2);
  x.stroke();
  return canvasTex(cv);
})();

const TEX_ANILLO_PLANETA = (() => {
  const [cv, x] = nuevoCanvas(512, 512);
  x.translate(256, 256);
  x.scale(1, 0.28);
  for (let i = 0; i < 3; i++) {
    x.strokeStyle = `rgba(255,255,255,${0.55 - i * 0.15})`;
    x.lineWidth = 7 - i * 2;
    x.shadowColor = "#fff";
    x.shadowBlur = 14;
    x.beginPath();
    x.arc(0, 0, 200 + i * 22, 0, Math.PI * 2);
    x.stroke();
  }
  return canvasTex(cv);
})();

// Ruido fractal para nebulosas
function ruido(semilla) {
  const n = 64;
  const g = new Float32Array(n * n);
  let s = semilla * 9301 + 49297;
  for (let i = 0; i < g.length; i++) {
    s = (s * 9301 + 49297) % 233280;
    g[i] = s / 233280;
  }
  const at = (x, y) => g[(((y % n) + n) % n) * n + (((x % n) + n) % n)];
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = at(xi, yi), b = at(xi + 1, yi), c = at(xi, yi + 1), d = at(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
}
function texturaNube(semilla) {
  const tam = 256;
  const [cv, x] = nuevoCanvas(tam);
  const img = x.createImageData(tam, tam);
  const f = ruido(semilla);
  for (let py = 0; py < tam; py++) {
    for (let px = 0; px < tam; px++) {
      let v = 0, amp = 0.5, fr = 3 / tam;
      for (let o = 0; o < 5; o++) {
        v += f(px * fr + semilla * 7, py * fr + semilla * 3) * amp;
        amp *= 0.5;
        fr *= 2;
      }
      const dx = px / tam - 0.5, dy = py / tam - 0.5;
      const caida = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) * 2);
      const a = Math.pow(clamp((v - 0.28) * 1.9), 1.6) * caida * caida;
      const k = (py * tam + px) * 4;
      img.data[k] = img.data[k + 1] = img.data[k + 2] = 255;
      img.data[k + 3] = a * 255;
    }
  }
  x.putImageData(img, 0, 0);
  return canvasTex(cv);
}
const NUBES = [texturaNube(1), texturaNube(2), texturaNube(3)];

function texturaGalaxiaLejana() {
  const [cv, x] = nuevoCanvas(256);
  x.globalCompositeOperation = "lighter";
  const g = x.createRadialGradient(128, 128, 0, 128, 128, 40);
  g.addColorStop(0, "rgba(255,235,210,0.95)");
  g.addColorStop(1, "rgba(255,200,160,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4000; i++) {
    const r = Math.pow(rand(), 0.8) * 118;
    const a = (i % 2) * Math.PI + r * 0.05 + gauss() * 0.28;
    x.fillStyle = `rgba(${180 + rand() * 75},${160 + rand() * 70},255,${0.3 * (1 - r / 120)})`;
    x.fillRect(128 + Math.cos(a) * r, 128 + Math.sin(a) * r * 0.42, 1.4, 1.4);
  }
  return canvasTex(cv);
}

function texturaFrase(texto) {
  const fuente = '700 120px "Dancing Script", "Brush Script MT", cursive';
  const medir = nuevoCanvas(8)[1];
  medir.font = fuente;
  const alto = 210;
  const ancho = Math.ceil(medir.measureText(texto).width) + 120;
  const [cv, x] = nuevoCanvas(ancho, alto);
  x.font = fuente;
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.lineJoin = "round";
  // resplandor morado
  x.shadowColor = "rgba(199,125,255,1)";
  x.shadowBlur = 30;
  x.fillStyle = "#ffffff";
  x.fillText(texto, ancho / 2, alto / 2);
  x.fillText(texto, ancho / 2, alto / 2);
  // borde suave para que se lea sobre cualquier fondo
  x.shadowBlur = 0;
  x.lineWidth = 7;
  x.strokeStyle = "rgba(70,20,120,0.55)";
  x.strokeText(texto, ancho / 2, alto / 2);
  x.fillStyle = "#fff4ff";
  x.fillText(texto, ancho / 2, alto / 2);
  const t = canvasTex(cv);
  t.anisotropy = 4;
  t.userData.proporcion = ancho / alto;
  return t;
}

/* ---------- partículas como planitos (funciona igual en todos los navegadores y celulares) ---------- */
const U_RES = { value: new THREE.Vector2(innerWidth * PR, innerHeight * PR) };
function geoInstancias(n, atributos) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  for (const [nombre, [arr, tam]] of Object.entries(atributos)) g.setAttribute(nombre, new THREE.InstancedBufferAttribute(arr, tam));
  g.instanceCount = n;
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
  return g;
}
function mallaParticulas(geo, material) {
  const m = new THREE.Mesh(geo, material);
  m.frustumCulled = false;
  m.renderOrder = -10;
  return m;
}
// Convierte un tamaño en píxeles en el planito que se ve en pantalla
const GLSL_PLANITO = /* glsl */ `
  uniform vec2 uResolucion;
  varying vec2 vUv;
  void planito(float tamPx) {
    gl_Position.xy += position.xy * tamPx / uResolucion * 2.0 * gl_Position.w;
    vUv = position.xy + 0.5;
  }
`;

/* ---------- campo de estrellas (viajamos a través de él) ---------- */
const PROF = 420; // profundidad del túnel de estrellas
const uniformes = {
  uViaje: { value: 0 },
  uVel: { value: 0 },
  uPR: { value: PR },
  uTiempo: { value: 0 },
  uResolucion: U_RES,
};

// Color de una estrella según su temperatura (de azul a rojizo), con proporciones parecidas al cielo real
const TIPOS_ESTRELLA = [
  [0.05, [0.62, 0.72, 1.0]], // azul
  [0.17, [0.78, 0.85, 1.0]], // blanco azulado
  [0.38, [1.0, 1.0, 1.0]], // blanco
  [0.64, [1.0, 0.95, 0.84]], // amarillo claro (como el Sol)
  [0.87, [1.0, 0.84, 0.64]], // naranja
  [1.0, [1.0, 0.71, 0.53]], // rojizo
];
function colorEstrella() {
  const r = rand();
  for (const [p, c] of TIPOS_ESTRELLA) if (r <= p) return c;
  return [1, 1, 1];
}
// Muchas estrellas tenues y muy pocas brillantes, como en el cielo de verdad
const brilloEstrella = () => Math.pow(rand(), 3.4);

// Núcleo nítido + halo suave + rayos en cruz para las más brillantes (como las fotos del telescopio)
const FRAG_ESTRELLA = /* glsl */ `
  varying vec3 vColor;
  varying float vA;
  varying float vRayos;
  varying vec2 vUv;
  void main() {
    vec2 uv = vUv - 0.5;
    float d = length(uv);
    if (d > 0.5) discard;
    float nucleo = exp(-d * d * mix(60.0, 760.0, vRayos));
    float halo = exp(-d * mix(10.0, 24.0, vRayos)) * 0.2;
    float rayos = vRayos * (exp(-abs(uv.x) * 95.0) + exp(-abs(uv.y) * 95.0)) * pow(1.0 - d * 2.0, 1.5) * 0.7;
    gl_FragColor = vec4(vColor * (nucleo + halo + rayos) * vA, 1.0);
  }
`;

const N_ESTRELLAS = ES_CEL ? 5000 : 10000;
{
  const n = N_ESTRELLAS;
  const base = new Float32Array(n * 3), col = new Float32Array(n * 3), bri = new Float32Array(n), tw = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const r = 1.6 + Math.pow(rand(), 0.75) * 70;
    const a = rand() * Math.PI * 2;
    base[i * 3] = Math.cos(a) * r;
    base[i * 3 + 1] = Math.sin(a) * r * 0.8;
    base[i * 3 + 2] = rand() * PROF;
    col.set(colorEstrella(), i * 3);
    bri[i] = brilloEstrella();
    tw[i] = rand();
  }

  // estrellas que vamos pasando (van en la capa sin resplandor: su brillo ya viene dibujado,
  // y el resplandor de cámara les hacía cuadritos alrededor)
  const geoP = geoInstancias(n, { aBase: [base, 3], aColor: [col, 3], aBrillo: [bri, 1], aTw: [tw, 1] });
  escenaFotos.add(
    mallaParticulas(
      geoP,
      new THREE.ShaderMaterial({
        uniforms: uniformes,
        vertexShader: /* glsl */ `
          uniform float uViaje, uPR, uTiempo;
          attribute vec3 aBase, aColor;
          attribute float aBrillo, aTw;
          varying vec3 vColor;
          varying float vA;
          varying float vRayos;
          const float PROF = ${PROF.toFixed(1)};
          ${GLSL_PLANITO}
          void main() {
            float z = mod(aBase.z + uViaje, PROF) - PROF + 4.0;
            vec4 mv = modelViewMatrix * vec4(aBase.xy, z, 1.0);
            gl_Position = projectionMatrix * mv;
            vRayos = step(0.8, aBrillo);
            float ps = clamp(mix(0.9, 3.0, aBrillo) * 34.0 * uPR / -mv.z, 1.15 * uPR, 5.0 * uPR);
            planito(ps * mix(1.0, 4.2, vRayos));
            float fade = smoothstep(-PROF + 4.0, -PROF + 140.0, z) * (1.0 - smoothstep(-1.0, 3.0, z));
            vColor = aColor;
            vA = fade * mix(0.3, 1.25, aBrillo) * (0.88 + 0.12 * sin(uTiempo * (2.0 + aTw * 5.0) + aTw * 50.0));
          }
        `,
        fragmentShader: FRAG_ESTRELLA,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    )
  );

  // estelas finas que solo aparecen cuando vamos rápido
  const baseL = new Float32Array(n * 6), colL = new Float32Array(n * 6), cola = new Float32Array(n * 2), briL = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 2; k++) {
      baseL.set(base.subarray(i * 3, i * 3 + 3), (i * 2 + k) * 3);
      colL.set(col.subarray(i * 3, i * 3 + 3), (i * 2 + k) * 3);
      cola[i * 2 + k] = k;
      briL[i * 2 + k] = bri[i];
    }
  }
  const geoL = new THREE.BufferGeometry();
  geoL.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 6), 3));
  geoL.setAttribute("aBase", new THREE.BufferAttribute(baseL, 3));
  geoL.setAttribute("aColor", new THREE.BufferAttribute(colL, 3));
  geoL.setAttribute("aCola", new THREE.BufferAttribute(cola, 1));
  geoL.setAttribute("aBrillo", new THREE.BufferAttribute(briL, 1));
  geoL.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
  escena.add(
    new THREE.LineSegments(
      geoL,
      new THREE.ShaderMaterial({
        uniforms: uniformes,
        vertexShader: /* glsl */ `
          uniform float uViaje, uVel;
          attribute vec3 aBase, aColor;
          attribute float aCola, aBrillo;
          varying vec3 vColor;
          varying float vA;
          const float PROF = ${PROF.toFixed(1)};
          void main() {
            float z = mod(aBase.z + uViaje, PROF) - PROF + 4.0;
            z -= aCola * clamp(uVel * 0.11, 0.0, 34.0);
            vec4 mv = modelViewMatrix * vec4(aBase.xy, z, 1.0);
            gl_Position = projectionMatrix * mv;
            float fade = smoothstep(-PROF + 4.0, -PROF + 140.0, z) * (1.0 - smoothstep(-1.0, 3.0, z));
            vColor = aColor;
            vA = fade * (1.0 - aCola) * mix(0.25, 1.0, aBrillo) * smoothstep(12.0, 75.0, uVel);
          }
        `,
        fragmentShader: /* glsl */ `
          varying vec3 vColor;
          varying float vA;
          void main() { gl_FragColor = vec4(vColor * vA, 1.0); }
        `,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    )
  );
}

// Vía Láctea al fondo: una franja de miles de estrellas finitas con su neblina
{
  const n = ES_CEL ? 6000 : 16000;
  const qBanda = new THREE.Quaternion().setFromEuler(new THREE.Euler(1.12, 0, 0.5));
  const direccion = (lat, lon) =>
    new THREE.Vector3(Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon)).applyQuaternion(qBanda);
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), bri = new Float32Array(n), tw = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const enBanda = rand() < 0.68;
    const v = enBanda
      ? direccion(gauss() * 0.11 * (rand() < 0.3 ? 2.2 : 1), rand() * Math.PI * 2)
      : new THREE.Vector3(gauss(), gauss(), gauss()).normalize();
    v.multiplyScalar(650);
    pos.set([v.x, v.y, v.z], i * 3);
    col.set(colorEstrella(), i * 3);
    bri[i] = brilloEstrella() * (enBanda ? 0.8 : 1);
    tw[i] = rand();
  }
  const geo = geoInstancias(n, { aPos: [pos, 3], aColor: [col, 3], aBrillo: [bri, 1], aTw: [tw, 1] });
  escenaFotos.add(
    mallaParticulas(
      geo,
      new THREE.ShaderMaterial({
        uniforms: uniformes,
        vertexShader: /* glsl */ `
          uniform float uPR, uTiempo;
          attribute vec3 aPos, aColor;
          attribute float aBrillo, aTw;
          varying vec3 vColor;
          varying float vA;
          varying float vRayos;
          ${GLSL_PLANITO}
          void main() {
            vec4 mv = modelViewMatrix * vec4(aPos, 1.0);
            gl_Position = projectionMatrix * mv;
            vRayos = step(0.88, aBrillo);
            planito(mix(1.3, 2.8, aBrillo) * uPR * mix(1.0, 4.5, vRayos));
            vColor = aColor;
            vA = mix(0.22, 1.1, aBrillo) * (0.8 + 0.2 * sin(uTiempo * (1.5 + aTw * 4.0) + aTw * 40.0));
          }
        `,
        fragmentShader: FRAG_ESTRELLA,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    )
  );
  // neblina de la Vía Láctea
  const coloresBanda = [0xd6dcff, 0xbfaeff, 0xffdcc6, 0xa9bbff, 0xe8d0ff];
  for (let i = 0; i < 16; i++) {
    const s = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: NUBES[i % 3],
        color: coloresBanda[i % coloresBanda.length],
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        opacity: 0.05 + rand() * 0.05,
        rotation: rand() * Math.PI * 2,
      })
    );
    s.position.copy(direccion(gauss() * 0.05, (i / 16) * Math.PI * 2 + rand() * 0.3).multiplyScalar(600));
    const t = 170 + rand() * 120;
    s.scale.set(t, t * 0.6, 1);
    escena.add(s);
  }
}

/* ---------- cosas que pasan a nuestro lado ---------- */
const pasajeros = []; // objetos que se acercan a la cámara y se reciclan

function sprite(mapa, color = 0xffffff, aditivo = true, opacidad = 1) {
  return new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: mapa,
      color,
      transparent: true,
      depthWrite: false,
      opacity: opacidad,
      blending: aditivo ? THREE.AdditiveBlending : THREE.NormalBlending,
    })
  );
}

// Nebulosas que atravesamos
const COLORES_NUBE = [0x7a3cff, 0xff4fa3, 0x3a6dff, 0x34b5c9, 0xb04dff, 0xff6f91];
for (let i = 0; i < (ES_CEL ? 12 : 18); i++) {
  const s = sprite(NUBES[i % 3], COLORES_NUBE[i % COLORES_NUBE.length]);
  s.material.rotation = rand() * Math.PI * 2;
  const p = {
    obj: s,
    base: 0.06 + rand() * 0.08,
    reciclar() {
      const r = 22 + rand() * 45;
      const a = rand() * Math.PI * 2;
      s.position.set(Math.cos(a) * r, Math.sin(a) * r * 0.7, -PROF - rand() * 80);
      const t = 55 + rand() * 70;
      s.scale.set(t, t, 1);
    },
    alfa(z) {
      return this.base * smoothstep(-PROF - 40, -PROF + 120, z) * (1 - smoothstep(-70, -5, z));
    },
  };
  p.reciclar();
  s.position.z = -rand() * PROF;
  escena.add(s);
  pasajeros.push(p);
}

// Galaxias lejanas que vamos pasando
const TEX_LEJANA = texturaGalaxiaLejana();
for (let i = 0; i < 4; i++) {
  const s = sprite(TEX_LEJANA);
  s.material.rotation = rand() * Math.PI;
  const p = {
    obj: s,
    reciclar() {
      const r = 30 + rand() * 30;
      const a = rand() * Math.PI * 2;
      s.position.set(Math.cos(a) * r, Math.sin(a) * r * 0.6, -PROF - rand() * 200);
      const t = 14 + rand() * 18;
      s.scale.set(t, t, 1);
    },
    alfa(z) {
      return 0.75 * smoothstep(-PROF - 150, -PROF + 60, z) * (1 - smoothstep(-40, 0, z));
    },
  };
  p.reciclar();
  s.position.z = -rand() * PROF;
  escena.add(s);
  pasajeros.push(p);
}

// Frases "te amo" flotando: nítidas (sin resplandor de cámara) y despacito para que se lean
let frasesVisibles = 1;
let texturasFrases = [];
let ultimaFrase = -1;
async function prepararFrases() {
  try {
    await document.fonts.load('700 120px "Dancing Script"');
  } catch (e) {}
  texturasFrases = FRASES.map(texturaFrase);
  const n = ES_CEL ? 7 : 10;
  for (let i = 0; i < n; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, opacity: 0, toneMapped: false }));
    escenaFotos.add(s);
    const p = {
      obj: s,
      frase: true,
      fase: rand() * 10,
      reciclar(lejos = true) {
        let k;
        do k = (rand() * texturasFrases.length) | 0;
        while (k === ultimaFrase && texturasFrases.length > 1);
        ultimaFrase = k;
        const tex = texturasFrases[k];
        s.material.map = tex;
        s.material.needsUpdate = true;
        const z = lejos ? -62 - rand() * 14 : -10 - rand() * 56;
        const d = -z;
        const alto = (ES_CEL ? 1.7 : 2.2) + rand() * 0.8;
        const anchoM = alto * tex.userData.proporcion;
        const esc = Math.min(1, (mitadAncho(d) * 1.1) / anchoM);
        s.scale.set(anchoM * esc, alto * esc, 1);
        // lejos del centro, que por ahí llegan los recuerdos
        let x = 0, y = 0;
        for (let t = 0; t < 14; t++) {
          x = (rand() * 2 - 1) * Math.max(0, mitadAncho(d) - (anchoM * esc) / 2);
          y = (rand() * 2 - 1) * mitadAlto(d) * 0.72;
          if (Math.abs(x) > mitadAncho(d) * 0.3 || Math.abs(y) > mitadAlto(d) * 0.3) break;
        }
        s.position.set(x, y, z);
      },
      alfa(z) {
        return smoothstep(-76, -52, z) * (1 - smoothstep(-5, -1.5, z)) * frasesVisibles;
      },
    };
    p.reciclar(false);
    pasajeros.push(p);
  }
}
prepararFrases();

/* ---------- corazones que crecen y explotan (como en las flores) ---------- */
const POOL_CORAZONES = ES_CEL ? 26 : 40;
const POOL_PEDAZOS = ES_CEL ? 220 : 380;
const POOL_ANILLOS = 30;
const MAX_CORAZONES = ES_CEL ? 14 : 22;

const corazones = Array.from({ length: POOL_CORAZONES }, () => {
  const s = sprite(TEX_CORAZON, 0xffffff, false, 1);
  s.visible = false;
  escena.add(s);
  return { s, activo: false, t: 0, vida: 3, tam: 1, base: new THREE.Vector3(), ruta: [], inclina: 0, color: 0xffffff };
});
const pedazos = Array.from({ length: POOL_PEDAZOS }, () => {
  const s = sprite(TEX_CORAZON, 0xffffff, false, 1);
  s.visible = false;
  escena.add(s);
  return { s, activo: false, t: 0, vida: 0.9, tam: 0.3, v: new THREE.Vector3() };
});
const anillos = Array.from({ length: POOL_ANILLOS }, () => {
  const s = sprite(TEX_ANILLO, 0xffffff, true, 1);
  s.visible = false;
  escena.add(s);
  return { s, activo: false, t: 0, vida: 0.6, tam: 1 };
});
const libre = (pool) => pool.find((o) => !o.activo);
const colorAlAzar = () => COLORES_CORAZON[(rand() * COLORES_CORAZON.length) | 0];

let zonaCorazones = null; // en el final, los corazones salen alrededor del corazón grande

function crearCorazon() {
  if (document.hidden) return;
  if (corazones.filter((c) => c.activo).length >= MAX_CORAZONES) return;
  const c = libre(corazones);
  if (!c) return;
  const d = zonaCorazones ? zonaCorazones.d + gauss() * 1.5 : 14 + rand() * 30;
  let x, y;
  for (let k = 0; k < 12; k++) {
    x = (rand() * 2 - 1) * mitadAncho(d) * 0.9;
    y = (rand() * 2 - 1) * mitadAlto(d) * 0.85;
    if (!zonaCorazones || Math.abs(x) > zonaCorazones.w || Math.abs(y - zonaCorazones.y) > zonaCorazones.h) break;
  }
  c.activo = true;
  c.t = 0;
  c.vida = 2.2 + rand() * 1.8;
  c.tam = (0.022 + rand() * 0.034) * d; // parecido en pantalla, sin importar la distancia
  c.base.set(x, y, -d);
  c.color = colorAlAzar();
  c.inclina = (rand() - 0.5) * 0.7;
  c.ruta = [0, 1, 2].map(() => new THREE.Vector3((rand() - 0.5) * c.tam * 3, (rand() - 0.5) * c.tam * 3, 0));
  for (let i = 1; i < 3; i++) c.ruta[i].add(c.ruta[i - 1]);
  c.s.material.color.set(c.color);
  c.s.material.opacity = 0;
  c.s.visible = true;
}

// Tamaño del corazón a lo largo de su vida (igual que la animación de las flores)
const CURVA = [
  [0, 0],
  [0.15, 0.7],
  [0.35, 0.6],
  [0.55, 0.95],
  [0.75, 0.85],
  [1, 1.35],
];
function curva(k) {
  for (let i = 1; i < CURVA.length; i++) {
    if (k <= CURVA[i][0]) {
      const [k0, v0] = CURVA[i - 1], [k1, v1] = CURVA[i];
      return mezcla(v0, v1, suave((k - k0) / (k1 - k0)));
    }
  }
  return CURVA[CURVA.length - 1][1];
}
const CERO = new THREE.Vector3();
function rutaEn(c, k, out) {
  // pasea por 3 puntos al azar entre el 15% y el 75% de su vida
  const seg = clamp((k - 0.15) / 0.6) * 3;
  const i = Math.min(2, Math.floor(seg));
  const f = suave(seg - i);
  return out.copy(i === 0 ? CERO : c.ruta[i - 1]).lerp(c.ruta[i], f);
}

const tmpV = new THREE.Vector3();
function explotar(pos, tam, color, fuerte = false) {
  const anillo = libre(anillos);
  if (anillo) {
    anillo.activo = true;
    anillo.t = 0;
    anillo.tam = tam * (fuerte ? 3.4 : 2.6);
    anillo.s.position.copy(pos);
    anillo.s.material.color.set(color);
    anillo.s.visible = true;
  }
  const n = fuerte ? 14 : 9;
  for (let i = 0; i < n; i++) {
    const p = libre(pedazos);
    if (!p) break;
    const ang = (Math.PI * 2 * i) / n + rand() * 0.4;
    const v = tam * (fuerte ? 2.6 : 1.9) * (0.8 + rand() * 0.8);
    p.activo = true;
    p.t = 0;
    p.vida = 0.8 + rand() * 0.4;
    p.tam = tam * 0.32;
    p.v.set(Math.cos(ang) * v, Math.sin(ang) * v, (rand() - 0.5) * v);
    p.s.position.copy(pos);
    p.s.material.color.set(i % 2 ? color : colorAlAzar());
    p.s.material.rotation = (rand() - 0.5) * 0.8;
    p.s.visible = true;
  }
}

function actualizarCorazones(dt, avance) {
  for (const c of corazones) {
    if (!c.activo) continue;
    c.t += dt;
    c.base.z += avance;
    const k = c.t / c.vida;
    rutaEn(c, k, tmpV);
    c.s.position.copy(c.base).add(tmpV);
    const e = curva(clamp(k)) * c.tam * (1 + 0.06 * Math.sin(c.t * 9));
    c.s.scale.set(e, e, 1);
    c.s.material.rotation = c.inclina * (1 - k * 0.5);
    c.s.material.opacity = clamp(k / 0.12) * (1 - smoothstep(-3, -0.5, c.s.position.z));
    if (k >= 1 || c.s.position.z > -0.6) {
      if (k >= 1) explotar(c.s.position, c.tam * 1.35, c.color);
      c.activo = false;
      c.s.visible = false;
    }
  }
  for (const p of pedazos) {
    if (!p.activo) continue;
    p.t += dt;
    const k = p.t / p.vida;
    p.s.position.addScaledVector(p.v, dt * (1 - k * 0.6));
    p.s.position.z += avance;
    const e = p.tam * mezcla(1.2, 0.25, salida(k));
    p.s.scale.set(e, e, 1);
    p.s.material.opacity = 1 - k;
    if (k >= 1) {
      p.activo = false;
      p.s.visible = false;
    }
  }
  for (const a of anillos) {
    if (!a.activo) continue;
    a.t += dt;
    const k = a.t / a.vida;
    a.s.position.z += avance;
    const e = a.tam * mezcla(0.15, 1, salida(k));
    a.s.scale.set(e, e, 1);
    a.s.material.opacity = 0.9 * (1 - k);
    if (k >= 1) {
      a.activo = false;
      a.s.visible = false;
    }
  }
}

/* ---------- corazones con nuestra foto: flotan, explotan y sueltan más corazoncitos ---------- */
let TEX_FOTO_CORAZON = null;
const POOL_FOTOS = ES_CEL ? 20 : 28;
const fotosCorazon = Array.from({ length: POOL_FOTOS }, () => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, opacity: 0, toneMapped: false }));
  s.visible = false;
  escenaFotos.add(s); // nítida, sin resplandor
  const h = sprite(TEX_BRILLO, 0xff7fc8, true, 0); // brillo rosado detrás
  h.visible = false;
  escena.add(h);
  return { s, h, activo: false, t: 0, vida: 4, tam: 1, pos: new THREE.Vector3(), v: new THREE.Vector3(), hija: false, gira: 0 };
});

cargar(FOTO_CORAZONES.foto).then((img) => {
  if (!img) return;
  const s = 384;
  const [cv, x] = nuevoCanvas(s);
  const cx = s / 2, cy = s / 2 + 10, r = s * 0.34;
  // borde brillante
  x.save();
  trazoCorazon(x, cx, cy, r * 1.05);
  x.shadowColor = "rgba(255,110,190,1)";
  x.shadowBlur = 26;
  x.fillStyle = "#ffa6d6";
  x.fill();
  x.restore();
  // la foto recortada en forma de corazón
  x.save();
  trazoCorazon(x, cx, cy, r);
  x.clip();
  const lado = img.naturalWidth * FOTO_CORAZONES.ancho;
  const sx = clamp(img.naturalWidth * FOTO_CORAZONES.centro[0] - lado / 2, 0, img.naturalWidth - lado);
  const sy = clamp(img.naturalHeight * FOTO_CORAZONES.centro[1] - lado / 2, 0, img.naturalHeight - lado);
  x.drawImage(img, sx, sy, lado, lado, cx - r, cy - r, r * 2, r * 2);
  const v = x.createRadialGradient(cx, cy - r * 0.2, r * 0.4, cx, cy, r * 1.15);
  v.addColorStop(0, "rgba(40,10,60,0)");
  v.addColorStop(1, "rgba(60,10,70,0.5)");
  x.fillStyle = v;
  x.fillRect(0, 0, s, s);
  x.restore();
  // filito blanco
  x.save();
  trazoCorazon(x, cx, cy, r);
  x.lineWidth = 4;
  x.strokeStyle = "rgba(255,255,255,0.9)";
  x.stroke();
  x.restore();
  TEX_FOTO_CORAZON = canvasTex(cv);
  TEX_FOTO_CORAZON.anisotropy = 4;
  fotosCorazon.forEach((f) => {
    f.s.material.map = TEX_FOTO_CORAZON;
    f.s.material.needsUpdate = true;
  });
});

function crearFotoCorazon() {
  if (!TEX_FOTO_CORAZON || document.hidden) return;
  const f = libre(fotosCorazon);
  if (!f) return;
  const d = zonaCorazones ? zonaCorazones.d + 0.5 : 34 + rand() * 10;
  const tam = zonaCorazones ? Math.min(mitadAlto(d) * 0.36, mitadAncho(d) * 0.5) : Math.min(mitadAlto(d) * 0.3, mitadAncho(d) * 0.45);
  let x = 0, y = 0;
  for (let k = 0; k < 14; k++) {
    x = (rand() < 0.5 ? -1 : 1) * (0.3 + rand() * 0.42) * mitadAncho(d);
    y = (rand() * 2 - 1) * 0.5 * mitadAlto(d);
    if (!zonaCorazones || Math.abs(x) - tam * 0.5 > zonaCorazones.w || Math.abs(y - zonaCorazones.y) - tam * 0.5 > zonaCorazones.h) break;
  }
  Object.assign(f, { activo: true, t: 0, vida: 4.4 + rand() * 1.4, hija: false, tam, gira: (rand() - 0.5) * 0.4 });
  f.pos.set(x, y, -d);
  f.v.set((rand() - 0.5) * 0.3, 0.2 + rand() * 0.25, 0);
  f.s.material.opacity = 0;
  f.s.visible = f.h.visible = true;
}

function explotarFoto(f) {
  explotar(f.s.position, f.tam * (f.hija ? 0.35 : 0.55), f.hija ? colorAlAzar() : 0xff8fc8, true);
  if (!f.hija) {
    const n = 6;
    for (let i = 0; i < n; i++) {
      const c = libre(fotosCorazon);
      if (!c) break;
      const ang = (Math.PI * 2 * i) / n + rand() * 0.35;
      const vel = f.tam * (1.3 + rand() * 0.7);
      Object.assign(c, { activo: true, t: 0, vida: 2 + rand() * 1.3, hija: true, tam: f.tam * (0.3 + rand() * 0.1), gira: (rand() - 0.5) * 1.6 });
      c.pos.copy(f.s.position);
      c.v.set(Math.cos(ang) * vel, Math.sin(ang) * vel, (rand() - 0.5) * vel * 0.4);
      c.s.material.opacity = 0;
      c.s.visible = c.h.visible = true;
    }
  }
}

function apagarFoto(f) {
  f.activo = false;
  f.s.visible = f.h.visible = false;
}

function actualizarFotos(dt, avance, t) {
  for (const f of fotosCorazon) {
    if (!f.activo) continue;
    f.t += dt;
    const k = f.t / f.vida;
    f.pos.addScaledVector(f.v, dt);
    if (f.hija) f.v.multiplyScalar(Math.exp(-1.6 * dt)); // salen disparados y van frenando
    f.pos.z += avance * 0.35; // flotan despacito para que se alcancen a ver
    let e;
    if (f.hija) {
      e = f.tam * mezcla(0.25, 1, salida(clamp(k / 0.22))) * (1 + 0.07 * Math.sin(f.t * 10)) * (1 + Math.max(0, k - 0.8) * 1.6);
    } else {
      const latido = 1 + 0.06 * Math.pow(Math.sin(t * 2.4 + f.gira * 10), 8);
      e = f.tam * curva(clamp(k)) * latido;
    }
    f.s.position.copy(f.pos);
    f.s.scale.set(e, e, 1);
    f.s.material.rotation = f.gira * (f.hija ? f.t : Math.sin(f.t * 0.9) * 0.4);
    const op = clamp(k / 0.08) * (1 - smoothstep(-2.5, -0.6, f.pos.z));
    f.s.material.opacity = op;
    f.h.position.copy(f.pos);
    f.h.scale.set(e * 1.9, e * 1.9, 1);
    f.h.material.opacity = 0.32 * op;
    if (k >= 1) {
      explotarFoto(f);
      apagarFoto(f);
    } else if (f.pos.z > -0.6) apagarFoto(f);
  }
}

/* ---------- fotos ---------- */
function cargar(src) {
  return new Promise((ok) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => ok(null);
    img.src = src;
  });
}

function canvasPlaneta(img, centro, ancho, color) {
  const s = 512;
  const [cv, x] = nuevoCanvas(s);
  const c = new THREE.Color(color);
  const rgb = `${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)}`;
  x.save();
  x.beginPath();
  x.arc(s / 2, s / 2, s / 2 - 6, 0, Math.PI * 2);
  x.clip();
  if (img) {
    const lado = img.naturalWidth * ancho;
    const sx = clamp(img.naturalWidth * centro[0] - lado / 2, 0, img.naturalWidth - lado);
    const sy = clamp(img.naturalHeight * centro[1] - lado / 2, 0, img.naturalHeight - lado);
    x.drawImage(img, sx, sy, lado, lado, 0, 0, s, s);
  }
  const luz = x.createRadialGradient(s * 0.32, s * 0.28, s * 0.04, s * 0.5, s * 0.5, s * 0.6);
  luz.addColorStop(0, "rgba(255,255,255,0.18)");
  luz.addColorStop(0.5, "rgba(255,255,255,0)");
  luz.addColorStop(0.85, "rgba(8,4,24,0.22)");
  luz.addColorStop(1, "rgba(8,4,24,0.6)");
  x.fillStyle = luz;
  x.fillRect(0, 0, s, s);
  const atm = x.createRadialGradient(s / 2, s / 2, s * 0.4, s / 2, s / 2, s / 2);
  atm.addColorStop(0, `rgba(${rgb},0)`);
  atm.addColorStop(1, `rgba(${rgb},0.55)`);
  x.fillStyle = atm;
  x.fillRect(0, 0, s, s);
  x.restore();
  x.strokeStyle = "rgba(255,240,220,0.9)";
  x.lineWidth = 5;
  x.beginPath();
  x.arc(s / 2, s / 2, s / 2 - 6, 0, Math.PI * 2);
  x.stroke();
  const t = canvasTex(cv);
  t.anisotropy = 4;
  return t;
}

/* ---------- planetas-recuerdo ---------- */
const PARADA = 7.5; // distancia a la que la nave se detiene frente al recuerdo
const PLANETAS = RECUERDOS.map((m, i) => {
  const halo = sprite(TEX_BRILLO, m.color, true, 0);
  const anillo = sprite(TEX_ANILLO_PLANETA, m.color, true, 0);
  const foto = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, opacity: 0, toneMapped: false }));
  halo.visible = anillo.visible = foto.visible = false;
  escena.add(halo, anillo);
  escenaFotos.add(foto);
  const etiqueta = document.createElement("div");
  etiqueta.className = "etiqueta";
  etiqueta.innerHTML = `<span></span><span class="sub">toca para abrir</span>`;
  etiqueta.firstChild.textContent = m.titulo;
  $("etiquetas").appendChild(etiqueta);
  return { ...m, foto_src: m.foto, i, halo, anillo, foto, etiqueta, pos: new THREE.Vector3(), visto: false, estado: "oculto", pantalla: {} };
});

async function prepararFotos() {
  for (const pl of PLANETAS) {
    pl.foto.material.map = canvasPlaneta(await cargar(pl.foto_src), pl.centro, pl.ancho, pl.color);
    pl.foto.material.needsUpdate = true;
  }
}
const fotosListas = prepararFotos();

/* ---------- corazón final (las estrellas se juntan) ---------- */
function puntoCorazon(t) {
  const x = 16 * Math.pow(Math.sin(t), 3);
  const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
  return [x / 17, y / 17 + 0.14];
}
const CONTORNO = [];
for (let i = 0; i <= 720; i++) CONTORNO.push(puntoCorazon((i / 720) * Math.PI * 2));
const LARGOS = [0];
for (let i = 1; i < CONTORNO.length; i++) {
  LARGOS.push(LARGOS[i - 1] + Math.hypot(CONTORNO[i][0] - CONTORNO[i - 1][0], CONTORNO[i][1] - CONTORNO[i - 1][1]));
}
function puntoBorde() {
  const obj = rand() * LARGOS[LARGOS.length - 1];
  let lo = 0, hi = LARGOS.length - 1;
  while (lo < hi) {
    const m = (lo + hi) >> 1;
    LARGOS[m] < obj ? (lo = m + 1) : (hi = m);
  }
  return CONTORNO[lo];
}
function dentro(x, y) {
  let d = false;
  for (let i = 0, j = CONTORNO.length - 1; i < CONTORNO.length; j = i++) {
    const [xi, yi] = CONTORNO[i], [xj, yj] = CONTORNO[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) d = !d;
  }
  return d;
}
function puntoDentro() {
  for (;;) {
    const x = (rand() * 2 - 1) * 0.95, y = -0.86 + rand() * 1.72;
    if (dentro(x, y)) return [x, y];
  }
}

const finalU = {
  uMorph: { value: 0 },
  uTiempo: uniformes.uTiempo,
  uPR: { value: PR },
  uCentro: { value: new THREE.Vector3(0, 0, -14) },
  uTamCorazon: { value: 3 },
  uLatido: { value: 0 },
  uResolucion: U_RES,
};
const N_FINAL = ES_CEL ? 11000 : 32000;
const capaFinal = (() => {
  const n = N_FINAL;
  const ini = new Float32Array(n * 3), cor = new Float32Array(n * 3), col = new Float32Array(n * 3);
  const ret = new Float32Array(n), borde = new Float32Array(n), tam = new Float32Array(n), tw = new Float32Array(n);
  const paleta = [[1, 0.85, 0.95], [0.85, 0.65, 1], [1, 0.6, 0.8], [1, 1, 1], [0.75, 0.8, 1], [1, 0.88, 0.6]];
  for (let i = 0; i < n; i++) {
    const a = rand() * Math.PI * 2, r = 6 + rand() * 40;
    ini.set([Math.cos(a) * r, Math.sin(a) * r * 0.75, -20 - rand() * 120], i * 3);
    let hx, hy, hz;
    if (rand() < 0.55) {
      borde[i] = 1;
      [hx, hy] = puntoBorde();
      const k = 0.96 + gauss() * 0.022;
      hx *= k;
      hy *= k;
      hz = gauss() * 0.04;
    } else {
      [hx, hy] = puntoDentro();
      hx *= 0.93;
      hy *= 0.93;
      hz = gauss() * 0.12;
    }
    cor.set([hx, hy, hz], i * 3);
    col.set(paleta[(rand() * paleta.length) | 0], i * 3);
    ret[i] = rand() * 0.4;
    tam[i] = 0.7 + Math.pow(rand(), 4) * 2.4;
    tw[i] = rand();
  }
  const geo = geoInstancias(n, {
    aIni: [ini, 3],
    aCor: [cor, 3],
    aColor: [col, 3],
    aRet: [ret, 1],
    aBorde: [borde, 1],
    aTam: [tam, 1],
    aTw: [tw, 1],
  });
  const pts = mallaParticulas(
    geo,
    new THREE.ShaderMaterial({
      uniforms: finalU,
      vertexShader: /* glsl */ `
        uniform float uMorph, uTiempo, uPR, uTamCorazon, uLatido;
        uniform vec3 uCentro;
        attribute vec3 aIni, aCor, aColor;
        attribute float aRet, aBorde, aTam, aTw;
        varying vec3 vColor;
        varying float vA;
        ${GLSL_PLANITO}
        void main() {
          float m = smoothstep(aRet, aRet + 0.6, uMorph);
          float giro = (1.0 - m) * 2.5;
          vec3 ini = aIni;
          ini.xy = mat2(cos(giro), -sin(giro), sin(giro), cos(giro)) * ini.xy;
          vec3 h = uCentro + aCor * uTamCorazon * (1.0 + uLatido)
                 + vec3(sin(uTiempo * 0.7 + aTw * 31.0), cos(uTiempo * 0.6 + aTw * 17.0), 0.0) * 0.012;
          vec3 pos = mix(ini, h, m);
          vec4 mv = modelViewMatrix * vec4(pos, 1.0);
          gl_Position = projectionMatrix * mv;
          float ps = aTam * mix(0.75, 1.15, aBorde) * 26.0 * uPR / -mv.z;
          planito(max(ps, 1.0));
          vColor = aColor;
          float tw = 0.65 + 0.35 * sin(uTiempo * (1.5 + aTw * 3.0) + aTw * 60.0);
          vA = tw * smoothstep(0.0, 0.08, uMorph) * mix(0.55, mix(0.07, 0.42, aBorde), m) * clamp(ps, 0.3, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vColor;
        varying float vA;
        varying vec2 vUv;
        void main() {
          float d = length(vUv - 0.5);
          if (d > 0.5) discard;
          gl_FragColor = vec4(vColor * pow(1.0 - d * 2.0, 2.0) * vA, 1.0);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  pts.visible = false;
  escena.add(pts);
  return pts;
})();

let fotoCorazon = null;
cargar(FINAL.foto).then((img) => {
  const s = 768;
  const [cv, x] = nuevoCanvas(s);
  const k = s * 0.48;
  x.beginPath();
  CONTORNO.forEach(([hx, hy], i) => {
    const px = s / 2 + hx * k * 0.88;
    const py = s / 2 - hy * k * 0.88;
    i ? x.lineTo(px, py) : x.moveTo(px, py);
  });
  x.closePath();
  x.save();
  x.clip();
  if (img) {
    const lado = img.naturalWidth * FINAL.ancho;
    const sx = clamp(img.naturalWidth * FINAL.centro[0] - lado / 2, 0, img.naturalWidth - lado);
    const sy = clamp(img.naturalHeight * FINAL.centro[1] - lado / 2, 0, img.naturalHeight - lado);
    x.drawImage(img, sx, sy, lado, lado, 0, 0, s, s);
  }
  const v = x.createRadialGradient(s / 2, s / 2, s * 0.2, s / 2, s / 2, s * 0.52);
  v.addColorStop(0, "rgba(20,8,40,0)");
  v.addColorStop(1, "rgba(20,8,40,0.65)");
  x.fillStyle = v;
  x.fillRect(0, 0, s, s);
  x.restore();
  fotoCorazon = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ map: canvasTex(cv), transparent: true, opacity: 0, depthWrite: false, toneMapped: false })
  );
  fotoCorazon.visible = false;
  escenaFotos.add(fotoCorazon);
});

/* ---------- estado del viaje ---------- */
let estado = "intro"; // intro | salto | crucero | acercando | esperando | recuerdo | alejando | final
let vel = 2.5;
let velObjetivo = 2.5;
let turbo = false;
const CRUCERO = ES_CEL ? 16 : 18;
const TURBO = 120;
let siguiente = 0;
let tiempoHastaPlaneta = 7;
let planeta = null;
let morphObjetivo = 0;
let pasosFinal = [];
let finalVisto = false;

/* ---------- control: dirigir y acelerar ---------- */
const mira = { x: 0, y: 0, ox: 0, oy: 0 };
const toque = { id: null, x: 0, y: 0, t: 0, movido: false, timer: 0 };
const puedeAcelerar = () => estado === "crucero" || estado === "alejando";

renderer.domElement.addEventListener("pointerdown", (e) => {
  if (!e.isPrimary || estado === "intro") return;
  Object.assign(toque, { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), movido: false });
  clearTimeout(toque.timer);
  toque.timer = setTimeout(() => {
    if (toque.id !== null && puedeAcelerar()) turbo = true;
  }, 260);
});
addEventListener("pointermove", (e) => {
  mira.ox = (e.clientX / innerWidth) * 2 - 1;
  mira.oy = (e.clientY / innerHeight) * 2 - 1;
  if (toque.id === e.pointerId && Math.hypot(e.clientX - toque.x, e.clientY - toque.y) > 10) toque.movido = true;
});
function soltar(e) {
  if (e.pointerId !== toque.id) return;
  clearTimeout(toque.timer);
  const fueToque = !turbo && !toque.movido && performance.now() - toque.t < 400;
  toque.id = null;
  turbo = false;
  if (e.pointerType !== "mouse") mira.ox = mira.oy = 0;
  if (fueToque) tocar(e.clientX, e.clientY);
}
addEventListener("pointerup", soltar);
addEventListener("pointercancel", soltar);
addEventListener("keydown", (e) => {
  if (e.code === "Space" && puedeAcelerar()) turbo = true;
  if (e.key === "Escape") cerrarRecuerdo();
});
addEventListener("keyup", (e) => e.code === "Space" && (turbo = false));

const proy = new THREE.Vector3();
function aPantalla(pos, radioMundo, out) {
  proy.copy(pos).project(camara);
  out.x = (proy.x * 0.5 + 0.5) * innerWidth;
  out.y = (-proy.y * 0.5 + 0.5) * innerHeight;
  const d = Math.max(0.1, camara.position.distanceTo(pos));
  out.r = (radioMundo / (d * Math.tan(THREE.MathUtils.degToRad(camara.fov / 2)))) * (innerHeight / 2);
  out.delante = proy.z < 1;
  return out;
}

function tocar(x, y) {
  // ¿tocó el recuerdo?
  if (planeta && (estado === "esperando" || estado === "acercando")) {
    const p = aPantalla(planeta.pos, 1.1, {});
    if (Math.hypot(x - p.x, y - p.y) < Math.max(p.r * 1.4, 44)) {
      if (estado === "esperando") abrirRecuerdo(planeta);
      return;
    }
  }
  // ¿tocó un corazón con foto? explota y suelta más
  {
    const q = {};
    for (const f of fotosCorazon) {
      if (!f.activo) continue;
      aPantalla(f.s.position, f.s.scale.x * 0.45, q);
      if (q.delante && Math.hypot(x - q.x, y - q.y) < Math.max(q.r, 30)) {
        explotarFoto(f);
        apagarFoto(f);
        return;
      }
    }
  }
  // ¿tocó un corazón? explota más fuerte
  let mejor = null, mejorD = Infinity;
  const p = {};
  for (const c of corazones) {
    if (!c.activo) continue;
    aPantalla(c.s.position, c.s.scale.x * 0.5, p);
    const d = Math.hypot(x - p.x, y - p.y);
    if (p.delante && d < Math.max(p.r * 1.4, 34) && d < mejorD) {
      mejor = c;
      mejorD = d;
    }
  }
  if (mejor) {
    explotar(mejor.s.position, mejor.tam * 1.6, mejor.color, true);
    mejor.activo = false;
    mejor.s.visible = false;
  }
}

/* ---------- interfaz ---------- */
const intro = $("intro");
const titulo = $("titulo");
const constelacion = $("constelacion");
const memoria = $("memoria");
const final = $("final");
const audio = $("audio");
const btnMusica = $("musica");
const flash = $("flash");

document.querySelectorAll(".linea").forEach((el) => setTimeout(() => el.classList.add("mostrar"), +el.dataset.ms));

PLANETAS.forEach((pl) => {
  const b = document.createElement("span");
  b.className = "estrella";
  b.setAttribute("role", "img");
  b.setAttribute("aria-label", `Recuerdo ${pl.i + 1}: ${pl.titulo}`);
  constelacion.appendChild(b);
  pl.boton = b;
});

audio.src = MUSICA;
btnMusica.addEventListener("click", () => (audio.paused ? audio.play().catch(() => {}) : audio.pause()));
audio.addEventListener("play", () => btnMusica.classList.remove("pausada"));
audio.addEventListener("pause", () => btnMusica.classList.add("pausada"));

function salto(alPico) {
  estado = "salto";
  turbo = false;
  setTimeout(() => flash.classList.add("on"), 1100);
  setTimeout(() => {
    flash.classList.remove("on");
    alPico && alPico();
  }, 1550);
}

$("entrar").addEventListener("click", () => {
  if (estado !== "intro") return;
  btnMusica.classList.add("pausada");
  audio
    .play()
    .then(() => (btnMusica.hidden = false))
    .catch(() => (btnMusica.hidden = Boolean(audio.error)));
  intro.classList.add("oculto");
  salto(() => {
    estado = "crucero";
    velObjetivo = CRUCERO;
    titulo.classList.add("visible");
    constelacion.classList.add("visible");
    setTimeout(() => estado !== "final" && titulo.classList.remove("visible"), 7000);
  });
});

function lanzarPlaneta() {
  const pl = PLANETAS[siguiente];
  planeta = pl;
  estado = "acercando";
  turbo = false;
  const lado = siguiente % 2 ? 1 : -1;
  pl.pos.set(lado * Math.min(1.6, mitadAncho(PARADA) * 0.25), 0.3, -170);
  pl.estado = "visible";
  [pl.halo, pl.anillo, pl.foto].forEach((o) => (o.visible = true));
  pl.anillo.material.rotation = (rand() - 0.5) * 0.5;
}

function abrirRecuerdo(pl) {
  estado = "recuerdo";
  pl.etiqueta.classList.remove("esperando");
  $("mem-img").src = pl.foto_src;
  $("mem-num").textContent = `Recuerdo ${pl.i + 1} de ${PLANETAS.length}`;
  $("mem-titulo").textContent = pl.titulo;
  $("mem-texto").textContent = pl.texto;
  memoria.style.setProperty("--glow", `#${new THREE.Color(pl.color).getHexString()}88`);
  memoria.classList.add("abierta");
  memoria.setAttribute("aria-hidden", "false");
  setTimeout(() => $("mem-volver").focus({ preventScroll: true }), 400);
}

function cerrarRecuerdo() {
  if (estado !== "recuerdo" || !planeta) return;
  memoria.classList.remove("abierta");
  memoria.setAttribute("aria-hidden", "true");
  planeta.visto = true;
  planeta.boton.classList.add("vista");
  estado = "alejando";
  velObjetivo = 46;
  siguiente++;
  tiempoHastaPlaneta = siguiente < PLANETAS.length ? 9 : 6;
}

$("mem-volver").addEventListener("click", cerrarRecuerdo);
memoria.addEventListener("click", (e) => e.target === memoria && cerrarRecuerdo());

function colocarCorazonFinal() {
  const d = 14;
  const tam = Math.min(mitadAncho(d) * 0.72, mitadAlto(d) * 0.4);
  finalU.uCentro.value.set(0, mitadAlto(d) * 0.04, -d);
  finalU.uTamCorazon.value = tam;
  zonaCorazones = { d, w: tam * 1.15, h: tam * 1.1, y: finalU.uCentro.value.y };
  if (fotoCorazon) fotoCorazon.position.copy(finalU.uCentro.value);
}

function iniciarFinal() {
  if (estado === "final" || estado === "salto") return;
  finalVisto = true;
  constelacion.classList.remove("visible");
  titulo.classList.remove("visible");
  salto(() => {
    estado = "final";
    velObjetivo = 1.2;
    frasesVisibles = 0;
    colocarCorazonFinal();
    capaFinal.visible = true;
    if (fotoCorazon) fotoCorazon.visible = true;
    morphObjetivo = 1;
    $("final-top").textContent = FINAL.arriba;
    $("final-bottom").textContent = FINAL.abajo;
    $("final-firma").textContent = FINAL.firma;
    final.classList.add("activo");
    pasosFinal.forEach(clearTimeout);
    pasosFinal = [
      [4600, "final-top"],
      [7000, "final-bottom"],
      [9000, "final-firma"],
      [11500, "otra-vez"],
    ].map(([ms, id]) => setTimeout(() => estado === "final" && $(id).classList.add("mostrar"), ms));
  });
}

$("otra-vez").textContent = "Viajar otra vez";
$("otra-vez").addEventListener("click", () => {
  if (estado !== "final") return;
  pasosFinal.forEach(clearTimeout);
  final.querySelectorAll(".mostrar").forEach((el) => el.classList.remove("mostrar"));
  final.classList.remove("activo");
  morphObjetivo = 0;
  PLANETAS.forEach((pl) => {
    pl.visto = false;
    pl.boton.classList.remove("vista");
  });
  siguiente = 0;
  tiempoHastaPlaneta = 6;
  salto(() => {
    zonaCorazones = null;
    frasesVisibles = 1;
    capaFinal.visible = false;
    if (fotoCorazon) {
      fotoCorazon.visible = false;
      fotoCorazon.material.opacity = 0;
    }
    estado = "crucero";
    velObjetivo = CRUCERO;
    constelacion.classList.add("visible");
  });
});

addEventListener("resize", () => {
  ajustarLente();
  renderer.setSize(innerWidth, innerHeight);
  composer.setSize(innerWidth, innerHeight);
  U_RES.value.set(innerWidth * PR, innerHeight * PR);
  if (estado === "final") colocarCorazonFinal();
});

/* ---------- bucle principal ---------- */
const reloj = new THREE.Clock();
const qMira = new THREE.Quaternion();
const qPlaneta = new THREE.Quaternion();
const mLook = new THREE.Matrix4();
const eul = new THREE.Euler();
const ORIGEN = new THREE.Vector3();
const ARRIBA = new THREE.Vector3(0, 1, 0);
let relojCorazon = 0;
let relojFotos = 3;
let morph = 0;

let fpsMedido = 60;
function animar() {
  const dtReal = reloj.getDelta();
  fpsMedido += (1 / Math.max(dtReal, 0.001) - fpsMedido) * 0.05;
  const dt = Math.min(dtReal, 0.1);
  const t = (uniformes.uTiempo.value += dt);

  // velocidad de la nave
  let objetivo = velObjetivo;
  if (estado === "salto") objetivo = 260;
  else if (turbo && puedeAcelerar()) objetivo = TURBO;
  else if (estado === "acercando" && planeta) {
    const falta = -planeta.pos.z - PARADA;
    objetivo = Math.min(CRUCERO, 0.8 + falta * 0.42);
    if (falta < 0.05) {
      estado = "esperando";
      planeta.etiqueta.classList.add("esperando");
    }
  } else if (estado === "esperando" || estado === "recuerdo") objetivo = 0.8;
  const reaccion = objetivo > vel ? (estado === "salto" ? 1.6 : 2.2) : 1.4;
  vel += (objetivo - vel) * (1 - Math.exp(-reaccion * dt));
  const avance = vel * dt;
  uniformes.uVel.value = vel;
  uniformes.uViaje.value = (uniformes.uViaje.value + avance) % PROF;

  // cámara: mira hacia el dedo/mouse y se mece un poquito como una nave
  mira.x += (mira.ox - mira.x) * (1 - Math.exp(-2.5 * dt));
  mira.y += (mira.oy - mira.y) * (1 - Math.exp(-2.5 * dt));
  const temblor = estado === "salto" || turbo ? 0.004 * Math.min(1, vel / 100) : 0;
  eul.set(
    -mira.y * 0.1 + Math.sin(t * 0.5) * 0.012 + (rand() - 0.5) * temblor,
    -mira.x * 0.16 + Math.sin(t * 0.33) * 0.015 + (rand() - 0.5) * temblor,
    mira.x * 0.06 + Math.sin(t * 0.4) * 0.02,
    "YXZ"
  );
  qMira.setFromEuler(eul);
  let peso = 0;
  if (planeta && planeta.estado === "visible" && estado !== "alejando") {
    mLook.lookAt(ORIGEN, planeta.pos, ARRIBA);
    qPlaneta.setFromRotationMatrix(mLook);
    peso = smoothstep(-80, -20, planeta.pos.z) * 0.85;
  }
  camara.quaternion.slerpQuaternions(qMira, qPlaneta, peso);
  camara.fov = fovBase() + Math.min(22, vel * 0.075); // sensación de velocidad
  camara.updateProjectionMatrix();

  // lo que pasa a nuestro lado
  for (const p of pasajeros) {
    p.obj.position.z += avance * (p.frase ? 0.45 : 1);
    if (p.frase) p.obj.position.y += Math.sin(t * 0.8 + p.fase) * 0.003;
    if (p.obj.position.z > 2) p.reciclar(true);
    p.obj.material.opacity = p.alfa(p.obj.position.z);
  }

  // corazones
  if (estado !== "intro" && estado !== "salto" && estado !== "recuerdo") {
    relojCorazon -= dt;
    if (relojCorazon <= 0) {
      crearCorazon();
      relojCorazon = estado === "final" ? 0.32 : 0.2 + rand() * 0.15;
    }
  }
  actualizarCorazones(dt, avance);

  // corazones con nuestra foto
  if (estado === "crucero" || estado === "acercando" || estado === "esperando" || estado === "alejando" || estado === "final") {
    relojFotos -= dt;
    if (relojFotos <= 0) {
      crearFotoCorazon();
      relojFotos = estado === "final" ? 4.5 + rand() * 2 : 6.5 + rand() * 3.5;
    }
  }
  actualizarFotos(dt, avance, t);

  // el próximo recuerdo se acerca
  if (estado === "crucero") {
    tiempoHastaPlaneta -= dt * Math.min(3, Math.max(1, vel / CRUCERO));
    if (tiempoHastaPlaneta <= 0) {
      if (siguiente < PLANETAS.length) lanzarPlaneta();
      else if (!finalVisto) iniciarFinal();
      else tiempoHastaPlaneta = 9999;
    }
  }
  for (const pl of PLANETAS) {
    if (pl.estado !== "visible") {
      pl.etiqueta.classList.remove("visible");
      continue;
    }
    if (estado !== "esperando" && estado !== "recuerdo") pl.pos.z += avance;
    const late = 1 + 0.035 * Math.sin(t * 2.2);
    const aparece = smoothstep(-170, -120, pl.pos.z) * (1 - smoothstep(-1.5, 1, pl.pos.z));
    pl.foto.position.copy(pl.pos);
    pl.foto.scale.set(2.2 * late, 2.2 * late, 1);
    pl.foto.material.opacity = aparece;
    pl.halo.position.copy(pl.pos);
    pl.halo.scale.set(6.5, 6.5, 1);
    pl.halo.material.opacity = 0.55 * aparece * (0.85 + 0.15 * Math.sin(t * 2));
    pl.anillo.position.copy(pl.pos);
    pl.anillo.scale.set(5.2, 5.2, 1);
    pl.anillo.material.opacity = 0.7 * aparece;
    pl.anillo.material.rotation += dt * 0.05;
    if (pl.pos.z > 1.5) {
      pl.estado = "pasado";
      [pl.halo, pl.anillo, pl.foto].forEach((o) => (o.visible = false));
      if (planeta === pl) planeta = null;
      if (estado === "alejando") {
        estado = "crucero";
        velObjetivo = CRUCERO;
      }
      continue;
    }
    const p = aPantalla(pl.pos, 1.1, pl.pantalla);
    const mostrar = p.delante && aparece > 0.4 && estado !== "recuerdo" && estado !== "alejando";
    pl.etiqueta.classList.toggle("visible", mostrar);
    if (mostrar) pl.etiqueta.style.transform = `translate(${p.x}px, ${p.y + p.r * 1.25 + 10}px) translateX(-50%)`;
  }

  // corazón final
  morph += (morphObjetivo - morph) * (1 - Math.exp(-(morphObjetivo > morph ? 0.7 : 1.6) * dt));
  if (Math.abs(morphObjetivo - morph) < 0.0005) morph = morphObjetivo;
  finalU.uMorph.value = morph;
  finalU.uLatido.value = morph * (0.035 * Math.pow(Math.sin(t * 2.3), 10) + 0.02 * Math.pow(Math.sin(t * 2.3 + 0.45), 10));
  if (fotoCorazon && fotoCorazon.visible) {
    const obj = morph > 0.85 ? 0.95 : 0;
    fotoCorazon.material.opacity += (obj - fotoCorazon.material.opacity) * (1 - Math.exp(-dt * 1.8));
    const tamF = (finalU.uTamCorazon.value / 0.48) * (1 + finalU.uLatido.value);
    fotoCorazon.scale.set(tamF, tamF, 1);
  }

  renderer.clear();
  composer.render();
  renderer.clearDepth();
  renderer.render(escenaFotos, camara);
  requestAnimationFrame(animar);
}

fotosListas.finally(() => $("cargando").classList.add("listo"));
setTimeout(() => $("cargando").classList.add("listo"), 4000);
requestAnimationFrame(animar);

// Para pruebas desde la consola
window.__universo = {
  get estado() {
    return estado;
  },
  entrar: () => $("entrar").click(),
  abrir: () => planeta && abrirRecuerdo(planeta),
  cerrar: cerrarRecuerdo,
  iniciarFinal,
  turbo: (v) => (turbo = v),
  escena,
  escenaFotos,
  bloom,
  get fotoCorazon() {
    return fotoCorazon;
  },
  get morph() {
    return morph;
  },
  get fps() {
    return fpsMedido;
  },
  crearFotoCorazon,
  fotosCorazon,
};
