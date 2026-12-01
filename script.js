/* Two small effects, one per project page. The pages read fine without this file,
   and visitors who turn motion off get a still picture instead. */
(function () {
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Gym Gauge: what the 8x8 sensor sees as someone walks in ---------- */
  var tof = document.querySelector("[data-tof]");
  if (tof) setupTof(tof);

  /* ---------- Solar Oven: temperature climbs from start to peak ---------- */
  var temp = document.querySelector("[data-temp]");
  if (temp && !reduce) {
    var from = parseFloat(temp.getAttribute("data-from"));
    var to = parseFloat(temp.getAttribute("data-to"));
    var max = parseFloat(temp.getAttribute("data-max"));
    var label = temp.querySelector("[data-temp-label]");
    var arc = temp.querySelector("[data-temp-arc]");
    var start = null;
    var dur = 2200;
    var set = function (v) {
      label.textContent = Math.round(v) + " °F";
      arc.style.strokeDasharray = (v / max) + " 1";
    };
    set(from);
    var step = function (ts) {
      if (start === null) start = ts;
      var t = Math.min(1, (ts - start) / dur);
      set(from + (to - from) * (1 - Math.pow(1 - t, 3)));
      if (t < 1) requestAnimationFrame(step);
    };
    setTimeout(function () { requestAnimationFrame(step); }, 350);
  }

  function setupTof(root) {
    var grid = root.querySelector(".tof-grid");
    var beams = root.querySelectorAll(".tof-beam");
    var outs = {
      tof: root.querySelector("[data-count='tof']"),
      beam: root.querySelector("[data-count='beam']"),
      official: root.querySelector("[data-count='official']")
    };
    var cells = [];
    for (var i = 0; i < 64; i++) {
      var c = document.createElement("i");
      grid.appendChild(c);
      cells.push(c);
    }
    /* depth colors: floor (far) through a person's head (closest to the sensor) */
    var stops = [[18, 67, 47], [31, 138, 91], [226, 164, 41], [255, 122, 89]];
    function color(v) {
      v = Math.max(0, Math.min(1, v));
      var seg = v * (stops.length - 1);
      var k = Math.min(stops.length - 2, Math.floor(seg));
      var f = seg - k, a = stops[k], b = stops[k + 1];
      return "rgb(" + Math.round(a[0] + (b[0] - a[0]) * f) + "," +
        Math.round(a[1] + (b[1] - a[1]) * f) + "," + Math.round(a[2] + (b[2] - a[2]) * f) + ")";
    }
    var beamRows = [3.5, 4.5];          /* the two beams sit either side of the door line */
    var people = [{ x: 3.1 }, { x: 4.6, missBeams: true }];
    var note = root.querySelector("[data-tof-note]");

    function render(progress) {
      var t = progress * people.length;
      var k = Math.min(people.length - 1, Math.floor(t));
      var y = -2 + (t - k) * 12;        /* walks from outside the door to inside */
      var x = people[k].x;
      for (var r = 0; r < 8; r++) {
        for (var col = 0; col < 8; col++) {
          var dx = (col + 0.5 - x) / 1.25;
          var dy = (r + 0.5 - y) / 0.95;
          cells[r * 8 + col].style.backgroundColor = color(Math.exp(-(dx * dx + dy * dy) / 2) * 1.05);
        }
      }
      /* person 2 slips past the beams (the beams miss them), so only the ToF sees them */
      var missed = people[k].missBeams;
      beams.forEach(function (b, idx) { b.classList.toggle("hit", !missed && Math.abs(y - beamRows[idx]) < 0.75); });
      /* a person counts once they have cleared both beams */
      var through = y > 5.2;
      var tofN = k + (through ? 1 : 0);
      var beamN = Math.min(1, tofN);
      outs.tof.textContent = String(tofN);
      outs.beam.textContent = String(beamN);
      outs.official.textContent = String(tofN);
      root.classList.toggle("disagree", tofN !== beamN);
      if (note) {
        note.textContent = tofN === 0 ? "Waiting for someone to walk in."
          : tofN === 1 ? "Person 1: both sensors count them."
          : "Person 2: the beams missed them. The counts disagree, so the official count follows the ToF.";
      }
    }

    if (reduce) {
      render(0.3);
      if (note) note.textContent = "Person 1 walking through both beams.";
      var hint = root.querySelector("[data-tof-hint]");
      if (hint) hint.textContent = "Still frame";
      return;
    }

    var ticking = false;
    function update() {
      ticking = false;
      var rect = root.getBoundingClientRect();
      var vh = window.innerHeight || document.documentElement.clientHeight;
      var top = 72;                                   /* just under the sticky header */
      var start = vh - rect.height * 0.92;            /* nearly all of the card is on screen */
      var end = Math.max(top, (vh - rect.height) * 0.3);
      var p;
      if (start - end > 80) {
        p = (start - rect.top) / (start - end);       /* both people finish while the whole card is visible */
      } else {
        p = (vh - rect.top) / (vh + rect.height);     /* card taller than the screen: use the whole pass */
        p = (p - 0.18) / 0.64;
      }
      render(Math.max(0, Math.min(0.999, p)));
    }
    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    window.addEventListener("resize", update);
    update();
  }
})();
