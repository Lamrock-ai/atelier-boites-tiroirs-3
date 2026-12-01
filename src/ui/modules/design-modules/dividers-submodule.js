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

      <label style="margin-top:8px;">Gabarit mécatronique<select id="mechatronicsPreset">
        <option value="none" ${project.mechatronicsPreset === 'none' ? 'selected' : ''}>Aucun gabarit</option>
        <option value="esp32" ${project.mechatronicsPreset === 'esp32' ? 'selected' : ''}>Boîtier ESP32 DevKit</option>
        <option value="battery18650" ${project.mechatronicsPreset === 'battery18650' ? 'selected' : ''}>Logement Accu 18650</option>
      </select></label>

      <label class="checkline" style="margin-top:6px;"><input id="livingHinge" type="checkbox" ${project.livingHinge ? 'checked' : ''}> Activer Charnière souple (Living Hinge)</label>
    </div>
  `;
}
