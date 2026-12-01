import './style.css';
import { createProject, validateProject, toGeometryParams } from './core/project-model.js';
import { BoxGeo } from './geometry/box-geometry.js';
import { saveProject, listProjects } from './state/project-store.js';
import { downloadJson } from './export/project-export.js';
import { mountViewport } from './render/viewport.js';
import { initializeBooleanKernel } from './geometry/boolean-kernel.js';
import { renderShell } from './ui/shell.js';
import { runNesting } from './cut/nesting-service.js';

import { renderDesignModule } from './ui/modules/design-module.js';
import { renderAssemblyModule } from './ui/modules/assembly-module.js';
import { renderFabricationModule } from './ui/modules/fabrication-module.js';
import { renderDocsModule } from './ui/modules/docs-module.js';

const root = document.querySelector('#app');
renderShell(root);
let project = createProject();
let viewport;
let currentModel = null;
let currentSolids = [];
let currentNestingResult = null;
let currentPlateIndex = 0;

const $ = id => document.getElementById(id);

function geometryRebuild() {
  const errors = validateProject(project);
  if (errors.length) { $('status').textContent = errors.join(' '); return false; }
  const params = toGeometryParams(project);
  const geometryError = BoxGeo.validate(params);
  if (geometryError) { $('status').textContent = geometryError; return false; }
  try {
    currentModel = BoxGeo.build(params);
    currentSolids = BoxGeo.solids(params, currentModel);
    viewport.update(currentSolids);
    const total = currentModel.panels.reduce((sum, panel) => sum + panel.count, 0);
    const unique = currentModel.panels.length;
    const summary = `${total} pièces à découper · ${unique} références · ${currentSolids.length} volumes 3D`;
    const summaryEl = $('geometrySummary');
    if (summaryEl) summaryEl.textContent = summary;
    const bottom = $('bottomContent');
    if (bottom) bottom.textContent = summary;
    
    currentNestingResult = runNesting(currentModel, project.sheet);
    if ($('paneCut') && $('paneCut').style.display !== 'none') {
      renderNestingView();
    }

    $('status').textContent = 'Géométrie recalculée · Modèle paramétrique actif';
    return true;
  } catch (error) {
    $('status').textContent = `Erreur de génération : ${error.message}`;
    console.error(error);
    return false;
  }
}

function renderNestingView() {
  if (!currentNestingResult) return;
  const res = currentNestingResult;
  const summaryEl = $('nestingSummary');
  if (summaryEl) {
    summaryEl.innerHTML = `<b>${res.placedCount} / ${res.totalCount}</b> pièces placées sur <b>${res.plates.length}</b> planche(s) · Occupation : <b>${res.utilizationRate}%</b> <span style="float:right; color:#8ab4f8; font-size:10px;">Glisser = déplacer · Clic droit / Shift+Clic = pivoter 90°</span>`;
  }
  const errEl = $('nestingErrors');
  if (errEl) {
    errEl.innerHTML = res.errors.length ? res.errors.join('<br>') : 'Placement valide sans collision.';
  }

  const platesBar = $('platesBar');
  if (platesBar) {
    let html = '';
    res.plates.forEach((pl, idx) => {
      const cls = "plate-tab" + (idx === currentPlateIndex ? " active" : "");
      html += `<button type="button" class="${cls}" data-plate="${idx}" style="padding:4px 10px; background:${idx === currentPlateIndex ? '#087f78' : '#252f3b'}; color:#fff; border:1px solid #3b4858; border-radius:4px; font-size:11px; cursor:pointer;">Planche ${idx + 1} (${pl.items.length})</button>`;
    });
    platesBar.innerHTML = html;
    platesBar.querySelectorAll('[data-plate]').forEach(btn => {
      btn.addEventListener('click', () => {
        currentPlateIndex = Number(btn.dataset.plate);
        renderNestingView();
      });
    });
  }

  drawNestingCanvas();
}

let hoveredItem = null;
let selectedItem = null;
let draggedItem = null;
let dragOffsetX = 0;
let dragOffsetY = 0;

