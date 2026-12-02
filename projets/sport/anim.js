/* Forge · moteur d'animation des mannequins (squelette 2D + poses clés)
   Repère : sol en y = 0, y vers le haut, le mannequin regarde vers +x.
   Angles en degrés : 0 = vers le bas, 90 = vers l'avant (+x), 180 = vers le haut, -90 = vers l'arrière. */
(function () {
  'use strict';
  var L = { th: 44, sh: 42, to: 52, ne: 17, hr: 10, ua: 29, fa: 27, ft: 12 };
  var NS = 'http://www.w3.org/2000/svg';

  function rad(a) { return a * Math.PI / 180; }
  function dir(a) { a = rad(a); return [Math.sin(a), -Math.cos(a)]; }
  function ang(vx, vy) { return Math.atan2(vx, -vy) * 180 / Math.PI; }
  function add(p, v, k) { return [p[0] + v[0] * k, p[1] + v[1] * k]; }
  function lerp(a, b, u) { return a + (b - a) * u; }
  function alerp(a, b, u) { var d = ((b - a) % 360 + 540) % 360 - 180; return a + d * u; }
  function M(base, o) { var r = {}, k; for (k in base) r[k] = base[k]; for (k in o) r[k] = o[k]; return r; }

  /* IK à deux segments : racine R, cible T, longueurs a et b, s = sens du pli */
  function ik(R, T, a, b, s) {
    var dx = T[0] - R[0], dy = T[1] - R[1], d = Math.hypot(dx, dy);
    d = Math.max(Math.abs(a - b) + 0.01, Math.min(a + b - 0.01, d));
    var base = ang(dx, dy);
    var c = (a * a + d * d - b * b) / (2 * a * d);
    var A = Math.acos(Math.max(-1, Math.min(1, c))) * 180 / Math.PI;
    var u = base + s * A, Mi = add(R, dir(u), a);
    return [u, ang(T[0] - Mi[0], T[1] - Mi[1])];
  }

  function limb(S, key, spec, R, a, b, mir, defB) {
    var g, m = mir ? -1 : 1;
    if (Array.isArray(spec)) g = spec.slice();
    else if (spec) { g = ik(R, [spec.x, spec.y], a, b, spec.b == null ? defB : spec.b); if (mir) g = [-g[0], -g[1]]; }
    else g = [0, 0];
    S.ang[key] = g;
    var Mi = add(R, dir(m * g[0]), a), E = add(Mi, dir(m * g[1]), b);
    S[key] = [R, Mi, E];
  }

  function foot(S, key, fkey, fspec, mir, front) {
    var shin = S.ang[key][1], f, m = mir ? -1 : 1;
    if (fspec != null) f = fspec;
    else if (front) f = shin + 90;
    else { var r = 90 - shin; f = (r >= 50 && r <= 150) ? 90 : shin + 90; }
    S.ang[fkey] = f;
    var ank = S[key][2], len = front ? 7 : L.ft;
    S[fkey] = [ank, add(ank, dir(m * f), len)];
    S['_fl' + fkey] = len;
  }

  /* Pose -> squelette résolu */
  function resolve(p, view) {
    var front = view === 'front';
    var auto = p.y == null;
    var hip = [auto ? 0 : (p.x || 0), auto ? 0 : p.y];
    var t = p.t == null ? 180 : p.t, u = dir(t);
    var pp = front ? [u[1], -u[0]] : [0, 0];
    var sh = add(hip, u, L.to);
    var hw = front ? 8 : 0, sw = front ? 14 : 0;
    var S = { hip: hip, sh: sh, t: t, h: p.h || 0, c: p.c || 0, ang: {}, front: front };
    S.hipN = add(hip, pp, hw); S.hipF = add(hip, pp, -hw);
    S.shN = add(sh, pp, sw); S.shF = add(sh, pp, -sw);
    S.head = add(sh, dir(t + S.h), L.ne);
    limb(S, 'aN', p.aN, S.shN, L.ua, L.fa, false, -1);
    limb(S, 'aF', p.aF, S.shF, L.ua, L.fa, front, -1);
    limb(S, 'lN', p.lN, S.hipN, L.th, L.sh, false, 1);
    limb(S, 'lF', p.lF, S.hipF, L.th, L.sh, front, 1);
    foot(S, 'lN', 'fN', p.fN, false, front);
    foot(S, 'lF', 'fF', p.fF, front, front);
    var air = p.air || 0;
    if (auto) {
      var an = p.an || [0.5, 0.5, 0];
      var sw2 = an[0] + an[1] + an[2] || 1;
      var ax = (an[0] * S.lN[2][0] + an[1] * S.lF[2][0] + an[2] * hip[0]) / sw2;
      var pts = [S.lN[2], S.lF[2], S.lN[1], S.lF[1], S.aN[2], S.aF[2], S.aN[1], S.aF[1]];
      var mn = Math.min(hip[1] - 7, sh[1] - 7, S.head[1] - L.hr);
      pts.forEach(function (q) { if (q[1] < mn) mn = q[1]; });
      if (p.fN != null && S.fN[1][1] < mn) mn = S.fN[1][1];
      if (p.fF != null && S.fF[1][1] < mn) mn = S.fF[1][1];
      shift(S, (p.x || 0) - ax, -mn + air);
    } else if (air) shift(S, 0, air);
    /* orteils posés au sol plutôt que dans le sol */
    ['fN', 'fF'].forEach(function (k) {
      var a = S[k][0], to = S[k][1], len = S['_fl' + k];
      if (to[1] < 0 && a[1] >= -1 && a[1] < len) {
        var fd = ang(to[0] - a[0], to[1] - a[1]);
        var nf = (Math.sin(rad(fd)) >= 0 ? 1 : -1) * Math.acos(Math.max(-1, Math.min(1, a[1] / len))) * 180 / Math.PI;
        S[k] = [a, add(a, dir(nf), len)];
      }
    });
    return S;
  }

  function shift(S, dx, dy) {
    function mv(q) { q[0] += dx; q[1] += dy; }
    var seen = [];
    function mvo(q) { if (seen.indexOf(q) < 0) { seen.push(q); mv(q); } }
    ['hip', 'sh', 'head', 'hipN', 'hipF', 'shN', 'shF'].forEach(function (k) { mvo(S[k]); });
    ['aN', 'aF', 'lN', 'lF', 'fN', 'fF'].forEach(function (k) { S[k].forEach(mvo); });
  }

  /* ---------- interpolation ---------- */
  var LIMBS = ['aN', 'aF', 'lN', 'lF'];
  function ease(u) { return u * u * (3 - 2 * u); }

  function prep(an) {
    if (an._r) return;
    an._r = an.k.map(function (fr) { return resolve(fr[0], an.v); });
    var T = 0;
    an.k.forEach(function (fr) { T += (fr[1] || 0) + (fr[2] || 0); });
    an._T = T || 1;
  }

  function mix(A, B, rA, rB, u) {
    if (u <= 0) return A;
    if (u >= 1) return B;
    var P = {};
    P.t = alerp(A.t == null ? 180 : A.t, B.t == null ? 180 : B.t, u);
    P.h = lerp(A.h || 0, B.h || 0, u);
    P.c = lerp(A.c || 0, B.c || 0, u);
    P.air = lerp(A.air || 0, B.air || 0, u);
    if (A.y == null && B.y == null) {
      P.x = lerp(A.x || 0, B.x || 0, u);
      var a1 = A.an || [0.5, 0.5, 0], b1 = B.an || [0.5, 0.5, 0];
      P.an = [lerp(a1[0], b1[0], u), lerp(a1[1], b1[1], u), lerp(a1[2], b1[2], u)];
    } else {
      P.x = lerp(rA.hip[0], rB.hip[0], u);
      P.y = lerp(rA.hip[1] - (A.air || 0), rB.hip[1] - (B.air || 0), u);
    }
    LIMBS.forEach(function (k) {
      var sa = A[k] || [0, 0], sb = B[k] || [0, 0];
      if (Array.isArray(sa) && Array.isArray(sb)) P[k] = [alerp(sa[0], sb[0], u), alerp(sa[1], sb[1], u)];
      else if (!Array.isArray(sa) && !Array.isArray(sb)) P[k] = { x: lerp(sa.x, sb.x, u), y: lerp(sa.y, sb.y, u), b: sa.b };
      else P[k] = [alerp(rA.ang[k][0], rB.ang[k][0], u), alerp(rA.ang[k][1], rB.ang[k][1], u)];
    });
    ['fN', 'fF'].forEach(function (k) {
      if (A[k] == null && B[k] == null) return;
      P[k] = alerp(A[k] != null ? A[k] : rA.ang[k], B[k] != null ? B[k] : rB.ang[k], u);
    });
    return P;
  }

  function poseAt(an, ph) {
    prep(an);
    var time = ((ph % 1) + 1) % 1 * an._T, n = an.k.length, acc = 0;
    for (var i = 0; i < n; i++) {
      var fr = an.k[i], hold = fr[2] || 0, d = fr[1] || 0;
      if (time < acc + hold) return { p: fr[0], i: i, u: 0 };
      if (time < acc + hold + d) {
        var j = (i + 1) % n, u = ease((time - acc - hold) / d);
        return { p: mix(fr[0], an.k[j][0], an._r[i], an._r[j], u), i: i, u: u };
      }
      acc += hold + d;
    }
    return { p: an.k[0][0], i: 0, u: 0 };
  }

  function skeletonAt(an, ph) { return resolve(poseAt(an, ph).p, an.v); }

  /* ---------- bibliothèque de poses ---------- */
  var ANIMS = {};
  function anim(id, o) { ANIMS[id] = o; }
  function sw(p) {
    var r = M(p, {});
    r.aN = p.aF; r.aF = p.aN; r.lN = p.lF; r.lF = p.lN; r.fN = p.fF; r.fF = p.fN;
    if (p.an) r.an = [p.an[1], p.an[0], p.an[2]];
    return r;
  }
  /* corps gainé en ligne droite entre un pivot (chevilles ou genoux) et les épaules */
  function ligne(px, py, shy, o) {
    o = o || {};
    var knee = !!o.knee, Ll = knee ? L.th : L.th + L.sh, Lt = Ll + L.to, d = o.dir || 1;
    var dy = shy - py, dx = d * Math.sqrt(Math.max(0, Lt * Lt - dy * dy));
    var S = [px + dx, shy], hip = [px + dx * Ll / Lt, py + dy * Ll / Lt];
    var t = ang(S[0] - hip[0], S[1] - hip[1]), la = ang(px - hip[0], py - hip[1]);
    var sh = o.shin == null ? -120 : o.shin;
    var p = { x: hip[0], y: hip[1], t: t, h: o.h || 0, lN: knee ? [la, sh] : [la, la], lF: knee ? [la - 2, sh - 4] : [la - 2, la - 2] };
    if (o.hands) { p.aN = { x: o.hands[0], y: o.hands[1], b: o.b }; p.aF = { x: o.hands[0] - 3, y: o.hands[1], b: o.b }; }
    return M(p, o.p || {});
  }

  var ST = { t: 180, aN: [6, 12], aF: [-6, 2], lN: [2, 0], lF: [-2, 0] };
  var FST = { t: 180, aN: [10, 4], aF: [10, 4], lN: [3, 0], lF: [3, 0], an: [0, 0, 1] };
  var SQ = { t: 140, h: -10, aN: [92, 92], aF: [88, 88], lN: [78, -22], lF: [75, -24] };
  var CROUCH = { x: -18, y: 47, t: 105, h: -10, lN: [75, -35], lF: [72, -38], aN: [3, 0], aF: [0, 0] };
  var JUMP = { t: 180, aN: [172, 178], aF: [166, 174], lN: [0, 4], lF: [-4, 2], fN: 35, fF: 30, air: 26 };

  // ===== CARDIO / ÉCHAUFFEMENT =====
  var JJ_O = M(FST, { aN: [158, 172], aF: [158, 172], lN: [22, 20], lF: [22, 20] });
  var JJ_M = M(FST, { aN: [90, 96], aF: [90, 96], lN: [13, 12], lF: [13, 12], air: 9 });
  anim('jumping-jacks', { v: 'front', k: [[FST, 0.22], [JJ_M, 0.2], [JJ_O, 0.22], [JJ_M, 0.2]] });

  var RUN_A = { t: 176, aN: [-40, 35], aF: [40, 140], lN: [88, 4], lF: [-2, 0], an: [0, 0, 1], air: 3 };
  anim('montees-genoux', { v: 'side', k: [[RUN_A, 0.24], [sw(RUN_A), 0.24]] });
  var KICK_A = { t: 178, aN: [-30, 40], aF: [30, 130], lN: [-6, -165], lF: [-1, 0], an: [0, 0, 1], air: 3 };
  anim('talons-fesses', { v: 'side', k: [[KICK_A, 0.24], [sw(KICK_A), 0.24]] });
  var WALK_A = { t: 180, aN: [-20, 10], aF: [22, 60], lN: [50, -10], lF: [-2, 0], an: [0, 0, 1] };
  anim('marche-sur-place', { v: 'side', k: [[WALK_A, 0.5], [sw(WALK_A), 0.5]] });
  var SPR_A = { t: 168, h: 8, aN: [-50, 30], aF: [45, 150], lN: [92, 10], lF: [-6, 0], an: [0, 0, 1], air: 4 };
  anim('sprint-sur-place', { v: 'side', k: [[SPR_A, 0.17], [sw(SPR_A), 0.17]] });
  var RUN1 = { t: 166, h: 10, aN: [-55, 20], aF: [50, 150], lN: [55, 0], lF: [-35, -110], an: [0, 0, 1], air: 2 };
  var RUN2 = { t: 166, h: 10, aN: [-10, 70], aF: [10, 90], lN: [10, -60], lF: [15, -20], an: [0, 0, 1], air: 12 };
  anim('sprint', { v: 'side', k: [[RUN1, 0.14], [RUN2, 0.14], [sw(RUN1), 0.14], [sw(RUN2), 0.14]] });

  var ROPE_D = { t: 180, aN: [14, 75], aF: [10, 72], lN: [1, 0], lF: [-1, 0], an: [0, 0, 1] };
  var ROPE_U = M(ROPE_D, { air: 10, fN: 45, fF: 40, lN: [3, -2], lF: [0, -3] });
  anim('corde-a-sauter', { v: 'side', k: [[ROPE_D, 0.2], [ROPE_U, 0.2]], props: [{ k: 'corde' }] });
  anim('corde-imaginaire', { v: 'side', k: [[ROPE_D, 0.2], [ROPE_U, 0.2]] });

  var PL_HI = ligne(-72, 6, 56, { hands: [58, 2], p: { lN: { x: -72, y: 6 }, lF: { x: -75, y: 6 } } });
  var MC_M = M(PL_HI, { x: 5, y: 50, t: 96.6, lN: { x: -38, y: 14, b: 1 }, lF: { x: -36, y: 14, b: 1 } });
  anim('mountain-climbers', { v: 'side', tapis: 1, k: [[M(PL_HI, { lN: { x: 2, y: 16, b: 1 } }), 0.12], [MC_M, 0.12], [M(PL_HI, { lF: { x: -1, y: 16, b: 1 } }), 0.12], [MC_M, 0.12]] });

  var PL_B = ligne(-95, 6, 56, { hands: [34, 2], p: { lN: { x: -95, y: 6 }, lF: { x: -98, y: 6 } } });
  var CRB = M(CROUCH, { aN: { x: 34, y: 2 }, aF: { x: 31, y: 2 }, lN: { x: 0, y: 3, b: 1 }, lF: { x: -3, y: 3, b: 1 } });
  var FLY = M(CRB, { x: -25, y: 54, t: 100, h: -5, lN: { x: -58, y: 22, b: 1 }, lF: { x: -61, y: 24, b: 1 } });
  var JUMPB = M(JUMP, { x: 0 });
  var STE = M(ST, { x: 0, y: 86, lN: { x: 1.5, y: 1 }, lF: { x: -1.5, y: 1 } });
  anim('burpees', { v: 'side', tapis: 1, k: [[STE, 0.3], [CRB, 0.14], [FLY, 0.14], [PL_B, 0.3, 0.12], [FLY, 0.14], [CRB, 0.22], [JUMPB, 0.3], [M(ST, { aN: [20, 30], aF: [10, 20] }), 0.25], [ST, 0.01]] });
  var HB = M(PL_B, { x: -18.3, y: 52, t: 94.4, lN: { x: -95, y: 6, b: 1 }, lF: { x: -3, y: 3, b: 1 } });
  anim('burpee-facile', { v: 'side', tapis: 1, k: [[STE, 0.45], [CRB, 0.4], [HB, 0.4], [PL_B, 0.4, 0.3], [HB, 0.4], [CRB, 0.45]] });

  var SQJ = M(SQ, { aN: [-40, -30], aF: [-44, -34] });
  anim('squat-saute', { v: 'side', k: [[ST, 0.32], [SQJ, 0.2], [M(JUMP, { air: 30 }), 0.28], [M(SQ, { aN: [60, 70], aF: [56, 66], lN: [60, -20], lF: [58, -22], t: 150 }), 0.3]] });

  var SK_A = { t: 196, x: -38, aN: [-40, -50], aF: [55, 60], lN: [-25, -40], lF: [6, -6], an: [0, 0, 1] };
  var SK_B = { t: 164, x: 38, aN: [55, 60], aF: [-40, -50], lN: [6, -6], lF: [-25, -40], an: [0, 0, 1] };
  var SK_M = { t: 180, x: 0, aN: [20, 30], aF: [20, 30], lN: [10, -10], lF: [10, -10], an: [0, 0, 1], air: 18 };
  anim('patineur', { v: 'front', k: [[SK_A, 0.25, 0.08], [SK_M, 0.25], [SK_B, 0.25, 0.08], [SK_M, 0.25]] });

  anim('cercles-bras', { v: 'side', k: [[M(ST, { aN: [0, 0], aF: [6, 6] }), 0.3], [M(ST, { aN: [90, 90], aF: [96, 96] }), 0.3], [M(ST, { aN: [180, 180], aF: [186, 186] }), 0.3], [M(ST, { aN: [270, 270], aF: [276, 276] }), 0.3]] });
  var LS = { t: 180, aN: [8, 14], aF: [80, 90], lF: [0, 0], an: [0, 1, 0] };
  anim('balancier-jambes', { v: 'side', k: [[M(LS, { lN: [62, 58], t: 186 }), 0.6], [M(LS, { lN: [-32, -38], t: 174 }), 0.6]] });

  var QUAD = { x: -30, y: 47, t: 104, lN: [0, -90], lF: [-2, -92], aN: [2, 0], aF: [0, -2] };
  anim('chat-vache', { v: 'side', tapis: 1, k: [[M(QUAD, { c: 12, h: -50, y: 49, t: 106 }), 1.4, 0.5], [M(QUAD, { c: -10, h: 38, t: 102 }), 1.4, 0.5]] });

  var LAT_R = M(FST, { t: 160, aN: [8, 4], aF: [-160, -140] });
  var LAT_L = M(FST, { t: 200, aN: [-160, -140], aF: [8, 4] });
  anim('inclinaison-laterale', { v: 'front', k: [[FST, 0.9], [LAT_R, 0.9, 0.6], [FST, 0.9], [LAT_L, 0.9, 0.6]] });

  // ===== HAUT DU CORPS =====
  var WP_U = ligne(-45, 4, 128, { hands: [70, 125] });
  var WP_D = ligne(-45, 4, 118, { hands: [70, 125] });
  anim('pompes-murales', { v: 'side', k: [[WP_U, 0.9, 0.15], [WP_D, 0.9, 0.15]], props: [{ k: 'mur', x: 76 }] });
  var IP_U = ligne(-37, 6, 100, { hands: [66, 46] });
  var IP_D = ligne(-37, 6, 68, { hands: [66, 46] });
  anim('pompes-inclinees', { v: 'side', k: [[IP_U, 0.9, 0.15], [IP_D, 0.9, 0.15]], props: [{ k: 'chaise', x: 56, w: 38, s: 44, dos: 'd' }] });
  var KP_U = ligne(-22, 4, 56, { knee: 1, hands: [60, 2] });
  var KP_D = ligne(-22, 4, 18, { knee: 1, hands: [60, 2] });
  anim('pompes-genoux', { v: 'side', tapis: 1, k: [[KP_U, 0.9, 0.15], [KP_D, 0.9, 0.15]] });
  var PU = ligne(-72, 6, 56, { hands: [58, 2] });
  var PD = ligne(-72, 6, 17, { hands: [58, 2] });
  anim('pompes', { v: 'side', tapis: 1, k: [[PU, 0.9, 0.15], [PD, 0.9, 0.15]] });
  anim('pompes-diamant', { v: 'side', tapis: 1, k: [[ligne(-72, 6, 56, { hands: [62, 2] }), 1.0, 0.15], [ligne(-72, 6, 19, { hands: [62, 2] }), 1.0, 0.15]] });
  var DP_U = ligne(-92, 50, 56, { hands: [47, 2] });
  var DP_D = ligne(-92, 50, 18, { hands: [47, 2] });
  anim('pompes-declinees', { v: 'side', tapis: 1, k: [[DP_U, 0.9, 0.15], [DP_D, 0.9, 0.15]], props: [{ k: 'chaise', x: -112, w: 38, s: 44, dos: 'g' }] });
  var PK_U = { x: -5, y: 82, t: 40, h: 0, lN: { x: -35, y: 3 }, lF: { x: -38, y: 3 }, aN: { x: 52, y: 2 }, aF: { x: 49, y: 2 } };
  var PK_D = M(PK_U, { x: 5, y: 78, t: 22 });
  anim('pompes-pike', { v: 'side', tapis: 1, k: [[PK_U, 0.9, 0.15], [PK_D, 0.9, 0.15]] });
  var PE_F = ligne(-72, 6, 70, { hands: [60, 22] });
  anim('pompes-explosives', { v: 'side', tapis: 1, k: [[PU, 0.4, 0.2], [PD, 0.25], [PE_F, 0.25], [PU, 0.1]] });

  var DIP_U = { x: -6, y: 50, t: 178, h: 0, aN: { x: -16, y: 46 }, aF: { x: -18, y: 46 }, lN: { x: 55, y: 3 }, lF: { x: 52, y: 3 } };
  var DIP_D = M(DIP_U, { x: -4, y: 22, t: 176 });
  anim('dips-chaise', { v: 'side', k: [[DIP_U, 0.9, 0.15], [DIP_D, 0.9, 0.15]], props: [{ k: 'chaise', x: -52, w: 38, s: 44, dos: 'g' }] });

  var BAR = { k: 'barre', x1: -25, x2: 45, y: 200 };
  var PUL_D = { x: 2, y: 92, t: 178, aN: { x: 10, y: 200 }, aF: { x: 7, y: 200 }, lN: [8, -50], lF: [4, -54] };
  var PUL_U = M(PUL_D, { x: 5, y: 140, lN: [20, -40], lF: [16, -44] });
  anim('tractions', { v: 'side', k: [[PUL_D, 1.0, 0.2], [PUL_U, 0.9, 0.3]], props: [BAR] });
  anim('tractions-negatives', { v: 'side', k: [[PUL_U, 3.0, 0.6], [PUL_D, 0.8, 0.4]], props: [BAR] });

  var AR_D = ligne(95, 6, 26, { dir: -1, hands: [-40, 80], b: 1 });
  var AR_U = ligne(95, 6, 56, { dir: -1, hands: [-40, 80], b: 1 });
  anim('rowing-australien', { v: 'side', k: [[AR_D, 0.9, 0.15], [AR_U, 0.9, 0.3]], props: [{ k: 'barre', x1: -75, x2: -5, y: 80, pieds: 1 }] });

  var ROW = { t: 125, h: 25, lN: [16, -8], lF: [12, -10], aN: [0, 0], aF: [-3, -3] };
  anim('rowing-sac', { v: 'side', k: [[ROW, 0.9, 0.15], [M(ROW, { aN: [-58, -5], aF: [-62, -8] }), 0.9, 0.3]], props: [{ k: 'sac', main: 'N' }] });

  var PRONE = { x: 0, y: 8, t: 91, h: 0, lN: [-90, -90], lF: [-92, -92], aN: [96, 92], aF: [94, 90] };
  var SUPER = M(PRONE, { t: 99, c: -6, h: 10, lN: [-99, -99], lF: [-97, -97], aN: [110, 106], aF: [108, 104] });
  anim('superman', { v: 'side', tapis: 1, k: [[PRONE, 0.8, 0.3], [SUPER, 0.8, 1.2]] });
  anim('nageur', { v: 'side', tapis: 1, k: [[M(SUPER, { aN: [125, 120], aF: [92, 92], lN: [-104, -104], lF: [-93, -93] }), 0.4], [M(SUPER, { aF: [125, 120], aN: [92, 92], lF: [-104, -104], lN: [-93, -93] }), 0.4]] });

  var BR = { t: 180, lN: [10, 0], lF: [-6, -2], aN: [90, 90], aF: [87, 87] };
  anim('tirage-elastique', { v: 'side', k: [[BR, 0.8, 0.15], [M(BR, { aN: [-35, 88], aF: [-38, 85] }), 0.8, 0.4]], props: [{ k: 'elastique', x: 150, y: 132 }] });

  var PR_D = M(FST, { aN: [82, 172], aF: [82, 172] });
  var PR_U = M(FST, { aN: [168, 176], aF: [168, 176] });
  anim('developpe-sac', { v: 'front', k: [[PR_D, 0.9, 0.2], [PR_U, 0.9, 0.2]], props: [{ k: 'sac', main: 'NF' }] });

  // ===== BAS DU CORPS =====
  anim('squat', { v: 'side', k: [[ST, 1.0, 0.2], [SQ, 1.0, 0.2]] });
  var SQC = M(SQ, { t: 145, lN: [80, -20], lF: [77, -22] });
  anim('squat-chaise', { v: 'side', k: [[ST, 1.1, 0.2], [SQC, 1.1, 0.4]], props: [{ k: 'chaise', x: -64, w: 38, s: 40, dos: 'g' }] });
  anim('squat-partiel', { v: 'side', k: [[ST, 0.9, 0.15], [M(SQ, { t: 160, lN: [45, -15], lF: [42, -17] }), 0.9, 0.2]] });
  var SUMO_U = M(FST, { lN: [24, 24], lF: [24, 24], aN: [-8, -20], aF: [-8, -20] });
  var SUMO_D = M(SUMO_U, { lN: [72, 8], lF: [72, 8] });
  anim('squat-sumo', { v: 'front', k: [[SUMO_U, 1.0, 0.2], [SUMO_D, 1.0, 0.3]] });
  var WS = { t: 180, lN: [90, 0], lF: [88, -2], aN: [50, 90], aF: [46, 86] };
  anim('chaise-murale', { v: 'side', k: [[WS, 1.5], [M(WS, { aN: [52, 92] }), 1.5]], props: [{ k: 'mur', x: -52 }] });

  var LUN = { t: 178, aN: [5, 5], aF: [-5, 0], lN: [80, 0], lF: [-8, -85] };
  var STm = M(ST, { an: [0.5, 0.5, 0] });
  anim('fentes-avant', { v: 'side', k: [[M(ST, { an: [0, 1, 0] }), 0.8], [M(LUN, { an: [0, 1, 0] }), 0.8, 0.2], [M(ST, { an: [0, 1, 0] }), 0.01, 0.2], [M(ST, { an: [1, 0, 0] }), 0.8], [M(sw(LUN), { an: [1, 0, 0] }), 0.8, 0.2], [M(ST, { an: [1, 0, 0] }), 0.01, 0.2]] });
  anim('fentes-arriere', { v: 'side', k: [[M(ST, { an: [1, 0, 0] }), 0.8], [M(LUN, { an: [1, 0, 0] }), 0.8, 0.2], [M(ST, { an: [1, 0, 0] }), 0.01, 0.2], [M(ST, { an: [0, 1, 0] }), 0.8], [M(sw(LUN), { an: [0, 1, 0] }), 0.8, 0.2], [M(ST, { an: [0, 1, 0] }), 0.01, 0.2]] });
  var LJ_M = { t: 178, aN: [30, 60], aF: [-20, 20], lN: [35, -20], lF: [-15, -50], an: [0, 0, 1], air: 22 };
  anim('fentes-sautees', { v: 'side', k: [[M(LUN, { an: [0, 0, 1] }), 0.3, 0.1], [LJ_M, 0.25], [M(sw(LUN), { an: [0, 0, 1] }), 0.3, 0.1], [sw(LJ_M), 0.25]] });
  void STm;
  var LL_W = M(FST, { an: [0.5, 0.5, 0], lN: [30, 30], lF: [30, 30], aN: [-10, -30], aF: [-10, -30] });
  anim('fentes-laterales', { v: 'front', k: [[LL_W, 0.9], [M(LL_W, { lN: [62, -6], lF: [42, 42], t: 172 }), 0.9, 0.2], [LL_W, 0.9], [M(LL_W, { lF: [62, -6], lN: [42, 42], t: 188 }), 0.9, 0.2]] });

  var BUL_U = { x: -5, y: 80, t: 172, aN: [10, 20], aF: [-5, 5], lN: { x: 30, y: 2 }, lF: { x: -60, y: 51 } };
  var BUL_D = M(BUL_U, { x: -10, y: 48, t: 168 });
  anim('squat-bulgare', { v: 'side', k: [[BUL_U, 1.0, 0.2], [BUL_D, 1.0, 0.3]], props: [{ k: 'chaise', x: -82, w: 36, s: 44, dos: 'g' }] });

  var SU1 = { x: 0, y: 85, t: 180, aN: [5, 10], aF: [-5, 5], lN: { x: 2, y: 2 }, lF: { x: -2, y: 2 } };
  var SU2 = { x: 6, y: 86, t: 170, aN: [-20, 0], aF: [25, 60], lN: { x: 38, y: 47 }, lF: { x: -2, y: 2 } };
  var SU3 = { x: 32, y: 128, t: 172, aN: [20, 50], aF: [-15, 0], lN: { x: 38, y: 47 }, lF: { x: 22, y: 62 } };
  var SU4 = { x: 37, y: 131, t: 180, aN: [5, 10], aF: [-5, 5], lN: { x: 39, y: 47 }, lF: { x: 35, y: 47 } };
  anim('montees-chaise', { v: 'side', k: [[SU1, 0.6, 0.2], [SU2, 0.6], [SU3, 0.4], [SU4, 0.5, 0.3], [SU3, 0.5], [SU2, 0.6]], props: [{ k: 'chaise', x: 22, w: 36, s: 44, dos: 'd' }] });

  var GB_D = { x: 7, y: 8, t: -90, h: 0, aN: [90, 90], aF: [92, 92], lN: { x: 40, y: 4 }, lF: { x: 37, y: 4 } };
  var GB_U = M(GB_D, { x: 0, y: 34, t: -60, h: -30 });
  anim('pont-fessier', { v: 'side', tapis: 1, k: [[GB_D, 0.9, 0.2], [GB_U, 0.9, 0.6]] });
  anim('pont-une-jambe', { v: 'side', tapis: 1, k: [[M(GB_D, { lN: [112, 112] }), 0.9, 0.2], [M(GB_U, { lN: [122, 122] }), 0.9, 0.6]] });
  anim('mollets', { v: 'side', k: [[M(ST, { fN: 90, fF: 90 }), 0.7, 0.15], [M(ST, { fN: 38, fF: 36 }), 0.7, 0.4]] });

  // ===== GAINAGE =====
  var PLK = ligne(-85, 6, 32, { p: { aN: [0, 90], aF: [2, 92] } });
  anim('planche', { v: 'side', tapis: 1, k: [[PLK, 1.6], [M(PLK, { y: PLK.y + 1.2 }), 1.6]] });
  var PLKG = ligne(-5, 4, 32, { knee: 1, p: { aN: [0, 90], aF: [2, 92] } });
  anim('planche-genoux', { v: 'side', tapis: 1, k: [[PLKG, 1.6], [M(PLKG, { y: PLKG.y + 1.2 }), 1.6]] });
  anim('planche-haute', { v: 'side', tapis: 1, k: [[PU, 1.6], [M(PU, { y: PU.y + 1.2 }), 1.6]] });
  var SP = { x: 0, y: 36.8, t: 100, h: 0, aN: [0, 90], aF: [175, 178], lN: [-75, -75], lF: [75, 75], fN: 90, fF: -90 };
  anim('planche-laterale', { v: 'front', tapis: 1, k: [[SP, 1.6], [M(SP, { y: 38.5 }), 1.6]] });
  var SPG = { x: 0, y: 32, t: 105, h: 0, aN: [0, 90], aF: [175, 178], lN: [-62, -96], lF: [62, 96] };
  anim('planche-laterale-genoux', { v: 'front', tapis: 1, k: [[SPG, 1.6], [M(SPG, { y: 33.5 }), 1.6]] });
  anim('touche-epaules', { v: 'side', tapis: 1, k: [[PU, 0.35, 0.1], [M(PU, { aN: [12, -160] }), 0.35, 0.15], [PU, 0.35, 0.1], [M(PU, { aF: [10, -162] }), 0.35, 0.15]] });

  var CR_D = { x: 0, y: 8, t: -90, h: 0, aN: [92, 92], aF: [94, 94], lN: { x: 42, y: 4 }, lF: { x: 39, y: 4 } };
  anim('crunch', { v: 'side', tapis: 1, k: [[CR_D, 0.8, 0.2], [M(CR_D, { t: -118, c: 5, h: -15, aN: [102, 100], aF: [104, 102] }), 0.8, 0.4]] });
  var LR_D = { x: 0, y: 8, t: -90, h: 0, aN: [88, 88], aF: [90, 90], lN: [94, 94], lF: [96, 96] };
  anim('releves-jambes', { v: 'side', tapis: 1, k: [[LR_D, 1.0, 0.2], [M(LR_D, { lN: [172, 172], lF: [174, 174] }), 1.0, 0.3]] });
  var DB = { x: 0, y: 8, t: -90, h: 0, aN: [180, 180], aF: [178, 178], lN: [176, 90], lF: [174, 88] };
  anim('dead-bug', { v: 'side', tapis: 1, k: [[DB, 0.8, 0.1], [M(DB, { aN: [-82, -82], lF: [100, 100] }), 0.8, 0.4], [DB, 0.8, 0.1], [M(DB, { aF: [-82, -82], lN: [100, 100] }), 0.8, 0.4]] });
  var BD = M(QUAD, { h: 10 });
  anim('bird-dog', { v: 'side', tapis: 1, k: [[BD, 0.8, 0.1], [M(BD, { aN: [97, 94], lF: [-92, -90] }), 0.8, 0.6], [BD, 0.8, 0.1], [M(BD, { aF: [97, 94], lN: [-92, -90] }), 0.8, 0.6]] });
  var HOL = { x: 0, y: 8, t: -100, c: 4, h: -8, aN: [-106, -106], aF: [-104, -104], lN: [102, 102], lF: [104, 104] };
  anim('banane', { v: 'side', tapis: 1, k: [[HOL, 1.5], [M(HOL, { t: -103, lN: [105, 105], lF: [107, 107] }), 1.5]] });
  var BC = { x: 0, y: 8, t: -115, c: 4, h: -15, aN: [-165, -60], aF: [-162, -58], lN: [-150, 105], lF: [100, 100] };
  anim('crunch-velo', { v: 'side', tapis: 1, k: [[BC, 0.45, 0.1], [M(BC, { t: -112, lN: [100, 100], lF: [-150, 105] }), 0.45, 0.1]] });

  // ===== ÉTIREMENTS / MOBILITÉ =====
  var QS = { t: 180, aN: [-15, -15], aF: [80, 92], lN: [-5, -165], lF: [0, 0], an: [0, 1, 0] };
  anim('etirement-quadriceps', { v: 'side', k: [[QS, 0.8, 3], [ST, 0.6], [sw(M(QS, { an: [1, 0, 0] })), 0.8, 3], [ST, 0.6]] });
  var HS_U = { x: 0, y: 8, t: 172, h: 0, aN: [60, 80], aF: [58, 78], lN: [90, 90], lF: [91, 91] };
  anim('etirement-ischios', { v: 'side', tapis: 1, k: [[HS_U, 1.4, 0.4], [M(HS_U, { t: 122, c: 8, h: -10, aN: [96, 94], aF: [94, 92] }), 1.4, 2.5]] });
  var CS = { x: 20, y: 76, t: 160, h: 0, aN: { x: 69, y: 128 }, aF: { x: 69, y: 124 }, lN: { x: 45, y: 2 }, lF: { x: -25, y: 2 } };
  anim('etirement-mollets', { v: 'side', k: [[CS, 1.2, 2], [M(CS, { x: 24, y: 75 }), 1.2, 2]], props: [{ k: 'mur', x: 75 }] });
  var CHILD = { x: -28, y: 20, t: 84, h: -28, aN: [76, 80], aF: [78, 82], lN: [73, -92], lF: [71, -93] };
  anim('posture-enfant', { v: 'side', tapis: 1, k: [[CHILD, 2], [M(CHILD, { y: 21.5, t: 87 }), 2]] });
  var COB = { x: 0, y: 8, t: 125, c: -8, h: 20, aN: { x: 40, y: 2 }, aF: { x: 37, y: 2 }, lN: [-90, -90], lF: [-91, -91] };
  anim('cobra', { v: 'side', tapis: 1, k: [[M(COB, { t: 93, c: 0, h: 0 }), 1.5, 0.4], [COB, 1.5, 2.5]] });
  var BUT = { t: 180, aN: [-3, -6], aF: [-3, -6], lN: [96, -70], lF: [96, -70], an: [0, 0, 1] };
  anim('papillon', { v: 'front', tapis: 1, k: [[BUT, 0.6], [M(BUT, { lN: [110, -64], lF: [110, -64] }), 0.6]] });
  var SHS = M(FST, { aN: [-90, -90], aF: [-60, 125] });
  anim('etirement-epaules', { v: 'front', k: [[SHS, 0.9, 3], [FST, 0.6], [M(FST, { aF: [-90, -90], aN: [-60, 125] }), 0.9, 3], [FST, 0.6]] });
  var TRI = M(FST, { aN: [-175, -10], aF: [-150, -110] });
  anim('etirement-triceps', { v: 'front', k: [[TRI, 0.9, 3], [FST, 0.6], [M(FST, { aF: [-175, -10], aN: [-150, -110] }), 0.9, 3], [FST, 0.6]] });
  var DD = { x: -5, y: 80, t: 42, h: 0, aN: [42, 42], aF: [40, 40], lN: { x: -35, y: 3 }, lF: { x: -38, y: 3 } };
  anim('chien-tete-en-bas', { v: 'side', tapis: 1, k: [[DD, 0.7, 0.4], [M(DD, { lN: { x: -30, y: 14, b: 1 } }), 0.7, 0.3], [DD, 0.7, 0.4], [M(DD, { lF: { x: -33, y: 14, b: 1 } }), 0.7, 0.3]] });
  var HF = { x: 0, y: 46, t: 180, h: 0, aN: [175, 178], aF: [173, 176], lN: { x: 45, y: 2 }, lF: [-20, -92] };
  anim('fente-flechisseurs', { v: 'side', tapis: 1, k: [[HF, 1.5, 0.5], [M(HF, { x: 6, y: 44, t: 184, lF: [-28, -92] }), 1.5, 1.5]] });

  /* ---------- rendu SVG ---------- */
  function el(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function f1(n) { return Math.round(n * 10) / 10; }
  function pl(pts) { return 'M' + pts.map(function (q) { return f1(q[0]) + ' ' + f1(q[1]); }).join('L'); }

  function bounds(an) {
    prep(an);
    var b = [1e9, 1e9, -1e9, -1e9];
    function inc(q, r) { r = r || 0; b[0] = Math.min(b[0], q[0] - r); b[1] = Math.min(b[1], q[1] - r); b[2] = Math.max(b[2], q[0] + r); b[3] = Math.max(b[3], q[1] + r); }
    for (var i = 0; i < 24; i++) {
      var S = skeletonAt(an, i / 24);
      inc(S.head, L.hr + 3); inc(S.hip, 8); inc(S.sh, 8);
      ['aN', 'aF', 'lN', 'lF', 'fN', 'fF'].forEach(function (k) { S[k].forEach(function (q) { inc(q, 5); }); });
    }
    (an.props || []).forEach(function (p) {
      if (p.k === 'chaise') { inc([p.x, 0]); inc([p.x + p.w, p.s + (p.dos ? 46 : 0)]); }
      if (p.k === 'mur') { inc([p.x + 6, 0]); }
      if (p.k === 'barre') { inc([p.x1, p.y + 6]); inc([p.x2, p.y - 6]); }
      if (p.k === 'elastique') { inc([p.x + 6, p.y]); }
      if (p.k === 'corde') { var S0 = skeletonAt(an, 0); inc([S0.hip[0] - 20, S0.hip[1] + 100]); inc([S0.hip[0] + 20, S0.hip[1] + 100]); }
    });
    b[1] = Math.min(b[1], -6);
    return b;
  }

  var figures = [];
  var freezeT = null;

  function Figure(host, id, opts) {
    opts = opts || {};
    var an = typeof id === 'string' ? ANIMS[id] : id;
    if (!an) { host.innerHTML = ''; return null; }
    var b = bounds(an), pad = opts.pad == null ? 12 : opts.pad;
    var w = b[2] - b[0] + pad * 2, h = b[3] - b[1] + pad * 2;
    var minW = opts.minW || 150, minH = opts.minH || 110;
    var cx = (b[0] + b[2]) / 2, y0 = b[1] - pad;
    if (w < minW) w = minW;
    if (h < minH) { h = minH; }
    var vx = cx - w / 2, vy = -(y0 + h);
    var svg = el('svg', { viewBox: f1(vx) + ' ' + f1(vy) + ' ' + f1(w) + ' ' + f1(h), class: 'fig', 'aria-hidden': 'true', preserveAspectRatio: opts.align === 'mid' ? 'xMidYMid meet' : 'xMidYMax meet' });
    var g = el('g', { transform: 'scale(1,-1)' }, svg);
    el('line', { x1: -900, y1: -1.5, x2: 900, y2: -1.5, class: 'fg-sol' }, g);
    if (an.tapis) { var tb = b; el('rect', { x: f1(tb[0] - 4), y: -3, width: f1(tb[2] - tb[0] + 8), height: 3, rx: 1.5, class: 'fg-tapis' }, g); }
    var shadow = el('ellipse', { cx: 0, cy: -1, rx: 30, ry: 3.5, class: 'fg-ombre' }, g);
    var propsG = el('g', { class: 'fg-props' }, g);
    var dyn = [];
    (an.props || []).forEach(function (p) {
      if (p.k === 'chaise') {
        var x = p.x, x2 = p.x + p.w, s = p.s;
        el('path', { d: 'M' + (x + 3) + ' 0L' + (x + 3) + ' ' + s + 'M' + (x2 - 3) + ' 0L' + (x2 - 3) + ' ' + s, class: 'fg-chaise-p' }, propsG);
        el('rect', { x: x, y: s - 5, width: p.w, height: 6, rx: 2, class: 'fg-chaise' }, propsG);
        if (p.dos) { var dx = p.dos === 'g' ? x + 3 : x2 - 3; el('path', { d: 'M' + dx + ' ' + s + 'L' + dx + ' ' + (s + 46), class: 'fg-chaise-p' }, propsG); el('rect', { x: dx - 3, y: s + 26, width: 6, height: 20, rx: 2, class: 'fg-chaise' }, propsG); }
      } else if (p.k === 'mur') {
        el('rect', { x: p.x, y: -2, width: 10, height: 240, class: 'fg-mur' }, propsG);
      } else if (p.k === 'barre') {
        el('line', { x1: p.x1, y1: p.y, x2: p.x2, y2: p.y, class: 'fg-barre' }, propsG);
        if (p.pieds) el('path', { d: 'M' + (p.x1 + 4) + ' 0L' + (p.x1 + 4) + ' ' + p.y + 'M' + (p.x2 - 4) + ' 0L' + (p.x2 - 4) + ' ' + p.y, class: 'fg-chaise-p' }, propsG);
        else el('path', { d: 'M' + p.x1 + ' ' + (p.y - 6) + 'L' + p.x1 + ' ' + (p.y + 30) + 'M' + p.x2 + ' ' + (p.y - 6) + 'L' + p.x2 + ' ' + (p.y + 30), class: 'fg-chaise-p' }, propsG);
      } else if (p.k === 'elastique') {
        el('rect', { x: p.x, y: p.y - 40, width: 6, height: 80, rx: 3, class: 'fg-chaise' }, propsG);
        dyn.push({ p: p, e: el('path', { class: 'fg-elastique' }, propsG) });
      } else if (p.k === 'corde') {
        dyn.push({ p: p, e: el('path', { class: 'fg-corde' }, g) });
      }
    });
    var side = an.v !== 'front';
    var farCls = side ? 'fg-loin' : 'fg-pres2';
    var aF = el('path', { class: 'fg-membre ' + farCls }, g);
    var lF = el('path', { class: 'fg-membre ' + farCls }, g);
    var fF = el('path', { class: 'fg-pied ' + (side ? 'fg-pied-loin' : '') }, g);
    var torso = el('path', { class: side ? 'fg-torse' : 'fg-torse-f' }, g);
    var neck = el('path', { class: 'fg-cou' }, g);
    var head = el('circle', { r: L.hr, class: 'fg-tete' }, g);
    var eye1 = el('circle', { r: 1.6, class: 'fg-oeil' }, g);
    var eye2 = side ? null : el('circle', { r: 1.6, class: 'fg-oeil' }, g);
    var lN = el('path', { class: 'fg-membre fg-pres' }, g);
    var fN = el('path', { class: 'fg-pied' }, g);
    var aN = el('path', { class: 'fg-membre fg-pres' }, g);
    if (!side) { g.insertBefore(torso, aF); g.insertBefore(neck, aF); g.insertBefore(head, aF); g.insertBefore(eye1, aF); g.insertBefore(eye2, aF); }
    var hands = [el('circle', { r: 4, class: 'fg-main ' + (side ? 'fg-main-loin' : '') }, g), el('circle', { r: 4.3, class: 'fg-main' }, g)];
    if (side) g.insertBefore(hands[0], fF);
    var sacs = [];
    (an.props || []).forEach(function (p) { if (p.k === 'sac') sacs.push({ p: p, e: el('rect', { class: 'fg-sac', rx: 3 }, g) }); });

    function draw(ph) {
      var S = skeletonAt(an, ph);
      aF.setAttribute('d', pl(S.aF)); lF.setAttribute('d', pl(S.lF));
      aN.setAttribute('d', pl(S.aN)); lN.setAttribute('d', pl(S.lN));
      fF.setAttribute('d', pl(S.fF)); fN.setAttribute('d', pl(S.fN));
      if (side) {
        var mid = [(S.hip[0] + S.sh[0]) / 2, (S.hip[1] + S.sh[1]) / 2], back = dir(S.t + 90);
        var cp = add(mid, back, S.c * 2);
        torso.setAttribute('d', 'M' + f1(S.hip[0]) + ' ' + f1(S.hip[1]) + 'Q' + f1(cp[0]) + ' ' + f1(cp[1]) + ' ' + f1(S.sh[0]) + ' ' + f1(S.sh[1]));
      } else {
        torso.setAttribute('d', pl([S.hipN, S.shN, S.shF, S.hipF]) + 'Z');
      }
      neck.setAttribute('d', pl([S.sh, add(S.sh, dir(S.t + S.h), 9)]));
      head.setAttribute('cx', f1(S.head[0])); head.setAttribute('cy', f1(S.head[1]));
      if (side) {
        var e = add(add(S.head, dir(S.t + S.h - 90), 5.5), dir(S.t + S.h), 2);
        eye1.setAttribute('cx', f1(e[0])); eye1.setAttribute('cy', f1(e[1]));
      } else {
        var up = dir(S.t + S.h), rt = [up[1], -up[0]];
        var e1 = add(add(S.head, rt, 3.6), up, 1.5), e2 = add(add(S.head, rt, -3.6), up, 1.5);
        eye1.setAttribute('cx', f1(e1[0])); eye1.setAttribute('cy', f1(e1[1]));
        eye2.setAttribute('cx', f1(e2[0])); eye2.setAttribute('cy', f1(e2[1]));
      }
      hands[0].setAttribute('cx', f1(S.aF[2][0])); hands[0].setAttribute('cy', f1(S.aF[2][1]));
      hands[1].setAttribute('cx', f1(S.aN[2][0])); hands[1].setAttribute('cy', f1(S.aN[2][1]));
      var low = Math.min(S.hip[1], S.lN[2][1], S.lF[2][1]);
      var sx = (S.hip[0] + S.sh[0] + S.lN[2][0] + S.lF[2][0]) / 4;
      shadow.setAttribute('cx', f1(sx));
      shadow.setAttribute('rx', f1(Math.max(14, 34 - Math.max(0, low) * 0.5)));
      sacs.forEach(function (s) {
        if (s.p.main === 'NF') {
          var x1 = Math.min(S.aN[2][0], S.aF[2][0]) - 6, x2 = Math.max(S.aN[2][0], S.aF[2][0]) + 6, yy = (S.aN[2][1] + S.aF[2][1]) / 2;
          s.e.setAttribute('x', f1(x1)); s.e.setAttribute('y', f1(yy - 2)); s.e.setAttribute('width', f1(x2 - x1)); s.e.setAttribute('height', 14);
        } else {
          var hN = S.aN[2];
          s.e.setAttribute('x', f1(hN[0] - 9)); s.e.setAttribute('y', f1(hN[1] - 20)); s.e.setAttribute('width', 18); s.e.setAttribute('height', 19);
        }
      });
      dyn.forEach(function (d) {
        if (d.p.k === 'elastique') {
          d.e.setAttribute('d', pl([S.aN[2], [d.p.x, d.p.y], S.aF[2]]));
        } else if (d.p.k === 'corde') {
          var hm = [(S.aN[2][0] + S.aF[2][0]) / 2, (S.aN[2][1] + S.aF[2][1]) / 2];
          var O = [S.hip[0], S.hip[1] + 6], R = O[1] + 1;
          var phi = 180 + 360 * ph, apex = add(O, dir(phi), R);
          var vx = apex[0] - hm[0], vy = apex[1] - hm[1], vl = Math.hypot(vx, vy) || 1, px = -vy / vl * 22, py = vx / vl * 22;
          var c1 = [hm[0] + vx * 0.55 + px, hm[1] + vy * 0.55 + py], c2 = [hm[0] + vx * 0.55 - px, hm[1] + vy * 0.55 - py];
          d.e.setAttribute('d', 'M' + f1(S.aN[2][0]) + ' ' + f1(S.aN[2][1]) + 'Q' + f1(c1[0]) + ' ' + f1(c1[1]) + ' ' + f1(apex[0]) + ' ' + f1(apex[1]) + 'Q' + f1(c2[0]) + ' ' + f1(c2[1]) + ' ' + f1(S.aF[2][0]) + ' ' + f1(S.aF[2][1]));
        }
      });
    }

    host.innerHTML = '';
    host.appendChild(svg);
    var fig = { svg: svg, an: an, draw: draw, host: host, vis: true, speed: opts.speed || 1, t0: performance.now() - (opts.offset || 0) * an._T * 1000, phase: opts.phase };
    draw(opts.phase != null ? opts.phase : (freezeT != null ? freezeT : 0.08));
    if (opts.phase == null) register(fig);
    return fig;
  }

  var io = null;
  if (typeof IntersectionObserver !== 'undefined') {
    io = new IntersectionObserver(function (ents) {
      ents.forEach(function (en) { figures.forEach(function (f) { if (f.svg === en.target) f.vis = en.isIntersecting; }); });
    });
  }
  function register(f) { figures.push(f); if (io) io.observe(f.svg); if (!running) { running = true; requestAnimationFrame(loop); } }
  var running = false;
  function loop(now) {
    for (var i = figures.length - 1; i >= 0; i--) {
      var f = figures[i];
      if (!f.svg.isConnected) { if (io) io.unobserve(f.svg); figures.splice(i, 1); continue; }
      if (!f.vis || f.paused) continue;
      var ph = freezeT != null ? freezeT : ((now - f.t0) / 1000 * f.speed / f.an._T) % 1;
      f.draw(ph);
    }
    if (figures.length) requestAnimationFrame(loop); else running = false;
  }

  window.FORGE_ANIM = {
    ANIMS: ANIMS, Figure: Figure, poseAt: poseAt, skeletonAt: skeletonAt, resolve: resolve, L: L,
    freeze: function (t) { freezeT = t; },
    duree: function (id) { var a = ANIMS[id]; if (!a) return 0; prep(a); return a._T; }
  };
})();
