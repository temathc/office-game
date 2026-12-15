function cross(a, b, point) {
  return (b.x - a.x) * (point.y - a.y) - (b.y - a.y) * (point.x - a.x);
}

function squaredDistance(a, b) {
  return (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
}

function squaredDistanceToEdge(point, a, b) {
  const length = squaredDistance(a, b);
  if (length === 0) return squaredDistance(point, a);
  const projection = ((point.x - a.x) * (b.x - a.x) + (point.y - a.y) * (b.y - a.y)) / length;
  const t = Math.max(0, Math.min(1, projection));
  return squaredDistance(point, { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) });
}

function sidesOverlap(first, second) {
  return (first <= 0 && second >= 0) || (first >= 0 && second <= 0);
}

function polygonEdges(polygon) {
  return polygon.map((a, index) => {
    const b = polygon[(index + 1) % polygon.length];
    return {
      a, b,
      left: Math.min(a.x, b.x), right: Math.max(a.x, b.x),
      top: Math.min(a.y, b.y), bottom: Math.max(a.y, b.y),
    };
  });
}

function contains(point, edges) {
  let inside = false;
  for (const { a, b } of edges) {
    if ((a.y > point.y) === (b.y > point.y)) continue;
    const intersectionX = a.x + (point.y - a.y) * (b.x - a.x) / (b.y - a.y);
    if (point.x < intersectionX) inside = !inside;
  }
  return inside;
}

