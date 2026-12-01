import { renderDividersSubmodule } from './design-modules/dividers-submodule.js';
import { renderDrawersSubmodule } from './design-modules/drawers-submodule.js';
import { renderSlidesSubmodule } from './design-modules/slides-submodule.js';
import { renderAdvancedDesignSubmodule } from './design-modules/advanced-submodule.js';

export function renderDesignModule(container, project, onChange) {
  container.innerHTML = `
    <div class="mode-switch" role="group" aria-label="Type de construction">
      <button type="button" data-mode="dividers" ${project.mode === 'dividers' ? 'class="active"' : ''}>Séparateurs</button>
      <button type="button" data-mode="drawers" ${project.mode === 'drawers' ? 'class="active"' : ''}>Bloc tiroirs</button>
      <button type="button" data-mode="slides" ${project.mode === 'slides' ? 'class="active"' : ''}>Plateaux coulissants</button>
    </div>
    <label>Type de construction<select id="mode">
      <option value="dividers" ${project.mode === 'dividers' ? 'selected' : ''}>Boîte à séparateurs</option>
      <option value="drawers" ${project.mode === 'drawers' ? 'selected' : ''}>Bloc tiroirs</option>
      <option value="slides" ${project.mode === 'slides' ? 'selected' : ''}>Plateaux coulissants</option>
    </select></label>
    <label>Longueur cible des doigts / tenons (mm)<input id="finger" type="number" min="1" step="0.5" value="${project.construction.finger}"></label>
    
    ${renderDividersSubmodule(project)}
    ${renderDrawersSubmodule(project)}
    ${renderSlidesSubmodule(project)}

    <div style="margin-top:12px; border-top:1px solid #3b4858; padding-top:10px;">
      <div class="panel-title" style="margin-bottom:6px;">MATÉRIAU & TOLÉRANCE</div>
      <label>Matériau / Gabarit kerf<select id="materialPreset">
        <option value="custom">Personnalisé</option>
        <option value="mdf3">MDF 3mm (kerf 0.12)</option>
        <option value="ply3">Contreplaqué 3mm (kerf 0.10)</option>
        <option value="ply5">Contreplaqué 5mm (kerf 0.15)</option>
        <option value="acrylic3">Acrylique 3mm (kerf 0.08)</option>
      </select></label>
    </div>

    <div class="hint" id="geometrySummary" style="margin-top:10px;">Calcul de la géométrie</div>
  `;

  container.addEventListener('change', e => {
    if (e.target.id === 'slideStyle') {
      const group = container.querySelector('[data-cleat-width-group]');
      if (group) group.style.display = e.target.value === 'cleat-partial' ? 'block' : 'none';
    }
  });

  container.querySelectorAll('input, select').forEach(el => {
    el.addEventListener('change', e => {
      if (e.target.id === 'materialPreset') {
        const presets = {
          mdf3: { thickness: 3, kerf: 0.12 },
          ply3: { thickness: 3, kerf: 0.10 },
          ply5: { thickness: 5, kerf: 0.15 },
          acrylic3: { thickness: 3, kerf: 0.08 }
        };
        if (presets[val]) {
          project.material.thickness = presets[val].thickness;
          project.material.kerf = presets[val].kerf;
          const thInput = document.getElementById('thickness');
          const kInput = document.getElementById('kerf');
          if (thInput) thInput.value = project.material.thickness;
          if (kInput) kInput.value = project.material.kerf;
          onChange('thickness', project.material.thickness);
          return;
        }
      }
      onChange(e.target.id, val);
    });
    el.addEventListener('input', e => {
      if (e.target.type !== 'checkbox' && e.target.tagName !== 'SELECT' && e.target.id !== 'materialPreset') {
        onChange(e.target.id, e.target.value);
      }
    });
  });

  container.querySelectorAll('[data-mode]').forEach(btn => {
    btn.addEventListener('click', () => {
      const newMode = btn.dataset.mode;
      project.mode = newMode;
      // Toggle active classes on mode buttons
      container.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('active', b.dataset.mode === newMode));
      // Toggle display of submodules
      const divSub = container.querySelector('[data-modes="dividers"]');
      const drawSub = container.querySelector('[data-modes="drawers"]');
      const slideSub = container.querySelector('[data-modes="slides"]');
      if (divSub) divSub.style.display = newMode === 'dividers' ? 'block' : 'none';
      if (drawSub) drawSub.style.display = newMode === 'drawers' ? 'block' : 'none';
      if (slideSub) slideSub.style.display = newMode === 'slides' ? 'block' : 'none';
      const selectMode = container.querySelector('#mode');
      if (selectMode) selectMode.value = newMode;
      onChange('mode', newMode);
    });
  });
}
