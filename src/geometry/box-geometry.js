const BoxGeo = (function () {
    "use strict";
    var EPS = 1e-6;
    function r4(v) { return Math.round(v * 1e4) / 1e4; }

    function clean(raw) {
      var p = (raw || []).map(function (q) { return [r4(q[0]), r4(q[1])]; });
      var changed = true;
      while (changed) {
        changed = false;
        var out = [];
        for (var i = 0; i < p.length; i++) {
          var l = out[out.length - 1];
          if (!l || Math.abs(l[0] - p[i][0]) > EPS || Math.abs(l[1] - p[i][1]) > EPS) out.push(p[i]);
        }
        while (out.length > 1 &&
          Math.abs(out[0][0] - out[out.length - 1][0]) <= EPS &&
          Math.abs(out[0][1] - out[out.length - 1][1]) <= EPS) out.pop();
        var n = out.length;
        for (var j = 0; j < n && n >= 3; j++) {
          var A = out[(j + n - 1) % n], B = out[j], C = out[(j + 1) % n];
          var cross = (B[0] - A[0]) * (C[1] - B[1]) - (B[1] - A[1]) * (C[0] - B[0]);
          if (Math.abs(cross) < EPS) { out.splice(j, 1); changed = true; break; }
        }
        p = out;
      }
      return p;
    }

    function rectOutline(w, h, e) {
      var edges = e || {};
      var pts = [];
      function add(sx, sy, dx, dy, nx, ny, L, iv, rev) {
        var list = (iv || []).slice();
        if (rev) {
          list = list.map(function (s) { return { a: L - s.b, b: L - s.a, d: s.d }; }).reverse();
        }
        pts.push([sx, sy]);
        list.forEach(function (s) {
          var ax = sx + dx * s.a, ay = sy + dy * s.a;
          var bx = sx + dx * s.b, by = sy + dy * s.b;
          var ox = -nx * s.d, oy = -ny * s.d;
          pts.push([ax, ay], [ax + ox, ay + oy], [bx + ox, by + oy], [bx, by]);
        });
      }
      add(0, 0, 1, 0, 0, -1, w, edges.bottom, false);
      add(w, 0, 0, 1, 1, 0, h, edges.right, false);
      add(w, h, -1, 0, 0, 1, w, edges.top, true);
      add(0, h, 0, -1, -1, 0, h, edges.left, true);
      return clean(pts);
    }

    function rectHole(x0, y0, x1, y1) {
      return clean([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
    }

    function fingerHole(x0, y0, x1, y1, kerf) {
      var k2 = (kerf || 0) / 2;
      return rectHole(x0 + k2, y0 + k2, x1 - k2, y1 - k2);
    }

    function circleHole(cx, cy, diameter, segments) {
      var r = diameter / 2, n = Math.max(16, segments || 32), pts = [];
      for (var i = 0; i < n; i++) {
        var a = Math.PI * 2 * i / n;
        pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
      }
      return clean(pts);
    }

    function oddCount(L, target, T) {
      var t = Math.max(4, target || 12);
      var n = 2 * Math.floor(Math.max(t, L) / t / 2) + 1;
      if (n < 3) n = 3;
      while (n > 3 && L / n < Math.max(2, T * 1.2)) n -= 2;
      return n;
    }

    function fingers(off, L, N, par, depth, kerf) {
      if (!L || L <= 0 || !N || N < 1) return [];
      var f = L / N, out = [], k2 = (kerf || 0) / 2;
      for (var i = 0; i < N; i++) {
        if (i % 2 !== par) continue;
        var a = off + i * f, b = a + f;
        if (depth > 0) {
          if (i > 0) a += k2;
          if (i < N - 1) b -= k2;
        } else if (depth < 0) {
          if (i > 0) a -= k2;
          if (i < N - 1) b += k2;
        }
        if (b - a > 0.2) out.push({ a: a, b: b, d: depth });
      }
      return out;
    }

    function bbox(pts) {
      var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      pts.forEach(function (q) {
        if (q[0] < x0) x0 = q[0];
        if (q[0] > x1) x1 = q[0];
        if (q[1] < y0) y0 = q[1];
        if (q[1] > y1) y1 = q[1];
      });
      return { minx: x0, miny: y0, maxx: x1, maxy: y1, w: x1 - x0, h: y1 - y0 };
    }

    function makePanel(id, name, count, w, h, edges, holes, engrave) {
      var outline = rectOutline(Math.max(1, w), Math.max(1, h), edges || {});
      var bb = bbox(outline);
      return {
        id: id,
        name: name,
        count: Math.max(1, Math.round(count || 1)),
        outline: outline,
        holes: (holes || []).filter(function (hl) { return hl && hl.length >= 3; }),
        engrave: engrave || [],
        minx: bb.minx,
        miny: bb.miny,
        maxx: bb.maxx,
        maxy: bb.maxy,
        w: bb.w,
        h: bb.h
      };
    }

    function validate(p) {
      var T = p.T;
      if (!(p.W > 0 && p.D > 0 && p.H > 0)) return "Les dimensions intérieures doivent être positives.";
      if (!(T >= 0.5 && T <= 25)) return "L'épaisseur doit être comprise entre 0,5 et 25 mm.";
      if (!(p.kerf >= 0 && p.kerf < T / 2)) return "Le kerf doit être inférieur à la moitié de l'épaisseur.";
      if (!(p.finger >= 2 * T)) return "Le tenon visé doit mesurer au moins 2 × l'épaisseur.";
      if (!(p.sheetW > 20 && p.sheetH > 20)) return "Indiquez des dimensions de planche valides.";

      if (p.mode === "dividers") {
        if (!(p.cols >= 1 && p.rows >= 1 && p.cols <= 20 && p.rows <= 20)) return "Colonnes et rangées entre 1 et 20.";
        if (!(p.Hd > 2 * T && p.Hd <= p.H + 1e-9)) return "Hauteur des séparateurs : entre 2×T et H.";
        var c = (p.W - (p.cols - 1) * T) / p.cols;
        var d = (p.D - (p.rows - 1) * T) / p.rows;
        if (c < 4 || d < 4) return "Compartiments trop étroits (< 4 mm) : réduisez colonnes/rangées ou agrandissez la boîte.";
      } else if (p.mode === "drawers") {
        if (!(p.dCols >= 1 && p.dRows >= 1 && p.dCols <= 6 && p.dRows <= 10)) return "Colonnes (1..6) et étages (1..10) de tiroirs invalides.";
        var slotH = (p.H - (p.dRows - 1) * T) / p.dRows;
        var drawerH = slotH - p.clearance * 2;
        if (drawerH < 3 * T + 4) return "Hauteur utile par tiroir insuffisante : augmentez H ou réduisez les étages.";
        var slotW = (p.W - (p.dCols - 1) * T) / p.dCols;
        if (slotW - p.clearance * 2 < 20) return "Largeur par tiroir insuffisante : augmentez W ou réduisez les colonnes.";
        if (p.drawerHandle === "knob" && !(p.drawerHandleDiameter >= 2 && p.drawerHandleDiameter <= 12)) return "Le diamètre du trou de fixation doit être compris entre 2 et 12 mm.";
        if (p.drawerHandle === "finger" && Math.min(slotW - p.clearance * 2, drawerH) < 29) return "Façade trop petite pour un trou de préhension de 25 mm.";
        if (p.drawerDividers) {
          var innerW = Math.max(8, slotW - p.clearance * 2 - 2 * T);
          var innerD = Math.max(8, p.D - p.clearance - 2 * T);
          var dc = (innerW - (p.ddCols - 1) * T) / p.ddCols;
          var dd = (innerD - (p.ddRows - 1) * T) / p.ddRows;
          if (dc < 4 || dd < 4) return "Compartiments intérieurs de tiroir trop étroits (< 4 mm).";
        }
      } else if (p.mode === "slides") {
        if (!(p.slideLevels >= 1 && p.slideLevels <= 12)) return "Nombre de niveaux de glissières entre 1 et 12.";
        if (p.H / p.slideLevels < T * 2.5) return "Hauteur par niveau de glissière trop faible : augmentez H ou réduisez les niveaux.";
      }
      return null;
    }

    function build(p) {
      var T = p.T, k = p.kerf, W = p.W, D = p.D, H = p.H;
      var X = W + 2 * T, Y = D + 2 * T, Z = H + 2 * T;
      var panels = [];
      var Nv = oddCount(Z, p.finger, T);
      var Nw = oddCount(W, p.finger, T);
      var Nd = oddCount(D, p.finger, T);
      var half = (T - k) / 2;

      var stackTop = Math.max(0, Math.round(p.stackTop || 0));
      var stackBot = Math.max(0, Math.round(p.stackBot || 0));
      var stackSide = Math.max(0, Math.round(p.stackSide || 0));
      var stackCount = (1 + stackTop + stackBot) * (1 + stackSide);
      var sharedStack = p.stackMode === "shared" && stackCount > 1;

      var c = W, d = D, anchor = false;
      var drawerOuter = null, drawerInner = null, ddCols = 1, ddRows = 1;
      var drawerSlots = [];
      var slideLevelsMeta = [];

      if (p.mode === "dividers") {
        var cols = p.cols, rows = p.rows, Hd = p.Hd;
        c = (W - (cols - 1) * T) / cols;
        d = (D - (rows - 1) * T) / rows;
        anchor = !!p.anchor && (Hd - 2 * T >= T);

        panels.push(makePanel("fond", "Fond", stackCount, W, D, {
          bottom: fingers(0, W, Nw, 0, -T, k),
          top: fingers(0, W, Nw, 0, -T, k),
          left: fingers(0, D, Nd, 0, -T, k),
          right: fingers(0, D, Nd, 0, -T, k)
        }, []));

        var holesFB = [];
        if (anchor) {
          for (var i = 1; i < cols; i++) {
            var cx = T + i * c + (i - 1) * T + T / 2;
            holesFB.push(fingerHole(cx - half, T, cx + half, T + Hd, k));
          }
        }
        panels.push(makePanel("paroi-av-ar", "Paroi avant / arrière", 2 * stackCount, X, Z, {
          bottom: fingers(T, W, Nw, 0, T, k),
          top: fingers(T, W, Nw, 0, T, k),
          left: fingers(0, Z, Nv, 1, T, k),
          right: fingers(0, Z, Nv, 1, T, k)
        }, holesFB));

        var holesLR = [];
        if (anchor) {
          for (var j = 1; j < rows; j++) {
            var cy = T + j * d + (j - 1) * T + T / 2;
            holesLR.push(fingerHole(cy - half, T, cy + half, T + Hd, k));
          }
        }
        if (p.slidingLid) {
          var grooveZ0 = T + H - T;
          var grooveZ1 = T + H;
          holesLR.push(rectHole(0, grooveZ0 + k / 2, D + T, grooveZ1 - k / 2));
        }
        panels.push(makePanel("paroi-g-d", "Paroi gauche / droite", 2 * stackCount, Y, Z, {
          bottom: fingers(T, D, Nd, 0, T, k),
          top: fingers(T, D, Nd, 0, T, k),
          left: fingers(0, Z, Nv, 0, T, k),
          right: fingers(0, Z, Nv, 0, T, k)
        }, holesLR));

        function sideTabs() {
          return anchor ? [{ a: k / 2, b: Hd - k / 2, d: -T }] : [];
        }
        if (cols > 1) {
          var slotsA = [];
          for (var r = 1; r < rows; r++) {
            var ca = r * d + (r - 1) * T + T / 2;
            slotsA.push({ a: ca - half, b: ca + half, d: Hd / 2 });
          }
          panels.push(makePanel("sep-col", "Séparateur de colonne", (cols - 1) * stackCount, D, Hd, {
            bottom: [], top: slotsA, left: sideTabs(), right: sideTabs()
          }, []));
        }
        if (rows > 1) {
          var slotsB = [];
          for (var q = 1; q < cols; q++) {
            var cb = q * c + (q - 1) * T + T / 2;
            slotsB.push({ a: cb - half, b: cb + half, d: Hd / 2 });
          }
          panels.push(makePanel("sep-rang", "Séparateur de rangée", (rows - 1) * stackCount, W, Hd, {
            bottom: slotsB, top: [], left: sideTabs(), right: sideTabs()
          }, []));
        }
        if (p.slidingLid) {
          var lidW = W + T;
          var lidD = D + T * 0.6;
          panels.push(makePanel("couvercle", "Couvercle coulissant", stackCount, lidW, lidD, {}, []));
        }
      } else if (p.mode === "drawers") {
        var dCols = p.dCols, dRows = p.dRows, cl = p.clearance;
        var grooveMode = p.slideStyle === "groove";
        var slotW = (W - (dCols - 1) * T) / dCols;
        var slotH = (H - (dRows - 1) * T) / dRows;
        var drwOuterW = Math.max(16, slotW - 2 * cl);
        var drwOuterD = Math.max(16, D - cl);
        var drwOuterH = Math.max(12, slotH - 2 * cl);
        drawerOuter = { w: drwOuterW, d: drwOuterD, h: drwOuterH };

        var drwInnerW = Math.max(8, drwOuterW - 2 * T);
        var drwInnerD = Math.max(8, drwOuterD - 2 * T);
        var drwInnerH = Math.max(6, drwOuterH - T);
        drawerInner = { w: drwInnerW, d: drwInnerD, h: drwInnerH };

        panels.push(makePanel("caisson-fond-haut", "Fond & plafond caisson", 2 * stackCount, X, Y, {
          bottom: fingers(T, W, Nw, 0, T, k),
          top: fingers(T, W, Nw, 0, T, k),
          left: fingers(T, D, Nd, 0, T, k),
          right: fingers(T, D, Nd, 0, T, k)
        }, []));

        var sideHoles = [];
        var shelfCols = dCols - 1;
        var shelfRows = p.slideStyle === "cleat" ? (dRows - 1) : 0;
        var drawerSlots = [];
        var slideLevelsMeta = [];

        for (var rIdx = 0; rIdx < dRows; rIdx++) {
          var zSlotBase = T + rIdx * (slotH + T);
          var zDrwBase = zSlotBase + cl;
          var zDrwTop = zDrwBase + drwOuterH;
          for (var cIdx = 0; cIdx < dCols; cIdx++) {
            var xSlotBase = T + cIdx * (slotW + T);
            var xDrwBase = xSlotBase + cl;
            drawerSlots.push({
              col: cIdx,
              row: rIdx,
              x0: xDrwBase,
              x1: xDrwBase + drwOuterW,
              y0: T,
              y1: T + drwOuterD,
              z0: zDrwBase,
              z1: zDrwTop
            });
            if (grooveMode) {
              if (cIdx === 0) {
                sideHoles.push(rectHole(T, zDrwBase + k / 2, T + drwOuterD, zDrwTop - k / 2));
              }
              if (cIdx === dCols - 1) {
                sideHoles.push(rectHole(T, zDrwBase + k / 2, T + drwOuterD, zDrwTop - k / 2));
              }
            }
          }
          if (p.slideStyle === "cleat" && !grooveMode && rIdx < dRows - 1) {
            slideLevelsMeta.push({ zCleat0: zDrwTop, zCleat1: zDrwTop + T });
          }
        }

        panels.push(makePanel("caisson-joue", "Joue gauche / droite caisson", 2 * stackCount, Y, H, {
          bottom: fingers(T, D, Nd, 0, T, k),
          top: fingers(T, D, Nd, 0, T, k),
          left: fingers(0, H, oddCount(H, p.finger, T), 0, T, k),
          right: fingers(0, H, oddCount(H, p.finger, T), 0, T, k)
        }, sideHoles));

        panels.push(makePanel("caisson-fond-ar", "Fond arrière caisson", stackCount, W, H, {
          bottom: fingers(0, W, Nw, 0, T, k),
          top: fingers(0, W, Nw, 0, T, k),
          left: fingers(0, H, oddCount(H, p.finger, T), 1, T, k),
          right: fingers(0, H, oddCount(H, p.finger, T), 1, T, k)
        }, []));

        if (p.slideStyle === "cleat" || p.slideStyle === "cleat-partial") {
          panels.push(makePanel("etagere-hor", "Étagère horizontale caisson", shelfRows * stackCount, W, D, {
            bottom: fingers(0, W, Nw, 0, -T, k),
            top: fingers(0, W, Nw, 0, -T, k),
            left: fingers(0, D, Nd, 0, -T, k),
            right: fingers(0, D, Nd, 0, -T, k)
          }, []));
        }

        if (shelfCols > 0) {
          panels.push(makePanel("montant-vert", "Montant vertical caisson", shelfCols * stackCount, D, H, {
            bottom: fingers(0, D, Nd, 0, -T, k),
            top: fingers(0, D, Nd, 0, -T, k),
            left: fingers(0, H, oddCount(H, p.finger, T), 0, -T, k),
            right: fingers(0, H, oddCount(H, p.finger, T), 0, -T, k)
          }, []));
        }

        if ((p.slideStyle === "cleat" || p.slideStyle === "cleat-partial") && !grooveMode && slideLevelsMeta.length > 0) {
          const cleatW = p.slideStyle === "cleat-partial" ? (p.cleatWidth || 20) : (D * 0.85);
          panels.push(makePanel("tasseau-glissiere", "Tasseau de glissière", slideLevelsMeta.length * 2 * stackCount, cleatW, T, {}, []));
        }

        var totalDrawers = dCols * dRows * stackCount;
        var frontW = p.frontStyle === "overlay" ? drwOuterW + 2 * T : drwOuterW;
        var frontH = p.frontStyle === "overlay" ? drwOuterH + T : drwOuterH;

        var facadeHoles = [];
        if (p.drawerHandle === "finger") {
          facadeHoles.push(circleHole(frontW / 2, frontH / 2, 25, 40));
        } else if (p.drawerHandle === "knob") {
          facadeHoles.push(circleHole(frontW / 2, frontH / 2, p.drawerHandleDiameter || 4.5, 32));
        }
        panels.push(makePanel("tiroir-facade", "Façade de tiroir", totalDrawers, frontW, frontH, {
          bottom: fingers(0, drwOuterW, oddCount(drwOuterW, p.finger, T), 0, -T, k),
          left: fingers(0, drwOuterH, oddCount(drwOuterH, p.finger, T), 0, -T, k),
          right: fingers(0, drwOuterH, oddCount(drwOuterH, p.finger, T), 0, -T, k),
          top: []
        }, facadeHoles));

        panels.push(makePanel("tiroir-arriere", "Arrière de tiroir", totalDrawers, drwOuterW, drwOuterH, {
          bottom: fingers(0, drwOuterW, oddCount(drwOuterW, p.finger, T), 0, -T, k),
          left: fingers(0, drwOuterH, oddCount(drwOuterH, p.finger, T), 0, -T, k),
          right: fingers(0, drwOuterH, oddCount(drwOuterH, p.finger, T), 0, -T, k),
          top: []
        }, []));

        var drwSideTabs = grooveMode
          ? [{ a: 0, b: drwOuterD, d: -Math.min(T, cl * 0.85 + k / 2) }]
          : (p.slideStyle === "cleat" || p.slideStyle === "cleat-partial" ? [{ a: 0, b: drwOuterD, d: T }] : []);
        panels.push(makePanel("tiroir-cote", "Côté de tiroir", totalDrawers * 2, drwOuterD, drwOuterH, {
          bottom: fingers(0, drwOuterD, oddCount(drwOuterD, p.finger, T), 0, -T, k),
          left: fingers(0, drwOuterH, oddCount(drwOuterH, p.finger, T), 1, T, k),
          right: fingers(0, drwOuterH, oddCount(drwOuterH, p.finger, T), 1, T, k),
          top: drwSideTabs
        }, []));

        panels.push(makePanel("tiroir-fond", "Fond de tiroir", totalDrawers, drwInnerW, drwInnerD, {
          bottom: fingers(0, drwInnerW, oddCount(drwInnerW, p.finger, T), 0, -T, k),
          top: fingers(0, drwInnerW, oddCount(drwInnerW, p.finger, T), 0, -T, k),
          left: fingers(0, drwInnerD, oddCount(drwInnerD, p.finger, T), 0, -T, k),
          right: fingers(0, drwInnerD, oddCount(drwInnerD, p.finger, T), 0, -T, k)
        }, []));

        if (p.drawerDividers) {
          ddCols = Math.max(1, Math.round(p.ddCols || 1));
          ddRows = Math.max(1, Math.round(p.ddRows || 1));
          var ddH = p.ddH && p.ddH > 0 ? Math.min(drwInnerH, p.ddH) : drwInnerH;
          var dcW = (drwInnerW - (ddCols - 1) * T) / ddCols;
          var ddD = (drwInnerD - (ddRows - 1) * T) / ddRows;
          var dAnchor = !!p.drawerAnchor && (ddH - 2 * T >= T);
          var dSideTab = dAnchor ? [{ a: k / 2, b: ddH - k / 2, d: -T }] : [];

          if (ddCols > 1) {
            var dSlotsCol = [];
            for (var dr = 1; dr < ddRows; dr++) {
              var dca = dr * ddD + (dr - 1) * T + T / 2;
              dSlotsCol.push({ a: dca - half, b: dca + half, d: ddH / 2 });
            }
            panels.push(makePanel("tiroir-sep-col", "Séparateur tiroir (colonne)", (ddCols - 1) * totalDrawers, drwInnerD, ddH, {
              bottom: [], top: dSlotsCol, left: dSideTab, right: dSideTab
            }, []));
          }
          if (ddRows > 1) {
            var dSlotsRow = [];
            for (var dq = 1; dq < ddCols; dq++) {
              var dcb = dq * dcW + (dq - 1) * T + T / 2;
              dSlotsRow.push({ a: dcb - half, b: dcb + half, d: ddH / 2 });
            }
            panels.push(makePanel("tiroir-sep-rang", "Séparateur tiroir (rangée)", (ddRows - 1) * totalDrawers, drwInnerW, ddH, {
              bottom: dSlotsRow, top: [], left: dSideTab, right: dSideTab
            }, []));
          }
        }
      } else {
        var levels = Math.max(1, Math.round(p.slideLevels || 1));
        var pitchZ = H / levels;
        for (var lv = 0; lv < levels; lv++) {
          slideLevelsMeta.push({
            index: lv,
            zBase: T + lv * pitchZ + pitchZ * 0.5
          });
        }

        panels.push(makePanel("gliss-fond", "Fond", stackCount, W, D, {
          bottom: fingers(0, W, Nw, 0, -T, k),
          top: fingers(0, W, Nw, 0, -T, k),
          left: fingers(0, D, Nd, 0, -T, k),
          right: fingers(0, D, Nd, 0, -T, k)
        }, []));

        panels.push(makePanel("gliss-av-ar", "Paroi avant / arrière", 2 * stackCount, X, Z, {
          bottom: fingers(T, W, Nw, 0, T, k),
          top: fingers(T, W, Nw, 0, T, k),
          left: fingers(0, Z, Nv, 1, T, k),
          right: fingers(0, Z, Nv, 1, T, k)
        }, []));

        var glHoles = [];
        if (p.slideMode === "slot") {
          slideLevelsMeta.forEach(function (sl) {
            glHoles.push(rectHole(T, sl.zBase - T / 2 + k / 2, T + D, sl.zBase + T / 2 - k / 2));
          });
        }
        panels.push(makePanel("gliss-joue", "Joue gauche / droite", 2 * stackCount, Y, Z, {
          bottom: fingers(T, D, Nd, 0, T, k),
          top: fingers(T, D, Nd, 0, T, k),
          left: fingers(0, Z, Nv, 0, T, k),
          right: fingers(0, Z, Nv, 0, T, k)
        }, glHoles));

        if (p.slideMode === "cleat") {
          panels.push(makePanel("gliss-rail", "Rail / tasseau glissière", levels * 2 * stackCount, D * 0.9, T, {}, []));
        }

        if (p.slideTrays) {
          var trayW = Math.max(12, W - 2 * T - 1);
          var trayD = Math.max(12, D - T);
          panels.push(makePanel("plateau-coul", "Plateau coulissant", levels * stackCount, trayW, trayD, {}, []));
        }
      }

      return {
        panels: panels,
        X: X,
        Y: Y,
        Z: Z,
        c: c,
        d: d,
        anchor: anchor,
        drawerOuter: drawerOuter,
        drawerInner: drawerInner,
        ddCols: ddCols,
        ddRows: ddRows,
        drawerSlots: drawerSlots,
        slideLevelsMeta: slideLevelsMeta,
        stackCount: stackCount,
        sharedStack: sharedStack
      };
    }

    function solids(p, m) {
      var T = p.T, X = m.X, Y = m.Y, Z = m.Z;
      var boxes = [];

      function addBox(kind, x0, y0, z0, x1, y1, z1, glass, extra) {
        if (x1 <= x0 + 1e-6 || y1 <= y0 + 1e-6 || z1 <= z0 + 1e-6) return;
        var b = { kind: kind, x0: x0, y0: y0, z0: z0, x1: x1, y1: y1, z1: z1, glass: !!glass };
        if (extra) {
          for (var key in extra) b[key] = extra[key];
        }
        boxes.push(b);
      }

      var topN = Math.max(0, Math.round(p.stackTop || 0));
      var botN = Math.max(0, Math.round(p.stackBot || 0));
      var sideN = Math.max(0, Math.round(p.stackSide || 0));
      var shared = m.sharedStack;
      var stepX = shared ? (X - T) : (X + 6);
      var stepZ = shared ? (Z - T) : (Z + 6);

      for (var sx = 0; sx <= sideN; sx++) {
        for (var sz = -botN; sz <= topN; sz++) {
          var ox = sx * stepX;
          var oy = 0;
          var oz = sz * stepZ;

          if (p.mode === "dividers") {
            addBox("fond", ox + T, oy + T, oz, ox + X - T, oy + Y - T, oz + T, false);
            addBox("av", ox, oy, oz, ox + X, oy + T, oz + Z, true);
            addBox("ar", ox, oy + Y - T, oz, ox + X, oy + Y, oz + Z, false);
            addBox("g", ox, oy + T, oz, ox + T, oy + Y - T, oz + Z, false);
            addBox("d", ox + X - T, oy + T, oz, ox + X, oy + Y - T, oz + Z, true);

            var Hd = p.Hd;
            var ys = [], xs = [];
            for (var j = 1; j < p.rows; j++) ys.push(oy + T + j * m.d + (j - 1) * T);
            for (var i = 1; i < p.cols; i++) xs.push(ox + T + i * m.c + (i - 1) * T);

            for (i = 0; i < xs.length; i++) {
              var curY = oy + T;
              for (j = 0; j < ys.length; j++) {
                if (ys[j] > curY + 1e-6) addBox("sep", xs[i], curY, oz + T, xs[i] + T, ys[j], oz + T + Hd, false);
                addBox("sep", xs[i], ys[j], oz + T, xs[i] + T, ys[j] + T, oz + T + Hd, false);
                curY = ys[j] + T;
              }
              if (oy + Y - T > curY + 1e-6) addBox("sep", xs[i], curY, oz + T, xs[i] + T, oy + Y - T, oz + T + Hd, false);
            }

            for (j = 0; j < ys.length; j++) {
              var curX = ox + T;
              for (i = 0; i < xs.length; i++) {
                if (xs[i] > curX + 1e-6) addBox("sep", curX, ys[j], oz + T, xs[i], ys[j] + T, oz + T + Hd, false);
                curX = xs[i] + T;
              }
              if (ox + X - T > curX + 1e-6) addBox("sep", curX, ys[j], oz + T, ox + X - T, ys[j] + T, oz + T + Hd, false);
            }

            if (p.slidingLid) {
              addBox("lid", ox + T * 0.5, oy + T * 0.5, oz + Z - T, ox + X - T * 0.5, oy + Y - T * 0.2, oz + Z, true);
            }
          } else if (p.mode === "drawers") {
            addBox("fond", ox, oy, oz, ox + X, oy + Y, oz + T, false);
            addBox("top", ox, oy, oz + Z - T, ox + X, oy + Y, oz + Z, true);
            addBox("ar", ox, oy + Y - T, oz + T, ox + X, oy + Y, oz + Z - T, false);
            addBox("g", ox, oy + T, oz + T, ox + T, oy + Y, oz + Z - T, false);
            addBox("d", ox + X - T, oy + T, oz + T, ox + X, oy + Y, oz + Z - T, true);

            var slotW = (p.W - (p.dCols - 1) * T) / p.dCols;
            var slotH = (p.H - (p.dRows - 1) * T) / p.dRows;

            for (var sc = 1; sc < p.dCols; sc++) {
              var sxPos = ox + T + sc * slotW + (sc - 1) * T;
              addBox("sep", sxPos, oy + T, oz + T, sxPos + T, oy + Y - T, oz + Z - T, false);
            }
            for (var sr = 1; sr < p.dRows; sr++) {
              var szPos = oz + T + sr * slotH + (sr - 1) * T;
              addBox("sep", ox + T, oy + T, szPos, ox + X - T, oy + Y - T, szPos + T, false);
            }

            (m.drawerSlots || []).forEach(function (ds) {
              var dx0 = ox + ds.x0;
              var dx1 = ox + ds.x1;
              var dy0 = oy + ds.y0;
              var dy1 = oy + ds.y1;
              var dz0 = oz + ds.z0;
              var dz1 = oz + ds.z1;
              var fExt = p.frontStyle === "overlay" ? T : 0;

              addBox("drawer", dx0 + T, dy0 + T, dz0, dx1 - T, dy1 - T, dz0 + T, false);
              addBox("drawer", dx0 - fExt, dy0, dz0, dx1 + fExt, dy0 + T, dz1 + (p.frontStyle === "overlay" ? T : 0), false);
              addBox("drawer", dx0 + T, dy1 - T, dz0, dx1 - T, dy1, dz1, false);
              addBox("drawer", dx0, dy0 + T, dz0, dx0 + T, dy1 - T, dz1, false);
              addBox("drawer", dx1 - T, dy0 + T, dz0, dx1, dy1 - T, dz1, false);

              if (p.drawerDividers && m.ddCols >= 1 && m.ddRows >= 1) {
                var diX0 = dx0 + T, diX1 = dx1 - T;
                var diY0 = dy0 + T, diY1 = dy1 - T;
                var diZ0 = dz0 + T;
                var ddH = p.ddH && p.ddH > 0 ? Math.min(dz1 - diZ0, p.ddH) : (dz1 - diZ0);
                var innerW = diX1 - diX0;
                var innerD = diY1 - diY0;
                var cStep = (innerW - (m.ddCols - 1) * T) / m.ddCols;
                var dStep = (innerD - (m.ddRows - 1) * T) / m.ddRows;

                for (var ci = 1; ci < m.ddCols; ci++) {
                  var cx = diX0 + ci * cStep + (ci - 1) * T;
                  addBox("drawer", cx, diY0, diZ0, cx + T, diY1, diZ0 + ddH, false);
                }
                for (var ri = 1; ri < m.ddRows; ri++) {
                  var cy = diY0 + ri * dStep + (ri - 1) * T;
                  addBox("drawer", diX0, cy, diZ0, diX1, cy + T, diZ0 + ddH, false);
                }
              }
            });
          } else {
            addBox("fond", ox + T, oy + T, oz, ox + X - T, oy + Y - T, oz + T, false);
            addBox("av", ox, oy, oz, ox + X, oy + T, oz + Z, true);
            addBox("ar", ox, oy + Y - T, oz, ox + X, oy + Y, oz + Z, false);
            addBox("g", ox, oy + T, oz, ox + T, oy + Y - T, oz + Z, false);
            addBox("d", ox + X - T, oy + T, oz, ox + X, oy + Y - T, oz + Z, true);

            (m.slideLevelsMeta || []).forEach(function (sl) {
              var zMid = oz + sl.zBase;
              if (p.slideStyle === "cleat-partial") {
                var cWidth = p.cleatWidth || 20;
                addBox("rail", ox + T, oy + T, zMid - T, ox + T + T, oy + T + cWidth, zMid, false);
                addBox("rail", ox + X - 2 * T, oy + T, zMid - T, ox + X - T, oy + T + cWidth, zMid, false);
              } else if (p.slideMode === "cleat" || p.slideStyle === "cleat") {
                addBox("rail", ox + T, oy + T, zMid - T, ox + T + T, oy + Y - T, zMid, false);
                addBox("rail", ox + X - 2 * T, oy + T, zMid - T, ox + X - T, oy + Y - T, zMid, false);
              }
              if (p.slideTrays) {
                addBox("slideTray", ox + 2 * T, oy + T, zMid, ox + X - 2 * T, oy + Y - T * 1.5, zMid + T, true);
              }
            });
          }
        }
      }
      return boxes;
    }

    // Imbrication libre v1 : placement par coins candidats, rotations 0/90/180/270.
    // Le contrôle utilise les rectangles englobants : conservateur, donc sûr mais
    // moins compact qu'un véritable nesting polygonal.
    function autoPackPlates(panels, sheetW, sheetH, margin, gap) {
      var mrg = Math.max(0, margin == null ? 4 : margin);
      var gp = Math.max(0, gap == null ? 5 : gap);
      var availW = sheetW - 2 * mrg, availH = sheetH - 2 * mrg;
      var expanded = [];
      (panels || []).forEach(function (pn, pi) {
        for (var c = 0; c < pn.count; c++) expanded.push({ pi: pi, w: pn.w, h: pn.h, area: pn.w * pn.h, long: Math.max(pn.w, pn.h) });
      });
      // Balanced : grandes pièces d'abord, avec un ordre stable.
      expanded.sort(function (a, b) { return b.area - a.area || b.long - a.long; });

      var plates = [];
      function newPlate() { var pl = []; plates.push(pl); return pl; }
      function bounds(it) { return itemBounds(it); }
      function fits(it, pl) {
        var b = bounds(it);
        if (b.x0 < mrg - 1e-6 || b.y0 < mrg - 1e-6 || b.x1 > sheetW - mrg + 1e-6 || b.y1 > sheetH - mrg + 1e-6) return false;
        for (var i = 0; i < pl.length; i++) {
          var q = bounds(pl[i]);
          // Distance rectangulaire minimale. Les pièces doivent garder 5 mm.
          var dx = Math.max(0, q.x0 - b.x1, b.x0 - q.x1);
          var dy = Math.max(0, q.y0 - b.y1, b.y0 - q.y1);
          if (Math.hypot(dx, dy) < gp - 1e-6) return false;
        }
        return true;
      }
      function findBest(pl, src) {
        var best = null;
        var rotations = [0, 90, 180, 270];
        rotations.forEach(function (rot) {
          var rw = (rot % 180) ? src.h : src.w;
          var rh = (rot % 180) ? src.w : src.h;
          if (rw > availW + 1e-6 || rh > availH + 1e-6) return;
          var xs = [mrg], ys = [mrg];
          pl.forEach(function (old) {
            var ob = bounds(old);
            xs.push(ob.x1 + gp, ob.x0 - rw - gp);
            ys.push(ob.y1 + gp, ob.y0 - rh - gp);
          });
          xs = Array.from(new Set(xs.map(function(v){return Math.round(v*1000)/1000;}))).filter(function(v){return v >= mrg-1e-6 && v+rw <= sheetW-mrg+1e-6;}).sort(function(a,b){return a-b;});
          ys = Array.from(new Set(ys.map(function(v){return Math.round(v*1000)/1000;}))).filter(function(v){return v >= mrg-1e-6 && v+rh <= sheetH-mrg+1e-6;}).sort(function(a,b){return a-b;});
          ys.forEach(function(y) { xs.forEach(function(x) {
            var it = { pi: src.pi, x:x, y:y, w:src.w, h:src.h, rot:rot };
            if (!fits(it, pl)) return;
            var b = bounds(it);
            // Priorité bas-gauche, puis faible espace résiduel autour de la pièce.
            var score = y * sheetW + x + (availW-b.w)*(availH-b.h)*0.00001;
            if (!best || score < best.score) best = { item:it, score:score };
          }); });
        });
        return best && best.item;
      }
      var plate = newPlate();
      expanded.forEach(function(src) {
        var placed = findBest(plate, src);
        if (!placed) {
          plate = newPlate();
          placed = findBest(plate, src);
        }
        // Une pièce trop grande est conservée pour que le contrôle la signale.
        if (!placed) placed = { pi:src.pi, x:mrg, y:mrg, w:src.w, h:src.h, rot:0 };
        plate.push(placed);
      });
      return plates;
    }

    function itemBounds(it) {
      var rw = (it.rot % 180 !== 0) ? it.h : it.w;
      var rh = (it.rot % 180 !== 0) ? it.w : it.h;
      return { x0: it.x, y0: it.y, x1: it.x + rw, y1: it.y + rh, w: rw, h: rh };
    }

    function transformPt(x, y, panel, it) {
      var lx = x - panel.minx;
      var ly = panel.maxy - y;
      var rot = ((it.rot % 360) + 360) % 360;
      if (rot === 90) {
        return [it.x + (panel.h - ly), it.y + lx];
      } else if (rot === 180) {
        return [it.x + (panel.w - lx), it.y + (panel.h - ly)];
      } else if (rot === 270) {
        return [it.x + ly, it.y + (panel.w - lx)];
      }
      return [it.x + lx, it.y + ly];
    }

    function instancePolys(panel, it) {
      function trList(list) {
        return (list || []).map(function (q) { return transformPt(q[0], q[1], panel, it); });
      }
      return [trList(panel.outline)].concat((panel.holes || []).map(trList));
    }

    function instanceEngrave(panel, it) {
      return (panel.engrave || []).map(function (seg) {
        var a = transformPt(seg[0][0], seg[0][1], panel, it);
        var b = transformPt(seg[1][0], seg[1][1], panel, it);
        return [a, b];
      });
    }

    function num(v) { return (Math.round(v * 1000) / 1000).toString(); }

    function pathD(pts) {
      if (!pts || !pts.length) return "";
      return "M" + pts.map(function (q) { return num(q[0]) + " " + num(q[1]); }).join("L") + "Z";
    }

    function toSvg(panels, items, sheetW, sheetH, includeEngrave, settings) {
      var maxX = sheetW, maxY = sheetH;
      (items || []).forEach(function (it) {
        var b = itemBounds(it);
        if (b.x1 > maxX) maxX = b.x1;
        if (b.y1 > maxY) maxY = b.y1;
      });
      var W = Math.ceil(maxX), H = Math.ceil(maxY);
      var out = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + 'mm" height="' + H + 'mm" viewBox="0 0 ' + W + " " + H + '">',
        '<!-- LIGHTBURN CUT: speed=' + ((settings && settings.cutSpeed) || 'unset') + ' mm/min; power=' + ((settings && settings.cutPower) || 'unset') + '% -->',
        '<!-- LIGHTBURN ENGRAVE: speed=' + ((settings && settings.engraveSpeed) || 'unset') + ' mm/min; power=' + ((settings && settings.engravePower) || 'unset') + '% -->',
        '<g id="CUT" fill="none" stroke="#ff0000" stroke-width="0.1" stroke-linejoin="miter">'
      ];
      (items || []).forEach(function (it, idx) {
        var pn = panels[it.pi];
        if (!pn) return;
        var polys = instancePolys(pn, it);
        out.push('<path id="' + pn.id + "-" + idx + '" d="' + polys.map(pathD).join(" ") + '"/>');
      });
      out.push("</g>");
      if (includeEngrave) {
        out.push('<g id="ENGRAVE" fill="none" stroke="#0000ff" stroke-width="0.1">');
        (items || []).forEach(function (it) {
          var pn = panels[it.pi];
          if (!pn) return;
          instanceEngrave(pn, it).forEach(function (seg) {
            out.push('<line x1="' + num(seg[0][0]) + '" y1="' + num(seg[0][1]) + '" x2="' + num(seg[1][0]) + '" y2="' + num(seg[1][1]) + '"/>');
          });
          var eb = itemBounds(it);
          var labelY = eb.y0 + Math.min(6, eb.h / 3);
          out.push('<text x="' + num(eb.x0 + eb.w / 2) + '" y="' + num(labelY) + '" font-family="Arial,sans-serif" font-size="4" text-anchor="middle" dominant-baseline="middle" fill="#0000ff" stroke="none">P' + (items.indexOf(it) + 1) + '</text>');
        });
        out.push("</g>");
      }
      out.push("</svg>", "");
      return out.join("\n");
    }

    function toDxf(panels, items, sheetH, includeEngrave, settings) {
      var H = sheetH || 400;
      var L = [];
      function g(code, val) { L.push(String(code)); L.push(String(val)); }
      g(0, "SECTION"); g(2, "HEADER"); g(9, "$ACADVER"); g(1, "AC1009");
      g(999, "CUT speed=" + ((settings && settings.cutSpeed) || "unset") + " mm/min power=" + ((settings && settings.cutPower) || "unset") + "%");
      g(999, "ENGRAVE speed=" + ((settings && settings.engraveSpeed) || "unset") + " mm/min power=" + ((settings && settings.engravePower) || "unset") + "%");
      g(0, "ENDSEC");
      g(0, "SECTION"); g(2, "TABLES");
      g(0, "TABLE"); g(2, "LAYER"); g(70, 2);
      g(0, "LAYER"); g(2, "CUT"); g(70, 0); g(62, 1); g(6, "CONTINUOUS");
      g(0, "LAYER"); g(2, "ENGRAVE"); g(70, 0); g(62, 5); g(6, "CONTINUOUS");
      g(0, "ENDTAB"); g(0, "ENDSEC");
      g(0, "SECTION"); g(2, "ENTITIES");
      (items || []).forEach(function (it) {
        var pn = panels[it.pi];
        if (!pn) return;
        instancePolys(pn, it).forEach(function (poly) {
          g(0, "POLYLINE"); g(8, "CUT"); g(66, 1); g(70, 1);
          poly.forEach(function (q) {
            g(0, "VERTEX"); g(8, "CUT"); g(10, num(q[0])); g(20, num(H - q[1])); g(30, 0);
          });
          g(0, "SEQEND"); g(8, "CUT");
        });
        if (includeEngrave) {
          instanceEngrave(pn, it).forEach(function (seg) {
            g(0, "LINE"); g(8, "ENGRAVE");
            g(10, num(seg[0][0])); g(20, num(H - seg[0][1])); g(30, 0);
            g(11, num(seg[1][0])); g(21, num(H - seg[1][1])); g(31, 0);
          });
          var eb = itemBounds(it);
          var labelY = eb.y0 + Math.min(6, eb.h / 3);
          g(0, "TEXT"); g(8, "ENGRAVE");
          g(10, num(eb.x0 + eb.w / 2)); g(20, num(H - labelY)); g(30, 0);
          g(40, 4); g(1, "P" + (items.indexOf(it) + 1));
          g(50, 0); g(72, 1); g(73, 2);
          g(11, num(eb.x0 + eb.w / 2)); g(21, num(H - labelY)); g(31, 0);
        }
      });
      g(0, "ENDSEC"); g(0, "EOF");
      return L.join("\n") + "\n";
    }

    return {
      build: build,
      solids: solids,
      validate: validate,
      autoPackPlates: autoPackPlates,
      itemBounds: itemBounds,
      instancePolys: instancePolys,
      instanceEngrave: instanceEngrave,
      toSvg: toSvg,
      toDxf: toDxf
    };
  })();

export { BoxGeo };
