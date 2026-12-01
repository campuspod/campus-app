// Shared helpers for the company-tagged DSA problem set (see data/dsa/README.md).
// Every problem module exports an array of definitions:
//   { key, title, topic, tags, statement, constraints, examples: [{ input, explanation }],
//     solve(input) -> output, gen(rng, i) -> input, brute?(input) -> output, edge?: [input] }
// Statements are original. Outputs are always produced by solve().

/** Deterministic PRNG (mulberry32) so tests are reproducible. */
export function rngFor(key) {
  let h = 1779033703 ^ key.length;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 3432918353), (h = (h << 13) | (h >>> 19));
  let a = h >>> 0;
  const next = () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const r = {
    next,
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: (list) => list[Math.floor(next() * list.length)],
    arr: (n, lo, hi) => Array.from({ length: n }, () => r.int(lo, hi)),
    distinct(n, lo, hi) {
      const s = new Set();
      while (s.size < n) s.add(r.int(lo, hi));
      return r.shuffle([...s]);
    },
    shuffle(list) {
      const a = [...list];
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    },
    str: (n, alphabet = "abcdefghijklmnopqrstuvwxyz") => Array.from({ length: n }, () => alphabet[Math.floor(next() * alphabet.length)]).join(""),
    bool: (p = 0.5) => next() < p,
  };
  return r;
}

// ---------- parsing ----------
export const lines = (input) => input.replace(/\r/g, "").split("\n");
export const nums = (line) => (line || "").trim().split(/\s+/).filter(Boolean).map(Number);
export const words = (line) => (line || "").trim().split(/\s+/).filter(Boolean);
/** Reads "n" then n numbers (on the next line). Returns the numbers. */
export function readArray(input) {
  const ls = lines(input);
  const n = Number(ls[0]);
  return n === 0 ? [] : nums(ls[1]).slice(0, n);
}
/** Formats an array input: "n\na b c". */
export const arrayInput = (a) => `${a.length}\n${a.join(" ")}\n`;
export const grid = (input) => {
  const ls = lines(input);
  const [r] = nums(ls[0]);
  return ls.slice(1, 1 + r).map((l) => l.trim());
};
export const numGrid = (input) => {
  const ls = lines(input);
  const [r] = nums(ls[0]);
  return ls.slice(1, 1 + r).map(nums);
};
export const gridInput = (rows) => `${rows.length} ${rows[0].length ?? rows[0].split("").length}\n${rows.map((r) => (Array.isArray(r) ? r.join(" ") : r)).join("\n")}\n`;

// ---------- binary trees (level order, "N" for a missing child) ----------
export class TreeNode {
  constructor(val) {
    this.val = val;
    this.left = null;
    this.right = null;
  }
}
export function buildTree(tokens) {
  if (!tokens.length || tokens[0] === "N") return null;
  const root = new TreeNode(Number(tokens[0]));
  const q = [root];
  let i = 1;
  while (q.length && i < tokens.length) {
    const node = q.shift();
    if (i < tokens.length && tokens[i] !== "N") q.push((node.left = new TreeNode(Number(tokens[i]))));
    i++;
    if (i < tokens.length && tokens[i] !== "N") q.push((node.right = new TreeNode(Number(tokens[i]))));
    i++;
  }
  return root;
}
export function treeTokens(root) {
  if (!root) return ["N"];
  const out = [];
  const q = [root];
  while (q.length) {
    const n = q.shift();
    if (!n) {
      out.push("N");
      continue;
    }
    out.push(String(n.val));
    q.push(n.left, n.right);
  }
  while (out.length && out[out.length - 1] === "N") out.pop();
  return out;
}
/** Random binary tree with n nodes and values in [lo, hi]. */
export function randomTree(rng, n, lo, hi, { distinct = false } = {}) {
  if (n === 0) return null;
  const values = distinct ? rng.distinct(n, lo, hi) : rng.arr(n, lo, hi);
  const nodes = values.map((v) => new TreeNode(v));
  for (let i = 1; i < n; i++) {
    for (;;) {
      const p = nodes[rng.int(0, i - 1)];
      const side = rng.bool() ? "left" : "right";
      if (!p[side]) {
        p[side] = nodes[i];
        break;
      }
    }
  }
  return nodes[0];
}
/** Random binary search tree from distinct values. */
export function bstFrom(values) {
  let root = null;
  const insert = (node, v) => {
    if (!node) return new TreeNode(v);
    if (v < node.val) node.left = insert(node.left, v);
    else node.right = insert(node.right, v);
    return node;
  };
  for (const v of values) root = insert(root, v);
  return root;
}

export const yesNo = (b) => (b ? "true" : "false");