export function createNavigation({ boundary, obstacles, cellSize = 12, clearance = 10 }) {
  const boundaryEdges = polygonEdges(boundary);
  const obstacleEdges = obstacles.map(polygonEdges);
  const allEdges = boundaryEdges.concat(...obstacleEdges);
  const clearanceSquared = clearance ** 2;
  const originX = Math.min(...boundary.map(({ x }) => x));
  const originY = Math.min(...boundary.map(({ y }) => y));
  const columns = Math.ceil((Math.max(...boundary.map(({ x }) => x)) - originX) / cellSize);
  const rows = Math.ceil((Math.max(...boundary.map(({ y }) => y)) - originY) / cellSize);

  function isWalkable(point) {
    if (!Number.isFinite(point?.x) || !Number.isFinite(point?.y)) return false;
    if (!contains(point, boundaryEdges) || obstacleEdges.some((edges) => contains(point, edges))) return false;
    return allEdges.every(({ a, b }) => {
      const distance = squaredDistanceToEdge(point, a, b);
      return distance > 0 && distance >= clearanceSquared;
    });
  }

  // Both endpoints are walkable. Check whether the segment crosses an edge or comes too close to it.
  function canWalk(from, to) {
    const left = Math.min(from.x, to.x);
    const right = Math.max(from.x, to.x);
    const top = Math.min(from.y, to.y);
    const bottom = Math.max(from.y, to.y);
    for (const edge of allEdges) {
      if (right + clearance < edge.left || left - clearance > edge.right ||
          bottom + clearance < edge.top || top - clearance > edge.bottom) continue;
      const { a, b } = edge;
      if (right >= edge.left && left <= edge.right && bottom >= edge.top && top <= edge.bottom &&
          sidesOverlap(cross(from, to, a), cross(from, to, b)) &&
          sidesOverlap(cross(a, b, from), cross(a, b, to))) return false;
      if (clearance === 0) continue;
      if (squaredDistanceToEdge(a, from, to) < clearanceSquared ||
          squaredDistanceToEdge(b, from, to) < clearanceSquared ||
          squaredDistanceToEdge(from, a, b) < clearanceSquared ||
          squaredDistanceToEdge(to, a, b) < clearanceSquared) return false;
    }
    return true;
  }

  const grid = Array.from({ length: columns * rows }, (_, index) => {
    const point = {
      x: originX + (index % columns + 0.5) * cellSize,
      y: originY + (Math.floor(index / columns) + 0.5) * cellSize,
    };
    return isWalkable(point) ? point : null;
  });
  const neighbors = new Array(grid.length);

  function adjacent(index) {
    if (neighbors[index]) return neighbors[index];
    const column = index % columns;
    const row = Math.floor(index / columns);
    const result = [];
    for (let dy = -1; dy <= 1; dy += 1) {
      for (let dx = -1; dx <= 1; dx += 1) {
        if (dx === 0 && dy === 0) continue;
        if (column + dx < 0 || column + dx >= columns || row + dy < 0 || row + dy >= rows) continue;
        const next = index + dy * columns + dx;
        if (!grid[next]) continue;
        if (dx && dy && (!grid[index + dx] || !grid[index + dy * columns])) continue;
        if (canWalk(grid[index], grid[next])) result.push(next);
      }
    }
    neighbors[index] = result;
    return result;
  }

  function nearby(point, radius) {
    const column = Math.floor((point.x - originX) / cellSize);
    const row = Math.floor((point.y - originY) / cellSize);
    const extent = Math.ceil(radius / cellSize);
    const result = [];
    for (let y = Math.max(0, row - extent); y <= Math.min(rows - 1, row + extent); y += 1) {
      for (let x = Math.max(0, column - extent); x <= Math.min(columns - 1, column + extent); x += 1) {
        const index = y * columns + x;
        if (grid[index] && squaredDistance(point, grid[index]) <= radius ** 2) result.push(index);
      }
    }
    return result;
  }

  function approach(from, target) {
    if (isWalkable(target) && canWalk(from, target)) return target;
    let low = 0;
    let high = 1;
    let endpoint = from;
    for (let step = 0; step < 12; step += 1) {
      const t = (low + high) / 2;
      const point = { x: from.x + t * (target.x - from.x), y: from.y + t * (target.y - from.y) };
      if (isWalkable(point) && canWalk(from, point)) {
        low = t;
        endpoint = point;
      } else {
        high = t;
      }
    }
    return endpoint;
  }

  function buildPath(start, endpoint, index, previous) {
    const route = [endpoint];
    for (let node = index; node >= 0; node = previous[node]) route.push(grid[node]);
    route.reverse();
    const path = [];
    let anchor = start;
    for (let next = 0; next < route.length; next += 1) {
      let farthest = route.length - 1;
      while (farthest > next && !canWalk(anchor, route[farthest])) farthest -= 1;
      const point = route[farthest];
      if (squaredDistance(anchor, point) > 0) path.push({ x: point.x, y: point.y });
      anchor = point;
      next = farthest;
    }
    return path;
  }

  function findPath(start, target, { snap = false } = {}) {
    if (!isWalkable(start) || !Number.isFinite(target?.x) || !Number.isFinite(target?.y)) return null;
    const targetWalkable = isWalkable(target);
    if (!targetWalkable && !snap) return null;
    if (targetWalkable && canWalk(start, target)) return buildPath(start, target, -1, []);

    const snapRadius = cellSize * 2;
    const endpoints = new Map();
    if (snap && squaredDistance(start, target) <= (snapRadius + cellSize) ** 2) {
      endpoints.set(-1, approach(start, target));
    }
    for (const index of nearby(target, snap ? snapRadius + cellSize : snapRadius)) {
      if (targetWalkable && canWalk(grid[index], target)) {
        endpoints.set(index, target);
      } else if (snap) {
        endpoints.set(index, approach(grid[index], target));
      }
    }
    const candidates = [...endpoints].filter(([, point]) => squaredDistance(point, target) <= snapRadius ** 2);
    if (candidates.length === 0) return null;
    candidates.sort(([, a], [, b]) => squaredDistance(a, target) - squaredDistance(b, target));

    const previous = new Int32Array(grid.length).fill(-2);
    const queue = nearby(start, snapRadius).filter((index) => canWalk(start, grid[index]));
    for (const index of queue) previous[index] = -1;
    const nearest = candidates[0][0];
    for (let head = 0; head < queue.length; head += 1) {
      const index = queue[head];
      const endpoint = endpoints.get(index);
      if (index === nearest || endpoint === target) return buildPath(start, endpoint, index, previous);
      for (const next of adjacent(index)) {
        if (previous[next] !== -2) continue;
        previous[next] = index;
        queue.push(next);
      }
    }
    for (const [index, endpoint] of candidates) {
      if (index === -1 || previous[index] !== -2) return buildPath(start, endpoint, index, previous);
    }
    return null;
  }

  return { isWalkable, findPath };
}
