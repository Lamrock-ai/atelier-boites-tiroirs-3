export function renderSlidesSubmodule(project) {
  return `
    <div data-modes="slides" style="display: ${project.mode === 'slides' ? 'block' : 'none'};">
      <label>Niveaux coulissants<input id="slideLevels" type="number" min="1" max="12" value="${project.construction.slideLevels}"></label>
    </div>
  `;
}
