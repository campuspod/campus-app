import { lines, nums, words, readArray, arrayInput, grid, numGrid, gridInput, yesNo, buildTree, treeTokens, randomTree, bstFrom } from "../lib.mjs";

const ONES = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

export default [
  {
    key: "logger-rate-limiter",
    title: "Message Rate Limiter",
    topic: "Design",
    tags: ["hash map"],
    statement: `A logger receives messages with timestamps (in seconds, never decreasing). A message is printed only if the same message was not printed in the last 10 seconds: if it was last printed at time t, it may be printed again at time t + 10 or later. Messages that are not printed don't reset the timer.

Input
The first line has q. Each of the next q lines has a timestamp and a message (one lowercase word).

Output
For each message print true if it is printed, otherwise false.`,
    constraints: "1 ≤ q ≤ 10^4\n0 ≤ timestamp ≤ 10^9",
    examples: [{ input: "6\n1 foo\n2 bar\n3 foo\n8 bar\n10 foo\n11 foo\n", explanation: "true true false false false true." }],
    solve(input) {
      const ls = lines(input);
      const q = Number(ls[0]);
      const next = new Map();
      const out = [];
      for (let i = 1; i <= q; i++) {
        const [ts, msg] = words(ls[i]);
        const t = Number(ts);
        if ((next.get(msg) ?? -Infinity) <= t) next.set(msg, t + 10), out.push("true");
        else out.push("false");
      }
      return out.join("\n");
    },
    gen(r, i) {
      const q = i < 3 ? r.int(1, 8) : r.int(20, 3000);
      const msgs = Array.from({ length: r.int(1, 6) }, () => r.str(r.int(1, 4)));
      let t = r.int(0, 100);
      return `${q}\n${Array.from({ length: q }, () => `${(t += r.int(0, 6))} ${r.pick(msgs)}`).join("\n")}\n`;
    },
  },
  {
    key: "majority-element",
    title: "Majority Element",
    topic: "Arrays",
    tags: ["boyer-moore voting", "hashing"],
    statement: `One value appears in more than half of the positions of the array. Find it, ideally in O(n) time and O(1) extra space.

Input
The first line has n. The second line has n integers.

Output
Print the majority value.`,
    constraints: "1 ≤ n ≤ 5 × 10^4\n-10^9 ≤ value ≤ 10^9",
    examples: [
      { input: "3\n3 2 3\n", explanation: "3 appears twice out of three." },
      { input: "7\n2 2 1 1 1 2 2\n", explanation: "2 appears four times." },
    ],
    solve(input) {
      let cand = null;
      let count = 0;
      for (const x of readArray(input)) {
        if (count === 0) cand = x;
        count += x === cand ? 1 : -1;
      }
      return String(cand);
    },
    brute(input) {
      const c = new Map();
      const a = readArray(input);
      for (const x of a) c.set(x, (c.get(x) || 0) + 1);
      for (const [v, k] of c) if (k > a.length / 2) return String(v);
      return "";
    },
    gen(r, i) {
      const n = i < 3 ? r.int(1, 7) : r.int(10, 3000);
      const maj = r.int(-1000000000, 1000000000);
      const k = Math.floor(n / 2) + 1 + r.int(0, Math.floor(n / 4));
      return arrayInput(r.shuffle([...new Array(Math.min(n, k)).fill(maj), ...r.arr(n - Math.min(n, k), -1000000000, 1000000000)]));
    },
  },
  {
    key: "decode-ways",
    title: "Ways to Decode a Digit String",
    topic: "Dynamic Programming",
    tags: ["strings"],
    statement: `Letters are encoded as numbers: A=1, B=2, …, Z=26. Count the ways a string of digits can be split back into letters. Each piece must be a number from 1 to 26 with no leading zero (so "06" is not allowed).

Input
One line with the digit string.

Output
Print the number of ways (0 if there are none). It fits in a 64-bit signed integer.`,
    constraints: "1 ≤ length ≤ 60",
    examples: [
      { input: "12\n", explanation: "AB or L." },
      { input: "226\n", explanation: "BZ, VF, BBF." },
      { input: "06\n", explanation: "No valid split." },
    ],
    solve(input) {
      const s = lines(input)[0].trim();
      let a = 1n;
      let b = s[0] === "0" ? 0n : 1n;
      for (let i = 1; i < s.length; i++) {
        let c = s[i] !== "0" ? b : 0n;
        const two = Number(s.slice(i - 1, i + 1));
        if (s[i - 1] !== "0" && two <= 26) c += a;
        [a, b] = [b, c];
      }
      return String(b);
    },
    brute(input) {
      const s = lines(input)[0].trim();
      if (s.length > 20) return this.solve(input);
      const go = (i) => {
        if (i === s.length) return 1;
        if (s[i] === "0") return 0;
        let w = go(i + 1);
        if (i + 1 < s.length && Number(s.slice(i, i + 2)) <= 26) w += go(i + 2);
        return w;
      };
      return String(go(0));
    },
    gen: (r, i) => `${r.str(i < 6 ? r.int(1, 15) : r.int(20, 60), i % 2 ? "12" : "0123456789")}\n`,
  },
  {
    key: "capacity-to-ship-packages-within-d-days",
    title: "Minimum Ship Capacity",
    topic: "Binary Search",
    tags: ["binary search on answer"],
    statement: `Packages must be shipped in the given order. Each day the ship loads packages from the front of the line until the next one would exceed its capacity, then sails. Find the smallest capacity that ships every package within d days.

Input
The first line has n and d. The second line has the n package weights.

Output
Print the smallest capacity.`,
    constraints: "1 ≤ d ≤ n ≤ 5 × 10^4\n1 ≤ weight ≤ 500",
    examples: [
      { input: "10 5\n1 2 3 4 5 6 7 8 9 10\n", explanation: "Capacity 15: [1..5] [6 7] [8] [9] [10]." },
      { input: "6 3\n3 2 2 4 1 4\n", explanation: "Capacity 6." },
    ],
    solve(input) {
      const ls = lines(input);
      const [, d] = nums(ls[0]);
      const w = nums(ls[1]);
      let lo = Math.max(...w);
      let hi = w.reduce((a, b) => a + b, 0);
      while (lo < hi) {
        const m = Math.floor((lo + hi) / 2);
        let days = 1;
        let cur = 0;
        for (const x of w) {
          if (cur + x > m) days++, (cur = 0);
          cur += x;
        }
        if (days <= d) hi = m;
        else lo = m + 1;
      }
      return String(lo);
    },
    brute(input) {
      const ls = lines(input);
      const [, d] = nums(ls[0]);
      const w = nums(ls[1]);
      for (let cap = Math.max(...w); ; cap++) {
        let days = 1;
        let cur = 0;
        for (const x of w) {
          if (cur + x > cap) days++, (cur = 0);
          cur += x;
        }
        if (days <= d) return String(cap);
      }
    },
    gen(r, i) {
      const n = i < 3 ? r.int(1, 6) : r.int(10, 1500);
      return `${n} ${r.int(1, n)}\n${r.arr(n, 1, 500).join(" ")}\n`;
    },
  },
  {
    key: "alien-dictionary",
    title: "Recover an Alien Alphabet",
    topic: "Graphs",
    tags: ["topological sort", "strings"],
    statement: `An alien language uses lowercase English letters in an unknown order. You are given a list of its words, sorted in its dictionary order. Work out an order of all the letters that appear in the words that is consistent with the list.

If several orders are consistent, print the one that comes first in English alphabetical order (whenever there's a choice, take the earliest English letter that is allowed next). If no order is consistent (the list contradicts itself, or a word appears after a longer word that it is a prefix of), print -1.

Input
The first line has n. The second line has the n words.

Output
Print the letters in order as one string, or -1.`,
    constraints: "1 ≤ n ≤ 1000\n1 ≤ word length ≤ 20",
    examples: [
      { input: "5\nwrt wrf er ett rftt\n", explanation: "w before e before r before t; f after t." },
      { input: "2\nz x\n", explanation: "z before x." },
      { input: "3\nz x z\n", explanation: "Contradiction." },
    ],
    solve(input) {
      const ws = words(lines(input)[1]);
      const letters = new Set(ws.join(""));
      const adj = new Map([...letters].map((c) => [c, new Set()]));
      const indeg = new Map([...letters].map((c) => [c, 0]));
      for (let i = 0; i + 1 < ws.length; i++) {
        const [a, b] = [ws[i], ws[i + 1]];
        let j = 0;
        while (j < a.length && j < b.length && a[j] === b[j]) j++;
        if (j === Math.min(a.length, b.length)) {
          if (a.length > b.length) return "-1";
          continue;
        }
        if (!adj.get(a[j]).has(b[j])) adj.get(a[j]).add(b[j]), indeg.set(b[j], indeg.get(b[j]) + 1);
      }
      const ready = [...letters].filter((c) => indeg.get(c) === 0).sort();
      let out = "";
      while (ready.length) {
        const c = ready.shift();
        out += c;
        for (const d of adj.get(c)) {
          indeg.set(d, indeg.get(d) - 1);
          if (indeg.get(d) === 0) ready.push(d), ready.sort();
        }
      }
      return out.length === letters.size ? out : "-1";
    },
    gen(r, i) {
      const k = r.int(2, 8);
      const alpha = r.shuffle([..."abcdefghijklmnop"]).slice(0, k);
      const rank = new Map(alpha.map((c, idx) => [c, idx]));
      const n = i < 3 ? r.int(1, 5) : r.int(5, 300);
      const ws = Array.from({ length: n }, () => Array.from({ length: r.int(1, 6) }, () => r.pick(alpha)).join(""));
      const cmp = (a, b) => {
        for (let j = 0; j < Math.min(a.length, b.length); j++) if (a[j] !== b[j]) return rank.get(a[j]) - rank.get(b[j]);
        return a.length - b.length;
      };
      ws.sort(cmp);
      if (i % 3 === 2 && n > 2) {
        const a = r.int(0, n - 1);
        const b = r.int(0, n - 1);
        [ws[a], ws[b]] = [ws[b], ws[a]];
      }
      return `${n}\n${ws.join(" ")}\n`;
    },
  },
  {
    key: "validate-binary-search-tree",
    title: "Is It a Binary Search Tree?",
    topic: "Trees",
    tags: ["dfs", "bst"],
    statement: `A binary search tree requires, for every node, that all values in its left subtree are strictly smaller than the node's value and all values in its right subtree are strictly larger. Check whether the given tree satisfies this.

Input
One line with the tree in level order (values separated by spaces, N for a missing child).

Output
Print true or false.`,
    constraints: "1 ≤ nodes ≤ 5000\n-2^31 ≤ value < 2^31",
    examples: [
      { input: "2 1 3\n", explanation: "Valid." },
      { input: "5 1 4 N N 3 6\n", explanation: "3 is in 5's right subtree but smaller than 5." },
    ],
    solve(input) {
      const root = buildTree(words(lines(input)[0]));
      const st = [];
      let prev = -Infinity;
      let cur = root;
      while (cur || st.length) {
        while (cur) st.push(cur), (cur = cur.left);
        cur = st.pop();
        if (cur.val <= prev) return "false";
        prev = cur.val;
        cur = cur.right;
      }
      return "true";
    },
    brute(input) {
      const root = buildTree(words(lines(input)[0]));
      const ok = (n, lo, hi) => !n || (n.val > lo && n.val < hi && ok(n.left, lo, n.val) && ok(n.right, n.val, hi));
      return yesNo(ok(root, -Infinity, Infinity));
    },
    gen(r, i) {
      const n = i < 3 ? r.int(1, 5) : r.int(10, 1500);
      const t = bstFrom(r.distinct(n, -2147483648, 2147483647));
      if (i % 2) {
        // break the property somewhere
        const nodes = [];
        const walk = (x) => x && (nodes.push(x), walk(x.left), walk(x.right));
        walk(t);
        r.pick(nodes).val = r.int(-2147483648, 2147483647);
      }
      return `${treeTokens(t).join(" ")}\n`;
    },
  },
  {
    key: "evaluate-division",
    title: "Answer Division Queries From Equations",
    topic: "Graphs",
    tags: ["dfs", "union find"],
    statement: `You are given equations like "a b 2.0", meaning a / b = 2.0, where a and b are variable names. Answer queries "x y": the value of x / y implied by the equations, or -1 if it can't be determined (including when a variable never appears in any equation). The equations never contradict each other, and no variable is 0.

Input
The first line has the number of equations e. Each of the next e lines has "a b value". The next line has the number of queries q, followed by q lines "x y".

Output
For each query print the answer rounded to exactly 5 digits after the decimal point.`,
    constraints: "1 ≤ e, q ≤ 200\n0.5 ≤ value ≤ 20\nVariable names are 1 to 5 lowercase letters.",
    examples: [
      { input: "2\na b 2.0\nb c 3.0\n5\na c\nb a\na e\na a\nx x\n", explanation: "6.00000 0.50000 -1.00000 1.00000 -1.00000." },
    ],
    solve(input) {
      const ls = lines(input);
      const e = Number(ls[0]);
      const g = new Map();
      const add = (a, b, v) => {
        if (!g.has(a)) g.set(a, []);
        g.get(a).push([b, v]);
      };
      for (let i = 1; i <= e; i++) {
        const [a, b, v] = words(ls[i]);
        add(a, b, Number(v));
        add(b, a, 1 / Number(v));
      }
      const q = Number(ls[e + 1]);
      const out = [];
      for (let i = 0; i < q; i++) {
        const [x, y] = words(ls[e + 2 + i]);
        let ans = -1;
        if (g.has(x) && g.has(y)) {
          const seen = new Set([x]);
          const st = [[x, 1]];
          while (st.length) {
            const [u, acc] = st.pop();
            if (u === y) {
              ans = acc;
              break;
            }
            for (const [v, w] of g.get(u)) if (!seen.has(v)) seen.add(v), st.push([v, acc * w]);
          }
        }
        out.push(ans.toFixed(5));
      }
      return out.join("\n");
    },
    gen(r, i) {
      const vars = [...new Set(Array.from({ length: r.int(2, 12) }, () => r.str(r.int(1, 3), "abcde")))];
      // Only 2s and 5s, so every ratio is an exact short decimal and all paths agree.
      const value = new Map(vars.map((v) => [v, r.pick([1, 2, 4, 5, 8, 10, 16, 20])]));
      const eqs = [];
      for (let k = 0; k < r.int(1, vars.length + 3); k++) {
        const a = r.pick(vars);
        const b = r.pick(vars);
        const ratio = value.get(a) / value.get(b);
        if (a === b || ratio < 0.5 || ratio > 20) continue;
        eqs.push(`${a} ${b} ${String(ratio).includes(".") ? String(ratio) : `${ratio}.0`}`);
      }
      if (!eqs.length) eqs.push(`${vars[0]} ${vars[1]} ${(value.get(vars[0]) / value.get(vars[1])).toFixed(4)}`);
      const qs = Array.from({ length: r.int(1, 40) }, () => `${r.bool(0.9) ? r.pick(vars) : "zz"} ${r.pick(vars)}`);
      return `${eqs.length}\n${eqs.join("\n")}\n${qs.length}\n${qs.join("\n")}\n`;
    },
  },
  {
    key: "design-circular-queue",
    title: "Circular Queue",
    topic: "Design",
    tags: ["queue", "arrays"],
    statement: `Build a fixed-size circular queue with capacity k. Operations and what to print:
- "enqueue x": add x at the back; print true, or false if the queue is full.
- "dequeue": remove the front; print true, or false if the queue is empty.
- "front": print the front value, or -1 if empty.
- "rear": print the back value, or -1 if empty.
- "empty": print true or false.
- "full": print true or false.

Input
The first line has k and q. Each of the next q lines is one operation.

Output
Print one line per operation.`,
    constraints: "1 ≤ k ≤ 1000\n1 ≤ q ≤ 3000\n0 ≤ x ≤ 1000",
    examples: [{ input: "3 9\nenqueue 1\nenqueue 2\nenqueue 3\nenqueue 4\nrear\nfull\ndequeue\nenqueue 4\nrear\n", explanation: "The fourth enqueue fails until a dequeue frees a slot." }],
    solve(input) {
      const ls = lines(input);
      const [k, q] = nums(ls[0]);
      const buf = new Array(k);
      let head = 0;
      let size = 0;
      const out = [];
      for (let i = 1; i <= q; i++) {
        const [op, x] = words(ls[i]);
        if (op === "enqueue") {
          if (size === k) out.push("false");
          else (buf[(head + size) % k] = Number(x)), size++, out.push("true");
        } else if (op === "dequeue") {
          if (!size) out.push("false");
          else (head = (head + 1) % k), size--, out.push("true");
        } else if (op === "front") out.push(size ? buf[head] : -1);
        else if (op === "rear") out.push(size ? buf[(head + size - 1) % k] : -1);
        else if (op === "empty") out.push(yesNo(size === 0));
        else out.push(yesNo(size === k));
      }
      return out.join("\n");
    },
    brute(input) {
      const ls = lines(input);
      const [k, q] = nums(ls[0]);
      const arr = [];
      const out = [];
      for (let i = 1; i <= q; i++) {
        const [op, x] = words(ls[i]);
        if (op === "enqueue") out.push(arr.length < k ? (arr.push(Number(x)), "true") : "false");
        else if (op === "dequeue") out.push(arr.length ? (arr.shift(), "true") : "false");
        else if (op === "front") out.push(arr.length ? arr[0] : -1);
        else if (op === "rear") out.push(arr.length ? arr[arr.length - 1] : -1);
        else if (op === "empty") out.push(yesNo(!arr.length));
        else out.push(yesNo(arr.length === k));
      }
      return out.join("\n");
    },
    gen(r, i) {
      const k = i < 3 ? r.int(1, 3) : r.int(1, 30);
      const q = i < 3 ? r.int(3, 10) : r.int(50, 1500);
      const ops = Array.from({ length: q }, () => {
        const op = r.pick(["enqueue", "enqueue", "dequeue", "front", "rear", "empty", "full"]);
        return op === "enqueue" ? `enqueue ${r.int(0, 1000)}` : op;
      });
      return `${k} ${q}\n${ops.join("\n")}\n`;
    },
  },
  {
    key: "implement-trie-prefix-tree",
    title: "Prefix Tree (Trie)",
    topic: "Trie",
    tags: ["design", "strings"],
    statement: `Build a prefix tree that stores words. Operations:
- "insert w": store the word w.
- "search w": print true if w was inserted, otherwise false.
- "prefix p": print true if some inserted word starts with p, otherwise false.

Input
The first line has q. Each of the next q lines is one operation; words are lowercase.

Output
Print one line for each "search" and "prefix".`,
    constraints: "1 ≤ q ≤ 5000\n1 ≤ word length ≤ 30",
    examples: [{ input: "6\ninsert apple\nsearch apple\nsearch app\nprefix app\ninsert app\nsearch app\n", explanation: "true false true true." }],
    solve(input) {
      const ls = lines(input);
      const q = Number(ls[0]);
      const root = {};
      const walk = (w, create) => {
        let n = root;
        for (const c of w) {
          if (!n[c]) {
            if (!create) return null;
            n[c] = {};
          }
          n = n[c];
        }
        return n;
      };
      const out = [];
      for (let i = 1; i <= q; i++) {
        const [op, w] = words(ls[i]);
        if (op === "insert") walk(w, true).$ = true;
        else if (op === "search") out.push(yesNo(Boolean(walk(w, false)?.$)));
        else out.push(yesNo(Boolean(walk(w, false))));
      }
      return out.join("\n");
    },
    brute(input) {
      const ls = lines(input);
      const q = Number(ls[0]);
      const set = new Set();
      const out = [];
      for (let i = 1; i <= q; i++) {
        const [op, w] = words(ls[i]);
        if (op === "insert") set.add(w);
        else if (op === "search") out.push(yesNo(set.has(w)));
        else out.push(yesNo([...set].some((x) => x.startsWith(w))));
      }
      return out.join("\n");
    },
    gen(r, i) {
      const q = i < 3 ? r.int(2, 8) : r.int(50, 1200);
      const ops = Array.from({ length: q }, () => `${r.pick(["insert", "insert", "search", "prefix"])} ${r.str(r.int(1, 5), "abc")}`);
      if (!ops.some((o) => !o.startsWith("insert"))) ops.push("search a");
      return `${ops.length}\n${ops.join("\n")}\n`;
    },
  },
  {
    key: "4sum",
    title: "Quadruplets With a Target Sum",
    topic: "Two Pointers",
    tags: ["sorting", "arrays"],
    statement: `Find every distinct quadruplet of values a ≤ b ≤ c ≤ d taken from four different positions of the array with a + b + c + d = target.

Input
The first line has n and target. The second line has n integers.

Output
Print the number of quadruplets, then each one as "a b c d" on its own line, in dictionary order.`,
    constraints: "1 ≤ n ≤ 200\n-10^9 ≤ value, target ≤ 10^9",
    examples: [
      { input: "6 0\n1 0 -1 0 -2 2\n", explanation: "Three quadruplets." },
      { input: "5 8\n2 2 2 2 2\n", explanation: "Just 2 2 2 2." },
    ],
    solve(input) {
      const ls = lines(input);
      const [, t] = nums(ls[0]);
      const a = nums(ls[1]).sort((x, y) => x - y);
      const n = a.length;
      const out = [];
      for (let i = 0; i < n - 3; i++) {
        if (i && a[i] === a[i - 1]) continue;
        for (let j = i + 1; j < n - 2; j++) {
          if (j > i + 1 && a[j] === a[j - 1]) continue;
          let l = j + 1;
          let r = n - 1;
          while (l < r) {
            const s = a[i] + a[j] + a[l] + a[r];
            if (s < t) l++;
            else if (s > t) r--;
            else {
              out.push(`${a[i]} ${a[j]} ${a[l]} ${a[r]}`);
              while (l < r && a[l] === a[l + 1]) l++;
              l++;
              r--;
            }
          }
        }
      }
      return [out.length, ...out].join("\n");
    },
    brute(input) {
      const ls = lines(input);
      const [, t] = nums(ls[0]);
      const a = nums(ls[1]);
      if (a.length > 40) return this.solve(input);
      const set = new Set();
      for (let i = 0; i < a.length; i++)
        for (let j = i + 1; j < a.length; j++)
          for (let k = j + 1; k < a.length; k++)
            for (let l = k + 1; l < a.length; l++) if (a[i] + a[j] + a[k] + a[l] === t) set.add([a[i], a[j], a[k], a[l]].sort((x, y) => x - y).join(" "));
      const out = [...set].map((s) => s.split(" ").map(Number)).sort((x, y) => x[0] - y[0] || x[1] - y[1] || x[2] - y[2] || x[3] - y[3]);
      return [out.length, ...out.map((q) => q.join(" "))].join("\n");
    },
    gen(r, i) {
      const n = i < 6 ? r.int(1, 30) : r.int(40, 200);
      const big = i % 4 === 3;
      return `${n} ${big ? r.int(-1000000000, 1000000000) : r.int(-10, 10)}\n${r.arr(n, big ? -1000000000 : -10, big ? 1000000000 : 10).join(" ")}\n`;
    },
  },
  {
    key: "contains-duplicate",
    title: "Does the Array Have a Duplicate?",
    topic: "Hashing",
    tags: ["arrays", "sorting"],
    statement: `Decide whether any value appears at least twice in the array.

Input
The first line has n. The second line has n integers.

Output
Print true or false.`,
    constraints: "1 ≤ n ≤ 10^5\n-10^9 ≤ value ≤ 10^9",
    examples: [
      { input: "4\n1 2 3 1\n", explanation: "1 repeats." },
      { input: "4\n1 2 3 4\n", explanation: "All distinct." },
    ],
    solve: (input) => {
      const a = readArray(input);
      return yesNo(new Set(a).size !== a.length);
    },
    gen(r, i) {
      const n = i < 3 ? r.int(1, 6) : r.int(10, 1800);
      const a = r.distinct(n, -1000000000, 1000000000);
      if (i % 2 && n > 1) a[r.int(0, n - 1)] = a[r.int(0, n - 1)];
      return arrayInput(a);
    },
  },
  {
    key: "string-to-integer-atoi",
    title: "Parse an Integer Like atoi",
    topic: "Strings",
    tags: ["parsing"],
    statement: `Read an integer from the start of a line the way the C function atoi does:
1. Skip leading spaces.
2. Read an optional "+" or "-" sign.
3. Read digits until a non-digit or the end of the line. Leading zeros are fine. If no digits are read, the result is 0.
4. If the value is outside the 32-bit signed range [-2^31, 2^31 - 1], clamp it to the nearest end.

Input
One line of text. Everything after the first newline is ignored.

Output
Print the integer.`,
    constraints: "0 ≤ length ≤ 200\nThe line contains letters, digits, spaces, +, - and .",
    examples: [
      { input: "42\n", explanation: "42." },
      { input: "   -042\n", explanation: "-42." },
      { input: "1337c0d3\n", explanation: "Stops at c: 1337." },
      { input: "words and 987\n", explanation: "No digits first: 0." },
    ],
    solve(input) {
      const s = lines(input)[0];
      let i = 0;
      while (s[i] === " ") i++;
      let sign = 1;
      if (s[i] === "+" || s[i] === "-") sign = s[i++] === "-" ? -1 : 1;
      let v = 0n;
      while (i < s.length && s[i] >= "0" && s[i] <= "9") {
        v = v * 10n + BigInt(s[i++]);
        if (v > 2147483648n) break;
      }
      let n = BigInt(sign) * v;
      if (n > 2147483647n) n = 2147483647n;
      if (n < -2147483648n) n = -2147483648n;
      return String(n);
    },
    edge: ["\n", "-91283472332\n", "+-12\n", "   +0 123\n", "2147483648\n", "-2147483649\n"],
    gen(r) {
      return `${" ".repeat(r.int(0, 3))}${r.pick(["", "", "+", "-", "-"])}${"0".repeat(r.int(0, 3))}${r.str(r.int(0, 14), "0123456789")}${r.str(r.int(0, 4), "ab .-+12")}\n`;
    },
  },
  {
    key: "restore-ip-addresses",
    title: "All Valid IP Addresses From Digits",
    topic: "Backtracking",
    tags: ["strings"],
    statement: `Insert three dots into a string of digits to form a valid IPv4 address: four numbers from 0 to 255, each written without leading zeros (so "0" is fine but "01" is not). The digits must stay in order and all must be used. List every valid address.

Input
One line with the digits.

Output
Print the number of addresses, then each address on its own line in dictionary order (as strings).`,
    constraints: "1 ≤ length ≤ 20",
    examples: [
      { input: "25525511135\n", explanation: "255.255.11.135 and 255.255.111.35." },
      { input: "0000\n", explanation: "Only 0.0.0.0." },
      { input: "101023\n", explanation: "Five addresses." },
    ],
    solve(input) {
      const s = lines(input)[0].trim();
      const out = [];
      const ok = (p) => p.length > 0 && p.length <= 3 && (p === "0" || p[0] !== "0") && Number(p) <= 255;
      for (let a = 1; a <= 3; a++)
        for (let b = 1; b <= 3; b++)
          for (let c = 1; c <= 3; c++) {
            const d = s.length - a - b - c;
            if (d < 1 || d > 3) continue;
            const parts = [s.slice(0, a), s.slice(a, a + b), s.slice(a + b, a + b + c), s.slice(a + b + c)];
            if (parts.every(ok)) out.push(parts.join("."));
          }
      out.sort();
      return [out.length, ...out].join("\n");
    },
    gen: (r, i) => `${r.str(i < 3 ? r.int(1, 5) : r.int(4, 12), i % 2 ? "0125" : "0123456789")}\n`,
  },
  {
    key: "longest-increasing-path-in-a-matrix",
    title: "Longest Increasing Path in a Grid",
    topic: "Dynamic Programming",
    tags: ["dfs", "memoization", "matrix"],
    statement: `Moving only up, down, left or right, find the length (in cells) of the longest path through the grid along which values strictly increase.

Input
The first line has r and c. Each of the next r lines has c integers.

Output
Print the length.`,
    constraints: "1 ≤ r, c ≤ 100\n0 ≤ value ≤ 2^31 - 1",
    examples: [
      { input: "3 3\n9 9 4\n6 6 8\n2 1 1\n", explanation: "1 → 2 → 6 → 9: 4." },
      { input: "3 3\n3 4 5\n3 2 6\n2 2 1\n", explanation: "3 → 4 → 5 → 6: 4." },
    ],
    solve(input) {
      const g = numGrid(input);
      const R = g.length;
      const C = g[0].length;
      // process cells from highest value to lowest so neighbours are ready
      const cells = [];
      for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) cells.push([g[i][j], i, j]);
      cells.sort((a, b) => b[0] - a[0]);
      const best = Array.from({ length: R }, () => new Array(C).fill(1));
      let ans = 1;
      for (const [v, i, j] of cells) {
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const a = i + di;
          const b = j + dj;
          if (a >= 0 && b >= 0 && a < R && b < C && g[a][b] > v) best[i][j] = Math.max(best[i][j], best[a][b] + 1);
        }
        ans = Math.max(ans, best[i][j]);
      }
      return String(ans);
    },
    brute(input) {
      const g = numGrid(input);
      const R = g.length;
      const C = g[0].length;
      const memo = new Map();
      const go = (i, j) => {
        const k = i * C + j;
        if (memo.has(k)) return memo.get(k);
        let b = 1;
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const a = i + di;
          const c = j + dj;
          if (a >= 0 && c >= 0 && a < R && c < C && g[a][c] > g[i][j]) b = Math.max(b, 1 + go(a, c));
        }
        memo.set(k, b);
        return b;
      };
      let ans = 0;
      for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) ans = Math.max(ans, go(i, j));
      return String(ans);
    },
    gen(r, i) {
      const R = i < 3 ? r.int(1, 3) : r.int(3, 60);
      const C = i < 3 ? r.int(1, 3) : r.int(3, 60);
      return gridInput(Array.from({ length: R }, () => r.arr(C, 0, i % 2 ? 9 : 2147483647)));
    },
  },
  {
    key: "subsets",
    title: "All Subsets",
    topic: "Backtracking",
    tags: ["bit manipulation", "recursion"],
    statement: `List every subset of the given distinct integers, including the empty set.

Input
The first line has n. The second line has n distinct integers.

Output
Print the number of subsets. Then print each subset on its own line with its numbers in increasing order, and the empty subset as "empty". Order the subsets in dictionary order of these number lists, with the empty subset first (for example: empty, 1, 1 2, 1 2 3, 1 3, 2, 2 3, 3).`,
    constraints: "1 ≤ n ≤ 10\n-10 ≤ value ≤ 10",
    examples: [
      { input: "3\n1 2 3\n", explanation: "8 subsets." },
      { input: "1\n0\n", explanation: "empty and 0." },
    ],
    solve(input) {
      const a = readArray(input).sort((x, y) => x - y);
      const out = ["empty"];
      const go = (start, path) => {
        for (let i = start; i < a.length; i++) {
          const p = [...path, a[i]];
          out.push(p.join(" "));
          go(i + 1, p);
        }
      };
      go(0, []);
      return [out.length, ...out].join("\n");
    },
    gen: (r) => arrayInput(r.distinct(r.int(1, 10), -10, 10)),
  },
  {
    key: "word-search-ii",
    title: "Find Many Words in a Letter Grid",
    topic: "Trie",
    tags: ["backtracking", "dfs"],
    statement: `For a grid of letters and a list of words, find every word that can be spelled by moving between neighbouring cells (up, down, left or right) without reusing a cell within the same word.

Input
The first line has r and c. The next r lines each hold a string of c lowercase letters. The next line has n, and the last line has the n distinct words.

Output
Print the words that can be found, in alphabetical order on one line, or "none" if no word can be found.`,
    constraints: "1 ≤ r, c ≤ 12\n1 ≤ n ≤ 500\n1 ≤ word length ≤ 10",
    examples: [
      { input: "4 4\noaan\netae\nihkr\niflv\n4\noath pea eat rain\n", explanation: "eat and oath." },
      { input: "2 2\nab\ncd\n1\nabcb\n", explanation: "Nothing found." },
    ],
    solve(input) {
      const ls = lines(input);
      const [R, C] = nums(ls[0]);
      const g = ls.slice(1, 1 + R).map((l) => l.trim().split(""));
      const ws = words(ls[2 + R]);
      const root = {};
      for (const w of ws) {
        let n = root;
        for (const ch of w) n = n[ch] ||= {};
        n.$ = w;
      }
      const found = new Set();
      const dfs = (i, j, node) => {
        const ch = g[i][j];
        const nx = node[ch];
        if (!nx) return;
        if (nx.$) found.add(nx.$);
        g[i][j] = "#";
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const a = i + di;
          const b = j + dj;
          if (a >= 0 && b >= 0 && a < R && b < C && g[a][b] !== "#") dfs(a, b, nx);
        }
        g[i][j] = ch;
      };
      for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) dfs(i, j, root);
      return found.size ? [...found].sort().join(" ") : "none";
    },
    gen(r, i) {
      const R = r.int(1, 12);
      const C = r.int(1, 12);
      const alpha = i % 2 ? "abc" : "abcdefgh";
      const rows = Array.from({ length: R }, () => r.str(C, alpha));
      const n = r.int(1, i < 3 ? 5 : 200);
      const ws = [...new Set(Array.from({ length: n }, () => r.str(r.int(1, 6), alpha)))];
      return `${R} ${C}\n${rows.join("\n")}\n${ws.length}\n${ws.join(" ")}\n`;
    },
  },
  {
    key: "unique-paths",
    title: "Grid Paths Moving Right and Down",
    topic: "Dynamic Programming",
    tags: ["combinatorics", "math"],
    statement: `A robot starts at the top-left cell of an r × c grid and can only move right or down. Count the different paths to the bottom-right cell.

Input
One line with r and c.

Output
Print the number of paths. It is at most 2 × 10^9.`,
    constraints: "1 ≤ r, c ≤ 100",
    examples: [
      { input: "3 7\n", explanation: "28 paths." },
      { input: "3 2\n", explanation: "3 paths." },
    ],
    solve(input) {
      const [R, C] = nums(lines(input)[0]);
      const row = new Array(C).fill(1);
      for (let i = 1; i < R; i++) for (let j = 1; j < C; j++) row[j] += row[j - 1];
      return String(row[C - 1]);
    },
    brute(input) {
      const [R, C] = nums(lines(input)[0]);
      let res = 1n;
      for (let k = 1n; k <= BigInt(Math.min(R, C) - 1); k++) res = (res * BigInt(R + C - 2 - Number(k) + 1)) / k;
      return String(res);
    },
    edge: ["1 1\n", "1 100\n", "100 1\n", "17 18\n"],
    gen(r) {
      for (;;) {
        const R = r.int(1, 100);
        const C = r.int(1, 100);
        if (Number(this.solve(`${R} ${C}\n`)) <= 2e9) return `${R} ${C}\n`;
      }
    },
  },
  {
    key: "set-matrix-zeroes",
    title: "Zero Out Rows and Columns",
    topic: "Matrix",
    tags: ["in-place"],
    statement: `Wherever the matrix has a 0, set that cell's entire row and entire column to 0. Use only O(1) extra space if you can.

Input
The first line has r and c. Each of the next r lines has c integers.

Output
Print the resulting matrix, one row per line.`,
    constraints: "1 ≤ r, c ≤ 200\n-2^31 ≤ value < 2^31",
    examples: [
      { input: "3 3\n1 1 1\n1 0 1\n1 1 1\n", explanation: "The middle row and column become 0." },
      { input: "3 4\n0 1 2 0\n3 4 5 2\n1 3 1 5\n", explanation: "Columns 0 and 3 and row 0 become 0." },
    ],
    solve(input) {
      const g = numGrid(input);
      const rows = new Set();
      const cols = new Set();
      g.forEach((row, i) => row.forEach((v, j) => v === 0 && (rows.add(i), cols.add(j))));
      return g.map((row, i) => row.map((v, j) => (rows.has(i) || cols.has(j) ? 0 : v)).join(" ")).join("\n");
    },
    gen(r, i) {
      const R = i < 3 ? r.int(1, 3) : r.int(3, 40);
      const C = i < 3 ? r.int(1, 3) : r.int(3, 40);
      return gridInput(Array.from({ length: R }, () => Array.from({ length: C }, () => (r.bool(0.05) ? 0 : r.int(-2147483648, 2147483647)))));
    },
  },
  {
    key: "diameter-of-binary-tree",
    title: "Diameter of a Binary Tree",
    topic: "Trees",
    tags: ["dfs"],
    statement: `The diameter of a binary tree is the number of edges on the longest path between any two nodes. The path doesn't have to pass through the root. Find it.

Input
One line with the tree in level order (values separated by spaces, N for a missing child).

Output
Print the diameter.`,
    constraints: "1 ≤ nodes ≤ 10^4\n-100 ≤ value ≤ 100",
    examples: [
      { input: "1 2 3 4 5\n", explanation: "4 → 2 → 1 → 3 has 3 edges." },
      { input: "1 2\n", explanation: "1 edge." },
    ],
    solve(input) {
      let best = 0;
      const depth = (n) => {
        if (!n) return 0;
        const l = depth(n.left);
        const r = depth(n.right);
        best = Math.max(best, l + r);
        return 1 + Math.max(l, r);
      };
      depth(buildTree(words(lines(input)[0])));
      return String(best);
    },
    gen: (r, i) => `${treeTokens(randomTree(r, i < 3 ? r.int(1, 5) : r.int(10, 1500), -100, 100)).join(" ")}\n`,
  },
  {
    key: "integer-to-english-words",
    title: "Number in English Words",
    topic: "Strings",
    tags: ["math", "recursion"],
    statement: `Write a non-negative integer in English words, using the short scale (Thousand, Million, Billion), with each word capitalised and no "and" or hyphens. For example 1234567 is "One Million Two Hundred Thirty Four Thousand Five Hundred Sixty Seven", and 0 is "Zero".

Input
One line with the number.

Output
Print the words separated by single spaces.`,
    constraints: "0 ≤ number ≤ 2^31 - 1",
    examples: [
      { input: "123\n", explanation: "One Hundred Twenty Three." },
      { input: "12345\n", explanation: "Twelve Thousand Three Hundred Forty Five." },
    ],
    solve(input) {
      let n = Number(lines(input)[0]);
      if (n === 0) return "Zero";
      const chunk = (x) => {
        const out = [];
        if (x >= 100) out.push(ONES[Math.floor(x / 100)], "Hundred"), (x %= 100);
        if (x >= 20) out.push(TENS[Math.floor(x / 10)]), (x %= 10);
        if (x) out.push(ONES[x]);
        return out;
      };
      const out = [];
      for (const [v, name] of [[1e9, "Billion"], [1e6, "Million"], [1e3, "Thousand"], [1, ""]]) {
        if (n >= v) {
          out.push(...chunk(Math.floor(n / v)));
          if (name) out.push(name);
          n %= v;
        }
      }
      return out.join(" ");
    },
    edge: ["0\n", "1000000\n", "2147483647\n", "1000010\n", "100\n", "19\n"],
    gen: (r, i) => `${r.int(0, [999, 999999, 2147483647][i % 3])}\n`,
  },
  {
    key: "evaluate-reverse-polish-notation",
    title: "Evaluate Reverse Polish Notation",
    topic: "Stack",
    tags: ["math"],
    statement: `Evaluate an expression written in reverse Polish (postfix) notation, where each operator follows its two operands. Operators are + - * /, and division keeps only the integer part (rounding toward zero). The expression is valid, there is no division by zero, and every intermediate value fits in a 32-bit signed integer.

Input
The first line has n, the number of tokens. The second line has the n tokens.

Output
Print the value.`,
    constraints: "1 ≤ n ≤ 10^4\nNumbers are between -200 and 200.",
    examples: [
      { input: "5\n2 1 + 3 *\n", explanation: "(2 + 1) × 3 = 9." },
      { input: "5\n4 13 5 / +\n", explanation: "4 + 13 / 5 = 6." },
    ],
    solve(input) {
      const st = [];
      for (const t of words(lines(input)[1])) {
        if ("+-*/".includes(t) && t.length === 1) {
          const b = st.pop();
          const a = st.pop();
          st.push(t === "+" ? a + b : t === "-" ? a - b : t === "*" ? a * b : Math.trunc(a / b));
        } else st.push(Number(t));
      }
      return String(st[0]);
    },
    gen(r) {
      for (;;) {
        const tokens = [];
        let depth = 0;
        let vals = [];
        const target = r.int(1, 300);
        while (tokens.length < target || depth !== 1) {
          if (depth >= 2 && (tokens.length >= target || r.bool(0.45))) {
            const b = vals.pop();
            const a = vals.pop();
            let op = r.pick(["+", "-", "*", "/"]);
            if (op === "/" && b === 0) op = "+";
            if (op === "*" && Math.abs(a * b) > 1e6) op = "-";
            tokens.push(op);
            vals.push(op === "+" ? a + b : op === "-" ? a - b : op === "*" ? a * b : Math.trunc(a / b));
            depth--;
          } else {
            const v = r.int(-200, 200);
            tokens.push(String(v));
            vals.push(v);
            depth++;
          }
        }
        if (vals.every((v) => Math.abs(v) < 2 ** 31)) return `${tokens.length}\n${tokens.join(" ")}\n`;
        vals = [];
      }
    },
  },
  {
    key: "multiply-strings",
    title: "Multiply Big Numbers Given as Strings",
    topic: "Math",
    tags: ["strings", "simulation"],
    statement: `Multiply two non-negative integers given as strings, without converting them to built-in big-number types. Print the product as a string.

Input
Two lines, each with one number. Neither has leading zeros except the number 0 itself.

Output
Print the product.`,
    constraints: "1 ≤ length ≤ 200",
    examples: [
      { input: "2\n3\n", explanation: "6." },
      { input: "123\n456\n", explanation: "56088." },
    ],
    solve(input) {
      const [a, b] = lines(input).map((x) => x.trim());
      const res = new Array(a.length + b.length).fill(0);
      for (let i = a.length - 1; i >= 0; i--)
        for (let j = b.length - 1; j >= 0; j--) {
          const p = (a.charCodeAt(i) - 48) * (b.charCodeAt(j) - 48) + res[i + j + 1];
          res[i + j + 1] = p % 10;
          res[i + j] += Math.floor(p / 10);
        }
      return res.join("").replace(/^0+(?=\d)/, "");
    },
    brute(input) {
      const [a, b] = lines(input).map((x) => x.trim());
      return String(BigInt(a) * BigInt(b));
    },
    edge: ["0\n12345\n", "9\n9\n"],
    gen(r, i) {
      const num = () => {
        const s = r.str(r.int(1, i < 3 ? 3 : 200), "0123456789").replace(/^0+/, "");
        return s || "0";
      };
      return `${num()}\n${num()}\n`;
    },
  },
  {
    key: "longest-common-subsequence",
    title: "Longest Common Subsequence",
    topic: "Dynamic Programming",
    tags: ["strings"],
    statement: `A subsequence keeps some characters of a string in their original order. Find the length of the longest subsequence that two strings share.

Input
Two lines: text1, then text2.

Output
Print the length.`,
    constraints: "1 ≤ length ≤ 1000\nLowercase letters.",
    examples: [
      { input: "abcde\nace\n", explanation: '"ace" has length 3.' },
      { input: "abc\ndef\n", explanation: "Nothing in common." },
    ],
    solve(input) {
      const [a, b] = lines(input).map((x) => x.trim());
      let prev = new Array(b.length + 1).fill(0);
      for (let i = 1; i <= a.length; i++) {
        const cur = [0];
        for (let j = 1; j <= b.length; j++) cur[j] = a[i - 1] === b[j - 1] ? prev[j - 1] + 1 : Math.max(prev[j], cur[j - 1]);
        prev = cur;
      }
      return String(prev[b.length]);
    },
    gen: (r, i) => `${r.str(i < 3 ? r.int(1, 6) : r.int(10, 1000), "abcd")}\n${r.str(i < 3 ? r.int(1, 6) : r.int(10, 1000), "abcd")}\n`,
  },
  {
    key: "maximum-depth-of-binary-tree",
    title: "Depth of a Binary Tree",
    topic: "Trees",
    tags: ["dfs", "bfs"],
    statement: `The depth of a binary tree is the number of nodes on the longest path from the root down to a leaf. Find it. An empty tree has depth 0.

Input
One line with the tree in level order (values separated by spaces, N for a missing child). A single N means an empty tree.

Output
Print the depth.`,
    constraints: "0 ≤ nodes ≤ 10^4\n-100 ≤ value ≤ 100",
    examples: [
      { input: "3 9 20 N N 15 7\n", explanation: "3 → 20 → 15: depth 3." },
      { input: "1 N 2\n", explanation: "Depth 2." },
    ],
    solve(input) {
      const d = (n) => (n ? 1 + Math.max(d(n.left), d(n.right)) : 0);
      return String(d(buildTree(words(lines(input)[0]))));
    },
    edge: ["N\n"],
    gen: (r, i) => `${treeTokens(randomTree(r, i < 3 ? r.int(1, 5) : r.int(10, 1500), -100, 100)).join(" ")}\n`,
  },
  {
    key: "binary-tree-zigzag-level-order-traversal",
    title: "Zigzag Level Order of a Binary Tree",
    topic: "Trees",
    tags: ["bfs"],
    statement: `Print the values of a binary tree level by level, alternating direction: the first level left to right, the second right to left, the third left to right, and so on.

Input
One line with the tree in level order (values separated by spaces, N for a missing child). A single N means an empty tree.

Output
Print each level on its own line, or "empty" for an empty tree.`,
    constraints: "0 ≤ nodes ≤ 2000\n-100 ≤ value ≤ 100",
    examples: [
      { input: "3 9 20 N N 15 7\n", explanation: "3 / 20 9 / 15 7." },
      { input: "1\n", explanation: "Just 1." },
    ],
    solve(input) {
      const root = buildTree(words(lines(input)[0]));
      if (!root) return "empty";
      const out = [];
      let level = [root];
      for (let d = 0; level.length; d++) {
        const vals = level.map((n) => n.val);
        out.push((d % 2 ? vals.reverse() : vals).join(" "));
        level = level.flatMap((n) => [n.left, n.right].filter(Boolean));
      }
      return out.join("\n");
    },
    edge: ["N\n"],
    gen: (r, i) => `${treeTokens(randomTree(r, i < 3 ? r.int(1, 5) : r.int(10, 1500), -100, 100)).join(" ")}\n`,
  },
];
