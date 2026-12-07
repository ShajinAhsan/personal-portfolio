import {
  BackSide,
  BoxGeometry,
  CanvasTexture,
  Color,
  Mesh,
  MeshBasicMaterial,
  PMREMGenerator,
  PlaneGeometry,
  RepeatWrapping,
  SRGBColorSpace,
  Scene,
  type WebGLRenderTarget,
  type WebGLRenderer,
} from "three";

export interface CarbonTextures {
  map: CanvasTexture;
  roughnessMap: CanvasTexture;
  dispose: () => void;
}

/**
 * Generates a tileable 2x2 twill 3K carbon-fiber weave + matching roughness map
 * entirely in memory (64x64px, < 1ms, zero network requests).
 */
export function createCarbonTextures(anisotropy = 4): CarbonTextures {
  const size = 64;
  const cell = 16;

  // Color / albedo weave
  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext("2d");

  // Roughness modulation (anisotropic sheen difference between warp & weft tows)
  const roughCanvas = document.createElement("canvas");
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rctx = roughCanvas.getContext("2d");

  if (ctx && rctx) {
    ctx.fillStyle = "#181816";
    ctx.fillRect(0, 0, size, size);
    rctx.fillStyle = "#7a7a7a";
    rctx.fillRect(0, 0, size, size);

    for (let y = 0; y < size; y += cell) {
      for (let x = 0; x < size; x += cell) {
        const ix = x / cell;
        const iy = y / cell;
        const warp = (ix + iy) % 2 === 0;

        // Subtle curved tow gradient so each fiber bundle catches directional light
        const grad = warp
          ? ctx.createLinearGradient(x, y, x + cell, y)
          : ctx.createLinearGradient(x, y, x, y + cell);

        if (warp) {
          grad.addColorStop(0, "#1d1d1a");
          grad.addColorStop(0.45, "#3b3b36");
          grad.addColorStop(0.55, "#42423c");
          grad.addColorStop(1, "#1a1a17");
        } else {
          grad.addColorStop(0, "#141412");
          grad.addColorStop(0.5, "#2b2b27");
          grad.addColorStop(1, "#141412");
        }
        ctx.fillStyle = grad;
        ctx.fillRect(x + 0.5, y + 0.5, cell - 1, cell - 1);

        // Micro fiber hairlines
        ctx.fillStyle = "rgba(255,255,255,0.035)";
        if (warp) {
          ctx.fillRect(x + 2, y + 3, cell - 4, 1);
          ctx.fillRect(x + 2, y + 8, cell - 4, 1);
          ctx.fillRect(x + 2, y + 12, cell - 4, 1);
        } else {
          ctx.fillRect(x + 3, y + 2, 1, cell - 4);
          ctx.fillRect(x + 8, y + 2, 1, cell - 4);
          ctx.fillRect(x + 12, y + 2, 1, cell - 4);
        }

        // Roughness contrast between warp (glossy) and weft (satin)
        rctx.fillStyle = warp ? "#4c4c4c" : "#969696";
        rctx.fillRect(x + 1, y + 1, cell - 2, cell - 2);
      }
    }
  }

  const map = new CanvasTexture(colorCanvas);
  map.wrapS = RepeatWrapping;
  map.wrapT = RepeatWrapping;
  map.repeat.set(3.2, 3.2);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = anisotropy;

  const roughnessMap = new CanvasTexture(roughCanvas);
  roughnessMap.wrapS = RepeatWrapping;
  roughnessMap.wrapT = RepeatWrapping;
  roughnessMap.repeat.set(3.2, 3.2);
  roughnessMap.anisotropy = anisotropy;

  return {
    map,
    roughnessMap,
    dispose() {
      map.dispose();
      roughnessMap.dispose();
    },
  };
}

/**
 * Generates a 128x128 emerald flight-controller PCB silkscreen texture with copper traces,
 * gold mounting pads, and solder vias.
 */
