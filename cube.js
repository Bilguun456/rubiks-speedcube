// Rubik's Cube state and logic
// Faces: U=top, D=bottom, F=front, B=back, L=left, R=right
// Each face is a 3x3 array of color indices
// Colors: 0=white(U), 1=yellow(D), 2=green(F), 3=blue(B), 4=orange(L), 5=red(R)

const COLORS = {
  0: '#ffffff', // white - U
  1: '#ffd700', // yellow - D
  2: '#00a050', // green - F
  3: '#0050c8', // blue - B
  4: '#ff8000', // orange - L
  5: '#cc0000', // red - R
};

const FACE_U = 0, FACE_D = 1, FACE_F = 2, FACE_B = 3, FACE_L = 4, FACE_R = 5;

class RubiksCube {
  constructor() {
    this.reset();
    this.moveHistory = [];
  }

  reset() {
    // Each face: 9 stickers, index 0-8 row-major (top-left to bottom-right)
    this.faces = [
      Array(9).fill(0), // U - white
      Array(9).fill(1), // D - yellow
      Array(9).fill(2), // F - green
      Array(9).fill(3), // B - blue
      Array(9).fill(4), // L - orange
      Array(9).fill(5), // R - red
    ];
    this.moveHistory = [];
  }

  clone() {
    const c = new RubiksCube();
    c.faces = this.faces.map(f => [...f]);
    c.moveHistory = [...this.moveHistory];
    return c;
  }

  isSolved() {
    for (let f = 0; f < 6; f++) {
      const v = this.faces[f][0];
      for (let i = 1; i < 9; i++) {
        if (this.faces[f][i] !== v) return false;
      }
    }
    return true;
  }

  // Rotate a face array 90 degrees clockwise
  rotateFaceCW(f) {
    const s = this.faces[f];
    this.faces[f] = [s[6],s[3],s[0], s[7],s[4],s[1], s[8],s[5],s[2]];
  }

  rotateFaceCCW(f) {
    const s = this.faces[f];
    this.faces[f] = [s[2],s[5],s[8], s[1],s[4],s[7], s[0],s[3],s[6]];
  }

  rotateFace180(f) {
    const s = this.faces[f];
    this.faces[f] = [s[8],s[7],s[6], s[5],s[4],s[3], s[2],s[1],s[0]];
  }

  // Move a row/col of stickers using index arrays
  cycleStickers(cyc) {
    // cyc: array of [face, index] in cycle order
    const tmp = this.faces[cyc[0][0]][cyc[0][1]];
    for (let i = 0; i < cyc.length - 1; i++) {
      this.faces[cyc[i][0]][cyc[i][1]] = this.faces[cyc[i+1][0]][cyc[i+1][1]];
    }
    this.faces[cyc[cyc.length-1][0]][cyc[cyc.length-1][1]] = tmp;
  }

  // Apply 3 parallel cycles (a row of 3 stickers cycling across 4 faces)
  cycleEdge(a, b, c, d) {
    // a,b,c,d each = array of 3 [face,idx] — cycles a->b->c->d->a
    for (let i = 0; i < 3; i++) {
      const t = this.faces[a[i][0]][a[i][1]];
      this.faces[a[i][0]][a[i][1]] = this.faces[b[i][0]][b[i][1]];
      this.faces[b[i][0]][b[i][1]] = this.faces[c[i][0]][c[i][1]];
      this.faces[c[i][0]][c[i][1]] = this.faces[d[i][0]][d[i][1]];
      this.faces[d[i][0]][d[i][1]] = t;
    }
  }

  cycleEdgeCCW(a, b, c, d) { this.cycleEdge(d, c, b, a); }

