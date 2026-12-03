// Tree layouts that return graph data ({ nodes, edges, box, r }) for GraphView.

const W = 100;

function place(entries, depth, leaves) {
  const width = Math.max(W, leaves * 9);
  const height = Math.max(40, (depth + 1) * 13);
  const pad = 6;
  const top = 9;
  const xs = entries.map((e) => e.x);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const spanX = maxX - minX || 1;
  const nodes = entries.map((e) => ({
    id: e.id,
    label: e.label,
    x: maxX === minX ? width / 2 : pad + ((e.x - minX) / spanX) * (width - 2 * pad),
    y: depth === 0 ? height / 2 : top + (e.depth / depth) * (height - top - pad),
  }));
  return { nodes, box: [width, height] };
}

// root: { id, label, left, right } — x position is the in-order rank.
export function binaryTreeLayout(root) {
  const entries = [];
  const edges = [];
  let rank = 0;
  let maxDepth = 0;
  const walk = (node, depth) => {
    if (!node) return;
    maxDepth = Math.max(maxDepth, depth);
    if (node.left) {
      edges.push({ u: node.id, v: node.left.id });
      walk(node.left, depth + 1);
    }
    entries.push({ id: node.id, label: node.label, x: rank++, depth });
    if (node.right) {
      edges.push({ u: node.id, v: node.right.id });
      walk(node.right, depth + 1);
    }
  };
  walk(root, 0);
  if (!entries.length) return { nodes: [], edges: [], box: [W, 40], r: 4 };
  const { nodes, box } = place(entries, maxDepth, entries.length);
  return { nodes, edges, box, r: 3.6 };
}

// roots: [{ id, label, children: [...] }] — leaves are spaced evenly, parents centred.
export function forestLayout(roots) {
  const entries = [];
  const edges = [];
  let leaf = 0;
  let maxDepth = 0;
  const walk = (node, depth) => {
    maxDepth = Math.max(maxDepth, depth);
    const kids = node.children || [];
    let x;
    if (!kids.length) x = leaf++;
    else {
      const xs = kids.map((k) => {
        edges.push({ u: node.id, v: k.id });
        return walk(k, depth + 1);
      });
      x = (xs[0] + xs[xs.length - 1]) / 2;
    }
    entries.push({ id: node.id, label: node.label, x, depth });
    return x;
  };
  roots.forEach((r) => {
    walk(r, 0);
    leaf += 0.6;
  });
  if (!entries.length) return { nodes: [], edges: [], box: [W, 40], r: 4 };
  const { nodes, box } = place(entries, maxDepth, Math.ceil(leaf));
  return { nodes, edges, box, r: 3.6 };
}

// Complete binary tree over an array (heaps).
export function heapLayout(values) {
  const build = (i) =>
    i < values.length
      ? { id: i, label: String(values[i]), left: build(2 * i + 1), right: build(2 * i + 2) }
      : null;
  return binaryTreeLayout(build(0));
}
