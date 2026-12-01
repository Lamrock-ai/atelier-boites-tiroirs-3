export function renderLaserModule(container, project, onChange, onExportSvg, onExportDxf) {
  container.innerHTML = `
    <div id="layers">
      ${project.laser.layers.map(l => `
        <div class="layer-card" style="border-left: 4px solid ${l.color}; padding:8px; margin-bottom:6px; background:#1e1e1e; border-radius:4px;">
          <b>${l.name} (${l.id})</b> : ${l.speed} mm/min, ${l.power}% puissance, ${l.passes} passe(s)
        </div>
      `).join('')}
    </div>
    <p class="hint">Les couleurs identifient les opérations. Vitesses et puissances à valider sur la machine réelle.</p>
    <button id="exportSvgBtn" style="margin-top:10px; width:100%;">Exporter SVG plaque active</button>
    <button id="exportDxfBtn" style="margin-top:6px; width:100%;">Exporter DXF plaque active</button>
  `;

  const svgBtn = container.querySelector('#exportSvgBtn');
  if (svgBtn && onExportSvg) svgBtn.addEventListener('click', onExportSvg);

  const dxfBtn = container.querySelector('#exportDxfBtn');
  if (dxfBtn && onExportDxf) dxfBtn.addEventListener('click', onExportDxf);
}
