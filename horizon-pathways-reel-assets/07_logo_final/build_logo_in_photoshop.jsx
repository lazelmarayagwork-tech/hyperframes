// Horizon Pathways logo builder for Adobe Photoshop (CC 2015 or later).
//
// Photoshop: File > Scripts > Browse...  and pick this file.
// It opens new documents that contain the logo as VECTOR SHAPE LAYERS (Mark group)
// and LIVE, EDITABLE TYPE (Wordmark group), so you can recolour, scale and retype without
// losing quality. Install the fonts in fonts_install_for_photoshop/ first, then restart Photoshop.
//@target photoshop

var BRAND = { navy: "#1B2A4A", gold: "#E3A72F", white: "#F7F5F0" };

function hexColor(hex) {
  var c = new SolidColor();
  c.rgb.hexValue = hex.replace("#", "");
  return c;
}

function findFont(psName) {
  for (var i = 0; i < app.fonts.length; i++) {
    if (app.fonts[i].postScriptName === psName) return psName;
  }
  return null;
}

// One shape layer from one or more closed subpaths.
// Each subpath is an array of points: [x, y] (corner) or [[x,y],[inX,inY],[outX,outY]] (curve).
function shapeLayer(doc, name, subpaths, hex) {
  var infos = [];
  for (var s = 0; s < subpaths.length; s++) {
    var pts = [];
    for (var p = 0; p < subpaths[s].length; p++) {
      var src = subpaths[s][p];
      var info = new PathPointInfo();
      if (typeof src[0] === "number") {
        info.kind = PointKind.CORNERPOINT;
        info.anchor = src;
        info.leftDirection = src;
        info.rightDirection = src;
      } else {
        info.kind = PointKind.SMOOTHPOINT;
        info.anchor = src[0];
        info.leftDirection = src[1];
        info.rightDirection = src[2];
      }
      pts.push(info);
    }
    var sp = new SubPathInfo();
    sp.closed = true;
    sp.operation = ShapeOperation.SHAPEADD;
    sp.entireSubPath = pts;
    infos.push(sp);
  }
  var work = doc.pathItems.add("tmp_" + name, infos);
  work.select();

  // Turn the active path into a solid-colour shape layer.
  var c = hexColor(hex).rgb;
  var desc = new ActionDescriptor();
  var ref = new ActionReference();
  ref.putClass(stringIDToTypeID("contentLayer"));
  desc.putReference(charIDToTypeID("null"), ref);
  var layerDesc = new ActionDescriptor();
  var fill = new ActionDescriptor();
  var rgb = new ActionDescriptor();
  rgb.putDouble(charIDToTypeID("Rd  "), c.red);
  rgb.putDouble(charIDToTypeID("Grn "), c.green);
  rgb.putDouble(charIDToTypeID("Bl  "), c.blue);
  fill.putObject(charIDToTypeID("Clr "), charIDToTypeID("RGBC"), rgb);
  layerDesc.putObject(charIDToTypeID("Type"), stringIDToTypeID("solidColorLayer"), fill);
  desc.putObject(charIDToTypeID("Usng"), stringIDToTypeID("contentLayer"), layerDesc);
  executeAction(charIDToTypeID("Mk  "), desc, DialogModes.NO);

  doc.activeLayer.name = name;
  try {
    work.remove();
  } catch (e) {
    $.writeln("Work path already removed: " + e);
  }
  return doc.activeLayer;
}

function textLayer(doc, name, contents, psName, spec, hex) {
  var l = doc.artLayers.add();
  l.kind = LayerKind.TEXT;
  l.name = name;
  var t = l.textItem;
  t.contents = contents;
  if (psName) t.font = psName;
  t.size = new UnitValue(spec.size, "px");
  t.tracking = spec.tracking;
  t.color = hexColor(hex);
  t.antiAliasMethod = AntiAlias.SHARP;
  t.position = [new UnitValue(spec.x, "px"), new UnitValue(spec.y, "px")];
  return l;
}

function moveInto(layer, group) {
  layer.move(group, ElementPlacement.INSIDE);
}

