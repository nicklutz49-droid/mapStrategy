/** World-space (meters) <-> screen-space (px) transform with pan/zoom. */
export class Camera {
  x: number; // world coord at screen center
  y: number;
  scale: number; // px per meter

  constructor(x: number, y: number, scale: number) {
    this.x = x;
    this.y = y;
    this.scale = scale;
  }

  toScreenX(wx: number, canvasW: number): number {
    return (wx - this.x) * this.scale + canvasW / 2;
  }
  toScreenY(wy: number, canvasH: number): number {
    return (wy - this.y) * this.scale + canvasH / 2;
  }
  toWorldX(sx: number, canvasW: number): number {
    return (sx - canvasW / 2) / this.scale + this.x;
  }
  toWorldY(sy: number, canvasH: number): number {
    return (sy - canvasH / 2) / this.scale + this.y;
  }

  zoomAt(factor: number, sx: number, sy: number, canvasW: number, canvasH: number): void {
    const wx = this.toWorldX(sx, canvasW);
    const wy = this.toWorldY(sy, canvasH);
    this.scale = Math.min(2, Math.max(0.02, this.scale * factor));
    // keep the point under the cursor fixed
    this.x = wx - (sx - canvasW / 2) / this.scale;
    this.y = wy - (sy - canvasH / 2) / this.scale;
  }
}
