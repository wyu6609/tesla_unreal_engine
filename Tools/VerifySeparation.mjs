// Optional, offline Vehicle replay. Run after export:
//   node Tools/VerifySeparation.mjs [folder containing Car.bin and Car.json]
// Checks 28 known contact risks, all other pairs
// with disjoint endpoint bounds, and every neighbor of a rerouted part.
// Sampling is not continuous collision detection. No wheel or shaft rotation.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {endianness} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const dir = process.argv[2] || fileURLToPath(new URL('../Content/Flux/Data/', import.meta.url));
const files = {
  mesh: join(dir, 'Car.bin'), metadata: join(dir, 'Car.json'),
  controller: new URL('../Source/Flux/Parts.cpp', import.meta.url),
  tour: new URL('../Source/Flux/Tour.cpp', import.meta.url)
};
const digest = data => createHash('sha256').update(data).digest('hex');
const inputs = Object.fromEntries(Object.entries(files).map(([k, file]) => [k, readFileSync(file)]));
const hashes = Object.fromEntries(Object.entries(inputs).map(([k, data]) => [k, digest(data)]));
const {mesh, metadata, controller, tour} = inputs;
assert.equal(endianness(), 'LE');
const {vertices, indices, sections} = JSON.parse(metadata);
assert(Number.isSafeInteger(vertices) && vertices > 0 && Number.isSafeInteger(indices) && indices > 0 && indices % 3 === 0);
assert.equal(mesh.length, vertices*24 + indices*4);
const xyz = new Float32Array(mesh.buffer, mesh.byteOffset, vertices*6);
const faces = new Uint32Array(mesh.buffer, mesh.byteOffset + vertices*24, indices);
assert(xyz.every(Number.isFinite) && faces.every(i => i < vertices));

const parts = new Map();
const box = () => ({lo: [Infinity, Infinity, Infinity], hi: [-Infinity, -Infinity, -Infinity]});
function include(bounds, i) {
  const base = faces[i]*6;
  for (let k = 0; k < 3; k++) {
    const v = xyz[base+k];
    if (v < bounds.lo[k]) bounds.lo[k] = v;
    if (v > bounds.hi[k]) bounds.hi[k] = v;
  }
}
let cursor = 0;
for (const s of sections) {
  assert(s.start === cursor && s.count > 0 && s.count % 3 === 0 && s.start+s.count <= indices);
  assert(s.key && s.offset.length === 3 && s.offset.every(Number.isFinite));
  if (!parts.has(s.key)) parts.set(s.key, {...box(), key: s.key, delta: s.offset, sections: []});
  const p = parts.get(s.key);
  assert.deepEqual(s.offset, p.delta, 'Inconsistent section travel for ' + s.key);
  p.sections.push(s);
  for (let i = s.start; i < s.start+s.count; i++) include(p, i);
  cursor += s.count;
}
assert.equal(cursor, indices);