function buildDoc(title, w, h, scheme, g) {
  var doc = app.documents.add(w, h, 72, title, NewDocumentMode.RGB, DocumentFill.TRANSPARENT);

  // Hidden background so you can preview the logo on its intended colour.
  var bg = doc.artLayers[0];
  bg.name =
    scheme === "dark"
      ? "Preview background (navy) - hide before export"
      : "Preview background (soft white) - hide before export";
  doc.selection.selectAll();
  doc.selection.fill(hexColor(scheme === "dark" ? BRAND.navy : BRAND.white));
  doc.selection.deselect();
  bg.visible = scheme === "dark";

  var mark = doc.layerSets.add();
  mark.name = "Mark";
  var rays = [];
  for (var i = 0; i < g.rays.length; i++) rays.push(g.rays[i]);
  var layers = [
    shapeLayer(doc, "Rays (8, Philippine sun)", rays, BRAND.gold),
    shapeLayer(doc, "Sun", [g.sun], BRAND.gold),
    shapeLayer(doc, "Horizon", [g.horizon], g.ink),
    shapeLayer(doc, "Pathway (road)", [g.road], g.ink),
    shapeLayer(doc, "Road markings", g.markings, BRAND.gold),
  ];
  for (var k = 0; k < layers.length; k++) moveInto(layers[k], mark);

  var words = doc.layerSets.add();
  words.name = "Wordmark";
  var heavy = findFont("Montserrat-ExtraBold");
  var semi = findFont("Montserrat-SemiBold");
  var p = textLayer(doc, "PATHWAYS", "PATHWAYS", semi, g.pText, BRAND.gold);
  var hz = textLayer(doc, "HORIZON", "HORIZON", heavy, g.hText, g.ink);
  moveInto(p, words);
  moveInto(hz, words);
  return !!(heavy && semi);
}

