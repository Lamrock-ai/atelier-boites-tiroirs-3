import { describe, it, expect } from 'vitest';
import { createProject, validateProject, migrateProject, toGeometryParams } from '../src/core/project-model.js';
import { BoxGeo } from '../src/geometry/box-geometry.js';

describe('project model', () => {
  it('creates a valid project', () => expect(validateProject(createProject())).toEqual([]));
  it('rejects invalid dimensions', () => { const p = createProject(); p.dimensions.width = 0; expect(validateProject(p).length).toBeGreaterThan(0); });
  it('adds defaults when migrating a minimal project', () => { const p = migrateProject({ name: 'Ancien projet' }); expect(p.schemaVersion).toBe(2); expect(p.laser.layers.length).toBe(4); });
});


describe('parametric geometry engine', () => {
  it('builds divider panels and 3D solids from project dimensions', () => {
    const project = createProject();
    const params = toGeometryParams(project);
    expect(BoxGeo.validate(params)).toBeNull();
    const model = BoxGeo.build(params);
    const solids = BoxGeo.solids(params, model);
    expect(model.panels.length).toBeGreaterThan(0);
    expect(solids.length).toBeGreaterThan(0);
  });
  it('rejects invalid divider dimensions', () => {
    const params = toGeometryParams(createProject());
    params.cols = 0;
    expect(BoxGeo.validate(params)).toMatch(/Colonnes/);
  });
});

  it('switches between the three construction modes without losing geometry', () => {
    const project = createProject();
    for (const mode of ['dividers', 'drawers', 'slides']) {
      project.mode = mode;
      const params = toGeometryParams(project);
      expect(BoxGeo.validate(params)).toBeNull();
      const model = BoxGeo.build(params);
      const solids = BoxGeo.solids(params, model);
      expect(model.panels.length, `${mode} panel references`).toBeGreaterThan(0);
      expect(solids.length, `${mode} 3D solids`).toBeGreaterThan(0);
    }
  });