export function createPcbTexture(anisotropy = 4): CanvasTexture {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    // Matte solder-mask green base
    ctx.fillStyle = "#064e3b";
    ctx.fillRect(0, 0, size, size);

    // Copper traces under solder mask
    ctx.strokeStyle = "#0d7a5c";
    ctx.lineWidth = 2;
    for (let i = 14; i < size - 14; i += 10) {
      ctx.beginPath();
      ctx.moveTo(10, i);
      ctx.lineTo(42, i);
      ctx.lineTo(54, i + (i % 20 === 0 ? 6 : -6));
      ctx.lineTo(size - 10, i + (i % 20 === 0 ? 6 : -6));
      ctx.stroke();
    }

    // Silkscreen border & component outline
    ctx.strokeStyle = "rgba(245, 244, 239, 0.55)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(6, 6, size - 12, size - 12);
    ctx.strokeRect(38, 22, 52, 42);
    ctx.strokeRect(48, 76, 32, 32);

    // Gold ESC solder pads along left/right edges
    ctx.fillStyle = "#d9b45a";
    for (let i = 0; i < 6; i++) {
      const y = 18 + i * 18;
      ctx.fillRect(10, y, 10, 6);
      ctx.fillRect(size - 20, y, 10, 6);
    }

    // Gold via rings
    for (const [vx, vy] of [
      [30, 30],
      [98, 30],
      [30, 98],
      [98, 98],
      [64, 14],
      [64, 114],
    ]) {
      ctx.beginPath();
      ctx.arc(vx, vy, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = "#d9b45a";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(vx, vy, 1.4, 0, Math.PI * 2);
      ctx.fillStyle = "#0a0a09";
      ctx.fill();
    }
  }

  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

/**
 * Bakes a lightweight procedural studio softbox environment map via PMREMGenerator.
 * Gives carbon fiber, anodized aluminum, copper windings, brass standoffs, and glass lenses
 * crisp realistic studio reflections with zero external HDR downloads.
 */
export function createStudioEnvMap(renderer: WebGLRenderer): WebGLRenderTarget {
  // Note: fromScene() never touches the equirect path, so we deliberately skip
  // compileEquirectangularShader() (it compiled a shader that was never used).
  const pmrem = new PMREMGenerator(renderer);

  const envScene = new Scene();
  envScene.background = new Color(0x141513);

  const roomGeom = new BoxGeometry(16, 10, 16);
  const roomMat = new MeshBasicMaterial({
    color: 0x1d1e1c,
    side: BackSide,
  });
  envScene.add(new Mesh(roomGeom, roomMat));

  const panelGeom = new PlaneGeometry(1, 1);

  // Overhead warm-white main studio softbox
  const topPanelMat = new MeshBasicMaterial({ color: 0xffffff });
  const topPanel = new Mesh(panelGeom, topPanelMat);
  topPanel.position.set(0, 4.6, 0.8);
  topPanel.rotation.x = Math.PI / 2;
  topPanel.scale.set(9.5, 5.5, 1);
  envScene.add(topPanel);

  // Cool architectural key strip on the right-front
  const rightPanelMat = new MeshBasicMaterial({ color: 0xe6f6f0 });
  const rightPanel = new Mesh(panelGeom, rightPanelMat);
  rightPanel.position.set(6.8, 1.8, 4.2);
  rightPanel.lookAt(0, 0, 0);
  rightPanel.scale.set(5.5, 4.0, 1);
  envScene.add(rightPanel);

  // Emerald-tinted subtle studio rim strip on the back-left
  const rimPanelMat = new MeshBasicMaterial({ color: 0x62d9b8 });
  const rimPanel = new Mesh(panelGeom, rimPanelMat);
  rimPanel.position.set(-6.5, 2.2, -4.8);
  rimPanel.lookAt(0, 0, 0);
  rimPanel.scale.set(6.5, 3.0, 1);
  envScene.add(rimPanel);

  // Warm floor bounce panel
  const bounceMat = new MeshBasicMaterial({ color: 0x3b3831 });
  const bounce = new Mesh(panelGeom, bounceMat);
  bounce.position.set(0, -4.6, 0);
  bounce.rotation.x = -Math.PI / 2;
  bounce.scale.set(12, 12, 1);
  envScene.add(bounce);

  const rt = pmrem.fromScene(envScene, 0.035);

  // Immediately release all temporary bake resources
  roomGeom.dispose();
  roomMat.dispose();
  panelGeom.dispose();
  topPanelMat.dispose();
  rightPanelMat.dispose();
  rimPanelMat.dispose();
  bounceMat.dispose();
  pmrem.dispose();

  return rt;
}
