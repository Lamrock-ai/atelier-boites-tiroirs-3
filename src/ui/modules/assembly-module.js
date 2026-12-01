import { describeBoolean } from '../../geometry/boolean-kernel.js';

export function renderAssemblyModule(container, project, onChange) {
  container.innerHTML = `
    <label>Opération<select id="booleanOp">
      <option value="union">Union</option>
      <option value="difference">Différence</option>
      <option value="intersection">Intersection</option>
      <option value="split">Split</option>
    </select></label>
    <p id="booleanDescription">${describeBoolean('union')}</p>
    <p class="hint">Le noyau Manifold est préparé pour les opérations booléennes avancées.</p>
  `;

  const opSelect = container.querySelector('#booleanOp');
  if (opSelect) {
    opSelect.addEventListener('change', e => {
      const desc = container.querySelector('#booleanDescription');
      if (desc) desc.textContent = describeBoolean(e.target.value);
    });
  }
}
