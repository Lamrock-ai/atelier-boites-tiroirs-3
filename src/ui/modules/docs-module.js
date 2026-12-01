export function renderDocsModule(container, project, currentModel, onExportJson) {
  const panelsHtml = currentModel ? `
    <p style="margin-bottom:8px; font-weight:600;">Nomenclature complète et plan de débit :</p>
    <table style="width:100%; border-collapse:collapse; font-size:12px; margin-bottom:12px;">
      <tr style="background:#222; text-align:left;">
        <th style="padding:6px; border:1px solid #444;">Référence / Nom</th>
        <th style="padding:6px; border:1px solid #444;">Qté</th>
        <th style="padding:6px; border:1px solid #444;">Dimensions (mm)</th>
        <th style="padding:6px; border:1px solid #444;">Matière</th>
      </tr>
      ${currentModel.panels.map(p => `
        <tr style="border-bottom:1px solid #333;">
          <td style="padding:6px; border:1px solid #444;"><b>${p.name}</b><br><span style="color:#aaa; font-size:10px;">${p.id}</span></td>
          <td style="padding:6px; border:1px solid #444; text-align:center;">${p.count}</td>
          <td style="padding:6px; border:1px solid #444;">${p.w} × ${p.h}</td>
          <td style="padding:6px; border:1px solid #444;">${project.material.thickness} mm</td>
        </tr>
      `).join('')}
    </table>
  ` : '<p class="hint">Modèle non généré.</p>';

  container.innerHTML = `
    <div id="partsList">${panelsHtml}</div>
    <button id="exportJsonFromDocs" class="primary" style="margin-top:10px; width:100%;">Exporter le projet (JSON)</button>
  `;

  const btn = container.querySelector('#exportJsonFromDocs');
  if (btn && onExportJson) btn.addEventListener('click', onExportJson);
}
