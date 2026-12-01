import { describe, it, expect } from 'vitest';
import { BoxGeo } from '../src/geometry/box-geometry.js';
import { runNesting } from '../src/cut/nesting-service.js';

describe('Nesting Service', () => {
  it('should pack small panels successfully within sheet bounds', () => {
    const params = {
      mode: 'dividers', W: 100, D: 80, H: 60, T: 4, kerf: 0.1, finger: 12,
      cols: 2, rows: 2, separatorHeight: 60, anchor: false, slidingLid: false,
      sheetW: 400, sheetH: 300, margin: 5, gap: 5
    };
    const model = BoxGeo.build(params);
    const result = runNesting(model, { width: 400, height: 300, margin: 5, gap: 5 });

    expect(result.placedCount).toBeGreaterThan(0);
    expect(result.unplacedCount).toBe(0);
    expect(result.plates.length).toBeGreaterThan(0);
    expect(result.errors.length).toBe(0);
  });

  it('should detect oversized panels that cannot fit in sheet', () => {
    const panels = [
      { id: 'huge', name: 'Panneau Géant', count: 1, w: 1000, h: 1000, outline: [[0,0],[1000,0],[1000,1000],[0,1000]], holes: [], engrave: [], minx:0, miny:0, maxx:1000, maxy:1000 }
    ];
    const model = { panels };
    const result = runNesting(model, { width: 300, height: 200, margin: 5, gap: 5 });

    expect(result.unplacedCount).toBe(1);
    expect(result.errors.length).toBeGreaterThan(0);
  });
});
