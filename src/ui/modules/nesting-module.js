export function renderNestingModule(container, project, onChange) {
  container.innerHTML = `
    <div class="field-grid">
      <label>Largeur plaque (mm)<input id="sheetWidth" type="number" min="50" step="10" value="${project.sheet.width}"></label>
      <label>Hauteur plaque (mm)<input id="sheetHeight" type="number" min="50" step="10" value="${project.sheet.height}"></label>
    </div>
    <div class="field-grid">
      <label>Marge bord (mm)<input id="sheetMargin" type="number" min="0" step="1" value="${project.sheet.margin}"></label>
      <label>Espacement pièce (mm)<input id="sheetGap" type="number" min="0" step="1" value="${project.sheet.gap}"></label>
    </div>
    <button id="runNestingBtn" class="primary" style="margin-top:12px; width:100%;">Relancer l'imbrication automatique</button>
    <div style="display:flex; gap:6px; margin-top:8px;">
      <button id="addPlateBtn" class="mini-btn" style="flex:1;">+ Planche</button>
      <button id="delPlateBtn" class="mini-btn" style="flex:1;">Suppr. Planche</button>
    </div>
    <div id="platesBar" class="plates-bar" style="margin-top:10px; display:flex; gap:6px; flex-wrap:wrap;"></div>
    <div id="nestingSummary" class="hint" style="margin-top:8px;">Calcul en cours...</div>
    <div class="view-bar" style="margin-top:6px; display:flex; justify-content:space-between; align-items:center;">
      <label><input id="iEngrave" type="checkbox" checked> Afficher les gravures</label>
    </div>
    <div id="nestingErrors" style="margin-top:8px; color:#ff5555; font-size:12px;"></div>
  `;

  container.querySelectorAll('input').forEach(el => {
    el.addEventListener('change', e => onChange(e.target.id, e.target.type === 'checkbox' ? e.target.checked : e.target.value));
  });
}
