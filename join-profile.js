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
  var uniqMoves = function (a) { var seen = {}; return a.filter(function (m) { if (seen[m[0]]) return false; return (seen[m[0]] = true); }); };

  /* What they play. warm: warm-up lines on lifting and sport days. moves: their extra moves on a sport day. */
  var SPORT = {
    ball: { name: "Basketball", day: "Court Day", warm: ["Ankle circles x10 each way", "Calf raises x12"], moves: ["calf_wall", "sl_balance"] },
    pickleball: { name: "Pickleball", day: "Pickleball Day", warm: ["Calf raises x12", "Shoulder rolls and arm swings x10"], moves: ["calf_wall", "prone_ytw"] },
    tennis: { name: "Tennis", day: "Tennis Day", warm: ["Calf raises x12", "Shoulder rolls and arm swings x10"], moves: ["calf_wall", "prone_ytw"] },
    golf: { name: "Golf", day: "Golf Day", warm: ["90/90 hip switches x8", "Open book x8 each side"], moves: ["hip_9090", "open_book"] },
    football: { name: "Flag football", day: "Football Day", warm: ["Hamstring walkouts x6", "Leg swings front to back x10"], moves: ["ham_strap", "bw_bridge"] },
    softball: { name: "Softball", day: "Softball Day", warm: ["Arm circles x10 each way", "Open book x8 each side"], moves: ["prone_ytw", "open_book"] },
    soccer: { name: "Soccer", day: "Soccer Day", warm: ["Hamstring walkouts x6", "Leg swings side to side x10"], moves: ["ham_strap", "adductor_rock"] },
    volleyball: { name: "Volleyball", day: "Volleyball Day", warm: ["Shoulder rolls and arm swings x10", "Calf raises x12"], moves: ["prone_ytw", "calf_wall"] },
    run: { name: "Running", day: "Run Day", warm: ["Calf raises x12", "Leg swings x10 each direction"], moves: ["calf_wall", "clam"] },
    bike: { name: "Biking", day: "Ride Day", warm: ["Hip circles x8 each way", "Cat-cow x10"], moves: ["couch_str", "open_book"] },
    swim: { name: "Swimming", day: "Swim Day", warm: ["Arm circles x10 each way", "Open book x8 each side"], moves: ["prone_ytw", "open_book"] },
    other: { name: "Your sport", day: "Sport Day", warm: [], moves: [] }
  };
  /* Extra moves for the areas they want to work on most, by what they have to lift with. PUSH = their push-up. */
  var FOCUS = {
    arms: { db: ["db_curl", "oh_tri_ext", "hammer_curl", "db_kickback"], kb: ["oh_tri_ext", "bench_dip", "cg_pushup", "band_curl", "table_row"], band: ["band_curl", "bench_dip", "cg_pushup"], bw: ["bench_dip", "cg_pushup", "table_row"], gym: ["db_curl", "tri_pushdown", "cable_curl", "oh_tri_ext"] },
    chest: { db: ["floor_press", "PUSH"], kb: ["PUSH", "cg_pushup"], band: ["PUSH", "cg_pushup"], bw: ["PUSH", "cg_pushup"], gym: ["chest_press", "db_incline_press"] },
    shoulders: { db: ["db_shoulder_press", "lateral_raise", "rear_delt_fly"], kb: ["kb_press", "prone_ytw"], band: ["band_lateral", "face_pull", "prone_ytw"], bw: ["prone_ytw"], gym: ["db_shoulder_press", "lateral_raise", "face_pull"] },
    back: { db: ["db_row", "rear_delt_fly"], kb: ["kb_row", "prone_ytw"], band: ["band_row", "band_pulldown"], bw: ["table_row", "prone_ytw"], gym: ["lat_pulldown", "cable_row", "assist_pullup"] },
    legs: { db: ["goblet_squat", "rdl", "split_squat", "step_up"], kb: ["goblet_squat", "kb_swing_lite", "sl_rdl"], band: ["bw_squat", "bw_bridge", "rev_lunge"], bw: ["bw_squat", "bw_bridge", "wall_sit"], gym: ["leg_press", "leg_curl", "leg_ext", "goblet_squat"] }
  };
  /* What goes in instead of a move they won't do or can't do yet, best first. */
  var REPL = {
    db_shoulder_press: ["lateral_raise", "rear_delt_fly", "prone_ytw"],
    kb_press: ["prone_ytw", "kb_row", "bird_dog"],
    oh_tri_ext: ["tri_pushdown", "db_kickback", "bench_dip", "bird_dog"],
    bench_dip: ["prone_ytw", "db_kickback", "bird_dog", "open_book"],
    pushup: ["incline_pushup"],
    cg_pushup: ["incline_pushup", "bench_dip", "prone_ytw", "bird_dog"],
    rev_lunge: ["step_up", "wall_sit", "bw_bridge", "clam", "bird_dog"],
    split_squat: ["step_up", "sl_rdl", "wall_sit", "bw_bridge", "clam"],
    walk_jog: ["walk"]
  };
  var NEED = { db_curl: ["db"], hammer_curl: ["db"], db_kickback: ["db"], db_row: ["db"], db_shoulder_press: ["db"], lateral_raise: ["db"], rear_delt_fly: ["db"], floor_press: ["db"], rdl: ["db"],
    oh_tri_ext: ["db", "kb"], goblet_squat: ["db", "kb"], kb_swing_lite: ["kb", "db"], sl_rdl: ["db", "kb"], kb_row: ["kb"], kb_press: ["kb"],
    tri_pushdown: ["bands"], face_pull: ["bands"], band_curl: ["bands"], band_lateral: ["bands"], band_row: ["bands"], band_pulldown: ["bands"] };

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
    var focus = health ? [] : (a.focus || []).slice(0, 2), wantsCore = focus.indexOf("core") >= 0;
    var wont = function (k) { return (a.skip || []).indexOf(k) >= 0; };
    var pushups = a.pushups || (level === "new" ? "few" : "some");
    var older = a.age === "40" || a.age === "50";

    /* what they play (answers saved before v3.20 had one "sport") */
    var picked = a.sports || (a.sport === "ball" ? ["ball"] : a.sport === "other" ? ["other"] : []);
    var sports = health ? [] : picked.filter(function (x) { return SPORT[x]; });
    var field = sports.filter(function (x) { return x !== "run" && x !== "bike"; });   // a game or practice scores 50
    var theirDays = sports.length ? (a.sportDays || []) : [];
    var sportDays = field.length ? theirDays : [];     // on the calendar as game days
    var rideDays = field.length ? [] : theirDays;      // runners and riders score by the mile instead
    var runs = sports.indexOf("run") >= 0, rides = sports.indexOf("bike") >= 0;
    var swimOnly = field.length === 1 && field[0] === "swim";
    var sportTime = { am: "07:00", noon: "12:00", pm: "19:00" }[a.sportTime] || "19:00";
    var fromSports = function (k, n) { var got = []; [0, 1].forEach(function (i) { sports.forEach(function (s) { var v = SPORT[s][k][i]; if (v && got.indexOf(v) < 0) got.push(v); }); }); return got.slice(0, n); };
    var prep = fromSports("warm", 2), extra = fromSports("moves", 4).map(function (x) { return [x, 1]; });

    /* moves they won't do or can't do yet stay out of the plan, Swap and Add */
    var hate = [];
    if (wont("overhead")) hate = hate.concat(["db_shoulder_press", "kb_press", "oh_tri_ext", "pike_pushup", "mb_thruster", "mb_halo", "arnold_press", "landmine_press"]);
    if (wont("lunges")) hate = hate.concat(["rev_lunge", "split_squat", "lat_lunge", "bulgarian_ss"]);
    if (wont("running")) hate = hate.concat(["walk_jog", "run_easy", "cardio_mix"]);
    if (wont("jumping")) hate = hate.concat(["bench_jump", "squat_jump", "snap_down"]);
    if (pushups === "none") hate = hate.concat(["pushup", "cg_pushup", "decline_pushup", "pike_pushup"]);
    if (pushups === "few") hate = hate.concat(["cg_pushup", "decline_pushup", "pike_pushup"]);
    var sore = [];
    if (aches.indexOf("shoulder") >= 0) sore = sore.concat(["db_shoulder_press", "kb_press", "bench_dip"]);
    if (aches.indexOf("wrist") >= 0) sore = sore.concat(["pushup", "cg_pushup", "bench_dip"]);
    var out = {}; hate.concat(sore).forEach(function (x) { out[x] = true; });

    /* home moves depend on what they own; gym moves are the same for everybody */
    var tier = has("db") ? "db" : has("kb") ? "kb" : has("bands") ? "band" : "bw";
    var push = pushups === "none" || pushups === "few" || out.pushup ? "incline_pushup" : "pushup";
    var like = a.cardio || "any", noRun = wont("running");
    var usual = has("bike") ? "bike_z2" : has("treadmill") ? "incline_walk" : level === "new" || noRun ? "walk" : "walk_jog";
    var homeCardio = like === "walk" ? (has("treadmill") ? "incline_walk" : "walk") : like === "run" && !noRun ? "walk_jog" : usual;
    var gymCardio = like === "bike" ? "bike_z2" : like === "row" ? "row_z2" : like === "run" && !noRun ? "walk_jog" : "incline_walk";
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
    var count = len <= 15 ? 3 : len <= 30 ? 5 : 6;
    var can = function (x, gear) { return gear === "gym" || !NEED[x] || NEED[x].some(has); };
    var ease = function (list, gear) {
      var got = [];
      list.forEach(function (x) {
        var y = x;
        if (out[x]) {
          var pool = x === "db_shoulder_press" && aches.indexOf("shoulder") >= 0 ? ["prone_ytw", "bird_dog"] : REPL[x] || [];
          y = pool.filter(function (r) { return !out[r] && can(r, gear) && list.indexOf(r) < 0 && got.indexOf(r) < 0; })[0];
        }
        if (y && got.indexOf(y) < 0) got.push(y);
      });
      return got;
    };
    /* the areas they picked go right after the first move, so a short workout still gets them */
    var focusInto = function (list, kind, gear) {
      var add = [], second = null;
      focus.forEach(function (f) {
        if (!FOCUS[f] || (kind === "upper" && f === "legs") || (kind === "legs" && f !== "legs")) return;
        var ok = FOCUS[f][gear].map(function (x) { return x === "PUSH" ? push : x; }).filter(function (x) { return !out[x] && can(x, gear) && x !== list[0] && add.indexOf(x) < 0; });
        var main = list.filter(function (x) { return ok.indexOf(x) >= 0; })[0] || ok[0];   // the one already in the day comes first
        if (!main) return;
        add.push(main);
        if (!second && kind !== "full" && count >= 5) second = ok.filter(function (x) { return x !== main && list.slice(0, count).indexOf(x) < 0; })[0] || null;
      });
      if (second && add.indexOf(second) < 0) add.push(second);
      return add.length ? uniq([list[0]].concat(add, list.slice(1))) : list;
    };
    var byLoc = function (k) {
      var m = function (l, gear) { return focusInto(ease(l, gear), k, gear); };
      return { home: { A: m(HOME[k][tier][0], tier), B: m(HOME[k][tier][1], tier) }, ymca: { A: m(GYM[k][0], "gym"), B: m(GYM[k][1], "gym") } };
    };
    var core = function (x, y, z) { return wantsCore ? [x, y, z] : [x, y]; };

    var W_UP = ["Brisk walk or march in place 3 min", prep[0] || "Arm circles x10 each way", prep[1] || "Cat-cow x10", "1 light warm-up set of the first move"];
    var W_LEG = ["Brisk walk or march in place 3 min", prep[0] || "Leg swings x10 each direction", prep[1] || "Bodyweight squat x10", "Glute bridge x12"];
    if (older) {   // a longer warm-up at 40 and up
      W_UP = uniq(W_UP.concat(["Shoulder rolls x10 each way", "Hip circles x8 each way"]));
      W_LEG = uniq(W_LEG.concat(["Hip circles x8 each way", "Ankle circles x10 each way"]));
    }
    var W_LOOSE = uniq(["Easy walk 3 min"].concat(prep, ["Cat-cow x10", "Ankle circles x10 each way", "Leg swings x10 each direction"])).slice(0, 4);
    var C_UP = ["Doorway chest stretch 45 sec/side", "Cross-body shoulder stretch 30 sec/side", "Child's pose 60 sec"];
    var C_LEG = ["Couch stretch 45 sec/side", "Hamstring stretch 45 sec/side", "Wall calf stretch 30 sec/side"];
    var TIPS = ["Drink water early in the day, not all at night.", "Put protein in every meal and 125 g gets easy.", "Log it the day you do it."];
    var T = function (short, focusName, o) { return Object.assign({ short: short, focus: focusName, min: len, warm: [], core: [], coreSets: 2, cool: [], tub: 0, tips: TIPS }, o); };
    var stretch = [["walk", 1], ["wgs", 1], ["hip_9090", 1], ["ham_strap", 1], ["couch_str", 1], ["calf_wall", 1], ["figure4", 1]];
    var sportShort = !field.length ? "Sport Day" : field.length === 1 ? SPORT[field[0]].day : "Game Day";
    var rideShort = runs && rides ? "Cardio Day" : rides ? "Ride Day" : "Run Day";
    var tpl = {
      J_UPPER: T("Upper", "Upper Body", { warm: W_UP, byLoc: byLoc("upper"), core: core("dead_bug", "plank", "side_plank"), cool: C_UP, note: "Light weight, slow on the way down, and leave 3 reps in the tank." }),
      J_LEGS: T("Legs", "Legs + Glutes", { warm: W_LEG, byLoc: byLoc("legs"), core: core("bird_dog", "side_plank", "dead_bug"), cool: C_LEG, note: "Own every rep before you add weight." }),
      J_FULL: T("Full Body", "Full Body", { warm: W_LEG, byLoc: byLoc("full"), core: core("dead_bug", "side_plank", "plank"), cool: C_LEG, note: "Smooth reps, no grinding." }),
      J_CARDIO: T("Cardio", "Cardio + Core", { warm: ["Easy walk 3 min", prep[0] || "Cat-cow x10", prep[1] || "Leg swings x10 each direction"], main: [[homeCardio, 1]], byLoc: { home: { A: [[homeCardio, 1]] }, ymca: { A: [[gymCardio, 1]] } }, core: ["dead_bug", "side_plank", "knee_raise"], cool: C_LEG, note: "Go at a pace where you can still talk." }),
      J_WALK: T("Walk", "Walk + Stretch", { main: stretch, cool: ["Child's pose 60 sec", "Knees-to-chest 60 sec"], note: health ? "Walking and stretching only until a doctor clears you for more." : "Easy is the point today." }),
      J_REST: T("Rest", "Day Off: Optional Walk", { min: 20, main: [["walk", 1]], cool: ["Couch stretch 45 sec/side", "Child's pose 60 sec"], note: "No training today. A walk and a stretch if you feel like it." }),
      J_SPORT: T(sportShort, sportShort + ": Stay Loose", { min: 25, warm: W_LOOSE, main: uniqMoves(extra.concat(stretch.slice(1), [["walk", 1]])), core: ["bw_bridge", "bird_dog"], coreSets: 1, cool: ["Knees-to-chest 60 sec", "Child's pose 60 sec"], note: "Game or practice today. Stretch, take an easy walk, and show up loose. No weights, no jumping." }),
      J_RIDE: T(rideShort, rideShort + ": Loose Up", { min: 20, warm: W_LOOSE, main: uniqMoves(extra.concat([["calf_wall", 1], ["hip_9090", 1], ["couch_str", 1]])), core: ["bw_bridge", "bird_dog"], coreSets: 1, cool: C_LEG, note: "Miles day. Do these, go, then log the miles under Cardio. 10 points a mile, up to 50." })
    };

    /* which day gets what */
    var ROT = {
      strong: [["J_FULL"], ["J_FULL", "J_FULL"], ["J_UPPER", "J_LEGS", "J_FULL"], ["J_UPPER", "J_LEGS", "J_CARDIO", "J_FULL"], ["J_UPPER", "J_LEGS", "J_CARDIO", "J_UPPER", "J_FULL"], ["J_UPPER", "J_LEGS", "J_CARDIO", "J_UPPER", "J_FULL", "J_WALK"], ["J_UPPER", "J_LEGS", "J_CARDIO", "J_UPPER", "J_FULL", "J_CARDIO", "J_WALK"]],
      gas: [["J_FULL"], ["J_FULL", "J_CARDIO"], ["J_FULL", "J_CARDIO", "J_FULL"], ["J_FULL", "J_CARDIO", "J_LEGS", "J_CARDIO"], ["J_FULL", "J_CARDIO", "J_UPPER", "J_CARDIO", "J_LEGS"], ["J_FULL", "J_CARDIO", "J_UPPER", "J_CARDIO", "J_LEGS", "J_WALK"], ["J_FULL", "J_CARDIO", "J_UPPER", "J_CARDIO", "J_LEGS", "J_CARDIO", "J_WALK"]],
      move: [["J_FULL"], ["J_FULL", "J_WALK"], ["J_FULL", "J_WALK", "J_FULL"], ["J_FULL", "J_WALK", "J_FULL", "J_CARDIO"], ["J_FULL", "J_WALK", "J_UPPER", "J_CARDIO", "J_LEGS"], ["J_FULL", "J_WALK", "J_UPPER", "J_CARDIO", "J_LEGS", "J_WALK"], ["J_FULL", "J_WALK", "J_UPPER", "J_CARDIO", "J_LEGS", "J_WALK", "J_CARDIO"]]
    };
    /* Lifting goes on the picked days they don't play. If every picked day is a sport day, they lift those days anyway. */
    var busy = sportDays.concat(rideDays);
    var lifting = days.filter(function (d) { return busy.indexOf(d) < 0; });
    var liftOnSport = !lifting.length, planDays = liftOnSport ? days : lifting;
    var rot = (ROT[goal === "muscle" ? "strong" : goal] || ROT.move)[planDays.length - 1];
    var weekPlan = {}, restDays = [];
    [0, 1, 2, 3, 4, 5, 6].forEach(function (d) { weekPlan[d] = "J_REST"; });
    days.forEach(function (d) { weekPlan[d] = health ? "J_WALK" : "J_UPPER"; });   // also the fallback when a game gets called off
    planDays.forEach(function (d, i) { weekPlan[d] = health ? "J_WALK" : rot[i]; });
    rideDays.forEach(function (d) { if (planDays.indexOf(d) < 0) weekPlan[d] = "J_RIDE"; });
    [0, 1, 2, 3, 4, 5, 6].forEach(function (d) { if (days.indexOf(d) < 0 && busy.indexOf(d) < 0) restDays.push(d); });

    var wake = okTime(a.wake, "06:00"), bed = okTime(a.bed, "22:00"), wind = addMin(bed, -60), read = addMin(bed, -40);
    var workout = { noon: "12:00", after: "17:30", night: "19:30" }[a.when] || addMin(wake, 30);
    var morning = !a.when || a.when === "early" || a.when === "vary";
    return {
      id: a.id, joined: true, preview: !!preview, rev: a.rev || 1, fullName: name, firstName: first,
      league: "bro", noTeam: true, noMidday: true, health: health, plays: field.length > 0, aches: aches, liftOnSport: liftOnSport,
      playAsk: swimOnly ? "Swim today?" : field.indexOf("swim") >= 0 ? "Game, practice or swim today?" : "Game or practice today?",
      playDid: swimOnly ? "Swam" : "Played", swimOnly: swimOnly, cardioMode: like === "bike" || (rides && !runs) ? "bike" : "run", longWarm: older,
      theme: { accent: /^#[0-9a-f]{6}$/i.test(a.color || "") ? a.color : "#d4a017" },
      profile: { name: name, sport: field.indexOf("ball") >= 0 ? "Basketball" : "Fitness", team: "", protein: 125, waterBase: 100, waterCourtExtra: 0, fiber: 30 },
      sportDays: sportDays, sportTime: sportTime, sportName: field.length === 1 ? SPORT[field[0]].name : field.length === 2 ? SPORT[field[0]].name + " / " + SPORT[field[1]].name : field.length ? "Game day" : "Your sport",
      programStart: monday(/^\d{4}-\d{2}-\d{2}$/.test(a.joined || "") ? a.joined : ymd(new Date()), level === "regular" ? 7 : 0),
      supplements: [], appointments: [], readsSpicy: false,
      off: (level === "new" ? ["trap_bar", "bfr_leg_ext", "bench_jump", "squat_jump", "snap_down", "smith_squat", "smith_row", "smith_incline", "hip_thrust"] : ["trap_bar", "bfr_leg_ext", "bench_jump", "squat_jump"]).concat(a.place === "home" ? ["calf_hsr", "landmine_press", "trx_row"] : [], hate),
      affirmations: ["I show up, even on the days I don't feel like it.", "Every rep I do today builds the strongest version of me.", "I take care of my body so I can take care of my people."],
      custom: {
        times: { wake: wake, workout: workout, hottub: addMin(wake, 75), breakfast: addMin(wake, morning ? 90 : 30), lunch: a.when === "noon" ? "12:45" : "12:00", windDown: wind, read: read, bed: bed },
        features: { hotTub: false }, hide: { hottub: true }, waterWakeOz: 16,
        wind: [{ id: "wd_tv", time: wind, label: "Phone on charger. No screens" }, { id: "wd_stretch", time: addMin(wind, 10), label: "Easy stretch 5 min" }, { id: "wd_read", time: read, label: "Read 10 min" }, { id: "bed", time: bed, label: "In bed. Lights out" }],
        identity: ["Show up. Log it. Repeat.", "Small wins stack.", "Never miss twice.", "Rest is part of the work."],
        setup: { windows: [], locs: locs, home: locs[0], equip: equip, maxDB: null, offDays: [], weekOk: true, equipDone: true, miss: [] }
      },
      onboard: false, setupMode: "locations", windowsDefault: [], locsDefault: locs, homeEquipDefault: { equip: equip, maxDB: null },
      maxSets: level === "new" ? 2 : 3, mainCount: count, coreCount: (len <= 15 ? 1 : 2) + (wantsCore ? 1 : 0),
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
