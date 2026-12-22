/** A stain counts as clean once this share of its dirt is gone. */
export const CLEAN_AT = 0.92;

/**
 * Tracks how much of a stain is left, as a coarse grid of dirty cells.
 * Positions are in metres from the stain's top left corner.
 */
export class DirtGrid {
  /** @param isDirty (column, row) => boolean, where the dirt is to begin with */
  constructor(width, height, cellSize, isDirty) {
    this.columns = Math.ceil(width / cellSize);
    this.rows = Math.ceil(height / cellSize);
    this.cellWidth = width / this.columns;
    this.cellHeight = height / this.rows;
    this.cells = new Uint8Array(this.columns * this.rows);
    for (let row = 0; row < this.rows; row++) {
      for (let column = 0; column < this.columns; column++) {
        if (isDirty(column, row)) this.cells[row * this.columns + column] = 1;
      }
    }
    this.total = this.cells.reduce((sum, cell) => sum + cell, 0);
    this.left = this.total;
  }

  /** Remove the dirt within `radius` of a point. Returns how many cells that cleaned. */
  clean(x, y, radius) {
    let cleaned = 0;
    for (let row = 0; row < this.rows; row++) {
      const dy = (row + 0.5) * this.cellHeight - y;
      if (Math.abs(dy) > radius) continue;
      for (let column = 0; column < this.columns; column++) {
        const dx = (column + 0.5) * this.cellWidth - x;
        const index = row * this.columns + column;
        if (this.cells[index] && dx * dx + dy * dy <= radius * radius) {
          this.cells[index] = 0;
          cleaned++;
        }
      }
    }
    this.left -= cleaned;
    return cleaned;
  }

  /** From 0 (untouched) to 1 (clean enough to count). */
  get progress() {
    if (this.total === 0) return 1;
    return Math.min(1, (1 - this.left / this.total) / CLEAN_AT);
  }

  get isClean() {
    return this.progress >= 1;
  }
}