  // ---- Individual moves ----
  // R
  R() {
    this.rotateFaceCW(FACE_R);
    const u = [[FACE_U,2],[FACE_U,5],[FACE_U,8]];
    const f = [[FACE_F,2],[FACE_F,5],[FACE_F,8]];
    const d = [[FACE_D,2],[FACE_D,5],[FACE_D,8]];
    const b = [[FACE_B,6],[FACE_B,3],[FACE_B,0]];
    this.cycleEdge(u, f, d, b);
  }
  Rp() {
    this.rotateFaceCCW(FACE_R);
    const u = [[FACE_U,2],[FACE_U,5],[FACE_U,8]];
    const f = [[FACE_F,2],[FACE_F,5],[FACE_F,8]];
    const d = [[FACE_D,2],[FACE_D,5],[FACE_D,8]];
    const b = [[FACE_B,6],[FACE_B,3],[FACE_B,0]];
    this.cycleEdgeCCW(u, f, d, b);
  }
  R2() { this.R(); this.R(); }

  // L
  L() {
    this.rotateFaceCW(FACE_L);
    const u = [[FACE_U,0],[FACE_U,3],[FACE_U,6]];
    const b = [[FACE_B,8],[FACE_B,5],[FACE_B,2]];
    const d = [[FACE_D,0],[FACE_D,3],[FACE_D,6]];
    const f = [[FACE_F,0],[FACE_F,3],[FACE_F,6]];
    this.cycleEdge(u, b, d, f);
  }
  Lp() {
    this.rotateFaceCCW(FACE_L);
    const u = [[FACE_U,0],[FACE_U,3],[FACE_U,6]];
    const b = [[FACE_B,8],[FACE_B,5],[FACE_B,2]];
    const d = [[FACE_D,0],[FACE_D,3],[FACE_D,6]];
    const f = [[FACE_F,0],[FACE_F,3],[FACE_F,6]];
    this.cycleEdgeCCW(u, b, d, f);
  }
  L2() { this.L(); this.L(); }

  // U
  U() {
    this.rotateFaceCW(FACE_U);
    const f = [[FACE_F,0],[FACE_F,1],[FACE_F,2]];
    const l = [[FACE_L,0],[FACE_L,1],[FACE_L,2]];
    const b = [[FACE_B,0],[FACE_B,1],[FACE_B,2]];
    const r = [[FACE_R,0],[FACE_R,1],[FACE_R,2]];
    this.cycleEdge(f, r, b, l);
  }
  Up() {
    this.rotateFaceCCW(FACE_U);
    const f = [[FACE_F,0],[FACE_F,1],[FACE_F,2]];
    const l = [[FACE_L,0],[FACE_L,1],[FACE_L,2]];
    const b = [[FACE_B,0],[FACE_B,1],[FACE_B,2]];
    const r = [[FACE_R,0],[FACE_R,1],[FACE_R,2]];
    this.cycleEdgeCCW(f, r, b, l);
  }
  U2() { this.U(); this.U(); }

  // D
  D() {
    this.rotateFaceCW(FACE_D);
    const f = [[FACE_F,6],[FACE_F,7],[FACE_F,8]];
    const r = [[FACE_R,6],[FACE_R,7],[FACE_R,8]];
    const b = [[FACE_B,6],[FACE_B,7],[FACE_B,8]];
    const l = [[FACE_L,6],[FACE_L,7],[FACE_L,8]];
    this.cycleEdge(f, l, b, r);
  }
  Dp() {
    this.rotateFaceCCW(FACE_D);
    const f = [[FACE_F,6],[FACE_F,7],[FACE_F,8]];
    const r = [[FACE_R,6],[FACE_R,7],[FACE_R,8]];
    const b = [[FACE_B,6],[FACE_B,7],[FACE_B,8]];
    const l = [[FACE_L,6],[FACE_L,7],[FACE_L,8]];
    this.cycleEdgeCCW(f, l, b, r);
  }
  D2() { this.D(); this.D(); }

