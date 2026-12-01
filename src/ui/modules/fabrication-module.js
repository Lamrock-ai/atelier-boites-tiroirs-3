export function renderFabricationModule(container, project, onChange, onExportSvg, onExportDxf) {
  container.innerHTML = `
    <div style="display:flex; flex-direction:column; gap:12px;">
      <div class="panel-title" style="color:#8ab4f8; margin-bottom:0;">PARAMÈTRES DE PLAQUE</div>
      <div class="field-grid">
        <label>Largeur (mm)<input id="sheetWidth" type="number" min="50" step="10" value="${project.sheet.width}"></label>
        <label>Hauteur (mm)<input id="sheetHeight" type="number" min="50" step="10" value="${project.sheet.height}"></label>
      </div>
      <div class="field-grid">
        <label>Marge bord (mm)<input id="sheetMargin" type="number" min="0" step="1" value="${project.sheet.margin}"></label>
        <label>Espacement (mm)<input id="sheetGap" type="number" min="0" step="1" value="${project.sheet.gap}"></label>
      </div>

      <div class="panel-title" style="color:#8ab4f8; margin-top:6px; margin-bottom:0;">CALQUES LASER & PASSES</div>
      <div id="layers" style="display:flex; flex-direction:column; gap:6px;">
        ${project.laser.layers.map(l => `
          <div class="layer-card" style="border-left: 4px solid ${l.color}; padding:8px; background:#1e1e1e; border-radius:4px; font-size:11px;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
              <b>${l.name} (${l.id})</b>
              <span style="color:${l.color}; font-weight:700;">●</span>
            </div>
            <div style="display:flex; gap:6px; align-items:center;">
              <label style="flex:1;">Vit.<input type="number" class="layer-speed" data-layer="${l.id}" value="${l.speed}" style="width:100%; font-size:10px; padding:2px;"></label>
              <label style="flex:1;">Puiss %<input type="number" class="layer-power" data-layer="${l.id}" value="${l.power}" min="0" max="100" style="width:100%; font-size:10px; padding:2px;"></label>
            </div>
          </div>
        `).join('')}
      </div>

      <div class="panel-title" style="color:#8ab4f8; margin-top:6px; margin-bottom:0;">EXPORTS FABRICATION</div>
      <button id="exportSvgBtn" class="primary" style="width:100%; margin-top:4px;">Exporter SVG (Plaque active)</button>
      <button id="exportDxfBtn" style="width:100%; margin-top:4px;">Exporter DXF (Plaque active)</button>

      <div class="panel-title" style="color:#8ab4f8; margin-top:12px; margin-bottom:0;">OUTILS AVANCÉS & GABARITS</div>
      <div id="advancedToolsDock" style="background:#18202a; border:1px solid #3b4858; border-radius:4px; padding:8px; font-size:11px; color:#aeb9c6;">
        <div style="margin-bottom:4px; font-weight:600; color:#fff;">Fenêtre contextuelle d'outils</div>
        <div>Aucun outil actif. (Prêt pour boîtiers IoT, crémaillères, perçages et charnières souples).</div>
      </div>
    </div>
  `;

  container.querySelectorAll('input').forEach(el => {
    if (el.id && el.id.startsWith('sheet')) {
      el.addEventListener('change', e => onChange(e.target.id, e.target.value));
    }
  });

  container.querySelectorAll('.layer-speed, .layer-power').forEach(input => {
    input.addEventListener('change', e => {
      const layerId = e.target.dataset.layer;
      const val = Number(e.target.value);
      const layer = project.laser.layers.find(l => l.id === layerId);
      if (layer) {
        if (e.target.classList.contains('layer-speed')) layer.speed = val;
        if (e.target.classList.contains('layer-power')) layer.power = val;
        if (onChange) onChange('layer', project.laser.layers);
      }
    });
  });

  const svgBtn = container.querySelector('#exportSvgBtn');
  if (svgBtn && onExportSvg) svgBtn.addEventListener('click', onExportSvg);

  const dxfBtn = container.querySelector('#exportDxfBtn');
  if (dxfBtn && onExportDxf) dxfBtn.addEventListener('click', onExportDxf);
}