function setupNestingInteractions() {
  const canvas = $('nestingCanvas');
  if (!canvas || canvas._interactiveBound) return;
  canvas._interactiveBound = true;

  canvas.addEventListener('mousemove', e => {
    if (!currentNestingResult || !currentNestingResult.plates.length) return;
    const rect = canvas.getBoundingClientRect();
    const clientX = e.clientX - rect.left;
    const clientY = e.clientY - rect.top;

    const w = canvas.width;
    const h = canvas.height;
    const plate = currentNestingResult.plates[currentPlateIndex];
    const sheetW = currentNestingResult.sheet.width;
    const sheetH = currentNestingResult.sheet.height;
    const padding = 20;
    const scaleX = (w - padding * 2) / sheetW;
    const scaleY = (h - padding * 2) / sheetH;
    const scale = Math.min(scaleX, scaleY);
    const offsetX = (w - sheetW * scale) / 2;
    const offsetY = (h - sheetH * scale) / 2;

    const x = (clientX - offsetX) / scale;
    const y = (clientY - offsetY) / scale;

    if (draggedItem) {
      draggedItem.x = Math.max(currentNestingResult.sheet.margin, Math.min(sheetW - currentNestingResult.sheet.margin - draggedItem.w, x - dragOffsetX));
      draggedItem.y = Math.max(currentNestingResult.sheet.margin, Math.min(sheetH - currentNestingResult.sheet.margin - draggedItem.h, y - dragOffsetY));
      renderNestingView();
      return;
    }

    // Check hover
    let foundHover = null;
    for (let i = plate.items.length - 1; i >= 0; i--) {
      const item = plate.items[i];
      const b = BoxGeo.itemBounds(item);
      if (x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1) {
        foundHover = item;
        break;
      }
    }
    if (hoveredItem !== foundHover) {
      hoveredItem = foundHover;
      canvas.style.cursor = hoveredItem ? 'pointer' : 'grab';
      renderNestingView();
    }
  });

  canvas.addEventListener('mousedown', e => {
    if (!currentNestingResult || !currentNestingResult.plates.length) return;
    const rect = canvas.getBoundingClientRect();
    const clientX = e.clientX - rect.left;
    const clientY = e.clientY - rect.top;

    const w = canvas.width;
    const h = canvas.height;
    const plate = currentNestingResult.plates[currentPlateIndex];
    const sheetW = currentNestingResult.sheet.width;
    const sheetH = currentNestingResult.sheet.height;
    const padding = 20;
    const scaleX = (w - padding * 2) / sheetW;
    const scaleY = (h - padding * 2) / sheetH;
    const scale = Math.min(scaleX, scaleY);
    const offsetX = (w - sheetW * scale) / 2;
    const offsetY = (h - sheetH * scale) / 2;

    const x = (clientX - offsetX) / scale;
    const y = (clientY - offsetY) / scale;

    let clickedItem = null;
    for (let i = plate.items.length - 1; i >= 0; i--) {
      const item = plate.items[i];
      const b = BoxGeo.itemBounds(item);
      if (x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1) {
        clickedItem = item;
        break;
      }
    }

    if (clickedItem) {
      if (e.button === 2) {
        // Clic droit sur la pièce : action secondaire / rotation rapide
        e.preventDefault();
        clickedItem.rot = (clickedItem.rot + 90) % 360;
        renderNestingView();
        $('status').textContent = `Pièce pivotée à ${clickedItem.rot}°`;
        return;
      }
      // Clic gauche : Sélectionner la pièce
      selectedItem = clickedItem;
      draggedItem = clickedItem; // glisser-déposer fluide
      dragOffsetX = x - clickedItem.x;
      dragOffsetY = y - clickedItem.y;
      canvas.style.cursor = 'grabbing';
      updateCadToolState();
      renderNestingView();
      $('status').textContent = `Pièce P${clickedItem.pi + 1} sélectionnée.`;
    } else {
      // Clic sur le fond vide : Désélection
      selectedItem = null;
      updateCadToolState();
      renderNestingView();
      $('status').textContent = 'Sélection vidée.';
    }
  });

  window.addEventListener('mouseup', () => {
    if (draggedItem) {
      draggedItem = null;
      const canvas = $('nestingCanvas');
      if (canvas) canvas.style.cursor = 'grab';
      $('status').textContent = selectedItem ? `Pièce P${selectedItem.pi + 1} positionnée.` : 'Position mise à jour.';
    }
  });

  canvas.addEventListener('contextmenu', e => e.preventDefault());

  // Setup CAD toolbar actions (clic droit sur icône ou validation d'opération)
  const cadToolbar = $('cadToolbar');
  if (cadToolbar && !cadToolbar._bound) {
    cadToolbar._bound = true;
    cadToolbar.querySelectorAll('.cad-tool').forEach(btn => {
      const toolName = btn.dataset.tool;
      
      // Clic gauche sur l'outil
      btn.addEventListener('click', () => {
        if (!selectedItem && toolName !== 'grid' && toolName !== 'measure') {
          $('status').textContent = 'Veuillez d\'abord sélectionner une pièce sur la planche.';
          return;
        }
        executeCadTool(toolName, false);
      });

      // Clic droit sur l'icône d'outil pour valider / déclencher directement
      btn.addEventListener('contextmenu', e => {
        e.preventDefault();
        if (!selectedItem && toolName !== 'grid' && toolName !== 'measure') {
          $('status').textContent = 'Veuillez d\'abord sélectionner une pièce.';
          return;
        }
        executeCadTool(toolName, true);
      });
    });
  }
}

