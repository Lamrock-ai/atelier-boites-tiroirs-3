export function renderAdvancedDesignSubmodule(project) {
  return `
    <div style="margin-top:12px; border-top:1px solid #3b4858; padding-top:10px;">
      <div class="panel-title" style="margin-bottom:6px;">OPTIONS AVANCÉES (V3.1)</div>
      
      <label>Texte de gravure façade<input id="engraveText" type="text" value="${project.engraveText || ''}" placeholder="Ex: ATELIER M3"></label>
      
      <label>Gabarit mécatronique<select id="mechatronicsPreset">
        <option value="none" ${project.mechatronicsPreset === 'none' ? 'selected' : ''}>Aucun gabarit</option>
        <option value="esp32" ${project.mechatronicsPreset === 'esp32' ? 'selected' : ''}>Boîtier ESP32 DevKit</option>
        <option value="battery18650" ${project.mechatronicsPreset === 'battery18650' ? 'selected' : ''}>Logement Accu 18650</option>
      </select></label>

      <label class="checkline"><input id="livingHinge" type="checkbox" ${project.livingHinge ? 'checked' : ''}> Activer Charnière souple (Living Hinge)</label>
      
      <label class="checkline"><input id="collisionCheck" type="checkbox" ${project.collisionCheck !== false ? 'checked' : ''}> Simulation anti-collision 3D</label>
    </div>
  `;
}