// Fail closed if the replay assumptions in Parts.cpp or Tour.cpp change.
// Values come directly from the runtime arc table, in source millimetres.
function checkSource(data, expected) {
  const source = data.toString().replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, '').replace(/\s/g, '');
  for (const item of expected) assert(source.includes(item), 'Review motion replay for change to ' + item);
  return source;
}
const cpp = checkSource(controller, [
  'caseVehicle:return!Shell||Spread>.18;', 'E=Spread*Spread*(3.-2.*Spread);',
  'WithContext=bTour&&!bFocus&&View!=Vehicle;', 'Context=WithContext&&!Featured;',
  'Where=P.Origin+E*P.Delta;if(Context)Where=P.Origin;',
  'if(View==Vehicle&&Spread>0.&&Spread<1.){Where+=SeparationOffset(P.Key,Spread);',
  'if(WheelParts.Contains(P.Key)){constdoubleR=1.-Spread;constdoubleQ=Spread+2.*Spread*R*R*R;',
  "Where.Y+=(P.Key[1]=='l'?-56.5:56.5)*(Q*Q*(3.-2.*Q)-E);",
  'if(!Arc||Spread<=Arc->Start||Spread>=Arc->End)returnFVector::ZeroVector;',
  'Q=(Spread-Arc->Start)/(Arc->End-Arc->Start);', 'U=Q*Q*(3.-2.*Q);',
  'returnFVector(-Arc->X,-Arc->Z,Arc->Y)*(4.*U*(1.-U)/10.);'
]);
checkSource(tour, ['Spread=.88*Ease(9.,17.5);', 'if(T>=12.)Spread=1.-Ease(12.,14.95);']);
const table = cpp.match(/SeparationArcs\[\]=\{(.*?)\};/)?.[1];
assert(table, 'Missing SeparationArcs');
const arcs = new Map();
for (const row of table.replace(/,$/, '').split(/(?<=\}),(?=\{)/)) {
  const match = row.match(/^\{TEXT\("(\w+)"\),([0-9.,+-]+)\}$/);
  assert(match, 'Malformed arc ' + row);
  const [, key, values] = match;
  const nums = values.split(',').map(x => x ? Number(x) : NaN);
  const [x, y, z, start, end] = nums;
  assert(parts.has(key) && !arcs.has(key), 'Missing or repeated part ' + key);
  assert(nums.length === 5 && nums.every(Number.isFinite) && start >= 0 && start < end && end <= 1, row);
  arcs.set(key, {peak: [x, y, z], start, end});
}
const ease = t => t*t*(3-2*t);
const scale = (a, t) => [a[0]*t, a[1]*t, a[2]*t];
const diff = (a, b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]];
const add = (a, b) => [a[0]+b[0], a[1]+b[1], a[2]+b[2]];
const zero = [0, 0, 0];
function offset(arc, t) {
  if (!arc || t <= arc.start || t >= arc.end) return zero;
  const u = ease((t-arc.start)/(arc.end-arc.start));
  return scale(arc.peak, 4*u*(1-u));
}
// All three layers on a corner receive exactly the same advance. With
// Q' >= 0.5 and at least 565 mm of lateral travel, none can backtrack.
const cornersByKey = ['fl', 'fr', 'rl', 'rr'];
const wheelParts = cornersByKey.flatMap(c => ['rim', 'tire', 'cover'].map(k => c+'_'+k));
const wheelTable = cpp.match(/TSet<FString>WheelParts=\{(.*?)\};/)?.[1];
assert(wheelTable, 'Missing wheel group');
assert.deepEqual(wheelTable.replace(/,$/, '').split(',').sort(),
  wheelParts.map(key => 'TEXT("'+key+'")').sort(), 'Unexpected wheel group');
function correction(key, t) {
  if (!wheelParts.includes(key)) return offset(arcs.get(key), t);
  const q = t+2*t*(1-t)**3;
  const z = (key[1] === 'l' ? 565 : -565)*(ease(q)-ease(t));
  return z === 0 ? zero : [0, 0, z];
}
const poses = [];
// Probe just after the shell first becomes visible, plus a 0.1% slider grid.
poses.push({group: 'shellReveal', n: 1, t: .18000001});
for (let n = 1; n < 1000; n++) poses.push({group: 'sliderPermille', n, t: n/1000});
for (let n = 216; n <= 420; n++) poses.push({group: 'openingFrames', n, t: .88*ease((n/24-9)/8.5)});
for (let n = 4176; n <= 4246; n++) poses.push({group: 'closingFrames', n, t: 1-ease((n/24-174)/2.95)});
for (const p of parts.values()) {
  p.wheel = wheelParts.includes(p.key);
  if (p.wheel) {
    const sign = p.key[1] === 'l' ? 1 : -1;
    assert(!arcs.has(p.key) && sign*p.delta[2] >= 565, 'Unexpected wheel travel for ' + p.key);
  }
  for (const t of [0, 1]) assert.deepEqual(correction(p.key, t), zero, 'Changed endpoint for ' + p.key);
  p.linear = poses.map(({t}) => scale(p.delta, ease(t)));
  p.path = p.wheel || arcs.has(p.key) ? poses.map(({t}, i) => add(p.linear[i], correction(p.key, t))) : p.linear;
}