function updateCadToolState() {
  const cadToolbar = $('cadToolbar');
  if (!cadToolbar) return;
  cadToolbar.querySelectorAll('.cad-tool').forEach(btn => {
    const t = btn.dataset.tool;
    if (t === 'grid' || t === 'measure') {
      btn.style.opacity = '1';
      return;
    }
    if (selectedItem) {
      btn.style.opacity = '1';
      btn.style.cursor = 'pointer';
    } else {
      btn.style.opacity = '0.4';
      btn.style.cursor = 'not-allowed';
    }
  });
}

function executeCadTool(toolName, isRightClick) {
  if (!selectedItem && toolName !== 'grid' && toolName !== 'measure') return;
  const plate = currentNestingResult && currentNestingResult.plates[currentPlateIndex];

  switch (toolName) {
    case 'rotate':
      selectedItem.rot = (selectedItem.rot + 90) % 360;
      $('status').textContent = `Pièce pivotée à ${selectedItem.rot}° ${isRightClick ? '(Validé par clic droit)' : ''}`;
      break;
    case 'delete':
      if (plate) {
        plate.items = plate.items.filter(it => it !== selectedItem);
        selectedItem = null;
        $('status').textContent = `Pièce supprimée de la planche ${isRightClick ? '(Validé par clic droit)' : ''}`;
      }
      break;
    case 'moveplate':
      if (currentNestingResult.plates.length > 1) {
        const nextPlateIdx = (currentPlateIndex + 1) % currentNestingResult.plates.length;
        plate.items = plate.items.filter(it => it !== selectedItem);
        currentNestingResult.plates[nextPlateIdx].items.push(selectedItem);
        currentPlateIndex = nextPlateIdx;
        $('status').textContent = `Pièce transférée vers la planche ${nextPlateIdx + 1} ${isRightClick ? '(Validé par clic droit)' : ''}`;
      } else {
        $('status').textContent = 'Une seule planche disponible pour le transfert.';
      }
      break;
    case 'grid':
      $('status').textContent = 'Magnétisme sur grille activé.';
      break;
    case 'measure':
      $('status').textContent = 'Outil de mesure linéaire actif.';
      break;
  }
  updateCadToolState();
  renderNestingView();
}
function drawNestingCanvas() {
  const canvas = $('nestingCanvas');
  if (!canvas) return;
  // Synchroniser la taille interne du canvas avec sa taille affichée (CSS)
  const dpr = window.devicePixelRatio || 1;
  const displayWidth = canvas.clientWidth || 800;
  const displayHeight = canvas.clientHeight || 400;
  if (canvas.width !== displayWidth * dpr || canvas.height !== displayHeight * dpr) {
    canvas.width = displayWidth * dpr;
    canvas.height = displayHeight * dpr;
  }
  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.scale(dpr, dpr);
  const w = displayWidth;
  const h = displayHeight;

  // Clear entire canvas with dark background first
  ctx.fillStyle = '#18202a';
  ctx.fillRect(0, 0, w, h);

  if (!currentNestingResult || !currentNestingResult.plates.length) {
    ctx.fillStyle = '#666';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Aucune plaque à afficher', w / 2, h / 2);
    ctx.restore();
    return;
  }

  if (currentPlateIndex >= currentNestingResult.plates.length) currentPlateIndex = 0;
  const plate = currentNestingResult.plates[currentPlateIndex];
  const sheetW = currentNestingResult.sheet.width;
  const sheetH = currentNestingResult.sheet.height;

  const padding = 20;
  const scaleX = (w - padding * 2) / sheetW;
  const scaleY = (h - padding * 2) / sheetH;
  const scale = Math.min(scaleX, scaleY);

  const offsetX = (w - sheetW * scale) / 2;
  const offsetY = (h - sheetH * scale) / 2;

  ctx.save();
  ctx.translate(offsetX, offsetY);
  ctx.scale(scale, scale);

  ctx.fillStyle = '#1e1e1e';
  ctx.strokeStyle = '#444';
  ctx.lineWidth = 1 / scale;
  ctx.fillRect(0, 0, sheetW, sheetH);
  ctx.strokeRect(0, 0, sheetW, sheetH);

  const margin = currentNestingResult.sheet.margin;
  ctx.strokeStyle = '#333';
  ctx.setLineDash([4 / scale, 4 / scale]);
  ctx.strokeRect(margin, margin, sheetW - 2 * margin, sheetH - 2 * margin);
  ctx.setLineDash([]);

  plate.items.forEach((item, idx) => {
    const panel = currentModel && currentModel.panels ? currentModel.panels[item.pi] : null;
    const isHovered = (item === hoveredItem);
    const isSelected = (item === selectedItem);
    ctx.save();
    if (panel && panel.outline && panel.outline.length) {
      // Draw exact polygon outline with fingers and joints
      if (isSelected) {
        ctx.fillStyle = 'rgba(255, 170, 0, 0.4)';
        ctx.strokeStyle = '#ffa000';
        ctx.lineWidth = 2.5 / scale;
      } else if (isHovered) {
        ctx.fillStyle = 'rgba(57, 136, 255, 0.45)';
        ctx.strokeStyle = '#6ab0ff';
        ctx.lineWidth = 2 / scale;
      } else {
        ctx.fillStyle = 'rgba(57, 136, 255, 0.25)';
        ctx.strokeStyle = '#3988ff';
        ctx.lineWidth = 1.5 / scale;
      }

      const polys = BoxGeo.instancePolys(panel, item);
      if (polys && polys.length > 0) {
        ctx.beginPath();
        polys.forEach((poly, pIdx) => {
          if (!poly || poly.length < 2) return;
          if (pIdx > 0) {
            // Holes are drawn counter-clockwise or handled by fill rule if needed
          }
          ctx.moveTo(poly[0][0], poly[0][1]);
          for (let i = 1; i < poly.length; i++) {
            ctx.lineTo(poly[i][0], poly[i][1]);
          }
          ctx.closePath();
        });
        ctx.fill('evenodd');
        ctx.stroke();

        // Draw holes explicitly
        for (let pIdx = 1; pIdx < polys.length; pIdx++) {
          const hole = polys[pIdx];
          if (!hole || hole.length < 2) continue;
          ctx.beginPath();
          ctx.moveTo(hole[0][0], hole[0][1]);
          for (let i = 1; i < hole.length; i++) {
            ctx.lineTo(hole[i][0], hole[i][1]);
          }
          ctx.closePath();
          ctx.fillStyle = '#121820';
          ctx.fill();
          ctx.strokeStyle = isSelected ? '#ffa000' : '#3988ff';
          ctx.stroke();
        }
      }

      // Label at panel center (Clean ID number badge e.g. #1, #2, ...)
      const bounds = BoxGeo.itemBounds(item);
      const pieceNum = item.pi + 1;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
      const badgeR = Math.max(10, 14 / scale);
      ctx.beginPath();
      ctx.arc(bounds.x0 + bounds.w / 2, bounds.y0 + bounds.h / 2, badgeR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = isSelected ? '#ffa000' : '#3988ff';
      ctx.lineWidth = 1.5 / scale;
      ctx.stroke();

      ctx.fillStyle = '#fff';
      ctx.font = `bold ${Math.max(9, 12 / scale)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`#${pieceNum}`, bounds.x0 + bounds.w / 2, bounds.y0 + bounds.h / 2);
    } else {
      const bounds = BoxGeo.itemBounds(item);
      if (isSelected) {
        ctx.fillStyle = 'rgba(255, 170, 0, 0.4)';
        ctx.strokeStyle = '#ffa000';
        ctx.lineWidth = 2.5 / scale;
      } else if (isHovered) {
        ctx.fillStyle = 'rgba(57, 136, 255, 0.45)';
        ctx.strokeStyle = '#6ab0ff';
        ctx.lineWidth = 2 / scale;
      } else {
        ctx.fillStyle = 'rgba(57, 136, 255, 0.25)';
        ctx.strokeStyle = '#3988ff';
        ctx.lineWidth = 1.5 / scale;
      }
      ctx.fillRect(bounds.x0, bounds.y0, bounds.w, bounds.h);
      ctx.strokeRect(bounds.x0, bounds.y0, bounds.w, bounds.h);

      ctx.fillStyle = '#fff';
      ctx.font = `${Math.max(8, 12 / scale)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`P${item.pi + 1}`, bounds.x0 + bounds.w / 2, bounds.y0 + bounds.h / 2);
    }
    ctx.restore();
  });

  ctx.restore();
}

function syncInputs() {
  $('projectName').value = project.name;
  $('width').value = project.dimensions.width; $('depth').value = project.dimensions.depth; $('height').value = project.dimensions.height;
  $('thickness').value = project.material.thickness; $('kerf').value = project.material.kerf;
}

function showPage(pageId) {
  document.querySelectorAll('.workspace').forEach(b => b.classList.toggle('active', b.dataset.page === pageId));
  const toolPanel = $('toolPanel');
  if (!toolPanel) return;

  if (pageId === 'design') {
    const titleEl = $('pageTitleBar');
    if (titleEl) titleEl.textContent = 'CONCEPTION 3D';
    const subEl = $('pageSubtitle');
    if (subEl) subEl.textContent = 'Construction paramétrique';
    const vp = $('viewport');
    if (vp) vp.style.display = 'block';
    const cut = $('paneCut');
    if (cut) cut.style.display = 'none';
    const tools = $('viewportTools');
    if (tools) tools.style.display = 'flex';
    if (viewport) viewport.fit();

    renderDesignModule(toolPanel, project, (id, val) => {
      const numeric = ['width','depth','height','thickness','kerf','finger','cols','rows','separatorHeight','drawerCols','drawerRows','clearance','slideLevels','sheetWidth','sheetHeight','sheetMargin','sheetGap'];
      if (id === 'mode') {
        project.mode = val;
      } else if (id === 'slideStyle' || id === 'frontStyle') {
        project.construction[id] = val;
      } else if (numeric.includes(id)) {
        project.construction[id] = Number(val);
      } else if (id === 'anchor' || id === 'slidingLid') {
        project.construction[id] = val;
      }
      geometryRebuild();
    });
  } else if (pageId === 'assembly') {
    const titleEl = $('pageTitleBar');
    if (titleEl) titleEl.textContent = 'ASSEMBLAGE';
    const subEl = $('pageSubtitle');
    if (subEl) subEl.textContent = 'Opérations booléennes';
    const vp = $('viewport');
    if (vp) vp.style.display = 'block';
    const cut = $('paneCut');
    if (cut) cut.style.display = 'none';
    const tools = $('viewportTools');
    if (tools) tools.style.display = 'flex';
    if (viewport) viewport.fit();

    renderAssemblyModule(toolPanel, project, () => {});
  } else if (pageId === 'fabrication') {
    const titleEl = $('pageTitleBar');
    if (titleEl) titleEl.textContent = 'FABRICATION & LASER';
    const subEl = $('pageSubtitle');
    if (subEl) subEl.textContent = 'Nesting, calques & export machine';
    const vp = $('viewport');
    if (vp) vp.style.display = 'none';
    const cut = $('paneCut');
    if (cut) cut.style.display = 'flex';
    const tools = $('viewportTools');
    if (tools) tools.style.display = 'none';

    syncInputs();
    renderFabricationModule(toolPanel, project, (id, val) => {
      if (id.startsWith('sheet')) {
        project.sheet[id.replace('sheet', '').toLowerCase()] = Number(val);
        currentNestingResult = runNesting(currentModel, project.sheet);
        renderNestingView();
      }
    }, () => {
      if (!currentModel || !currentNestingResult || !currentNestingResult.plates.length) {
        alert('Veuillez d\'abord calculer le nesting.');
        return;
      }
      const plate = currentNestingResult.plates[currentPlateIndex] || currentNestingResult.plates[0];
      const cutLayer = project.laser.layers.find(l => l.id === 'CUT') || {};
      const engraveLayer = project.laser.layers.find(l => l.id === 'ENGRAVE') || {};
      const settings = { cutSpeed: cutLayer.speed, cutPower: cutLayer.power, engraveSpeed: engraveLayer.speed, engravePower: engraveLayer.power };
      const svg = BoxGeo.toSvg(currentModel.panels, plate.items, plate.width, plate.height, true, settings);
      const blob = new Blob([svg], { type: 'image/svg+xml' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${project.name.toLowerCase().replace(/\s+/g, '-')}-plaque-${currentPlateIndex + 1}.svg`;
      a.click();
      URL.revokeObjectURL(url);
    }, () => {
      if (!currentModel || !currentNestingResult || !currentNestingResult.plates.length) {
        alert('Veuillez d\'abord calculer le nesting.');
        return;
      }
      const plate = currentNestingResult.plates[currentPlateIndex] || currentNestingResult.plates[0];
      const cutLayer = project.laser.layers.find(l => l.id === 'CUT') || {};
      const engraveLayer = project.laser.layers.find(l => l.id === 'ENGRAVE') || {};
      const settings = { cutSpeed: cutLayer.speed, cutPower: cutLayer.power, engraveSpeed: engraveLayer.speed, engravePower: engraveLayer.power };
      const dxf = BoxGeo.toDxf(currentModel.panels, plate.items, plate.height, true, settings);
      const blob = new Blob([dxf], { type: 'application/dxf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${project.name.toLowerCase().replace(/\s+/g, '-')}-plaque-${currentPlateIndex + 1}.dxf`;
      a.click();
      URL.revokeObjectURL(url);
    });

    currentNestingResult = runNesting(currentModel, project.sheet);
    renderNestingView();
    setupNestingInteractions();

    const runBtn = $('runNestingBtn');
    if (runBtn && !runBtn._bound) {
      runBtn._bound = true;
      runBtn.addEventListener('click', () => {
        currentNestingResult = runNesting(currentModel, project.sheet);
        currentPlateIndex = 0;
        renderNestingView();
        $('status').textContent = 'Nesting automatique recalculé.';
      });
    }

    const explodeSlider = $('explodeSlider');
    if (explodeSlider && !explodeSlider._bound) {
      explodeSlider._bound = true;
      explodeSlider.addEventListener('input', () => {
        renderNestingView();
      });
    }

    const addPlBtn = $('addPlateBtn');
    if (addPlBtn && !addPlBtn._bound) {
      addPlBtn._bound = true;
      addPlBtn.addEventListener('click', () => {
        if (!currentNestingResult) return;
        currentNestingResult.plates.push({ plateIndex: currentNestingResult.plates.length, width: project.sheet.width, height: project.sheet.height, items: [] });
        currentPlateIndex = currentNestingResult.plates.length - 1;
        renderNestingView();
      });
    }

    const delPlBtn = $('delPlateBtn');
    if (delPlBtn && !delPlBtn._bound) {
      delPlBtn._bound = true;
      delPlBtn.addEventListener('click', () => {
        if (!currentNestingResult || currentNestingResult.plates.length <= 1) return;
        const removed = currentNestingResult.plates.splice(currentPlateIndex, 1)[0];
        if (removed && removed.items && removed.items.length) {
          currentNestingResult.plates[0].items.push(...removed.items);
        }
        currentPlateIndex = Math.max(0, currentPlateIndex - 1);
        renderNestingView();
      });
    }
  } else if (pageId === 'docs') {
    const titleEl = $('pageTitleBar');
    if (titleEl) titleEl.textContent = 'DOCUMENTATION';
    const subEl = $('pageSubtitle');
    if (subEl) subEl.textContent = 'Nomenclature et export projet';
    const vp = $('viewport');
    if (vp) vp.style.display = 'block';
    const cut = $('paneCut');
    if (cut) cut.style.display = 'none';
    const tools = $('viewportTools');
    if (tools) tools.style.display = 'flex';
    if (viewport) viewport.fit();

    renderDocsModule(toolPanel, project, currentModel, () => downloadJson(project));
  }
}

document.addEventListener('click', e => {
  const wsBtn = e.target.closest('[data-page]');
  if (wsBtn) {
    showPage(wsBtn.dataset.page);
  }
});

document.addEventListener('change', e => {
  const id = e.target.id;
  if (!id) return;
  const numeric = ['width','depth','height','thickness','kerf'];
  if (numeric.includes(id)) {
    if (['width', 'depth', 'height'].includes(id)) {
      project.dimensions[id] = Number(e.target.value);
    } else if (['thickness', 'kerf'].includes(id)) {
      project.material[id] = Number(e.target.value);
    }
    geometryRebuild();
  }
});

$('projectName').addEventListener('change', e => project.name = e.target.value.trim() || 'Sans titre');
$('saveProject').addEventListener('click', async () => {
  const errors = validateProject(project); if (errors.length) { $('status').textContent = errors.join(' '); return; }
  try { await saveProject(project); $('status').textContent = 'Projet enregistré dans ce navigateur.'; }
  catch (error) { $('status').textContent = `Erreur de sauvegarde : ${error.message}`; }
});
$('exportProject').addEventListener('click', () => downloadJson(project));
$('newProject').addEventListener('click', () => { project = createProject(); syncInputs(); showPage('design'); $('status').textContent = 'Nouveau projet créé.'; geometryRebuild(); });

viewport = mountViewport($('viewport'));
$('viewIso').addEventListener('click', () => viewport.setView('iso'));
$('viewTop').addEventListener('click', () => viewport.setView('top'));
$('viewFront').addEventListener('click', () => viewport.setView('front'));
$('viewRight').addEventListener('click', () => viewport.setView('right'));
$('viewExplode').addEventListener('click', () => viewport.toggleExplode());
$('viewFit').addEventListener('click', () => viewport.fit());
$('viewGrid').addEventListener('click', () => { const visible = viewport.toggleGrid(); $('viewGrid').textContent = visible ? 'Grille ✓' : 'Grille'; });

syncInputs();
showPage('design');
geometryRebuild();

initializeBooleanKernel().then(result => { if (!result.available) console.info('Noyau booléen non initialisé :', result.reason || 'indisponible'); });
listProjects().then(items => { if (items.length) $('status').textContent = `${items.length} projet(s) local(aux) retrouvé(s).`; }).catch(() => {});
