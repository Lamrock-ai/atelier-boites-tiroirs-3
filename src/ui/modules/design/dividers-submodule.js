export function renderDividersSubmodule(project) {
  return `
    <div data-modes="dividers" style="display: ${project.mode === 'dividers' ? 'block' : 'none'};">
      <div class="field-grid">
        <label>Colonnes<input id="cols" type="number" min="1" max="20" value="${project.construction.cols}"></label>
        <label>Rangées<input id="rows" type="number" min="1" max="20" value="${project.construction.rows}"></label>
      </div>
      <label>Hauteur des séparateurs (mm)<input id="separatorHeight" type="number" min="1" value="${project.construction.separatorHeight}"></label>
      <label class="checkline"><input id="anchor" type="checkbox" ${project.construction.anchor ? 'checked' : ''}> Ancrer les séparateurs dans les parois</label>
      <label class="checkline"><input id="slidingLid" type="checkbox" ${project.construction.slidingLid ? 'checked' : ''}> Ajouter un couvercle coulissant</label>
    </div>
  `;
}
