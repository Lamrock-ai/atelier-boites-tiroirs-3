export const PROJECT_SCHEMA_VERSION = 2;

export function createProject() {
  return {
    schemaVersion: PROJECT_SCHEMA_VERSION,
    id: crypto.randomUUID(),
    name: 'Nouveau projet',
    mode: 'dividers',
    units: 'mm',
    material: { name: 'Contreplaqué bouleau', thickness: 5, kerf: 0.1 },
    dimensions: { width: 180, depth: 140, height: 150 },
    construction: {
      cols: 3, rows: 2, separatorHeight: 150, anchor: true, slidingLid: false,
      drawerCols: 1, drawerRows: 3, clearance: 0.6, drawerHandle: 'none',
      slideStyle: 'cleat', frontStyle: 'inset',
      cleatWidth: 20,
      slideLevels: 4, slideMode: 'cleat', slideTrays: true,
      stackTop: 0, stackBottom: 0, stackSide: 0, stackMode: 'separate', finger: 12
    },
    sheet: { width: 600, height: 400, margin: 4, gap: 5 },
    laser: {
      layers: [
        { id: 'CUT', name: 'Découpe', color: '#ff3b45', enabled: true, speed: 300, power: 80, passes: 1 },
        { id: 'ENGRAVE', name: 'Gravure', color: '#3988ff', enabled: true, speed: 1200, power: 20, passes: 1 },
        { id: 'MARK', name: 'Marquage', color: '#45bd78', enabled: true, speed: 1800, power: 12, passes: 1 },
        { id: 'GUIDE', name: 'Guide', color: '#e9b949', enabled: false, speed: 2000, power: 0, passes: 1 }
      ]
    },
    operations: [],
    updatedAt: new Date().toISOString()
  };
}

export function toGeometryParams(project) {
  const c = project.construction || {};
  const d = project.dimensions || {};
  const m = project.material || {};
  return {
    mode: project.mode || 'dividers', W: Number(d.width), D: Number(d.depth), H: Number(d.height),
    T: Number(m.thickness), kerf: Number(m.kerf), finger: Number(c.finger ?? 12),
    cols: Number(c.cols ?? 3), rows: Number(c.rows ?? 2), Hd: Number(c.separatorHeight ?? d.height),
    anchor: c.anchor !== false, slidingLid: !!c.slidingLid,
    dCols: Number(c.drawerCols ?? 1), dRows: Number(c.drawerRows ?? 3), clearance: Number(c.clearance ?? 0.6),
    slideStyle: c.slideStyle || 'cleat', frontStyle: c.frontStyle || 'inset', drawerHandle: c.drawerHandle || 'none',
    cleatWidth: Number(c.cleatWidth ?? 20),
    drawerHandleDiameter: 4.5, drawerDividers: false, ddCols: 2, ddRows: 1, ddH: 0,
    drawerAnchor: true, slideLevels: Number(c.slideLevels ?? 4), slideMode: c.slideMode || 'cleat',
    slideTrays: c.slideTrays !== false, stackTop: Number(c.stackTop ?? 0), stackBot: Number(c.stackBottom ?? 0),
    stackSide: Number(c.stackSide ?? 0), stackMode: c.stackMode || 'separate',
    sheetW: Number(project.sheet?.width ?? 600), sheetH: Number(project.sheet?.height ?? 400)
  };
}

export function validateProject(project) {
  const errors = [];
  for (const key of ['width', 'depth', 'height']) {
    const value = Number(project?.dimensions?.[key]);
    if (!Number.isFinite(value) || value <= 0) errors.push(`Dimension ${key} invalide.`);
  }
  const thickness = Number(project?.material?.thickness);
  if (!Number.isFinite(thickness) || thickness <= 0) errors.push('Épaisseur de matériau invalide.');
  return errors;
}

export function migrateProject(input) {
  const defaults = createProject();
  const project = { ...defaults, ...structuredClone(input) };
  project.dimensions = { ...defaults.dimensions, ...(input.dimensions || {}) };
  project.material = { ...defaults.material, ...(input.material || {}) };
  project.construction = { ...defaults.construction, ...(input.construction || {}) };
  project.sheet = { ...defaults.sheet, ...(input.sheet || {}) };
  project.laser = input.laser || defaults.laser;
  project.schemaVersion = PROJECT_SCHEMA_VERSION;
  return project;
}