(function main() {
  var saved = [app.preferences.rulerUnits, app.preferences.typeUnits];
  app.preferences.rulerUnits = Units.PIXELS;
  app.preferences.typeUnits = TypeUnits.PIXELS;
  var fontsOk = true;
  try {
    buildDoc("Horizon Pathways logo - horizontal on light", 5050, 1680, "light", {
      rays: [
        [
          [382.63, 749.92],
          [172.3, 659.14],
          [401.36, 655.76],
        ],
        [
          [427.44, 592.79],
          [267.86, 428.44],
          [480.78, 512.97],
        ],
        [
          [528.97, 464.78],
          [444.44, 251.86],
          [608.79, 411.44],
        ],
        [
          [671.76, 385.36],
          [675.14, 156.3],
          [765.92, 366.63],
        ],
        [
          [834.08, 366.63],
          [924.86, 156.3],
          [928.24, 385.36],
        ],
        [
          [991.21, 411.44],
          [1155.56, 251.86],
          [1071.03, 464.78],
        ],
        [
          [1119.22, 512.97],
          [1332.14, 428.44],
          [1172.56, 592.79],
        ],
        [
          [1198.64, 655.76],
          [1427.7, 659.14],
          [1217.37, 749.92],
        ],
      ],
      sun: [
        [
          [448.0, 784.0],
          [448.0, 784.0],
          [448.0, 589.5957680704],
        ],
        [
          [800.0, 432.0],
          [605.5957680704, 432.0],
          [994.4042319296, 432.0],
        ],
        [
          [1152.0, 784.0],
          [1152.0, 589.5957680704],
          [1152.0, 784.0],
        ],
      ],
      horizon: [
        [128.0, 760.0],
        [1472.0, 760.0],
        [1472.0, 808.0],
        [128.0, 808.0],
      ],
      road: [
        [776.0, 808.0],
        [824.0, 808.0],
        [1056.0, 1424.0],
        [544.0, 1424.0],
      ],
      markings: [
        [
          [795.49, 864.0],
          [804.51, 864.0],
          [806.32, 912.0],
          [793.68, 912.0],
        ],
        [
          [790.67, 992.0],
          [809.33, 992.0],
          [812.95, 1088.0],
          [787.05, 1088.0],
        ],
        [
          [783.44, 1184.0],
          [816.56, 1184.0],
          [822.59, 1344.0],
          [777.41, 1344.0],
        ],
      ],
      ink: "#1B2A4A",
      hText: { x: 1712.0, y: 672.0, size: 592.0, tracking: 60 },
      pText: { x: 1712.0, y: 1127.2, size: 376.0, tracking: 352 },
    });
    buildDoc("Horizon Pathways logo - horizontal on dark", 5050, 1680, "dark", {
      rays: [
        [
          [382.63, 749.92],
          [172.3, 659.14],
          [401.36, 655.76],
        ],
        [
          [427.44, 592.79],
          [267.86, 428.44],
          [480.78, 512.97],
        ],
        [
          [528.97, 464.78],
          [444.44, 251.86],
          [608.79, 411.44],
        ],
        [
          [671.76, 385.36],
          [675.14, 156.3],
          [765.92, 366.63],
        ],
        [
          [834.08, 366.63],
          [924.86, 156.3],
          [928.24, 385.36],
        ],
        [
          [991.21, 411.44],
          [1155.56, 251.86],
          [1071.03, 464.78],
        ],
        [
          [1119.22, 512.97],
          [1332.14, 428.44],
          [1172.56, 592.79],
        ],
        [
          [1198.64, 655.76],
          [1427.7, 659.14],
          [1217.37, 749.92],
        ],
      ],
      sun: [
        [
          [448.0, 784.0],
          [448.0, 784.0],
          [448.0, 589.5957680704],
        ],
        [
          [800.0, 432.0],
          [605.5957680704, 432.0],
          [994.4042319296, 432.0],
        ],
        [
          [1152.0, 784.0],
          [1152.0, 589.5957680704],
          [1152.0, 784.0],
        ],
      ],
      horizon: [
        [128.0, 760.0],
        [1472.0, 760.0],
        [1472.0, 808.0],
        [128.0, 808.0],
      ],
      road: [
        [776.0, 808.0],
        [824.0, 808.0],
        [1056.0, 1424.0],
        [544.0, 1424.0],
      ],
      markings: [
        [
          [795.49, 864.0],
          [804.51, 864.0],
          [806.32, 912.0],
          [793.68, 912.0],
        ],
        [
          [790.67, 992.0],
          [809.33, 992.0],
          [812.95, 1088.0],
          [787.05, 1088.0],
        ],
        [
          [783.44, 1184.0],
          [816.56, 1184.0],
          [822.59, 1344.0],
          [777.41, 1344.0],
        ],
      ],
      ink: "#F7F5F0",
      hText: { x: 1712.0, y: 672.0, size: 592.0, tracking: 60 },
      pText: { x: 1712.0, y: 1127.2, size: 376.0, tracking: 352 },
    });
    buildDoc("Horizon Pathways logo - stacked on light", 3530, 2791, "light", {
      rays: [
        [
          [1347.54, 749.92],
          [1137.21, 659.14],
          [1366.27, 655.76],
        ],
        [
          [1392.35, 592.79],
          [1232.77, 428.44],
          [1445.69, 512.97],
        ],
        [
          [1493.88, 464.78],
          [1409.35, 251.86],
          [1573.71, 411.44],
        ],
        [
          [1636.68, 385.36],
          [1640.05, 156.3],
          [1730.83, 366.63],
        ],
        [
          [1798.99, 366.63],
          [1889.77, 156.3],
          [1893.15, 385.36],
        ],
        [
          [1956.12, 411.44],
          [2120.48, 251.86],
          [2035.94, 464.78],
        ],
        [
          [2084.14, 512.97],
          [2297.05, 428.44],
          [2137.47, 592.79],
        ],
        [
          [2163.55, 655.76],
          [2392.61, 659.14],
          [2182.28, 749.92],
        ],
      ],
      sun: [
        [
          [1412.912, 784.0],
          [1412.912, 784.0],
          [1412.912, 589.5957680704],
        ],
        [
          [1764.912, 432.0],
          [1570.5077680704, 432.0],
          [1959.3162319296, 432.0],
        ],
        [
          [2116.9120000000003, 784.0],
          [2116.9120000000003, 589.5957680704],
          [2116.9120000000003, 784.0],
        ],
      ],
      horizon: [
        [1092.91, 760.0],
        [2436.91, 760.0],
        [2436.91, 808.0],
        [1092.91, 808.0],
      ],
      road: [
        [1740.91, 808.0],
        [1788.91, 808.0],
        [2020.91, 1424.0],
        [1508.91, 1424.0],
      ],
      markings: [
        [
          [1760.4, 864.0],
          [1769.42, 864.0],
          [1771.23, 912.0],
          [1758.6, 912.0],
        ],
        [
          [1755.58, 992.0],
          [1774.24, 992.0],
          [1777.86, 1088.0],
          [1751.97, 1088.0],
        ],
        [
          [1748.35, 1184.0],
          [1781.47, 1184.0],
          [1787.5, 1344.0],
          [1742.32, 1344.0],
        ],
      ],
      ink: "#1B2A4A",
      hText: { x: 160.0, y: 2112.0, size: 592.0, tracking: 60 },
      pText: { x: 160.0, y: 2551.2, size: 376.0, tracking: 352 },
    });
    fontsOk = !!(findFont("Montserrat-ExtraBold") && findFont("Montserrat-SemiBold"));
  } finally {
    app.preferences.rulerUnits = saved[0];
    app.preferences.typeUnits = saved[1];
  }
  if (!fontsOk) {
    alert(
      "The logo was built, but Montserrat ExtraBold / SemiBold are not installed, so the wordmark uses a fallback font.\n\nInstall the fonts in fonts_install_for_photoshop/, restart Photoshop and run this script again.",
    );
  }
})();
