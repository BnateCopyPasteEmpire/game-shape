/* Game Shape join link.
   Somebody Brett invites fills out /join on their own phone. The answers are saved only on that phone
   ("gs_join"). This file turns them into a player, the same kind of record profiles.js holds for
   Brett, Mark, Will and Nick. It only matters on the joiners' app at /league/. */
(function () {
  var seg = window.__GS_PID || "";
  if (!seg || window.GS_PERSON || seg === "brett") return;   // the main link, or one of the four

  /* ---------- the plan, built from the answers ---------- */
  var pad = function (n) { return String(n).padStart(2, "0"); };
  var addMin = function (t, m) { var p = String(t).split(":"), x = (+p[0] * 60 + +p[1] + m + 1440) % 1440; return pad(Math.floor(x / 60)) + ":" + pad(x % 60); };
  var okTime = function (t, d) { return /^\d{2}:\d{2}$/.test(t || "") ? t : d; };
  var ymd = function (d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); };
  var monday = function (s, back) { var d = new Date(s + "T12:00:00"); d.setDate(d.getDate() - ((d.getDay() + 6) % 7) - (back || 0)); return ymd(d); };
  var uniq = function (a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); };

  function build(a, preview) {
    var has = function (k) { return (a.equip || []).indexOf(k) >= 0; };
    var first = String(a.first || "Player").trim().slice(0, 14) || "Player";
    var last = String(a.last || "").trim().charAt(0).toUpperCase();
    var name = last ? first + " " + last + "." : first;                 // the board takes 20 letters
    var chosen = a.days && a.days.length ? a.days : [1, 3, 5];
    var days = [1, 2, 3, 4, 5, 6, 0].filter(function (d) { return chosen.indexOf(d) >= 0; });
    var health = !!a.health, level = a.level || "new", goal = a.goal || "move", len = +a.len || 30;
    var aches = (a.aches || []).filter(function (x) { return x && x !== "none"; });
    var equip = (a.place === "gym" ? [] : (a.equip || [])).filter(function (x) { return x !== "none"; });
    var locs = a.place === "gym" ? ["ymca"] : a.place === "both" ? ["home", "ymca"] : ["home"];
    var ball = a.sport === "ball";
    var sportDays = health || !a.sport || a.sport === "none" ? [] : (a.sportDays || []);
    var sportTime = { am: "07:00", noon: "12:00", pm: "19:00" }[a.sportTime] || "19:00";

    /* home moves depend on what they own; gym moves are the same for everybody */
    var tier = has("db") ? "db" : has("kb") ? "kb" : has("bands") ? "band" : "bw";
    var push = level === "new" ? "incline_pushup" : "pushup";
    var cardio = has("bike") ? "bike_z2" : has("treadmill") ? "incline_walk" : level === "new" ? "walk" : "walk_jog";
    var HOME = {
      upper: {
        db: [["db_row", "floor_press", "db_shoulder_press", "db_curl", "oh_tri_ext", "lateral_raise"], ["floor_press", "db_row", "rear_delt_fly", "hammer_curl", push, "db_kickback"]],
        kb: [["kb_row", push, "kb_press", "oh_tri_ext", "prone_ytw", "bench_dip"], [push, "kb_row", "bench_dip", "kb_press", "prone_ytw", "oh_tri_ext"]],
        band: [["band_row", push, "band_pulldown", "band_curl", "band_lateral", "bench_dip"], [push, "band_row", "face_pull", "band_lateral", "band_curl", "prone_ytw"]],
        bw: [["table_row", push, "prone_ytw", "bench_dip", "cg_pushup", "open_book"], [push, "table_row", "cg_pushup", "prone_ytw", "bird_dog", "bench_dip"]]
      },
      legs: {
        db: [["goblet_squat", "rdl", "rev_lunge", "glute_bridge", "calf_raise", "step_up"], ["split_squat", "rdl", "goblet_squat", "glute_bridge", "calf_raise", "step_up"]],
        kb: [["goblet_squat", "kb_swing_lite", "rev_lunge", "bw_bridge", "calf_raise", "clam"], ["kb_swing_lite", "goblet_squat", "sl_rdl", "rev_lunge", "calf_raise", "bw_bridge"]],
        band: [["bw_squat", "bw_bridge", "rev_lunge", "clam", "calf_raise", "wall_sit"], ["rev_lunge", "bw_squat", "bw_bridge", "wall_sit", "calf_raise", "clam"]],
        bw: [["bw_squat", "bw_bridge", "rev_lunge", "wall_sit", "calf_raise", "clam"], ["rev_lunge", "bw_squat", "bw_bridge", "clam", "calf_raise", "wall_sit"]]
      },
      full: {
        db: [["goblet_squat", "floor_press", "db_row", "rdl", "db_shoulder_press", "db_curl"], ["rdl", push, "db_row", "rev_lunge", "lateral_raise", "hammer_curl"]],
        kb: [["goblet_squat", push, "kb_row", "kb_swing_lite", "kb_press", "calf_raise"], ["kb_swing_lite", push, "kb_row", "rev_lunge", "kb_press", "bw_bridge"]],
        band: [["bw_squat", push, "band_row", "bw_bridge", "band_lateral", "band_curl"], ["rev_lunge", push, "band_pulldown", "bw_bridge", "face_pull", "calf_raise"]],
        bw: [["bw_squat", push, "bw_bridge", "table_row", "rev_lunge", "prone_ytw"], ["rev_lunge", push, "table_row", "bw_squat", "prone_ytw", "calf_raise"]]
      }
    };
    var GYM = {
      upper: [["chest_press", "lat_pulldown", "db_shoulder_press", "cable_row", "db_curl", "tri_pushdown"], ["db_incline_press", "cable_row", "lateral_raise", "assist_pullup", "hammer_curl", "oh_tri_ext"]],
      legs: [["leg_press", "goblet_squat", "leg_curl", "leg_ext", "glute_bridge", "calf_raise"], ["goblet_squat", "rdl", "leg_press", "leg_curl", "seated_calf", "rev_lunge"]],
      full: [["goblet_squat", "lat_pulldown", "chest_press", "leg_curl", "db_shoulder_press", "cable_row"], ["leg_press", "db_row", "db_incline_press", "rdl", "cable_curl", "tri_pushdown"]]
    };
    /* sore shoulders or wrists: take the moves that load them out. Knees, back, hips and ankles are handled by the app's own swaps. */
    var SWAP = {};
    if (aches.indexOf("shoulder") >= 0) ["db_shoulder_press", "kb_press", "bench_dip"].forEach(function (x) { SWAP[x] = "prone_ytw"; });
    if (aches.indexOf("wrist") >= 0) { SWAP.pushup = "incline_pushup"; SWAP.cg_pushup = "incline_pushup"; SWAP.bench_dip = "prone_ytw"; }
    var ease = function (list) { return uniq(list.map(function (x) { return SWAP[x] || x; })); };
    var byLoc = function (k) { return { home: { A: ease(HOME[k][tier][0]), B: ease(HOME[k][tier][1]) }, ymca: { A: ease(GYM[k][0]), B: ease(GYM[k][1]) } }; };

    var W_UP = ["Brisk walk or march in place 3 min", "Arm circles x10 each way", "Cat-cow x10", "1 light warm-up set of the first move"];
    var W_LEG = ["Brisk walk or march in place 3 min", "Leg swings x10 each direction", "Bodyweight squat x10", "Glute bridge x12"];
    var C_UP = ["Doorway chest stretch 45 sec/side", "Cross-body shoulder stretch 30 sec/side", "Child's pose 60 sec"];
    var C_LEG = ["Couch stretch 45 sec/side", "Hamstring stretch 45 sec/side", "Wall calf stretch 30 sec/side"];
    var TIPS = ["Drink water early in the day, not all at night.", "Put protein in every meal and 125 g gets easy.", "Log it the day you do it."];
    var T = function (short, focus, o) { return Object.assign({ short: short, focus: focus, min: len, warm: [], core: [], coreSets: 2, cool: [], tub: 0, tips: TIPS }, o); };
    var stretch = [["walk", 1], ["wgs", 1], ["hip_9090", 1], ["ham_strap", 1], ["couch_str", 1], ["calf_wall", 1], ["figure4", 1]];
    var sportShort = ball ? "Court Day" : "Sport Day";
    var tpl = {
      J_UPPER: T("Upper", "Upper Body", { warm: W_UP, byLoc: byLoc("upper"), core: ["dead_bug", "plank"], cool: C_UP, note: "Light weight, slow on the way down, and leave 3 reps in the tank." }),
      J_LEGS: T("Legs", "Legs + Glutes", { warm: W_LEG, byLoc: byLoc("legs"), core: ["bird_dog", "side_plank"], cool: C_LEG, note: "Own every rep before you add weight." }),
      J_FULL: T("Full Body", "Full Body", { warm: W_LEG, byLoc: byLoc("full"), core: ["dead_bug", "side_plank"], cool: C_LEG, note: "Smooth reps, no grinding." }),
      J_CARDIO: T("Cardio", "Cardio + Core", { warm: ["Easy walk 3 min", "Cat-cow x10", "Leg swings x10 each direction"], main: [[cardio, 1]], byLoc: { home: { A: [[cardio, 1]] }, ymca: { A: [["incline_walk", 1]] } }, core: ["dead_bug", "side_plank", "knee_raise"], cool: C_LEG, note: "Go at a pace where you can still talk." }),
      J_WALK: T("Walk", "Walk + Stretch", { main: stretch, cool: ["Child's pose 60 sec", "Knees-to-chest 60 sec"], note: health ? "Walking and stretching only until a doctor clears you for more." : "Easy is the point today." }),
      J_REST: T("Rest", "Day Off: Optional Walk", { min: 20, main: [["walk", 1]], cool: ["Couch stretch 45 sec/side", "Child's pose 60 sec"], note: "No training today. A walk and a stretch if you feel like it." }),
      J_SPORT: T(sportShort, sportShort + ": Stay Loose", { min: 25, warm: ["Easy walk 3 min", "Cat-cow x10", "Ankle circles x10 each way", "Leg swings x10 each direction"], main: stretch.slice(1).concat([["walk", 1]]), core: ["bw_bridge", "bird_dog"], coreSets: 1, cool: ["Knees-to-chest 60 sec", "Child's pose 60 sec"], note: "Game or practice today. Stretch, take an easy walk, and show up loose. No weights, no jumping." })
    };

    /* which day gets what */
    var ROT = {
      strong: [["J_FULL"], ["J_FULL", "J_FULL"], ["J_UPPER", "J_LEGS", "J_FULL"], ["J_UPPER", "J_LEGS", "J_CARDIO", "J_FULL"], ["J_UPPER", "J_LEGS", "J_CARDIO", "J_UPPER", "J_FULL"], ["J_UPPER", "J_LEGS", "J_CARDIO", "J_UPPER", "J_FULL", "J_WALK"], ["J_UPPER", "J_LEGS", "J_CARDIO", "J_UPPER", "J_FULL", "J_CARDIO", "J_WALK"]],
      gas: [["J_FULL"], ["J_FULL", "J_CARDIO"], ["J_FULL", "J_CARDIO", "J_FULL"], ["J_FULL", "J_CARDIO", "J_LEGS", "J_CARDIO"], ["J_FULL", "J_CARDIO", "J_UPPER", "J_CARDIO", "J_LEGS"], ["J_FULL", "J_CARDIO", "J_UPPER", "J_CARDIO", "J_LEGS", "J_WALK"], ["J_FULL", "J_CARDIO", "J_UPPER", "J_CARDIO", "J_LEGS", "J_CARDIO", "J_WALK"]],
      move: [["J_FULL"], ["J_FULL", "J_WALK"], ["J_FULL", "J_WALK", "J_FULL"], ["J_FULL", "J_WALK", "J_FULL", "J_CARDIO"], ["J_FULL", "J_WALK", "J_UPPER", "J_CARDIO", "J_LEGS"], ["J_FULL", "J_WALK", "J_UPPER", "J_CARDIO", "J_LEGS", "J_WALK"], ["J_FULL", "J_WALK", "J_UPPER", "J_CARDIO", "J_LEGS", "J_WALK", "J_CARDIO"]]
    };
    /* Lifting goes on the picked days they don't play. If every picked day is a ball day, they lift those days anyway. */
    var lifting = days.filter(function (d) { return sportDays.indexOf(d) < 0; });
    var liftOnSport = !lifting.length, planDays = liftOnSport ? days : lifting;
    var rot = (ROT[goal === "muscle" ? "strong" : goal] || ROT.move)[planDays.length - 1];
    var weekPlan = {}, restDays = [];
    [0, 1, 2, 3, 4, 5, 6].forEach(function (d) { weekPlan[d] = "J_REST"; });
    days.forEach(function (d) { weekPlan[d] = health ? "J_WALK" : "J_UPPER"; });   // also the fallback when ball gets called off
    planDays.forEach(function (d, i) { weekPlan[d] = health ? "J_WALK" : rot[i]; });
    [0, 1, 2, 3, 4, 5, 6].forEach(function (d) { if (days.indexOf(d) < 0 && sportDays.indexOf(d) < 0) restDays.push(d); });

    var wake = okTime(a.wake, "06:00"), bed = okTime(a.bed, "22:00"), wind = addMin(bed, -60), read = addMin(bed, -40);
    return {
      id: a.id, joined: true, preview: !!preview, rev: a.rev || 1, fullName: name, firstName: first,
      league: "bro", noTeam: true, noMidday: true, health: health, plays: !health && !!a.sport && a.sport !== "none", aches: aches, liftOnSport: liftOnSport,
      theme: { accent: /^#[0-9a-f]{6}$/i.test(a.color || "") ? a.color : "#d4a017" },
      profile: { name: name, sport: ball ? "Basketball" : "Fitness", team: "", protein: 125, waterBase: 100, waterCourtExtra: 0, fiber: 30 },
      sportDays: sportDays, sportTime: sportTime, sportName: ball ? "Basketball" : "Your sport",
      programStart: monday(/^\d{4}-\d{2}-\d{2}$/.test(a.joined || "") ? a.joined : ymd(new Date()), level === "regular" ? 7 : 0),
      supplements: [], appointments: [], readsSpicy: false,
      off: (level === "new" ? ["trap_bar", "bfr_leg_ext", "bench_jump", "squat_jump", "snap_down", "smith_squat", "smith_row", "smith_incline", "hip_thrust"] : ["trap_bar", "bfr_leg_ext", "bench_jump", "squat_jump"]).concat(a.place === "home" ? ["calf_hsr"] : []),
      affirmations: ["I show up, even on the days I don't feel like it.", "Every rep I do today builds the strongest version of me.", "I take care of my body so I can take care of my people."],
      custom: {
        times: { wake: wake, workout: addMin(wake, 30), hottub: addMin(wake, 75), breakfast: addMin(wake, 90), lunch: "12:00", windDown: wind, read: read, bed: bed },
        features: { hotTub: false }, hide: { hottub: true }, waterWakeOz: 16,
        wind: [{ id: "wd_tv", time: wind, label: "Phone on charger. No screens" }, { id: "wd_stretch", time: addMin(wind, 10), label: "Easy stretch 5 min" }, { id: "wd_read", time: read, label: "Read 10 min" }, { id: "bed", time: bed, label: "In bed. Lights out" }],
        identity: ["Show up. Log it. Repeat.", "Small wins stack.", "Never miss twice.", "Rest is part of the work."],
        setup: { windows: [], locs: locs, home: locs[0], equip: equip, maxDB: null, offDays: [], weekOk: true, equipDone: true, miss: [] }
      },
      onboard: false, setupMode: "locations", windowsDefault: [], locsDefault: locs, homeEquipDefault: { equip: equip, maxDB: null },
      maxSets: level === "new" ? 2 : 3, mainCount: len <= 15 ? 3 : len <= 30 ? 5 : 6, coreCount: len <= 15 ? 1 : 2,
      weekPlan: weekPlan, heavyLegs: ["J_LEGS"], preCourtSwap: "J_UPPER", practiceTpl: "J_SPORT", gameTpl: "J_SPORT", restTpl: "J_REST", restDays: restDays,
      tpl: tpl
    };
  }

  var preview = false, a = null;
  try { preview = new URLSearchParams(location.search).get("preview") === "1"; } catch (e) {}
  try { a = JSON.parse(localStorage.getItem(preview ? "gs_join_preview" : "gs_join") || "null"); } catch (e) {}
  if (seg === "league" && a && a.id && a.first) { window.GS_PERSON = build(a, preview); return; }

  /* No answers on this phone, or an address the app does not know (the offline copy can hand one over).
     Never act as Brett: sync nothing, save off to the side, and send them where they belong. */
  window.__GS_GONE = 1;
  window.GS_PERSON = build({ id: "pv_none", first: "Guest", days: [1, 3, 5] }, true);
  if (seg === "league") location.replace("/join" + (preview ? "?preview=1" : ""));
  else location.replace(a && !preview ? "/league/" : seg === "join" ? "/join.html" : "/join");
})();
