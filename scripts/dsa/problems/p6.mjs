import { lines, nums, words, readArray, arrayInput, grid, numGrid, gridInput, yesNo, buildTree, treeTokens, randomTree } from "../lib.mjs";

export default [
  {
    key: "longest-repeating-character-replacement",
    title: "Longest Same-Letter Run With K Replacements",
    topic: "Sliding Window",
    tags: ["strings", "two pointers"],
    statement: `You may replace up to k characters of the string with any uppercase letters. Find the length of the longest block of identical letters you can produce.

Input
The first line has s. The second line has k.

Output
Print the length.`,
    constraints: "1 ≤ |s| ≤ 10^5\n0 ≤ k ≤ |s|\nUppercase letters.",
    examples: [
      { input: "ABAB\n2\n", explanation: "Replace both A's: BBBB." },
      { input: "AABABBA\n1\n", explanation: "AABBBBA → BBBB has length 4." },
    ],
    solve(input) {
      const ls = lines(input);
      const s = ls[0].trim();
      const k = Number(ls[1]);
      const c = new Array(26).fill(0);
      let l = 0;
      let maxf = 0;
      let best = 0;
      for (let r = 0; r < s.length; r++) {
        maxf = Math.max(maxf, ++c[s.charCodeAt(r) - 65]);
        while (r - l + 1 - maxf > k) c[s.charCodeAt(l++) - 65]--;
        best = Math.max(best, r - l + 1);
      }
      return String(best);
    },
    brute(input) {
      const ls = lines(input);
      const s = ls[0].trim();
      const k = Number(ls[1]);
      if (s.length > 300) return this.solve(input);
      let best = 0;
      for (let i = 0; i < s.length; i++) {
        const c = new Map();
        let m = 0;
        for (let j = i; j < s.length; j++) {
          c.set(s[j], (c.get(s[j]) || 0) + 1);
          m = Math.max(m, c.get(s[j]));
          if (j - i + 1 - m <= k) best = Math.max(best, j - i + 1);
        }
      }
      return String(best);
    },
    gen(r, i) {
      const s = r.str(i < 6 ? r.int(1, 40) : r.int(100, 15000), i % 2 ? "AB" : "ABCDE");
      return `${s}\n${r.int(0, Math.min(s.length, i % 3 ? 5 : s.length))}\n`;
    },
  },
  {
    key: "max-area-of-island",
    title: "Largest Island Area",
    topic: "Graphs",
    tags: ["dfs", "bfs", "matrix"],
    statement: `A map is a grid of land (1) and water (0). An island is a group of land cells connected up, down, left or right, and its area is its number of cells. Find the largest island's area, or 0 if there's no land.

Input
The first line has r and c. Each of the next r lines has c values (0 or 1) separated by spaces.

Output
Print the largest area.`,
    constraints: "1 ≤ r, c ≤ 50",
    examples: [
      { input: "4 5\n1 1 0 0 0\n1 1 0 0 0\n0 0 0 1 1\n0 0 0 1 1\n", explanation: "Two islands of 4." },
      { input: "1 3\n0 0 0\n", explanation: "No land." },
    ],
    solve(input) {
      const g = numGrid(input);
      const R = g.length;
      const C = g[0].length;
      let best = 0;
      for (let i = 0; i < R; i++)
        for (let j = 0; j < C; j++) {
          if (g[i][j] !== 1) continue;
          let area = 0;
          const st = [[i, j]];
          g[i][j] = 0;
          while (st.length) {
            const [x, y] = st.pop();
            area++;
            for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
              const a = x + dx;
              const b = y + dy;
              if (a >= 0 && b >= 0 && a < R && b < C && g[a][b] === 1) (g[a][b] = 0), st.push([a, b]);
            }
          }
          best = Math.max(best, area);
        }
      return String(best);
    },
    gen(r, i) {
      const R = i < 2 ? r.int(1, 3) : r.int(3, 50);
      const C = i < 2 ? r.int(1, 3) : r.int(3, 50);
      const p = [0.3, 0.5, 0.65][i % 3];
      return gridInput(Array.from({ length: R }, () => Array.from({ length: C }, () => (r.bool(p) ? 1 : 0))));
    },
  },
  {
    key: "remove-all-adjacent-duplicates-in-string-ii",
    title: "Remove K Adjacent Duplicates Repeatedly",
    topic: "Stack",
    tags: ["strings"],
    statement: `Whenever k identical letters sit next to each other, remove them and join the two sides. Repeat until no such group remains. The final result is the same whatever order removals are made in.

Input
The first line has s. The second line has k.

Output
Print the final string, or "empty" if nothing is left.`,
    constraints: "1 ≤ |s| ≤ 10^5\n2 ≤ k ≤ 10^4\nLowercase letters.",
    examples: [
      { input: "abcd\n2\n", explanation: "Nothing to remove." },
      { input: "deeedbbcccbdaa\n3\n", explanation: "eee, ccc, bbb, ddd go; aa remains." },
      { input: "pbbcggttciiippooaais\n2\n", explanation: "ps." },
    ],
    solve(input) {
      const ls = lines(input);
      const s = ls[0].trim();
      const k = Number(ls[1]);
      const st = [];
      for (const c of s) {
        if (st.length && st[st.length - 1][0] === c) {
          if (++st[st.length - 1][1] === k) st.pop();
        } else st.push([c, 1]);
      }
      const out = st.map(([c, n]) => c.repeat(n)).join("");
      return out || "empty";
    },
    brute(input) {
      const ls = lines(input);
      let s = ls[0].trim();
      const k = Number(ls[1]);
      if (s.length > 400) return this.solve(input);
      for (let changed = true; changed; ) {
        changed = false;
        for (let i = 0; i + k <= s.length; i++)
          if (s.slice(i, i + k) === s[i].repeat(k)) {
            s = s.slice(0, i) + s.slice(i + k);
            changed = true;
            break;
          }
      }
      return s || "empty";
    },
    gen(r, i) {
      const k = r.int(2, i % 2 ? 3 : 6);
      let s = "";
      while (s.length < (i < 6 ? r.int(1, 60) : 8000)) s += r.pick([..."abc"]).repeat(r.bool(0.4) ? k : r.int(1, k));
      return `${s}\n${k}\n`;
    },
  },
  {
    key: "find-the-duplicate-number",
    title: "Find the Repeated Number",
    topic: "Two Pointers",
    tags: ["floyd cycle detection", "binary search"],
    statement: `An array has n + 1 integers, each between 1 and n. Exactly one value is repeated (possibly more than twice). Find it without changing the array and using O(1) extra memory.

Input
The first line has the array length m = n + 1. The second line has the m integers.

Output
Print the repeated value.`,
    constraints: "2 ≤ m ≤ 10^5",
    examples: [
      { input: "5\n1 3 4 2 2\n", explanation: "2 repeats." },
      { input: "5\n3 1 3 4 2\n", explanation: "3 repeats." },
      { input: "5\n3 3 3 3 3\n", explanation: "3 repeats." },
    ],
    solve(input) {
      const a = readArray(input);
      let slow = a[0];
      let fast = a[a[0]];
      while (slow !== fast) (slow = a[slow]), (fast = a[a[fast]]);
      slow = 0;
      while (slow !== fast) (slow = a[slow]), (fast = a[fast]);
      return String(slow);
    },
    brute(input) {
      const seen = new Set();
      for (const x of readArray(input)) {
        if (seen.has(x)) return String(x);
        seen.add(x);
      }
      return "";
    },
    gen(r, i) {
      const n = i < 3 ? r.int(1, 5) : r.int(5, 3000);
      const dup = r.int(1, n);
      const rest = r.shuffle([...Array(n).keys()].map((x) => x + 1).filter((x) => x !== dup));
      const removeExtra = r.int(0, Math.min(rest.length, i % 2 ? n : 1));
      const vals = [...rest.slice(removeExtra), ...new Array(n + 1 - (rest.length - removeExtra)).fill(dup)];
      return arrayInput(r.shuffle(vals));
    },
  },
  {
    key: "all-nodes-distance-k-in-binary-tree",
    title: "Nodes at Distance K in a Binary Tree",
    topic: "Trees",
    tags: ["bfs", "graphs"],
    statement: `Find every node of the binary tree that is exactly k edges away from the target node (moving along edges in either direction).

Input
The first line has the tree in level order (values separated by spaces, N for a missing child). All values are distinct. The second line has the target's value and k.

Output
Print the matching values in increasing order on one line, or "none" if there are none.`,
    constraints: "1 ≤ nodes ≤ 3000\n0 ≤ value ≤ 10^5\n0 ≤ k ≤ 1000",
    examples: [
      { input: "3 5 1 6 2 0 8 N N 7 4\n5 2\n", explanation: "1, 4 and 7." },
      { input: "1\n1 3\n", explanation: "No node that far." },
    ],
    solve(input) {
      const ls = lines(input);
      const root = buildTree(words(ls[0]));
      const [target, k] = nums(ls[1]);
      const adj = new Map();
      const link = (a, b) => {
        if (!adj.has(a)) adj.set(a, []);
        adj.get(a).push(b);
      };
      const st = [root];
      adj.set(root.val, []);
      while (st.length) {
        const n = st.pop();
        for (const c of [n.left, n.right]) if (c) link(n.val, c.val), link(c.val, n.val), st.push(c);
      }
      let frontier = [target];
      const seen = new Set([target]);
      for (let d = 0; d < k && frontier.length; d++) {
        const next = [];
        for (const u of frontier) for (const v of adj.get(u) || []) if (!seen.has(v)) seen.add(v), next.push(v);
        frontier = next;
      }
      return frontier.length ? frontier.sort((a, b) => a - b).join(" ") : "none";
    },
    gen(r, i) {
      const n = i < 3 ? r.int(1, 6) : r.int(10, 1000);
      const t = randomTree(r, n, 0, 100000, { distinct: true });
      const vals = treeTokens(t).filter((x) => x !== "N");
      return `${treeTokens(t).join(" ")}\n${r.pick(vals)} ${r.int(0, i % 2 ? 4 : 15)}\n`;
    },
  },
  {
    key: "design-memory-allocator",
    title: "Memory Allocator",
    topic: "Design",
    tags: ["simulation", "arrays"],
    statement: `Memory has n units, numbered 0 to n-1, all free at the start. Operations:
- "allocate size id": find the leftmost block of size consecutive free units, give them to id, and print the block's first unit; print -1 if there's no such block.
- "free id": free every unit belonging to id and print how many units were freed.

An id may own several blocks.

Input
The first line has n and q. Each of the next q lines is one operation.

Output
Print one line per operation.`,
    constraints: "1 ≤ n, size ≤ 1000\n1 ≤ id ≤ 1000\n1 ≤ q ≤ 1000",
    examples: [
      {
        input: "10 8\nallocate 1 1\nallocate 1 2\nallocate 1 3\nfree 2\nallocate 3 4\nallocate 1 1\nallocate 1 1\nfree 1\n",
        explanation: "0 1 2 1 3 1 6 3.",
      },
    ],
    solve(input) {
      const ls = lines(input);
      const [n, q] = nums(ls[0]);
      const mem = new Array(n).fill(0);
      const out = [];
      for (let i = 1; i <= q; i++) {
        const w = words(ls[i]);
        if (w[0] === "allocate") {
          const size = Number(w[1]);
          const id = Number(w[2]);
          let run = 0;
          let start = -1;
          for (let j = 0; j < n; j++) {
            run = mem[j] ? 0 : run + 1;
            if (run === size) {
              start = j - size + 1;
              break;
            }
          }
          if (start >= 0) for (let j = start; j < start + size; j++) mem[j] = id;
          out.push(start);
        } else {
          const id = Number(w[1]);
          let c = 0;
          for (let j = 0; j < n; j++) if (mem[j] === id) (mem[j] = 0), c++;
          out.push(c);
        }
      }
      return out.join("\n");
    },
    gen(r, i) {
      const n = i < 3 ? r.int(1, 10) : r.int(10, 1000);
      const q = i < 3 ? r.int(2, 10) : r.int(50, 1000);
      const ids = r.int(1, 20);
      const ops = Array.from({ length: q }, () => (r.bool(0.65) ? `allocate ${r.int(1, Math.max(1, Math.floor(n / 4)))} ${r.int(1, ids)}` : `free ${r.int(1, ids)}`));
      return `${n} ${q}\n${ops.join("\n")}\n`;
    },
  },
  {
    key: "largest-number",
    title: "Largest Number From Concatenation",
    topic: "Greedy",
    tags: ["sorting", "strings"],
    statement: `Arrange the non-negative integers in some order and join their digits together to form the largest possible number. Print it as a string without unnecessary leading zeros (so all zeros give "0").

Input
The first line has n. The second line has n integers.

Output
Print the largest number.`,
    constraints: "1 ≤ n ≤ 100\n0 ≤ value ≤ 10^9",
    examples: [
      { input: "2\n10 2\n", explanation: "210." },
      { input: "5\n3 30 34 5 9\n", explanation: "9534330." },
    ],
    solve(input) {
      const s = readArray(input).map(String).sort((a, b) => (b + a).localeCompare(a + b));
      const out = s.join("");
      return out[0] === "0" ? "0" : out;
    },
    brute(input) {
      const a = readArray(input).map(String);
      if (a.length > 7) return this.solve(input);
      let best = "";
      const go = (used, cur) => {
        if (used.length === a.length) {
          const v = cur.replace(/^0+(?=\d)/, "");
          if (v.length > best.length || (v.length === best.length && v > best)) best = v;
          return;
        }
        for (let i = 0; i < a.length; i++) if (!used.includes(i)) go([...used, i], cur + a[i]);
      };
      go([], "");
      return best;
    },
    edge: ["3\n0 0 0\n"],
    gen(r, i) {
      const n = i < 6 ? r.int(1, 6) : r.int(10, 100);
      return arrayInput(Array.from({ length: n }, () => (i % 2 ? r.pick([0, 3, 30, 34, 300, 9, 91, 98, 5, 53]) : r.int(0, 1000000000))));
    },
  },
  {
    key: "candy",
    title: "Minimum Candies by Rating",
    topic: "Greedy",
    tags: ["arrays"],
    statement: `Children stand in a line, each with a rating. Every child gets at least one candy, and a child with a higher rating than a direct neighbour must get more candies than that neighbour. Find the fewest candies needed.

Input
The first line has n. The second line has the n ratings.

Output
Print the fewest candies.`,
    constraints: "1 ≤ n ≤ 2 × 10^4\n0 ≤ rating ≤ 2 × 10^4",
    examples: [
      { input: "3\n1 0 2\n", explanation: "2 1 2 = 5." },
      { input: "3\n1 2 2\n", explanation: "1 2 1 = 4." },
    ],
    solve(input) {
      const a = readArray(input);
      const c = new Array(a.length).fill(1);
      for (let i = 1; i < a.length; i++) if (a[i] > a[i - 1]) c[i] = c[i - 1] + 1;
      for (let i = a.length - 2; i >= 0; i--) if (a[i] > a[i + 1]) c[i] = Math.max(c[i], c[i + 1] + 1);
      return String(c.reduce((x, y) => x + y, 0));
    },
    brute(input) {
      const a = readArray(input);
      const c = new Array(a.length).fill(1);
      for (let changed = true; changed; ) {
        changed = false;
        for (let i = 0; i < a.length; i++) {
          if (i && a[i] > a[i - 1] && c[i] <= c[i - 1]) (c[i] = c[i - 1] + 1), (changed = true);
          if (i + 1 < a.length && a[i] > a[i + 1] && c[i] <= c[i + 1]) (c[i] = c[i + 1] + 1), (changed = true);
        }
      }
      return String(c.reduce((x, y) => x + y, 0));
    },
    gen: (r, i) => arrayInput(r.arr(i < 3 ? r.int(1, 6) : r.int(10, i % 2 ? 300 : 4000), 0, i % 2 ? 5 : 20000)),
  },
  {
    key: "single-number",
    title: "The Number That Appears Once",
    topic: "Bit Manipulation",
    tags: ["xor"],
    statement: `Every value in the array appears exactly twice, except one value that appears once. Find it in O(n) time with O(1) extra memory.

Input
The first line has n. The second line has n integers.

Output
Print the single value.`,
    constraints: "1 ≤ n ≤ 3 × 10^4 (n is odd)\n-3 × 10^4 ≤ value ≤ 3 × 10^4",
    examples: [
      { input: "3\n2 2 1\n", explanation: "1." },
      { input: "5\n4 1 2 1 2\n", explanation: "4." },
    ],
    solve: (input) => String(readArray(input).reduce((a, b) => a ^ b, 0)),
    gen(r, i) {
      const pairs = r.distinct(i < 3 ? r.int(0, 3) : r.int(5, 1500), -30000, 30000);
      const single = pairs.pop() ?? r.int(-30000, 30000);
      return arrayInput(r.shuffle([...pairs, ...pairs, single]));
    },
  },
  {
    key: "search-a-2d-matrix",
    title: "Search a Sorted Matrix",
    topic: "Binary Search",
    tags: ["matrix"],
    statement: `Each row of the matrix is sorted in non-decreasing order, and each row's first value is larger than the previous row's last value. Decide whether target appears in the matrix, in O(log(r × c)) time.

Input
The first line has r, c and target. Each of the next r lines has c integers.

Output
Print true or false.`,
    constraints: "1 ≤ r, c ≤ 100\n-10^4 ≤ value, target ≤ 10^4",
    examples: [
      { input: "3 4 3\n1 3 5 7\n10 11 16 20\n23 30 34 60\n", explanation: "3 is in the first row." },
      { input: "3 4 13\n1 3 5 7\n10 11 16 20\n23 30 34 60\n", explanation: "13 is absent." },
    ],
    solve(input) {
      const ls = lines(input);
      const [R, C, t] = nums(ls[0]);
      const g = ls.slice(1, 1 + R).map(nums);
      let lo = 0;
      let hi = R * C - 1;
      while (lo <= hi) {
        const m = (lo + hi) >> 1;
        const v = g[Math.floor(m / C)][m % C];
        if (v === t) return "true";
        if (v < t) lo = m + 1;
        else hi = m - 1;
      }
      return "false";
    },
    gen(r, i) {
      const R = i < 3 ? r.int(1, 3) : r.int(2, 60);
      const C = i < 3 ? r.int(1, 3) : r.int(2, 60);
      const vals = r.distinct(R * C, -10000, 10000).sort((a, b) => a - b);
      const rows = Array.from({ length: R }, (_, k) => vals.slice(k * C, (k + 1) * C).join(" "));
      return `${R} ${C} ${r.bool(0.5) ? r.pick(vals) : r.int(-10000, 10000)}\n${rows.join("\n")}\n`;
    },
  },
  {
    key: "reorganize-string",
    title: "Rearrange So No Two Neighbours Match",
    topic: "Greedy",
    tags: ["heap", "strings", "counting"],
    statement: `Rearrange the letters of s so that no two neighbouring letters are the same. Among all such arrangements print the one that comes first alphabetically. If no arrangement works, print -1.

Hint: an arrangement exists exactly when no letter appears more than ⌈|s| / 2⌉ times. Build the answer one position at a time, trying letters from a to z and keeping the rest feasible.

Input
One line with s.

Output
Print the arrangement, or -1.`,
    constraints: "1 ≤ |s| ≤ 500\nLowercase letters.",
    examples: [
      { input: "aab\n", explanation: "aba." },
      { input: "aaab\n", explanation: "Too many a's." },
      { input: "bbaacc\n", explanation: "abacbc is the first valid arrangement." },
    ],
    solve(input) {
      const s = lines(input)[0].trim();
      const c = new Array(26).fill(0);
      for (const ch of s) c[ch.charCodeAt(0) - 97]++;
      const feasible = (last, left) => {
        let m = 0;
        let mi = -1;
        for (let k = 0; k < 26; k++) if (c[k] > m) (m = c[k]), (mi = k);
        const half = Math.ceil(left / 2);
        if (m > half) return false;
        if (left % 2 === 1 && m === half && mi === last) return false;
        return true;
      };
      let out = "";
      let last = -1;
      for (let pos = 0; pos < s.length; pos++) {
        let placed = false;
        for (let k = 0; k < 26 && !placed; k++) {
          if (!c[k] || k === last) continue;
          c[k]--;
          if (feasible(k, s.length - pos - 1)) (out += String.fromCharCode(97 + k)), (last = k), (placed = true);
          else c[k]++;
        }
        if (!placed) return "-1";
      }
      return out;
    },
    brute(input) {
      const s = lines(input)[0].trim();
      if (s.length > 8) return this.solve(input);
      const chars = [...s].sort();
      const used = new Array(chars.length).fill(false);
      let found = null;
      const go = (cur) => {
        if (found) return;
        if (cur.length === chars.length) return (found = cur);
        for (let i = 0; i < chars.length; i++) {
          if (used[i] || (i && chars[i] === chars[i - 1] && !used[i - 1]) || cur.endsWith(chars[i])) continue;
          used[i] = true;
          go(cur + chars[i]);
          used[i] = false;
        }
      };
      go("");
      return found ?? "-1";
    },
    gen: (r, i) => `${r.str(i < 8 ? r.int(1, 8) : r.int(10, 500), i % 2 ? "aab" : "abcde")}\n`,
  },
  {
    key: "cheapest-flights-within-k-stops",
    title: "Cheapest Flight With at Most K Stops",
    topic: "Graphs",
    tags: ["bellman-ford", "bfs", "dynamic programming"],
    statement: `There are n cities and one-way flights "from to price". Find the cheapest route from src to dst that makes at most k stops in between (that is, uses at most k + 1 flights), or -1 if there is none.

Input
The first line has n and m. Each of the next m lines has a flight "from to price". The last line has src, dst and k.

Output
Print the cheapest price, or -1.`,
    constraints: "1 ≤ n ≤ 100\n0 ≤ m ≤ n(n - 1) / 2\n1 ≤ price ≤ 10^4\n0 ≤ k < n\nsrc ≠ dst",
    examples: [
      { input: "4 5\n0 1 100\n1 2 100\n2 0 100\n1 3 600\n2 3 200\n0 3 1\n", explanation: "0 → 1 → 3 costs 700 with one stop." },
      { input: "3 3\n0 1 100\n1 2 100\n0 2 500\n0 2 1\n", explanation: "0 → 1 → 2 costs 200." },
      { input: "3 3\n0 1 100\n1 2 100\n0 2 500\n0 2 0\n", explanation: "No stops allowed: 500." },
    ],
    solve(input) {
      const ls = lines(input);
      const [n, m] = nums(ls[0]);
      const fl = [];
      for (let i = 1; i <= m; i++) fl.push(nums(ls[i]));
      const [src, dst, k] = nums(ls[m + 1]);
      let d = new Array(n).fill(Infinity);
      d[src] = 0;
      for (let step = 0; step <= k; step++) {
        const nd = [...d];
        for (const [u, v, w] of fl) if (d[u] + w < nd[v]) nd[v] = d[u] + w;
        d = nd;
      }
      return String(d[dst] === Infinity ? -1 : d[dst]);
    },
    gen(r, i) {
      const n = i < 3 ? r.int(2, 4) : r.int(5, 100);
      const set = new Set();
      const m = r.int(0, Math.min((n * (n - 1)) / 2, i < 3 ? 6 : 1000));
      const fl = [];
      while (fl.length < m) {
        const u = r.int(0, n - 1);
        const v = r.int(0, n - 1);
        if (u === v || set.has(`${u},${v}`)) continue;
        set.add(`${u},${v}`);
        fl.push(`${u} ${v} ${r.int(1, 10000)}`);
      }
      const src = r.int(0, n - 1);
      let dst = r.int(0, n - 1);
      if (dst === src) dst = (src + 1) % n;
      return `${n} ${m}\n${fl.join("\n")}${m ? "\n" : ""}${src} ${dst} ${r.int(0, n - 1)}\n`;
    },
  },
  {
    key: "accounts-merge",
    title: "Merge Accounts That Share an Email",
    topic: "Graphs",
    tags: ["union find", "dfs", "strings"],
    statement: `Each account has a person's name and some email addresses. Two accounts belong to the same person if they share any email (directly or through a chain of shared emails); accounts that share an email always have the same name. Merge them.

Input
The first line has n. Each of the next n lines describes an account: the name, the number of emails m, then the m emails.

Output
Print the number of merged accounts. Then print each one as its name followed by its distinct emails in alphabetical order. Order the accounts by name, then by their first email.`,
    constraints: "1 ≤ n ≤ 1000\n1 ≤ m ≤ 10",
    examples: [
      {
        input: "4\nJohn 2 johnsmith@mail.com john_newyork@mail.com\nJohn 2 johnsmith@mail.com john00@mail.com\nMary 1 mary@mail.com\nJohn 1 johnnybravo@mail.com\n",
        explanation: "The first two John accounts merge.",
      },
    ],
    solve(input) {
      const ls = lines(input);
      const n = Number(ls[0]);
      const parent = new Map();
      const find = (x) => {
        while (parent.get(x) !== x) parent.set(x, parent.get(parent.get(x))), (x = parent.get(x));
        return x;
      };
      const nameOf = new Map();
      for (let i = 1; i <= n; i++) {
        const w = words(ls[i]);
        const emails = w.slice(2);
        for (const e of emails) {
          if (!parent.has(e)) parent.set(e, e);
          nameOf.set(e, w[0]);
        }
        for (const e of emails.slice(1)) {
          const a = find(emails[0]);
          const b = find(e);
          if (a !== b) parent.set(a, b);
        }
      }
      const groups = new Map();
      for (const e of parent.keys()) {
        const root = find(e);
        if (!groups.has(root)) groups.set(root, []);
        groups.get(root).push(e);
      }
      const out = [...groups.values()].map((g) => [nameOf.get(g[0]), ...g.sort()]);
      out.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] < b[1] ? -1 : 1));
      return [out.length, ...out.map((a) => a.join(" "))].join("\n");
    },
    gen(r, i) {
      const people = Array.from({ length: r.int(1, 15) }, (_, k) => ({ name: r.pick(["Asha", "Ravi", "Meera", "John", "Zoya"]), emails: Array.from({ length: r.int(1, 6) }, (_, e) => `${r.str(3)}${k}_${e}@mail.com`) }));
      const n = i < 3 ? r.int(1, 4) : r.int(5, 300);
      const rows = Array.from({ length: n }, () => {
        const p = r.pick(people);
        const m = r.int(1, Math.min(4, p.emails.length));
        const es = r.shuffle(p.emails).slice(0, m);
        return `${p.name} ${m} ${es.join(" ")}`;
      });
      return `${n}\n${rows.join("\n")}\n`;
    },
  },
  {
    key: "next-greater-element-ii",
    title: "Next Greater Element in a Circular Array",
    topic: "Stack",
    tags: ["monotonic stack"],
    statement: `The array is circular: after the last element comes the first. For each element, find the first larger element you meet when moving forward (wrapping around), or -1 if none exists.

Input
The first line has n. The second line has n integers.

Output
Print the n answers on one line.`,
    constraints: "1 ≤ n ≤ 10^4\n-10^9 ≤ value ≤ 10^9",
    examples: [
      { input: "3\n1 2 1\n", explanation: "2 -1 2." },
      { input: "5\n1 2 3 4 3\n", explanation: "2 3 4 -1 4." },
    ],
    solve(input) {
      const a = readArray(input);
      const n = a.length;
      const out = new Array(n).fill(-1);
      const st = [];
      for (let i = 0; i < 2 * n; i++) {
        const x = a[i % n];
        while (st.length && a[st[st.length - 1]] < x) out[st.pop()] = x;
        if (i < n) st.push(i);
      }
      return out.join(" ");
    },
    brute(input) {
      const a = readArray(input);
      const n = a.length;
      return a.map((x, i) => {
        for (let k = 1; k < n; k++) if (a[(i + k) % n] > x) return a[(i + k) % n];
        return -1;
      }).join(" ");
    },
    gen: (r, i) => arrayInput(r.arr(i < 3 ? r.int(1, 6) : r.int(10, 2500), i % 2 ? 0 : -1000000000, i % 2 ? 5 : 1000000000)),
  },
  {
    key: "find-k-closest-elements",
    title: "K Closest Values in a Sorted Array",
    topic: "Binary Search",
    tags: ["two pointers", "sliding window"],
    statement: `From a sorted array, pick the k values closest to x. Value a is closer than b if |a - x| < |b - x|, or if the distances are equal and a < b. Print the chosen values in increasing order.

Input
The first line has n, k and x. The second line has the n sorted integers.

Output
Print the k values on one line.`,
    constraints: "1 ≤ k ≤ n ≤ 10^4\n-10^4 ≤ value, x ≤ 10^4",
    examples: [
      { input: "5 4 3\n1 2 3 4 5\n", explanation: "1 2 3 4." },
      { input: "5 4 -1\n1 1 2 3 4\n", explanation: "1 1 2 3." },
    ],
    solve(input) {
      const ls = lines(input);
      const [, k, x] = nums(ls[0]);
      const a = nums(ls[1]);
      let lo = 0;
      let hi = a.length - k;
      while (lo < hi) {
        const m = (lo + hi) >> 1;
        if (x - a[m] > a[m + k] - x) lo = m + 1;
        else hi = m;
      }
      return a.slice(lo, lo + k).join(" ");
    },
    brute(input) {
      const ls = lines(input);
      const [, k, x] = nums(ls[0]);
      const a = nums(ls[1]);
      return [...a]
        .sort((p, q) => Math.abs(p - x) - Math.abs(q - x) || p - q)
        .slice(0, k)
        .sort((p, q) => p - q)
        .join(" ");
    },
    gen(r, i) {
      const n = i < 3 ? r.int(1, 6) : r.int(10, 2500);
      return `${n} ${r.int(1, n)} ${r.int(-10000, 10000)}\n${r.arr(n, i % 2 ? -20 : -10000, i % 2 ? 20 : 10000).sort((a, b) => a - b).join(" ")}\n`;
    },
  },
  {
    key: "non-overlapping-intervals",
    title: "Fewest Intervals to Remove",
    topic: "Intervals",
    tags: ["greedy", "sorting"],
    statement: `Remove as few intervals as possible so that the rest don't overlap. Intervals that only touch (one ends where the next starts) don't count as overlapping.

Input
The first line has n. Each of the next n lines has start and end (start < end).

Output
Print the fewest removals.`,
    constraints: "1 ≤ n ≤ 10^4\n-5 × 10^4 ≤ start < end ≤ 5 × 10^4",
    examples: [
      { input: "4\n1 2\n2 3\n3 4\n1 3\n", explanation: "Remove [1,3]." },
      { input: "3\n1 2\n1 2\n1 2\n", explanation: "Keep one: remove 2." },
    ],
    solve(input) {
      const ls = lines(input);
      const n = Number(ls[0]);
      const iv = [];
      for (let i = 1; i <= n; i++) iv.push(nums(ls[i]));
      iv.sort((a, b) => a[1] - b[1]);
      let end = -Infinity;
      let keep = 0;
      for (const [s, e] of iv) if (s >= end) keep++, (end = e);
      return String(n - keep);
    },
    brute(input) {
      const ls = lines(input);
      const n = Number(ls[0]);
      const iv = [];
      for (let i = 1; i <= n; i++) iv.push(nums(ls[i]));
      iv.sort((a, b) => a[0] - b[0]);
      const best = iv.map(() => 1);
      for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) if (iv[j][1] <= iv[i][0]) best[i] = Math.max(best[i], best[j] + 1);
      return String(n - Math.max(...best));
    },
    gen(r, i) {
      const n = i < 3 ? r.int(1, 5) : r.int(10, 1200);
      const span = i % 2 ? 30 : 50000;
      return `${n}\n${Array.from({ length: n }, () => {
        const s = r.int(-span, span - 1);
        return `${s} ${r.int(s + 1, Math.min(span, s + Math.max(2, span / 5)))}`;
      }).join("\n")}\n`;
    },
  },
  {
    key: "search-suggestions-system",
    title: "Search Box Suggestions",
    topic: "Trie",
    tags: ["sorting", "binary search", "strings"],
    statement: `As a user types a search word letter by letter, suggest up to three products after each letter: the alphabetically smallest products that start with the letters typed so far.

Input
The first line has n. The second line has the n product names (lowercase). The third line has the search word.

Output
Print one line per letter of the search word: the suggestions separated by spaces, or "none" if there are none.`,
    constraints: "1 ≤ n ≤ 1000\n1 ≤ name length ≤ 20\n1 ≤ search word length ≤ 20",
    examples: [
      { input: "5\nmobile mouse moneypot monitor mousepad\nmouse\n", explanation: "After m: mobile moneypot monitor; after mou: mouse mousepad." },
      { input: "1\nhavana\ntatiana\n", explanation: "Nothing starts with t." },
    ],
    solve(input) {
      const ls = lines(input);
      const products = words(ls[1]).sort();
      const w = ls[2].trim();
      const out = [];
      for (let i = 1; i <= w.length; i++) {
        const p = w.slice(0, i);
        let lo = 0;
        let hi = products.length;
        while (lo < hi) {
          const m = (lo + hi) >> 1;
          if (products[m] < p) lo = m + 1;
          else hi = m;
        }
        const s = products.slice(lo, lo + 3).filter((x) => x.startsWith(p));
        out.push(s.length ? s.join(" ") : "none");
      }
      return out.join("\n");
    },
    brute(input) {
      const ls = lines(input);
      const products = words(ls[1]);
      const w = ls[2].trim();
      const out = [];
      for (let i = 1; i <= w.length; i++) {
        const s = products.filter((x) => x.startsWith(w.slice(0, i))).sort().slice(0, 3);
        out.push(s.length ? s.join(" ") : "none");
      }
      return out.join("\n");
    },
    gen(r, i) {
      const n = i < 3 ? r.int(1, 5) : r.int(10, 700);
      const ps = Array.from({ length: n }, () => r.str(r.int(1, 8), "abc"));
      return `${n}\n${ps.join(" ")}\n${r.str(r.int(1, 10), "abc")}\n`;
    },
  },
  {
    key: "wildcard-matching",
    title: "Wildcard Matching With ? and *",
    topic: "Dynamic Programming",
    tags: ["greedy", "strings"],
    statement: `Decide whether the pattern matches the whole string. In the pattern, "?" matches any single character and "*" matches any sequence of characters, including the empty sequence.

Input
Two lines: the string s, then the pattern p. Either may be empty.

Output
Print true or false.`,
    constraints: "0 ≤ |s|, |p| ≤ 2000\ns has lowercase letters; p has lowercase letters, ? and *.",
    examples: [
      { input: "aa\na\n", explanation: "Too short." },
      { input: "aa\n*\n", explanation: "* matches anything." },
      { input: "cb\n?a\n", explanation: "b doesn't match a." },
    ],
    solve(input) {
      const [s, p] = lines(input).map((x) => (x || "").trim());
      let i = 0;
      let j = 0;
      let star = -1;
      let mark = 0;
      while (i < s.length) {
        if (j < p.length && (p[j] === "?" || p[j] === s[i])) i++, j++;
        else if (j < p.length && p[j] === "*") (star = j++), (mark = i);
        else if (star !== -1) (j = star + 1), (i = ++mark);
        else return "false";
      }
      while (p[j] === "*") j++;
      return yesNo(j === p.length);
    },
    brute(input) {
      const [s, p] = lines(input).map((x) => (x || "").trim());
      if (s.length * p.length > 40000) return this.solve(input);
      const dp = Array.from({ length: s.length + 1 }, () => new Array(p.length + 1).fill(false));
      dp[0][0] = true;
      for (let j = 1; j <= p.length; j++) dp[0][j] = dp[0][j - 1] && p[j - 1] === "*";
      for (let i = 1; i <= s.length; i++)
        for (let j = 1; j <= p.length; j++)
          dp[i][j] = p[j - 1] === "*" ? dp[i - 1][j] || dp[i][j - 1] : (p[j - 1] === "?" || p[j - 1] === s[i - 1]) && dp[i - 1][j - 1];
      return yesNo(dp[s.length][p.length]);
    },
    edge: ["\n\n", "\n*\n", "a\n\n"],
    gen(r, i) {
      const s = r.str(r.int(0, i < 8 ? 15 : 1500), "ab");
      const p = r.str(r.int(0, i < 8 ? 10 : 600), "ab?**");
      return `${s}\n${p}\n`;
    },
  },
  {
    key: "snapshot-array",
    title: "Array With Snapshots",
    topic: "Design",
    tags: ["binary search", "hash map"],
    statement: `An array of length n starts with all zeros. Operations:
- "set i v": set position i to v.
- "snap": take a snapshot and print its id (the first snapshot is 0, then 1, 2, …).
- "get i s": print the value position i had when snapshot s was taken.

Input
The first line has n and q. Each of the next q lines is one operation. "get" only refers to snapshots already taken.

Output
Print one line for each "snap" and each "get".`,
    constraints: "1 ≤ n ≤ 5 × 10^4\n1 ≤ q ≤ 5000\n0 ≤ v ≤ 10^9",
    examples: [{ input: "3 4\nset 0 5\nsnap\nset 0 6\nget 0 0\n", explanation: "Snapshot 0, then the old value 5." }],
    solve(input) {
      const ls = lines(input);
      const [, q] = nums(ls[0]);
      const hist = new Map();
      let snap = 0;
      const out = [];
      for (let k = 1; k <= q; k++) {
        const w = words(ls[k]);
        if (w[0] === "set") {
          const i = Number(w[1]);
          if (!hist.has(i)) hist.set(i, []);
          const h = hist.get(i);
          if (h.length && h[h.length - 1][0] === snap) h[h.length - 1][1] = Number(w[2]);
          else h.push([snap, Number(w[2])]);
        } else if (w[0] === "snap") out.push(snap++);
        else {
          const h = hist.get(Number(w[1])) || [];
          const s = Number(w[2]);
          let lo = 0;
          let hi = h.length - 1;
          let v = 0;
          while (lo <= hi) {
            const m = (lo + hi) >> 1;
            if (h[m][0] <= s) (v = h[m][1]), (lo = m + 1);
            else hi = m - 1;
          }
          out.push(v);
        }
      }
      return out.join("\n");
    },
    brute(input) {
      const ls = lines(input);
      const [n, q] = nums(ls[0]);
      if (n > 3000) return this.solve(input);
      const cur = new Array(n).fill(0);
      const snaps = [];
      const out = [];
      for (let k = 1; k <= q; k++) {
        const w = words(ls[k]);
        if (w[0] === "set") cur[Number(w[1])] = Number(w[2]);
        else if (w[0] === "snap") snaps.push([...cur]), out.push(snaps.length - 1);
        else out.push(snaps[Number(w[2])][Number(w[1])]);
      }
      return out.join("\n");
    },
    gen(r, i) {
      const n = i < 3 ? r.int(1, 5) : i % 2 ? r.int(5, 2000) : r.int(2000, 50000);
      const q = i < 3 ? r.int(2, 10) : r.int(30, 1500);
      const ops = [];
      let snaps = 0;
      for (let k = 0; k < q; k++) {
        const t = r.next();
        if (t < 0.45) ops.push(`set ${r.int(0, Math.min(n - 1, 30))} ${r.int(0, 1000000000)}`);
        else if (t < 0.65 || !snaps) ops.push("snap"), snaps++;
        else ops.push(`get ${r.int(0, Math.min(n - 1, 30))} ${r.int(0, snaps - 1)}`);
      }
      return `${n} ${q}\n${ops.join("\n")}\n`;
    },
  },
  {
    key: "remove-nth-node-from-end-of-list",
    title: "Remove the Nth Node From the End",
    topic: "Linked List",
    tags: ["two pointers"],
    statement: `Remove the k-th node counting from the end of a linked list (k = 1 is the last node), ideally in one pass, and print the resulting list.

Input
The first line has n and k. The second line has the n values from head to tail.

Output
Print the list on one line, or "empty" if no nodes remain.`,
    constraints: "1 ≤ k ≤ n ≤ 5000\n0 ≤ value ≤ 100",
    examples: [
      { input: "5 2\n1 2 3 4 5\n", explanation: "Remove 4." },
      { input: "1 1\n1\n", explanation: "Nothing left." },
    ],
    solve(input) {
      const ls = lines(input);
      const [, k] = nums(ls[0]);
      const a = nums(ls[1]);
      let head = null;
      for (let i = a.length - 1; i >= 0; i--) head = { v: a[i], next: head };
      const dummy = { next: head };
      let fast = dummy;
      let slow = dummy;
      for (let i = 0; i <= k; i++) fast = fast.next;
      while (fast) (fast = fast.next), (slow = slow.next);
      slow.next = slow.next.next;
      const out = [];
      for (let n = dummy.next; n; n = n.next) out.push(n.v);
      return out.length ? out.join(" ") : "empty";
    },
    gen(r, i) {
      const n = i < 3 ? r.int(1, 4) : r.int(5, 3000);
      return `${n} ${r.int(1, n)}\n${r.arr(n, 0, 100).join(" ")}\n`;
    },
  },
  {
    key: "squares-of-a-sorted-array",
    title: "Squares of a Sorted Array",
    topic: "Two Pointers",
    tags: ["sorting"],
    statement: `The array is sorted in non-decreasing order and may contain negative numbers. Print the squares of its values, also in non-decreasing order, in O(n) time.

Input
The first line has n. The second line has the n sorted integers.

Output
Print the sorted squares on one line.`,
    constraints: "1 ≤ n ≤ 10^4\n-10^4 ≤ value ≤ 10^4",
    examples: [
      { input: "5\n-4 -1 0 3 10\n", explanation: "0 1 9 16 100." },
      { input: "5\n-7 -3 2 3 11\n", explanation: "4 9 9 49 121." },
    ],
    solve(input) {
      const a = readArray(input);
      const out = new Array(a.length);
      let l = 0;
      let r = a.length - 1;
      for (let k = a.length - 1; k >= 0; k--) {
        if (Math.abs(a[l]) > Math.abs(a[r])) out[k] = a[l] * a[l++];
        else out[k] = a[r] * a[r--];
      }
      return out.join(" ");
    },
    brute: (input) => readArray(input).map((x) => x * x).sort((a, b) => a - b).join(" "),
    gen: (r, i) => arrayInput(r.arr(i < 3 ? r.int(1, 6) : r.int(10, 3000), -10000, 10000).sort((a, b) => a - b)),
  },
  {
    key: "find-pivot-index",
    title: "Balance Point of an Array",
    topic: "Arrays",
    tags: ["prefix sum"],
    statement: `Find the leftmost position where the sum of the values strictly to its left equals the sum of the values strictly to its right. (At the first position the left sum is 0; at the last position the right sum is 0.)

Input
The first line has n. The second line has n integers.

Output
Print the position, or -1 if there is none.`,
    constraints: "1 ≤ n ≤ 10^4\n-1000 ≤ value ≤ 1000",
    examples: [
      { input: "6\n1 7 3 6 5 6\n", explanation: "1 + 7 + 3 = 5 + 6 at position 3." },
      { input: "3\n1 2 3\n", explanation: "No such position." },
      { input: "3\n2 1 -1\n", explanation: "Position 0: left 0, right 0." },
    ],
    solve(input) {
      const a = readArray(input);
      const total = a.reduce((x, y) => x + y, 0);
      let left = 0;
      for (let i = 0; i < a.length; i++) {
        if (left === total - left - a[i]) return String(i);
        left += a[i];
      }
      return "-1";
    },
    gen: (r, i) => arrayInput(r.arr(i < 3 ? r.int(1, 6) : r.int(10, 3000), -(i % 2 ? 3 : 1000), i % 2 ? 3 : 1000)),
  },
  {
    key: "n-queens",
    title: "N Queens",
    topic: "Backtracking",
    tags: ["recursion"],
    statement: `Place n queens on an n × n chessboard so that no two attack each other (no two share a row, column or diagonal). Count the solutions, and show the first one.

Order solutions by the column of the queen in row 1, then row 2, and so on (smaller columns first); the first solution is the smallest in this order.

Input
One line with n.

Output
Print the number of solutions. If there is at least one, then print the first solution as n lines, using Q for a queen and . for an empty square.`,
    constraints: "1 ≤ n ≤ 10",
    examples: [
      { input: "4\n", explanation: "2 solutions; the first is .Q.. / ...Q / Q... / ..Q." },
      { input: "3\n", explanation: "No solutions." },
    ],
    solve(input) {
      const n = Number(lines(input)[0]);
      let count = 0;
      let first = null;
      const cols = [];
      const go = (row, used, d1, d2) => {
        if (row === n) {
          count++;
          if (!first) first = [...cols];
          return;
        }
        for (let c = 0; c < n; c++) {
          if (used & (1 << c) || d1 & (1 << (row + c)) || d2 & (1 << (row - c + n))) continue;
          cols.push(c);
          go(row + 1, used | (1 << c), d1 | (1 << (row + c)), d2 | (1 << (row - c + n)));
          cols.pop();
        }
      };
      go(0, 0, 0, 0);
      const out = [String(count)];
      if (first) for (const c of first) out.push(".".repeat(c) + "Q" + ".".repeat(n - c - 1));
      return out.join("\n");
    },
    edge: ["1\n", "2\n", "5\n", "6\n", "7\n", "8\n", "9\n", "10\n"],
    gen: (r) => `${r.int(1, 10)}\n`,
  },
  {
    key: "permutation-in-string",
    title: "Does One String Contain a Rearrangement of Another?",
    topic: "Sliding Window",
    tags: ["hash map", "strings"],
    statement: `Decide whether s2 contains a contiguous block that is a rearrangement of s1 (same letters, same counts).

Input
Two lines: s1, then s2.

Output
Print true or false.`,
    constraints: "1 ≤ |s1|, |s2| ≤ 10^4\nLowercase letters.",
    examples: [
      { input: "ab\neidbaooo\n", explanation: '"ba" is in s2.' },
      { input: "ab\neidboaoo\n", explanation: "No block matches." },
    ],
    solve(input) {
      const [a, b] = lines(input).map((x) => x.trim());
      if (a.length > b.length) return "false";
      const need = new Array(26).fill(0);
      for (const c of a) need[c.charCodeAt(0) - 97]++;
      const win = new Array(26).fill(0);
      for (let i = 0; i < b.length; i++) {
        win[b.charCodeAt(i) - 97]++;
        if (i >= a.length) win[b.charCodeAt(i - a.length) - 97]--;
        if (i >= a.length - 1 && win.every((v, k) => v === need[k])) return "true";
      }
      return "false";
    },
    brute(input) {
      const [a, b] = lines(input).map((x) => x.trim());
      const key = [...a].sort().join("");
      for (let i = 0; i + a.length <= b.length; i++) if ([...b.slice(i, i + a.length)].sort().join("") === key) return "true";
      return "false";
    },
    gen(r, i) {
      const b = r.str(i < 4 ? r.int(1, 12) : r.int(20, 1500), "abc");
      let a = r.str(r.int(1, i < 4 ? 4 : 8), "abc");
      if (i % 2 && b.length > 3) {
        const st = r.int(0, b.length - 3);
        a = r.shuffle([...b.slice(st, st + r.int(1, Math.min(6, b.length - st)))]).join("");
      }
      return `${a}\n${b}\n`;
    },
  },
  {
    key: "sqrtx",
    title: "Integer Square Root",
    topic: "Binary Search",
    tags: ["math"],
    statement: `Find the square root of a non-negative integer x, rounded down, without using a built-in square root or power function.

Input
One line with x.

Output
Print ⌊√x⌋.`,
    constraints: "0 ≤ x ≤ 2^31 - 1",
    examples: [
      { input: "4\n", explanation: "2." },
      { input: "8\n", explanation: "2.828… rounds down to 2." },
    ],
    solve(input) {
      const x = Number(lines(input)[0]);
      let lo = 0;
      let hi = Math.min(x, 46341);
      while (lo < hi) {
        const m = Math.ceil((lo + hi) / 2);
        if (m * m <= x) lo = m;
        else hi = m - 1;
      }
      return String(lo);
    },
    brute: (input) => String(Math.floor(Math.sqrt(Number(lines(input)[0])))),
    edge: ["0\n", "1\n", "2147483647\n", "2147395600\n", "2147395599\n"],
    gen: (r, i) => `${i % 2 ? r.int(0, 10000) : r.int(0, 2147483647)}\n`,
  },
];
