import { BoxGeo } from '../geometry/box-geometry.js';

export function runNesting(model, projectSheet) {
  const sheetW = Number(projectSheet.width) || 600;
  const sheetH = Number(projectSheet.height) || 400;
  const margin = Number(projectSheet.margin) !== undefined ? Number(projectSheet.margin) : 4;
  const gap = Number(projectSheet.gap) !== undefined ? Number(projectSheet.gap) : 5;

  const panels = model && model.panels ? model.panels : [];
  
  const instancesToPack = [];
  panels.forEach((panel, pi) => {
    const count = Math.max(1, Math.round(panel.count || 1));
    for (let c = 0; c < count; c++) {
      instancesToPack.push({
        pi: pi,
        name: panel.name,
        w: panel.w,
        h: panel.h,
        id: panel.id
      });
    }
  });

  const rawPlates = BoxGeo.autoPackPlates(panels, sheetW, sheetH, margin, gap);
  
  const plates = [];
  const placedItems = [];
  const unplacedItems = [];

  rawPlates.forEach((plateItems, plateIndex) => {
    const validPlateItems = [];
    plateItems.forEach(item => {
      const bounds = BoxGeo.itemBounds(item);
      // Check if oversized or out of sheet
      if (bounds.w > sheetW - 2 * margin || bounds.h > sheetH - 2 * margin) {
        unplacedItems.push({
          pi: item.pi,
          name: panels[item.pi] ? panels[item.pi].name : 'Inconnu',
          w: item.w,
          h: item.h
        });
      } else {
        item.plate = plateIndex;
        validPlateItems.push(item);
        placedItems.push(item);
      }
    });

    if (validPlateItems.length > 0) {
      plates.push({
        plateIndex: plateIndex,
        width: sheetW,
        height: sheetH,
        items: validPlateItems
      });
    }
  });

  const errors = [];
  placedItems.forEach((item, idx) => {
    const bounds = BoxGeo.itemBounds(item);
    if (bounds.minx < margin || bounds.miny < margin || bounds.maxx > sheetW - margin || bounds.maxy > sheetH - margin) {
      errors.push(`Pièce #${idx + 1} (${item.name || 'Panneau'}) dépasse la zone utile de la plaque.`);
    }
  });

  unplacedItems.forEach((item, idx) => {
    errors.push(`Pièce #${idx + 1} (${item.name}, ${item.w}x${item.h} mm) trop grande ou impossible à placer sur la plaque ${sheetW}x${sheetH} mm.`);
  });

  let totalArea = 0;
  let usedArea = 0;

  plates.forEach(plate => {
    totalArea += sheetW * sheetH;
    plate.items.forEach(item => {
      usedArea += item.w * item.h;
    });
  });

  const utilizationRate = totalArea > 0 ? Math.round((usedArea / totalArea) * 1000) / 10 : 0;

  return {
    sheet: { width: sheetW, height: sheetH, margin, gap },
    plates: plates,
    placedCount: placedItems.length,
    unplacedCount: unplacedItems.length,
    totalCount: instancesToPack.length,
    utilizationRate: utilizationRate,
    errors: errors,
    unplacedItems: unplacedItems
  };
}