  // F
  F() {
    this.rotateFaceCW(FACE_F);
    const u = [[FACE_U,6],[FACE_U,7],[FACE_U,8]];
    const r = [[FACE_R,0],[FACE_R,3],[FACE_R,6]];
    const d = [[FACE_D,2],[FACE_D,1],[FACE_D,0]];
    const l = [[FACE_L,8],[FACE_L,5],[FACE_L,2]];
    this.cycleEdge(u, l, d, r);
  }
  Fp() {
    this.rotateFaceCCW(FACE_F);
    const u = [[FACE_U,6],[FACE_U,7],[FACE_U,8]];
    const r = [[FACE_R,0],[FACE_R,3],[FACE_R,6]];
    const d = [[FACE_D,2],[FACE_D,1],[FACE_D,0]];
    const l = [[FACE_L,8],[FACE_L,5],[FACE_L,2]];
    this.cycleEdgeCCW(u, l, d, r);
  }
  F2() { this.F(); this.F(); }

  // B
  B() {
    this.rotateFaceCW(FACE_B);
    const u = [[FACE_U,2],[FACE_U,1],[FACE_U,0]];
    const l = [[FACE_L,0],[FACE_L,3],[FACE_L,6]];
    const d = [[FACE_D,6],[FACE_D,7],[FACE_D,8]];
    const r = [[FACE_R,8],[FACE_R,5],[FACE_R,2]];
    this.cycleEdge(u, r, d, l);
  }
  Bp() {
    this.rotateFaceCCW(FACE_B);
    const u = [[FACE_U,2],[FACE_U,1],[FACE_U,0]];
    const l = [[FACE_L,0],[FACE_L,3],[FACE_L,6]];
    const d = [[FACE_D,6],[FACE_D,7],[FACE_D,8]];
    const r = [[FACE_R,8],[FACE_R,5],[FACE_R,2]];
    this.cycleEdgeCCW(u, r, d, l);
  }
  B2() { this.B(); this.B(); }

  // Wide moves (Rw = R + M', Lw = L + M, etc.)
  Rw() { this.R(); this.Mp(); }
  Rwp() { this.Rp(); this.M(); }
  Rw2() { this.Rw(); this.Rw(); }
  Lw() { this.L(); this.M(); }
  Lwp() { this.Lp(); this.Mp(); }
  Lw2() { this.Lw(); this.Lw(); }
  Uw() { this.U(); this.Ep(); }
  Uwp() { this.Up(); this.E(); }
  Uw2() { this.Uw(); this.Uw(); }
  Dw() { this.D(); this.E(); }
  Dwp() { this.Dp(); this.Ep(); }
  Dw2() { this.Dw(); this.Dw(); }
  Fw() { this.F(); this.S(); }
  Fwp() { this.Fp(); this.Sp(); }
  Fw2() { this.Fw(); this.Fw(); }
  Bw() { this.B(); this.Sp(); }
  Bwp() { this.Bp(); this.S(); }
  Bw2() { this.Bw(); this.Bw(); }

  // Slice moves
  M() {
    // Middle layer same direction as L
    const u = [[FACE_U,1],[FACE_U,4],[FACE_U,7]];
    const b = [[FACE_B,7],[FACE_B,4],[FACE_B,1]];
    const d = [[FACE_D,1],[FACE_D,4],[FACE_D,7]];
    const f = [[FACE_F,1],[FACE_F,4],[FACE_F,7]];
    this.cycleEdge(u, b, d, f);
  }
  Mp() {
    const u = [[FACE_U,1],[FACE_U,4],[FACE_U,7]];
    const b = [[FACE_B,7],[FACE_B,4],[FACE_B,1]];
    const d = [[FACE_D,1],[FACE_D,4],[FACE_D,7]];
    const f = [[FACE_F,1],[FACE_F,4],[FACE_F,7]];
    this.cycleEdgeCCW(u, b, d, f);
  }
  M2() { this.M(); this.M(); }