// Lazily construct a bounding volume hierarchy for each potential participant.
// The mesh stays in its local frame. Only the relative translation changes.
function overlaps(a, b, d) {
  for (let i = 0; i < 3; i++) {
    if (a.hi[i]+d[i] < b.lo[i] || a.lo[i]+d[i] > b.hi[i]) return false;
  }
  return true;
}
function tree(p) {
  if (p.tree) return p.tree;
  const triangles = [];
  for (const s of p.sections) {
    for (let i = s.start; i < s.start+s.count; i += 3) {
      const face = {...box(), index: i};
      for (let k = 0; k < 3; k++) include(face, i+k);
      triangles.push(face);
    }
  }
  function build(items) {
    const node = box();
    for (const tri of items) for (let k = 0; k < 3; k++) {
      node.lo[k] = Math.min(node.lo[k], tri.lo[k]);
      node.hi[k] = Math.max(node.hi[k], tri.hi[k]);
    }
    node.count = items.length;
    if (items.length <= 8) node.items = items;
    else {
      const span = diff(node.hi, node.lo);
      const axis = span.indexOf(Math.max(...span));
      const center = t => t.lo[axis]+t.hi[axis];
      items.sort((a, b) => center(a)-center(b));
      const mid = items.length >> 1;
      node.left = build(items.slice(0, mid));
      node.right = build(items.slice(mid));
    }
    return node;
  }
  return p.tree = build(triangles);
}

