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

// oxlint-disable-next-line no-unused-vars -- called by the generated code that gen_logo.py inserts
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
    /*__CALLS__*/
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
