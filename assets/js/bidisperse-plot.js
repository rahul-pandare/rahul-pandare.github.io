/*
 * Interactive plot for the bidisperse-suspension blog post.
 * Data: assets/data/bidisperse_rheology.json (built by scripts/build_bidisperse_data.py).
 *
 * Interpolation (all done here, the JSON holds raw values only):
 *  - Every quantity is treated as a function of area fraction phi.
 *  - For a slider position (ar, vr), take the four simulated cases at the bracketing
 *    ar and vr values and combine them with bilinear weights.
 *  - The cases have different phi grids, so each is resampled (linearly in phi) onto the
 *    union of their phi values inside the range they all share; nothing is extrapolated.
 *  - Any x/y pair is then plotted parametrically in phi.
 *  - ar = 1 is monodisperse: its data is used for every vr.
 */
(function () {
  "use strict";

  var root = document.getElementById("bdp");
  if (!root) return;
  var $ = function (id) { return document.getElementById(id); };
  var EPS = 1e-6;
  var near = function (a, b) { return Math.abs(a - b) < EPS; };
  var MAX_PINS = 6;
  var PIN_COLORS = ["#f89406", "#62c462", "#ee5f5b", "#c58af9", "#f0d264", "#9aa5b1"];

  var css = getComputedStyle(document.documentElement);
  var TEXT = (css.getPropertyValue("--global-text-color") || "").trim() || getComputedStyle(document.body).color;
  var ACCENT = (css.getPropertyValue("--global-link-color") || "").trim() || "#4db6ff";

  var data, vars = {}, arVals, vrVals, monoAr;
  var pins = [];
  var pending = false;

  function setStatus(msg, cls) {
    var el = $("bdp-status");
    el.textContent = msg || "";
    el.className = "bdp__status" + (cls ? " bdp__status--" + cls : "");
  }

  function uniqSorted(xs) {
    return xs.slice().sort(function (a, b) { return a - b; })
      .filter(function (x, i, arr) { return i === 0 || !near(x, arr[i - 1]); });
  }

  function isMono(ar) { return monoAr !== undefined && near(ar, monoAr); }

  function findCase(ar, vr) {
    for (var i = 0; i < data.cases.length; i++) {
      var c = data.cases[i];
      if (near(c.ar, ar) && (isMono(ar) || near(c.vr, vr))) return c;
    }
    return null;
  }

  // Bracketing grid values and the weight of the upper one.
  function bracket(vals, x) {
    for (var i = 0; i < vals.length; i++) if (near(vals[i], x)) return [vals[i], vals[i], 0];
    for (i = 0; i < vals.length - 1; i++) {
      if (x > vals[i] && x < vals[i + 1]) return [vals[i], vals[i + 1], (x - vals[i]) / (vals[i + 1] - vals[i])];
    }
    return null;
  }

  function resample(c, key, p) {
    var phi = c.phi, y = c[key];
    for (var j = 0; j < phi.length; j++) {
      if (near(phi[j], p)) return y[j];
      if (j < phi.length - 1 && p > phi[j] && p < phi[j + 1]) {
        return y[j] + (y[j + 1] - y[j]) * (p - phi[j]) / (phi[j + 1] - phi[j]);
      }
    }
    return NaN; // outside this case's range: never extrapolate
  }

  /* Curve at (ar, vr): {exact, label, phi[], values{key: []}} or {error}. */
  function compute(ar, vr) {
    if (isMono(ar)) vr = vrVals[0];
    var ba = bracket(arVals, ar), bv = bracket(vrVals, vr);
    if (!ba || !bv) return { error: "Outside the simulated range." };
    var corners = [
      [ba[0], bv[0], (1 - ba[2]) * (1 - bv[2])], [ba[1], bv[0], ba[2] * (1 - bv[2])],
      [ba[0], bv[1], (1 - ba[2]) * bv[2]], [ba[1], bv[1], ba[2] * bv[2]]
    ];
    var parts = [];
    for (var i = 0; i < corners.length; i++) {
      var w = corners[i][2];
      if (w < 1e-12) continue;
      var c = findCase(corners[i][0], corners[i][1]);
      if (!c) return { error: "No simulation at δ = " + corners[i][0] + ", ζ = " + corners[i][1] + " to interpolate from." };
      var existing = parts.filter(function (p) { return p.c === c; })[0];
      if (existing) existing.w += w; else parts.push({ c: c, w: w });
    }
    var dLabel = isMono(ar) ? "δ = 1, monodisperse" : "δ = " + ar.toFixed(2) + ", ζ = " + vr.toFixed(2);
    if (parts.length === 1) {
      var only = parts[0].c, vals = {};
      data.variables.forEach(function (v) { vals[v.key] = only[v.key].slice(); });
      return { exact: true, label: "simulation (" + dLabel + ")", phi: only.phi.slice(), values: vals };
    }
    var lo = Math.max.apply(null, parts.map(function (p) { return p.c.phi[0]; }));
    var hi = Math.min.apply(null, parts.map(function (p) { return p.c.phi[p.c.phi.length - 1]; }));
    if (lo > hi + EPS) return { error: "The neighbouring simulated cases share no φ range." };
    var grid = uniqSorted([].concat.apply([], parts.map(function (p) { return p.c.phi; })))
      .filter(function (p) { return p >= lo - EPS && p <= hi + EPS; });
    var out = {};
    data.variables.forEach(function (v) {
      out[v.key] = grid.map(function (p) {
        if (v.key === "phi") return p;
        return parts.reduce(function (s, q) { return s + q.w * resample(q.c, v.key, p); }, 0);
      });
    });
    return { exact: false, label: "interpolated (" + dLabel + ")", phi: grid, values: out };
  }

  function trace(curve, color, xKey, yKey, xLog, yLog, hidden) {
    var x = [], y = [], phi = [];
    for (var i = 0; i < curve.phi.length; i++) {
      var xv = curve.values[xKey][i], yv = curve.values[yKey][i];
      if (!isFinite(xv) || !isFinite(yv)) continue;
      if ((xLog && xv <= 0) || (yLog && yv <= 0)) { hidden.n++; continue; }
      x.push(xv); y.push(yv); phi.push(curve.phi[i]);
    }
    return {
      type: "scatter", x: x, y: y, customdata: phi, name: curve.label,
      mode: curve.exact ? "lines+markers" : "lines",
      line: { color: color, width: curve.exact ? 1 : 2.5, dash: curve.exact ? "dot" : "solid" },
      marker: { color: color, size: 9, symbol: "circle" },
      hovertemplate: "<b>" + curve.label + "</b><br>φ = %{customdata:.3f}<br>" +
        vars[xKey].label + ": %{x:.4g}<br>" + vars[yKey].label + ": %{y:.4g}<extra></extra>"
    };
  }

  function current() { return { ar: parseFloat($("bdp-ar").value), vr: parseFloat($("bdp-vr").value) }; }
  function sameState(a, b) { return near(a.ar, b.ar) && (isMono(a.ar) || near(a.vr, b.vr)); }

  function render() {
    pending = false;
    var s = current(), mono = isMono(s.ar);
    $("bdp-ar-val").textContent = s.ar.toFixed(2);
    $("bdp-vr-val").textContent = mono ? "n/a (monodisperse)" : s.vr.toFixed(2);
    $("bdp-vr").disabled = mono;
    $("bdp-vr-field").classList.toggle("bdp__field--disabled", mono);

    var xKey = $("bdp-x").value, yKey = $("bdp-y").value;
    var xLog = $("bdp-xlog").checked, yLog = $("bdp-ylog").checked;
    var hidden = { n: 0 }, traces = [], msgs = [];

    pins.forEach(function (p) {
      var c = compute(p.ar, p.vr);
      if (!c.error) { var t = trace(c, p.color, xKey, yKey, xLog, yLog, hidden); t.name = "📌 " + t.name; traces.push(t); }
    });
    var cur = compute(s.ar, s.vr);
    if (cur.error) msgs.push(cur.error);
    else traces.push(trace(cur, ACCENT, xKey, yKey, xLog, yLog, hidden));
    if (hidden.n) msgs.push(hidden.n + " point(s) with values ≤ 0 are hidden on the log axis.");
    setStatus(msgs.join(" "), msgs.length ? "warn" : "");

    var already = pins.some(function (p) { return sameState(p, s); });
    $("bdp-pin").disabled = !!cur.error || already || pins.length >= MAX_PINS;
    $("bdp-clear").disabled = !pins.length;

    var grid = "rgba(224,224,224,0.15)";
    var axis = function (key, log) {
      return { title: { text: vars[key].label }, type: log ? "log" : "linear", gridcolor: grid,
        zerolinecolor: "rgba(224,224,224,0.35)", linecolor: grid, automargin: true, exponentformat: "power" };
    };
    Plotly.react($("bdp-plot"), traces, {
      paper_bgcolor: "rgba(0,0,0,0)", plot_bgcolor: "rgba(0,0,0,0)",
      font: { color: TEXT, size: 12 }, margin: { t: 10, r: 10, b: 10, l: 10 },
      xaxis: axis(xKey, xLog), yaxis: axis(yKey, yLog),
      showlegend: true, legend: { orientation: "h", y: -0.22, x: 0 }, hovermode: "closest"
    }, { responsive: true, displaylogo: false, modeBarButtonsToRemove: ["select2d", "lasso2d", "toggleSpikelines"] });
  }

  function schedule() { if (!pending) { pending = true; requestAnimationFrame(render); } }

  function setup(json) {
    data = json;
    data.variables.forEach(function (v) { vars[v.key] = v; });
    arVals = uniqSorted(data.cases.map(function (c) { return c.ar; }));
    monoAr = near(arVals[0], 1) ? arVals[0] : undefined;
    vrVals = uniqSorted(data.cases.filter(function (c) { return !isMono(c.ar); }).map(function (c) { return c.vr; }));

    var ar = $("bdp-ar"), vr = $("bdp-vr");
    ar.min = arVals[0]; ar.max = arVals[arVals.length - 1];
    vr.min = vrVals[0]; vr.max = vrVals[vrVals.length - 1];
    $("bdp-ar-ticks").innerHTML = arVals.map(function (v) { return '<option value="' + v + '">'; }).join("");
    $("bdp-vr-ticks").innerHTML = vrVals.map(function (v) { return '<option value="' + v + '">'; }).join("");

    ["bdp-x", "bdp-y"].forEach(function (id) {
      $(id).innerHTML = data.variables.map(function (v) {
        return '<option value="' + v.key + '">' + v.label + "</option>";
      }).join("");
    });
    $("bdp-x").value = "phi"; $("bdp-y").value = "eta"; $("bdp-ylog").checked = true;
    ar.value = 1.4; vr.value = 0.5;

    // One button per simulated case: jumps the sliders to exact data.
    $("bdp-cases").innerHTML = "";
    data.cases.forEach(function (c) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = isMono(c.ar) ? "δ=1" : "δ=" + c.ar + ", ζ=" + c.vr;
      b.addEventListener("click", function () { ar.value = c.ar; if (!isMono(c.ar)) vr.value = c.vr; schedule(); });
      $("bdp-cases").appendChild(b);
    });

    [ar, vr].forEach(function (el) { el.addEventListener("input", schedule); });
    ["bdp-x", "bdp-y", "bdp-xlog", "bdp-ylog"].forEach(function (id) { $(id).addEventListener("change", schedule); });
    $("bdp-pin").addEventListener("click", function () {
      var s = current();
      if (isMono(s.ar)) s.vr = vrVals[0];
      s.color = PIN_COLORS[pins.length % PIN_COLORS.length];
      pins.push(s); schedule();
    });
    $("bdp-clear").addEventListener("click", function () { pins = []; schedule(); });
    render();
  }

  function fail(msg) {
    var el = $("bdp-status");
    el.className = "bdp__status bdp__error";
    el.textContent = msg;
  }

  if (typeof Plotly === "undefined") { fail("Could not load the plotting library (Plotly). Check your connection and reload."); return; }
  fetch(root.getAttribute("data-src"))
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(setup)
    .catch(function (e) { fail("Could not load the simulation data (" + e.message + ")."); });
})();
