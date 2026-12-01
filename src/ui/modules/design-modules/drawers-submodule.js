export function renderDrawersSubmodule(project) {
  return `
    <div data-modes="drawers" style="display: ${project.mode === 'drawers' ? 'block' : 'none'};">
      <div class="field-grid">
        <label>Colonnes tiroirs<input id="drawerCols" type="number" min="1" max="6" value="${project.construction.drawerCols}"></label>
        <label>Étages tiroirs<input id="drawerRows" type="number" min="1" max="10" value="${project.construction.drawerRows}"></label>
      </div>
      <label>Jeu tiroir (mm)<input id="clearance" type="number" min="0" step="0.1" value="${project.construction.clearance}"></label>
      <label>Type de glissières caisson<select id="slideStyle">
        <option value="cleat" ${project.construction.slideStyle === 'cleat' ? 'selected' : ''}>Tasseaux horizontaux pleins (tablettes)</option>
        <option value="cleat-partial" ${project.construction.slideStyle === 'cleat-partial' ? 'selected' : ''}>Tasseaux horizontaux (largeur au choix, tenons)</option>
        <option value="groove" ${project.construction.slideStyle === 'groove' ? 'selected' : ''}>Rainures latérales par tenons</option>
      </select></label>
      <label data-cleat-width-group style="display: ${project.construction.slideStyle === 'cleat-partial' ? 'block' : 'none'}; margin-top:6px;">Largeur du tasseau (mm)<input id="cleatWidth" type="number" min="10" max="100" value="${project.construction.cleatWidth || 20}"></label>
      <label>Style de façade<select id="frontStyle">
        <option value="inset" ${project.construction.frontStyle === 'inset' ? 'selected' : ''}>Encastrée (laisse voir l'espace)</option>
        <option value="overlay" ${project.construction.frontStyle === 'overlay' ? 'selected' : ''}>Recouvrante (comble l'espace)</option>
      </select></label>

      <label style="margin-top:8px;">Gravure textuelle façade<input id="engraveText" type="text" value="${project.engraveText || ''}" placeholder="Ex: TIROIR A1"></label>

      <label class="checkline" style="margin-top:6px;"><input id="collisionCheck" type="checkbox" ${project.collisionCheck !== false ? 'checked' : ''}> Simulation d'interférences 3D</label>
    </div>
  `;
}