  E() {
    // Equatorial layer same direction as D
    const f = [[FACE_F,3],[FACE_F,4],[FACE_F,5]];
    const r = [[FACE_R,3],[FACE_R,4],[FACE_R,5]];
    const b = [[FACE_B,3],[FACE_B,4],[FACE_B,5]];
    const l = [[FACE_L,3],[FACE_L,4],[FACE_L,5]];
    this.cycleEdge(f, l, b, r);
  }
  Ep() {
    const f = [[FACE_F,3],[FACE_F,4],[FACE_F,5]];
    const r = [[FACE_R,3],[FACE_R,4],[FACE_R,5]];
    const b = [[FACE_B,3],[FACE_B,4],[FACE_B,5]];
    const l = [[FACE_L,3],[FACE_L,4],[FACE_L,5]];
    this.cycleEdgeCCW(f, l, b, r);
  }
  E2() { this.E(); this.E(); }

  S() {
    // Standing layer same direction as F
    const u = [[FACE_U,3],[FACE_U,4],[FACE_U,5]];
    const r = [[FACE_R,1],[FACE_R,4],[FACE_R,7]];
    const d = [[FACE_D,5],[FACE_D,4],[FACE_D,3]];
    const l = [[FACE_L,7],[FACE_L,4],[FACE_L,1]];
    this.cycleEdge(u, l, d, r);
  }
  Sp() {
    const u = [[FACE_U,3],[FACE_U,4],[FACE_U,5]];
    const r = [[FACE_R,1],[FACE_R,4],[FACE_R,7]];
    const d = [[FACE_D,5],[FACE_D,4],[FACE_D,3]];
    const l = [[FACE_L,7],[FACE_L,4],[FACE_L,1]];
    this.cycleEdgeCCW(u, l, d, r);
  }
  S2() { this.S(); this.S(); }

  // Whole-cube rotations
  x() {
    // Rotate entire cube like R
    const tmpU = [...this.faces[FACE_U]];
    const tmpF = [...this.faces[FACE_F]];
    const tmpD = [...this.faces[FACE_D]];
    const tmpB = [...this.faces[FACE_B]];
    this.faces[FACE_U] = tmpF;
    this.faces[FACE_F] = tmpD;
    // D rotates 180 after x
    this.faces[FACE_D] = tmpB.map((_,i,a) => a[8-i]);
    // B rotates 180 after x
    this.faces[FACE_B] = tmpU.map((_,i,a) => a[8-i]);
    this.rotateFaceCW(FACE_R);
    this.rotateFaceCCW(FACE_L);
  }
  xp() { this.x(); this.x(); this.x(); }
  x2() { this.x(); this.x(); }

  y() {
    // Rotate entire cube like U
    const tmpF = [...this.faces[FACE_F]];
    const tmpR = [...this.faces[FACE_R]];
    const tmpB = [...this.faces[FACE_B]];
    const tmpL = [...this.faces[FACE_L]];
    this.faces[FACE_F] = tmpR;
    this.faces[FACE_R] = tmpB;
    this.faces[FACE_B] = tmpL;
    this.faces[FACE_L] = tmpF;
    this.rotateFaceCW(FACE_U);
    this.rotateFaceCCW(FACE_D);
  }
  yp() { this.y(); this.y(); this.y(); }
  y2() { this.y(); this.y(); }

  z() {
    // Rotate entire cube like F
    const tmpU = [...this.faces[FACE_U]];
    const tmpR = [...this.faces[FACE_R]];
    const tmpD = [...this.faces[FACE_D]];
    const tmpL = [...this.faces[FACE_L]];
    // After z: U->R, R->D(reverse), D->L, L->U(reverse) ... but need careful mapping
    const rot90cw = (s) => [s[6],s[3],s[0],s[7],s[4],s[1],s[8],s[5],s[2]];
    const rot90ccw = (s) => [s[2],s[5],s[8],s[1],s[4],s[7],s[0],s[3],s[6]];
    this.faces[FACE_U] = rot90cw(tmpL);
    this.faces[FACE_R] = rot90cw(tmpU);
    this.faces[FACE_D] = rot90cw(tmpR);
    this.faces[FACE_L] = rot90cw(tmpD);
    this.rotateFaceCW(FACE_F);
    this.rotateFaceCCW(FACE_B);
  }
  zp() { this.z(); this.z(); this.z(); }
  z2() { this.z(); this.z(); }

