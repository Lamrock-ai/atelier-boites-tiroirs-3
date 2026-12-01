export function renderShell(root) {
  root.innerHTML = `
  <header class="topbar">
    <div class="brand"><span class="brand-mark">A</span><span>ATELIER <b>BOÎTES & TIROIRS</b><small>V3.1 · ARCHITECTURE V5</small></span></div>
    <input id="projectName" class="project-name" value="Nouveau projet" aria-label="Nom du projet">
    <div class="top-actions"><button id="newProject">Nouveau</button><button id="saveProject" class="primary">Enregistrer</button><button id="exportProject">Exporter projet</button><a class="old-link" href="/legacy/atelier-v2.html" target="_blank">Ouvrir version 2</a></div>
  </header>
  <nav class="workspaces" aria-label="Espaces de travail">
    <button class="workspace active" data-page="design">◈ <span>Conception</span></button>
    <button class="workspace" data-page="assembly">▧ <span>Assemblage</span></button>
    <button class="workspace" data-page="fabrication">⌁ <span>Fabrication & Laser</span></button>
    <button class="workspace" data-page="docs">▤ <span>Documentation</span></button>
  </nav>
  <main class="layout">
    <aside class="left-panel" id="leftPanel">
      <div class="panel-title">NAVIGATEUR DU PROJET</div>
      <div class="tree"><div>▾ <b>Projet</b></div><div class="tree-child">▾ Corps principal</div><div class="tree-child indent">◫ Panneaux</div><div class="tree-child indent">▣ Tiroirs</div><div class="tree-child indent">▤ Séparateurs</div><div class="tree-child indent">◉ Perçages</div><div class="tree-child">▾ Opérations</div><div class="tree-child indent">Union</div><div class="tree-child indent">Différence</div></div>
      <div class="panel-title second">PROPRIÉTÉS DU PROJET</div>
      <label>Largeur intérieure (mm)<input id="width" type="number" min="20" value="180"></label>
      <label>Profondeur intérieure (mm)<input id="depth" type="number" min="20" value="140"></label>
      <label>Hauteur intérieure (mm)<input id="height" type="number" min="20" value="150"></label>
      <label>Épaisseur (mm)<input id="thickness" type="number" min="0.5" step="0.1" value="5"></label>
      <label>Kerf (mm)<input id="kerf" type="number" min="0" step="0.05" value="0.1"></label>
    </aside>
    <section class="center" id="centerSection">
      <div class="view-toolbar">
        <div id="pageTitleBar" style="font-weight:700; font-size:13px; color:#fff; display:flex; align-items:center;">CONCEPTION 3D</div>
        <div id="pageSubtitle" style="font-size:11px; color:var(--muted); margin-left:12px;">Construction paramétrique</div>
        <div class="tools" id="viewportTools" style="margin-left:auto;"><button id="viewIso" title="Vue isométrique">ISO</button><button id="viewTop" title="Vue de dessus">Dessus</button><button id="viewFront" title="Vue de face">Face</button><button id="viewRight" title="Vue de droite">Droite</button><button id="viewExplode" title="Vue éclatée style notice de montage">Éclaté ⬌</button><button id="viewFit" title="Cadrer l’objet">Ajuster</button><button id="viewGrid" title="Afficher ou masquer la grille">Grille ✓</button></div>
      </div>
      <div id="centerArea" style="position:relative; width:100%; flex:1; min-height:0; display:flex; flex-direction:column;">
        <div id="viewport" class="viewport" style="width:100%; height:100%; display:block;"></div>
        <div id="paneCut" style="display:none; width:100%; height:100%; overflow:auto; background:#121820; padding:12px; flex-direction:column; gap:10px;">
          <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
            <div id="platesBar" style="display:flex; gap:6px; flex-wrap:wrap;"></div>
            <button id="addPlateBtn" class="mini-btn" title="Ajouter une nouvelle planche" style="padding:4px 8px; background:#252f3b; border:1px solid #3b4858; color:#fff; border-radius:4px; font-size:11px; cursor:pointer;">+ Planche</button>
            <button id="delPlateBtn" class="mini-btn" title="Supprimer la planche active" style="padding:4px 8px; background:#252f3b; border:1px solid #3b4858; color:#fff; border-radius:4px; font-size:11px; cursor:pointer;">Suppr. Planche</button>
            <div id="cadToolbar" style="display:flex; gap:4px; margin-left:12px; background:#18202a; padding:3px 6px; border:1px solid #3b4858; border-radius:4px;">
              <button class="cad-tool active" data-tool="select" title="Outil Sélection & Déplacement fluide (V)" style="background:#087f78; color:#fff; border:0; border-radius:3px; padding:3px 8px; font-size:12px; cursor:pointer;">↖</button>
              <button class="cad-tool" data-tool="rotate" title="Pivoter la pièce sélectionnée de 90° (R)" style="background:#252f3b; color:#fff; border:1px solid #3b4858; border-radius:3px; padding:3px 8px; font-size:12px; cursor:pointer;">⟲</button>
              <button class="cad-tool" data-tool="moveplate" title="Transférer la pièce vers une autre planche (T)" style="background:#252f3b; color:#fff; border:1px solid #3b4858; border-radius:3px; padding:3px 8px; font-size:12px; cursor:pointer;">⇄</button>
              <button class="cad-tool" data-tool="delete" title="Supprimer la pièce de la découpe (Del)" style="background:#252f3b; color:#fff; border:1px solid #3b4858; border-radius:3px; padding:3px 8px; font-size:12px; cursor:pointer;">🗑</button>
              <span style="border-left:1px solid #3b4858; margin:0 2px;"></span>
              <button class="cad-tool" data-tool="grid" title="Magnétisme sur grille / Aimantation" style="background:#252f3b; color:#fff; border:1px solid #3b4858; border-radius:3px; padding:3px 8px; font-size:12px; cursor:pointer;">☷</button>
              <button class="cad-tool" data-tool="measure" title="Outil de mesure linéaire (M)" style="background:#252f3b; color:#fff; border:1px solid #3b4858; border-radius:3px; padding:3px 8px; font-size:12px; cursor:pointer;">📏</button>
            </div>
            <button id="runNestingBtn" class="primary" style="margin-left:auto; padding:5px 12px; background:#087f78; color:#fff; border:0; border-radius:4px; font-size:11px; cursor:pointer;">Relancer l'imbrication</button>
            <div style="display:flex; align-items:center; gap:6px; background:#1b232d; padding:3px 8px; border:1px solid #3b4858; border-radius:4px;">
              <span style="font-size:10px; color:#aeb9c6;">Éclatement :</span>
              <input id="explodeSlider" type="range" min="0" max="100" value="0" style="width:85px; cursor:pointer;">
            </div>
          </div>
          <div id="nestingSummary" class="hint" style="margin:0; padding:8px; background:#1b232d; border-radius:4px; font-size:12px;">Calcul en cours...</div>
          <div style="flex:1; min-height:260px; background:#18202a; border:1px solid #3b4858; border-radius:6px; position:relative; overflow:hidden; display:flex; align-items:center; justify-content:center;">
            <canvas id="nestingCanvas" width="800" height="400" style="width:100%; height:100%; display:block; cursor:grab; object-fit:contain;"></canvas>
          </div>
          <div id="nestingErrors" style="color:#ff6a5c; font-size:11px;"></div>
        </div>
      </div>
      <div class="statusbar"><span id="status">Prêt · aperçu 3D interactif</span><span>UNITÉS : mm</span></div>
    </section>
    <aside class="right-panel" id="rightPanel">
      <div class="panel-title" id="rightPanelTitle">OUTILS</div>
      <div id="toolPanel"></div>
      <div id="contextualDock" style="margin-top:16px; border-top:1px solid #3b4858; padding-top:10px; display:none;">
        <div class="panel-title" style="color:#8ab4f8; margin-bottom:6px;">FENÊTRE CONTEXTUELLE (OUTILS AVANCÉS)</div>
        <div id="contextualContent" style="font-size:11px; color:#aeb9c6; background:#18202a; border:1px solid #3b4858; border-radius:4px; padding:8px;">
          Aucun outil contextuel actif.
        </div>
      </div>
    </aside>
  </main>
  <footer class="bottom-panel"><div class="bottom-head"><b id="bottomTitle">HISTORIQUE / OPÉRATIONS</b><span>Projet paramétrique · aperçu alpha</span></div><div id="bottomContent" class="bottom-content">Aucune opération de construction enregistrée.</div></footer>`;
}
