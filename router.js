// Build each network only on first use. Distances use the supplied weights.
const networks = new Map();
const modeFor = (drive, rain, hour) => drive ? 1 : rain ? 2 : hour >= 8 && hour <= 10 ? 8 : 4;
function straight(a, b) {
  return Math.hypot(points[a][0] - points[b][0], points[a][1] - points[b][1]);
}
function network(mode) {
  if (!networks.has(mode)) {
    const adj = points.map(() => []);
    let scale = Infinity;
    for (const [a,b,w,mask] of edges) {
      if (!(mask & mode)) continue;
      adj[a].push([b,w]);
      adj[b].push([a,w]);
      // Every edge costs at least scale times its schematic length.
      scale = Math.min(scale, w / straight(a,b));
    }
    networks.set(mode, {adj,scale});
  }
  return networks.get(mode);
}

class Frontier {
  items = [];
  push(entry) {
    const q = this.items;
    let i = q.length;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (q[p][0] <= entry[0]) break;
      q[i] = q[p];
      i = p;
    }
    q[i] = entry;
  }
  pop() {
    const q = this.items, first = q[0], last = q.pop();
    if (q.length) {
      let i = 0;
      while (2*i+1 < q.length) {
        let k = 2*i+1;
        if (k+1 < q.length && q[k+1][0] < q[k][0]) k++;
        if (q[k][0] >= last[0]) break;
        q[i] = q[k];
        i = k;
      }
      q[i] = last;
    }
    return first;
  }
}
function route(start, end, mode) {
  if (![start,end].every(n => Number.isInteger(n) && points[n])) return null;
  const {adj,scale} = network(mode);
  const cost = new Float64Array(points.length).fill(Infinity);
  const prev = new Int16Array(points.length).fill(-1);
  const queue = new Frontier();
  cost[start] = 0;
  queue.push([0,start,0]);
  while (queue.items.length) {
    const [,u,g] = queue.pop();
    if (g !== cost[u]) continue;
    if (u === end) {
      const path = [];
      for (let n=end; n!==-1; n=prev[n]) path.push(n);
      return {distance:g, path:path.reverse()};
    }
    for (const [v,w] of adj[u]) {
      const next = g+w;
      if (next >= cost[v]) continue;
      cost[v] = next;
      prev[v] = u;
      queue.push([next + scale*straight(v,end),v,next]);
    }
  }
  return null;
}