  // Apply a move by name string
  applyMove(move, record = true) {
    const map = {
      'R': () => this.R(), "R'": () => this.Rp(), 'R2': () => this.R2(),
      'L': () => this.L(), "L'": () => this.Lp(), 'L2': () => this.L2(),
      'U': () => this.U(), "U'": () => this.Up(), 'U2': () => this.U2(),
      'D': () => this.D(), "D'": () => this.Dp(), 'D2': () => this.D2(),
      'F': () => this.F(), "F'": () => this.Fp(), 'F2': () => this.F2(),
      'B': () => this.B(), "B'": () => this.Bp(), 'B2': () => this.B2(),
      'M': () => this.M(), "M'": () => this.Mp(), 'M2': () => this.M2(),
      'E': () => this.E(), "E'": () => this.Ep(), 'E2': () => this.E2(),
      'S': () => this.S(), "S'": () => this.Sp(), 'S2': () => this.S2(),
      'x': () => this.x(), "x'": () => this.xp(), 'x2': () => this.x2(),
      'y': () => this.y(), "y'": () => this.yp(), 'y2': () => this.y2(),
      'z': () => this.z(), "z'": () => this.zp(), 'z2': () => this.z2(),
      'Rw': () => this.Rw(), "Rw'": () => this.Rwp(), 'Rw2': () => this.Rw2(),
      'Lw': () => this.Lw(), "Lw'": () => this.Lwp(), 'Lw2': () => this.Lw2(),
      'Uw': () => this.Uw(), "Uw'": () => this.Uwp(), 'Uw2': () => this.Uw2(),
      'Dw': () => this.Dw(), "Dw'": () => this.Dwp(), 'Dw2': () => this.Dw2(),
      'Fw': () => this.Fw(), "Fw'": () => this.Fwp(), 'Fw2': () => this.Fw2(),
      'Bw': () => this.Bw(), "Bw'": () => this.Bwp(), 'Bw2': () => this.Bw2(),
      // lowercase wide aliases
      'r': () => this.Rw(), "r'": () => this.Rwp(), 'r2': () => this.Rw2(),
      'l': () => this.Lw(), "l'": () => this.Lwp(), 'l2': () => this.Lw2(),
      'u': () => this.Uw(), "u'": () => this.Uwp(), 'u2': () => this.Uw2(),
      'd': () => this.Dw(), "d'": () => this.Dwp(), 'd2': () => this.Dw2(),
      'f': () => this.Fw(), "f'": () => this.Fwp(), 'f2': () => this.Fw2(),
      'b': () => this.Bw(), "b'": () => this.Bwp(), 'b2': () => this.Bw2(),
    };
    const fn = map[move];
    if (fn) {
      fn();
      if (record) this.moveHistory.push(move);
      return true;
    }
    return false;
  }

  applyMoves(moves, record = false) {
    for (const m of moves) this.applyMove(m, record);
  }
}

// Scramble generator
function generateScramble(length = 20) {
  const faces = ['R','L','U','D','F','B'];
  const mods = ['', "'", '2'];
  const scramble = [];
  let lastFace = '', secondLastFace = '';
  for (let i = 0; i < length; i++) {
    let face;
    do {
      face = faces[Math.floor(Math.random() * faces.length)];
    } while (face === lastFace || isOpposite(face, lastFace) && face === secondLastFace);
    const mod = mods[Math.floor(Math.random() * mods.length)];
    scramble.push(face + mod);
    secondLastFace = lastFace;
    lastFace = face;
  }
  return scramble;
}

function isOpposite(a, b) {
  const pairs = [['R','L'],['U','D'],['F','B']];
  return pairs.some(p => (p[0]===a&&p[1]===b)||(p[1]===a&&p[0]===b));
}

function parseScramble(str) {
  // Parse "R U R' U' F2 D L" type strings
  const tokens = str.trim().split(/\s+/).filter(Boolean);
  return tokens;
}
