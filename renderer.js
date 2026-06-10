// 3D Isometric Rubik's Cube Renderer
// Draws a pseudo-3D cube showing U, F, R faces simultaneously

class CubeRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.w = canvas.width;
    this.h = canvas.height;

    // Cube visual center
    this.cx = this.w / 2;
    this.cy = this.h / 2;

    // Current cube state
    this.cube = new RubiksCube();

    // Animation queue: [{move, progress, duration, fromFaces}]
    this.animQueue = [];
    this.isAnimating = false;
    this.animSpeed = 1.0; // multiplier

    // Inspection rotation animation
    this.inspectAngle = 0; // slight extra tilt during inspection
    this.inspectTargetAngle = 0;

    // Isometric parameters
    this.cellSize = 34;
    this.updateProjection();

    this.animationFrame = null;
    this.render();
  }

  updateProjection() {
    const s = this.cellSize;
    // Isometric angles
    const ax = Math.PI / 6;  // 30 deg elevation
    const ay = Math.PI / 4;  // 45 deg azimuth

    // Unit vectors for x (right), y (up), z (toward viewer) in 2D
    this.ux = { x: Math.cos(ay) * s, y: Math.sin(ax) * Math.sin(ay) * s };
    this.uy = { x: 0, y: -Math.cos(ax) * s };
    this.uz = { x: -Math.cos(ay) * s, y: Math.sin(ax) * Math.sin(ay) * s };
  }

  // Convert 3D cube coords to 2D screen
  project(x, y, z) {
    return {
      x: this.cx + x * this.ux.x + y * this.uy.x + z * this.uz.x,
      y: this.cy + x * this.ux.y + y * this.uy.y + z * this.uz.y,
    };
  }

  render(ts) {
    this.animationFrame = requestAnimationFrame((t) => this.render(t));

    // Smooth inspect tilt
    this.inspectAngle += (this.inspectTargetAngle - this.inspectAngle) * 0.12;

    // Process animation queue
    if (this.animQueue.length > 0 && !this.isAnimating) {
      this.startNextAnim();
    }
    if (this.isAnimating) {
      const anim = this.currentAnim;
      anim.progress += (16.67 / anim.duration) * this.animSpeed;
      if (anim.progress >= 1) {
        anim.progress = 1;
        this.isAnimating = false;
        // Apply the move to actual cube state
        if (anim.move) {
          // already applied before animation started; nothing to do
        }
        if (this.onAnimDone) this.onAnimDone();
      }
    }

    this.draw();
  }

  startNextAnim() {
    this.currentAnim = this.animQueue.shift();
    this.currentAnim.progress = 0;
    this.isAnimating = true;
  }

  queueMove(move, cube_before, cube_after, duration) {
    this.animQueue.push({
      move,
      fromFaces: cube_before.faces.map(f => [...f]),
      toFaces: cube_after.faces.map(f => [...f]),
      duration: duration || 150,
      progress: 0,
    });
  }

  clearQueue() {
    this.animQueue = [];
    this.isAnimating = false;
  }

  draw() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.w, this.h);

    // Which faces to use
    let faces;
    if (this.isAnimating && this.currentAnim) {
      const p = this.easeInOut(this.currentAnim.progress);
      // For simplicity, interpolate by showing from face until >0.5 then to face
      faces = p < 0.5 ? this.currentAnim.fromFaces : this.currentAnim.toFaces;
    } else {
      faces = this.cube.faces;
    }

    // Inspection tilt: tiny extra rotation shown by shifting projection
    const tiltOffset = this.inspectAngle * 12;

    this.drawCube(faces, tiltOffset);
  }

  easeInOut(t) {
    return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
  }

  drawCube(faces, tiltOffset) {
    const ctx = this.ctx;
    const s = this.cellSize;
    const gap = 2;

    // Draw 3 visible faces: U (top), F (front), R (right)
    // Cube goes from 0 to 3 in each axis
    // U face: y=3 plane, shows x-z grid
    // F face: z=0 plane, shows x-y grid
    // R face: x=3 plane, shows z-y grid

    const drawSticker = (pts, color, shine) => {
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
      if (shine) {
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fill();
      }
      ctx.strokeStyle = '#111';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    };

    const proj = (x, y, z) => {
      const p = this.project(x, y, z);
      return { x: p.x + tiltOffset * 0.3, y: p.y - tiltOffset * 0.1 };
    };

    // --- U face (top) ---
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        const idx = row * 3 + col;
        const color = COLORS[faces[FACE_U][idx]];
        const x0 = col + gap * 0.05;
        const x1 = col + 1 - gap * 0.05;
        const z0 = row + gap * 0.05;
        const z1 = row + 1 - gap * 0.05;
        const y = 3;
        const pts = [
          proj(x0, y, z0), proj(x1, y, z0),
          proj(x1, y, z1), proj(x0, y, z1),
        ];
        drawSticker(pts, color, true);
      }
    }

    // --- F face (front, z=3) ---
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        const idx = row * 3 + col;
        const color = COLORS[faces[FACE_F][idx]];
        const x0 = col + gap * 0.05;
        const x1 = col + 1 - gap * 0.05;
        const y0 = (2 - row) + gap * 0.05;
        const y1 = (2 - row) + 1 - gap * 0.05;
        const z = 3;
        const pts = [
          proj(x0, y0, z), proj(x1, y0, z),
          proj(x1, y1, z), proj(x0, y1, z),
        ];
        drawSticker(pts, color, false);
      }
    }

    // --- R face (right, x=3) ---
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        const idx = row * 3 + col;
        const color = COLORS[faces[FACE_R][idx]];
        const z0 = (2 - col) + gap * 0.05;
        const z1 = (2 - col) + 1 - gap * 0.05;
        const y0 = (2 - row) + gap * 0.05;
        const y1 = (2 - row) + 1 - gap * 0.05;
        const x = 3;
        const pts = [
          proj(x, y0, z0), proj(x, y0, z1),
          proj(x, y1, z1), proj(x, y1, z0),
        ];
        drawSticker(pts, color, false);
      }
    }

    // Draw cube border/frame
    this.drawFrame(proj, tiltOffset);
  }

  drawFrame(proj, tiltOffset) {
    const ctx = this.ctx;
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 2;

    const edges = [
      // Bottom edges
      [proj(0,0,0), proj(3,0,0)],
      [proj(0,0,0), proj(0,0,3)],
      [proj(3,0,0), proj(3,0,3)],
      [proj(0,0,3), proj(3,0,3)],
      // Vertical edges
      [proj(0,0,0), proj(0,3,0)],
      [proj(3,0,0), proj(3,3,0)],
      [proj(3,0,3), proj(3,3,3)],
      [proj(0,0,3), proj(0,3,3)],
      // Top edges
      [proj(0,3,0), proj(3,3,0)],
      [proj(0,3,0), proj(0,3,3)],
      [proj(3,3,0), proj(3,3,3)],
      [proj(0,3,3), proj(3,3,3)],
    ];

    for (const [a, b] of edges) {
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  }

  setCube(cube) {
    this.cube = cube;
  }

  setAnimSpeed(speed) {
    this.animSpeed = speed;
  }

  setInspectTilt(angle) {
    this.inspectTargetAngle = angle;
  }
}