// An edge must cross the target's plane and land inside all three edges.
// Suppress tangencies, coplanar seams and sub-guard contacts in both tests.
const guardMm = .05;
const dot = (a, b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const length = a => Math.sqrt(dot(a, a));
function corners(face) {
  if (!face.points) face.points = [0, 1, 2].map(k => {
    const i = 6*faces[face.index+k];
    return [xyz[i], xyz[i+1], xyz[i+2]];
  });
  return face.points;
}
function penetrates(edge, target, d) {
  const points = corners(edge), v = corners(target);
  const normal = cross(diff(v[1], v[0]), diff(v[2], v[0]));
  const norm = length(normal);
  if (norm < 1e-8) return false;
  const dist = x => dot(normal, diff(x, v[0]))/norm;
  for (let i = 0; i < 3; i++) {
    const start = add(points[i], d), end = add(points[(i+1)%3], d);
    const a = dist(start), b = dist(end);
    if (a*b >= 0 || Math.min(Math.abs(a), Math.abs(b)) <= guardMm) continue;
    const hit = add(start, scale(diff(end, start), a/(a-b)));
    if (v.every((x, j) => {
      const side = diff(v[(j+1)%3], x);
      return dot(normal, cross(side, diff(hit, x))) > guardMm*norm*length(side);
    })) return true;
  }
  return false;
}
function intersects(a, b, d) {
  if (!overlaps(a, b, d)) return false;
  if (a.items && b.items) {
    for (const u of a.items) for (const v of b.items) {
      if (overlaps(u, v, d) && (penetrates(u, v, d) || penetrates(v, u, scale(d, -1)))) return true;
    }
    return false;
  }
  if (!a.items && (b.items || a.count > b.count)) {
    return intersects(a.left, b, d) || intersects(a.right, b, d);
  }
  return intersects(a, b.left, d) || intersects(a, b.right, d);
}

// Retain known pairs even if future changes alter their bounding boxes.
const watched = new Set([
  ...cornersByKey.flatMap(c => [c+'_caliper '+c+'_rim', c+'_caliper '+c+'_tire']),
  'fenderL fl_caliper', 'fenderR fr_caliper', 'quarterL rl_caliper', 'quarterR rr_caliper',
  'front_inverter_lid front_rail_r', 'front_rail_l radHoses',
  'aiCover shell_dash_beam', 'cabinCam shell_roof_front', 'cells packSeal',
  'compressor front_case', 'fl_caliper shell_hinge_l', 'fl_upper octovalve',
  'fr_caliper shell_hinge_r', 'front_case radHoses', 'front_inverter_lid frunkBin',
  'front_inverter_lid radHoses', 'front_tower_brace reservoir', 'rear_inverter rr_links',
  'rearLoop rocker_r', 'shell_cowl steering_rack'
]);
const minCaliperYmm = {};
for (const corner of cornersByKey) {
  const p = parts.get(corner+'_caliper');
  const low = p.lo[1]+Math.min(0, p.delta[1], ...p.path.map(d => d[1]));
  assert(low >= 167, p.key+' passes below ground clearance');
  minCaliperYmm[corner] = Number(low.toFixed(3));
}
const report = {
  wheelParts, minCaliperYmm,
  hashes, guardMm, vehicleParts: parts.size, arcs: Object.fromEntries(arcs),
  poses: poses.length, shellRevealPct: poses[0].t*100, sliderStepPct: .1, framesPerSecond: 24,
  scope: 'Vehicle translations only. Excludes coplanar contact, hidden shell parts and unrelated endpoint-overlapping bounds.',
  sampledPairs: 0, sampledReroutedPairs: 0, watchedPairs: [], transientAfter: [],
  newPairsWithEndpointOverlap: [], existingPairsWithTimingChanges: []
};
function append(trace, {group, n}) {
  const rows = trace[group] ??= [];
  const last = rows.at(-1);
  if (last && last[1]+1 === n) last[1] = n;
  else rows.push([n, n]);
}
for (const a of parts.values()) for (const b of parts.values()) {
  if (a.key >= b.key) continue;
  const key = a.key+' '+b.key;
  const monitored = watched.has(key), rerouted = a.path !== a.linear || b.path !== b.linear;
  // Relative motion within a wheel is unchanged by the common translation.
  if (a.wheel && b.wheel && a.key.slice(0, 2) === b.key.slice(0, 2)) continue;
  const joined = overlaps(a, b, zero) || overlaps(a, b, diff(a.delta, b.delta));
  if (joined && !rerouted && !monitored) continue;
  const shell = a.key.startsWith('shell_') || b.key.startsWith('shell_');
  const before = {}, after = {};
  let sampled = false;
  for (let i = 0; i < poses.length; i++) {
    if (shell && poses[i].t <= .18) continue;
    const linear = diff(a.linear[i], b.linear[i]);
    const path = rerouted ? diff(a.path[i], b.path[i]) : linear;
    if (!overlaps(a, b, linear) && !overlaps(a, b, path)) continue;
    sampled = true;
    const was = intersects(tree(a), tree(b), linear);
    const now = rerouted ? intersects(tree(a), tree(b), path) : was;
    if (was) append(before, poses[i]);
    if (now) append(after, poses[i]);
  }
  if (!sampled && !monitored) continue;
  if (sampled) report.sampledPairs++;
  if (sampled && rerouted) report.sampledReroutedPairs++;
  const row = {parts: [a.key, b.key], before, after};
  if (monitored) report.watchedPairs.push(row);
  if (monitored || !joined) {
    if (Object.keys(after).length) report.transientAfter.push(row);
  } else if (!Object.keys(before).length) {
    if (Object.keys(after).length) report.newPairsWithEndpointOverlap.push(row);
  } else if (JSON.stringify(before) !== JSON.stringify(after)) {
    // These neighbors already intersect in the straight-line replay. Retain
    // both frame ranges for review instead of treating the joint as clear.
    report.existingPairsWithTimingChanges.push(row);
  }
}
assert.equal(report.watchedPairs.length, watched.size, 'Missing watched part');
for (const [k, file] of Object.entries(files)) {
  assert.equal(digest(readFileSync(file)), hashes[k], k + ' changed during replay, rerun after export');
}
report.passed = !report.transientAfter.length && !report.newPairsWithEndpointOverlap.length;
console.log(JSON.stringify(report, null, 2));
if (!report.passed) process.exitCode = 1;
