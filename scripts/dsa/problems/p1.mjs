import { lines, nums, words, readArray, arrayInput, grid, numGrid, gridInput, yesNo } from "../lib.mjs";

const fmt1 = (x) => (Math.round(x * 10) / 10).toFixed(1);

export default [
  {
    key: "two-sum",
    title: "Two Sum",
    topic: "Hashing",
    tags: ["arrays", "hash map"],
    statement: `You are given a list of integers and a target value. Exactly one pair of different positions holds two numbers that add up to the target. Find that pair.

Input
The first line has n and target. The second line has n integers.

Output
Print the two 0-based positions i and j (i < j) separated by a space.`,
    constraints: "2 ≤ n ≤ 2000\n-10^9 ≤ values, target ≤ 10^9\nExactly one valid pair exists.",
    examples: [
      { input: "4 9\n2 7 11 15\n", explanation: "2 + 7 = 9, at positions 0 and 1." },
      { input: "3 6\n3 2 4\n", explanation: "2 + 4 = 6." },
    ],
    solve(input) {
      const ls = lines(input);
      const [, t] = nums(ls[0]);
      const a = nums(ls[1]);
      const seen = new Map();
      for (let i = 0; i < a.length; i++) {
        if (seen.has(t - a[i])) return `${seen.get(t - a[i])} ${i}`;
        if (!seen.has(a[i])) seen.set(a[i], i);
      }
      return "";
    },
    brute(input) {
      const ls = lines(input);
      const [, t] = nums(ls[0]);
      const a = nums(ls[1]);
      for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) if (a[i] + a[j] === t) return `${i} ${j}`;
      return "";
    },
    gen(r, i) {
      for (;;) {
        const n = i < 3 ? r.int(2, 6) : r.int(10, 1500);
        const a = r.distinct(n, -100000, 100000);
        const x = r.int(0, n - 1);
        let y = r.int(0, n - 1);
        if (x === y) continue;
        const t = a[x] + a[y];
        let pairs = 0;
        const s = new Set(a);
        for (const v of a) if (v !== t - v && s.has(t - v)) pairs++;
        if (pairs === 2) return `${n} ${t}\n${a.join(" ")}\n`;
      }
    },
  },
  {
    key: "lru-cache",
    title: "LRU Cache",
    topic: "Design",
    tags: ["hash map", "linked list"],
    statement: `Build a key-value cache with a fixed capacity. When the cache is full and a new key is added, the key that was used least recently is removed first. Both reading a key and writing a key count as using it.

Operations:
- "put k v": store value v under key k (replacing any old value).
- "get k": print the value stored under k, or -1 if k is not in the cache.

Input
The first line has the capacity and q. Each of the next q lines is one operation.

Output
Print one line for each "get".`,
    constraints: "1 ≤ capacity ≤ 1000\n1 ≤ q ≤ 2000\n0 ≤ k, v ≤ 10^5",
    examples: [
      { input: "2 9\nput 1 1\nput 2 2\nget 1\nput 3 3\nget 2\nput 4 4\nget 1\nget 3\nget 4\n", explanation: "Adding 3 removes key 2 (least recently used); adding 4 removes key 1." },
    ],
    solve(input) {
      const ls = lines(input);
      const [cap, q] = nums(ls[0]);
      const m = new Map();
      const out = [];
      for (let i = 1; i <= q; i++) {
        const [op, a, b] = words(ls[i]);
        const k = Number(a);
        if (op === "get") {
          if (!m.has(k)) out.push(-1);
          else {
            const v = m.get(k);
            m.delete(k);
            m.set(k, v);
            out.push(v);
          }
        } else {
          if (m.has(k)) m.delete(k);
          m.set(k, Number(b));
          if (m.size > cap) m.delete(m.keys().next().value);
        }
      }
      return out.join("\n");
    },
    gen(r, i) {
      const cap = i < 2 ? 1 : r.int(1, 50);
      const q = i < 2 ? 10 : r.int(50, 1500);
      const keys = r.int(cap, cap * 3);
      const ops = [];
      for (let j = 0; j < q; j++) ops.push(r.bool(0.5) ? `get ${r.int(0, keys)}` : `put ${r.int(0, keys)} ${r.int(0, 100000)}`);
      if (!ops.some((o) => o.startsWith("get"))) ops.push("get 0");
      return `${cap} ${ops.length}\n${ops.join("\n")}\n`;
    },
  },
  {
    key: "merge-intervals",
    title: "Merge Overlapping Intervals",
    topic: "Intervals",
    tags: ["sorting", "arrays"],
    statement: `You are given closed intervals [start, end]. Merge every group of intervals that overlap or touch (sharing an endpoint counts) into one interval.

Input
The first line has n. Each of the next n lines has start and end.

Output
Print the number of merged intervals, then each merged interval on its own line as "start end", sorted by start.`,
    constraints: "1 ≤ n ≤ 2000\n0 ≤ start ≤ end ≤ 10^6",
    examples: [
      { input: "4\n1 3\n2 6\n8 10\n15 18\n", explanation: "[1,3] and [2,6] overlap and become [1,6]." },
      { input: "2\n1 4\n4 5\n", explanation: "Touching intervals merge into [1,5]." },
    ],
    solve(input) {
      const ls = lines(input);
      const n = Number(ls[0]);
      const iv = [];
      for (let i = 1; i <= n; i++) iv.push(nums(ls[i]));
      iv.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      const out = [];
      for (const [s, e] of iv) {
        if (out.length && s <= out[out.length - 1][1]) out[out.length - 1][1] = Math.max(out[out.length - 1][1], e);
        else out.push([s, e]);
      }
      return [out.length, ...out.map((x) => x.join(" "))].join("\n");
    },
    gen(r, i) {
      const n = i < 2 ? r.int(1, 4) : r.int(5, 1500);
      const span = i % 3 === 0 ? 100 : 1000000;
      const iv = Array.from({ length: n }, () => {
        const s = r.int(0, span);
        return `${s} ${Math.min(span, s + r.int(0, Math.max(1, Math.floor(span / 20))))}`;
      });
      return `${n}\n${iv.join("\n")}\n`;
    },
  },
  {
    key: "longest-substring-without-repeating-characters",
    title: "Longest Substring Without Repeating Characters",
    topic: "Sliding Window",
    tags: ["strings", "hash map"],
    statement: `Find the length of the longest contiguous part of a string in which no character appears twice.

Input
One line with the string s (it may be empty).

Output
Print the length.`,
    constraints: "0 ≤ |s| ≤ 10^4\ns contains lowercase letters and digits.",
    examples: [
      { input: "abcabcbb\n", explanation: '"abc" has length 3.' },
      { input: "bbbbb\n", explanation: '"b" has length 1.' },
      { input: "pwwkew\n", explanation: '"wke" has length 3.' },
    ],
    solve(input) {
      const s = lines(input)[0].trim();
      const last = new Map();
      let best = 0;
      let left = 0;
      for (let i = 0; i < s.length; i++) {
        if (last.has(s[i]) && last.get(s[i]) >= left) left = last.get(s[i]) + 1;
        last.set(s[i], i);
        best = Math.max(best, i - left + 1);
      }
      return String(best);
    },
    brute(input) {
      const s = lines(input)[0].trim();
      let best = 0;
      for (let i = 0; i < s.length; i++) {
        const seen = new Set();
        for (let j = i; j < s.length && !seen.has(s[j]); j++) seen.add(s[j]), (best = Math.max(best, j - i + 1));
      }
      return String(best);
    },
    edge: ["\n", "a\n"],
    gen(r, i) {
      const alpha = i % 2 ? "abc" : "abcdefghijklmnopqrstuvwxyz0123456789";
      return `${r.str(i < 4 ? r.int(1, 12) : r.int(100, 8000), alpha)}\n`;
    },
  },
  {
    key: "valid-parentheses",
    title: "Balanced Brackets",
    topic: "Stack",
    tags: ["strings"],
    statement: `A string of brackets is balanced when every opening bracket is closed by the same type of bracket, in the right order. Check whether the given string is balanced.

Input
One line with the string s made of the characters ()[]{}.

Output
Print true if it is balanced, otherwise false.`,
    constraints: "1 ≤ |s| ≤ 10^4",
    examples: [
      { input: "()[]{}\n", explanation: "Each pair closes in order." },
      { input: "(]\n", explanation: "( is closed by ]." },
      { input: "([{}])\n", explanation: "Nested pairs close in order." },
    ],
    solve(input) {
      const s = lines(input)[0].trim();
      const st = [];
      const match = { ")": "(", "]": "[", "}": "{" };
      for (const c of s) {
        if ("([{".includes(c)) st.push(c);
        else if (st.pop() !== match[c]) return "false";
      }
      return yesNo(st.length === 0);
    },
    gen(r, i) {
      if (i % 2) {
        // build a balanced string, sometimes corrupt it
        const st = [];
        let s = "";
        const n = r.int(1, 3000);
        for (let k = 0; k < n; k++) {
          if (st.length && r.bool()) s += { "(": ")", "[": "]", "{": "}" }[st.pop()];
          else {
            const c = r.pick(["(", "[", "{"]);
            st.push(c);
            s += c;
          }
        }
        while (st.length) s += { "(": ")", "[": "]", "{": "}" }[st.pop()];
        if (i % 4 === 3) {
          const p = r.int(0, s.length - 1);
          s = s.slice(0, p) + r.pick(["(", ")", "]", "}"]) + s.slice(p + 1);
        }
        return `${s}\n`;
      }
      return `${r.str(r.int(1, 40), "()[]{}")}\n`;
    },
  },
  {
    key: "best-time-to-buy-and-sell-stock",
    title: "Best Day to Buy and Sell",
    topic: "Arrays",
    tags: ["greedy"],
    statement: `You know a share's price for each of n days. You may buy once and sell once, on a later day. Find the largest profit you can make, or 0 if no trade makes money.

Input
The first line has n. The second line has the n prices.

Output
Print the largest profit.`,
    constraints: "1 ≤ n ≤ 10^4\n0 ≤ price ≤ 10^4",
    examples: [
      { input: "6\n7 1 5 3 6 4\n", explanation: "Buy at 1, sell at 6." },
      { input: "5\n7 6 4 3 1\n", explanation: "Prices only fall, so do nothing." },
    ],
    solve(input) {
      const a = readArray(input);
      let lo = Infinity;
      let best = 0;
      for (const p of a) (lo = Math.min(lo, p)), (best = Math.max(best, p - lo));
      return String(best);
    },
    brute(input) {
      const a = readArray(input);
      let best = 0;
      for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) best = Math.max(best, a[j] - a[i]);
      return String(best);
    },
    gen: (r, i) => arrayInput(r.arr(i < 3 ? r.int(1, 5) : r.int(10, 3000), 0, 10000)),
  },
  {
    key: "number-of-islands",
    title: "Count the Islands",
    topic: "Graphs",
    tags: ["bfs", "dfs", "matrix"],
    statement: `A map is a grid of land (1) and water (0). An island is a group of land cells connected up, down, left or right. Count the islands.

Input
The first line has r and c. Each of the next r lines is a string of c characters, each 0 or 1.

Output
Print the number of islands.`,
    constraints: "1 ≤ r, c ≤ 100",
    examples: [
      { input: "4 5\n11110\n11010\n11000\n00000\n", explanation: "All the land is connected." },
      { input: "4 5\n11000\n11000\n00100\n00011\n", explanation: "Three separate groups." },
    ],
    solve(input) {
      const g = grid(input).map((row) => row.split(""));
      const R = g.length;
      const C = g[0].length;
      let count = 0;
      for (let i = 0; i < R; i++)
        for (let j = 0; j < C; j++) {
          if (g[i][j] !== "1") continue;
          count++;
          const st = [[i, j]];
          g[i][j] = "0";
          while (st.length) {
            const [x, y] = st.pop();
            for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
              const a = x + dx;
              const b = y + dy;
              if (a >= 0 && b >= 0 && a < R && b < C && g[a][b] === "1") (g[a][b] = "0"), st.push([a, b]);
            }
          }
        }
      return String(count);
    },
    gen(r, i) {
      const R = i < 2 ? r.int(1, 3) : r.int(5, 100);
      const C = i < 2 ? r.int(1, 3) : r.int(5, 100);
      const p = [0.3, 0.5, 0.7][i % 3];
      return gridInput(Array.from({ length: R }, () => Array.from({ length: C }, () => (r.bool(p) ? "1" : "0")).join("")));
    },
  },
  {
    key: "group-anagrams",
    title: "Group the Anagrams",
    topic: "Hashing",
    tags: ["strings", "sorting"],
    statement: `Two words are anagrams if one can be rearranged into the other. Put the given words into groups of anagrams.

Input
The first line has n. The second line has n lowercase words.

Output
Print the number of groups. Then print each group on its own line: its words in alphabetical order (repeats kept), separated by spaces. Order the groups by their first word.`,
    constraints: "1 ≤ n ≤ 2000\n1 ≤ word length ≤ 8",
    examples: [{ input: "6\neat tea tan ate nat bat\n", explanation: "eat/tea/ate, tan/nat and bat." }],
    solve(input) {
      const ls = lines(input);
      const ws = words(ls[1]);
      const m = new Map();
      for (const w of ws) {
        const k = [...w].sort().join("");
        if (!m.has(k)) m.set(k, []);
        m.get(k).push(w);
      }
      const groups = [...m.values()].map((g) => g.sort()).sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
      return [groups.length, ...groups.map((g) => g.join(" "))].join("\n");
    },
    gen(r, i) {
      const bases = Array.from({ length: r.int(1, 40) }, () => r.str(r.int(1, 6), "abcdefg"));
      const n = i < 2 ? r.int(1, 5) : r.int(20, 1500);
      const ws = Array.from({ length: n }, () => r.shuffle([...r.pick(bases)]).join(""));
      return `${n}\n${ws.join(" ")}\n`;
    },
  },
  {
    key: "trapping-rain-water",
    title: "Trapped Rainwater",
    topic: "Two Pointers",
    tags: ["arrays", "stack"],
    statement: `Bars of width 1 stand side by side with the given heights. After heavy rain, water collects in the dips between bars. Find how many units of water are held.

Input
The first line has n. The second line has the n heights.

Output
Print the total units of water.`,
    constraints: "1 ≤ n ≤ 2 × 10^4\n0 ≤ height ≤ 10^5",
    examples: [
      { input: "12\n0 1 0 2 1 0 1 3 2 1 2 1\n", explanation: "6 units are held." },
      { input: "6\n4 2 0 3 2 5\n", explanation: "9 units are held." },
    ],
    solve(input) {
      const h = readArray(input);
      let l = 0;
      let r = h.length - 1;
      let lm = 0;
      let rm = 0;
      let w = 0;
      while (l < r) {
        if (h[l] < h[r]) (lm = Math.max(lm, h[l])), (w += lm - h[l]), l++;
        else (rm = Math.max(rm, h[r])), (w += rm - h[r]), r--;
      }
      return String(w);
    },
    brute(input) {
      const h = readArray(input);
      let w = 0;
      for (let i = 0; i < h.length; i++) w += Math.max(0, Math.min(Math.max(...h.slice(0, i + 1)), Math.max(...h.slice(i))) - h[i]);
      return String(w);
    },
    gen: (r, i) => arrayInput(r.arr(i < 3 ? r.int(1, 6) : r.int(10, 3000), 0, i % 2 ? 10 : 100000)),
  },
  {
    key: "longest-palindromic-substring",
    title: "Longest Palindromic Substring",
    topic: "Strings",
    tags: ["dynamic programming", "two pointers"],
    statement: `Find the longest contiguous part of a string that reads the same forwards and backwards. If several have the same greatest length, print the one that starts first.

Input
One line with the string s.

Output
Print that substring.`,
    constraints: "1 ≤ |s| ≤ 2000\ns contains lowercase letters.",
    examples: [
      { input: "babad\n", explanation: '"bab" and "aba" both have length 3; "bab" starts first.' },
      { input: "cbbd\n", explanation: '"bb".' },
    ],
    solve(input) {
      const s = lines(input)[0].trim();
      let bs = 0;
      let bl = 1;
      for (let c = 0; c < s.length; c++)
        for (const [l0, r0] of [[c, c], [c, c + 1]]) {
          let l = l0;
          let r = r0;
          while (l >= 0 && r < s.length && s[l] === s[r]) l--, r++;
          const len = r - l - 1;
          if (len > bl || (len === bl && l + 1 < bs)) (bl = len), (bs = l + 1);
        }
      return s.slice(bs, bs + bl);
    },
    brute(input) {
      const s = lines(input)[0].trim();
      let best = s[0];
      for (let i = 0; i < s.length; i++)
        for (let j = i + 1; j <= s.length; j++) {
          const t = s.slice(i, j);
          if (t.length > best.length && t === [...t].reverse().join("")) best = t;
        }
      return best;
    },
    gen: (r, i) => `${r.str(i < 4 ? r.int(1, 10) : r.int(50, 2000), i % 2 ? "ab" : "abcde")}\n`,
  },
  {
    key: "maximum-subarray",
    title: "Maximum Subarray Sum",
    topic: "Dynamic Programming",
    tags: ["arrays", "kadane"],
    statement: `Find the largest sum of a non-empty contiguous block of the array.

Input
The first line has n. The second line has n integers.

Output
Print the largest sum.`,
    constraints: "1 ≤ n ≤ 10^4\n-10^4 ≤ value ≤ 10^4",
    examples: [
      { input: "9\n-2 1 -3 4 -1 2 1 -5 4\n", explanation: "4 -1 2 1 sums to 6." },
      { input: "1\n-7\n", explanation: "The only block is [-7]." },
    ],
    solve(input) {
      const a = readArray(input);
      let best = -Infinity;
      let cur = 0;
      for (const x of a) (cur = Math.max(x, cur + x)), (best = Math.max(best, cur));
      return String(best);
    },
    brute(input) {
      const a = readArray(input);
      let best = -Infinity;
      for (let i = 0; i < a.length; i++) {
        let s = 0;
        for (let j = i; j < a.length; j++) (s += a[j]), (best = Math.max(best, s));
      }
      return String(best);
    },
    gen: (r, i) => arrayInput(r.arr(i < 3 ? r.int(1, 6) : r.int(10, 3000), i % 4 === 1 ? -100 : -10000, i % 4 === 1 ? -1 : 10000)),
  },
  {
    key: "longest-common-prefix",
    title: "Longest Common Prefix",
    topic: "Strings",
    tags: ["arrays"],
    statement: `Find the longest string that every given word starts with.

Input
The first line has n. The second line has n lowercase words.

Output
Print the common prefix, or -1 if the words share no common prefix.`,
    constraints: "1 ≤ n ≤ 1000\n1 ≤ word length ≤ 100",
    examples: [
      { input: "3\nflower flow flight\n", explanation: '"fl".' },
      { input: "3\ndog racecar car\n", explanation: "No common prefix." },
    ],
    solve(input) {
      const ws = words(lines(input)[1]);
      let p = ws[0];
      for (const w of ws) while (!w.startsWith(p)) p = p.slice(0, -1);
      return p || "-1";
    },
    gen(r, i) {
      const base = r.str(r.int(0, 8), "abc");
      const n = i < 2 ? r.int(1, 3) : r.int(5, 500);
      const ws = Array.from({ length: n }, () => base + r.str(r.int(base ? 0 : 1, 6), "abc"));
      return `${n}\n${ws.join(" ")}\n`;
    },
  },
  {
    key: "3sum",
    title: "Triplets That Sum to Zero",
    topic: "Two Pointers",
    tags: ["sorting", "arrays"],
    statement: `Find every distinct triplet of values a ≤ b ≤ c taken from three different positions of the array such that a + b + c = 0.

Input
The first line has n. The second line has n integers.

Output
Print the number of triplets. Then print each triplet as "a b c", in increasing order of a, then b.`,
    constraints: "3 ≤ n ≤ 1500\n-10^5 ≤ value ≤ 10^5",
    examples: [
      { input: "6\n-1 0 1 2 -1 -4\n", explanation: "[-1,-1,2] and [-1,0,1]." },
      { input: "3\n0 1 1\n", explanation: "No triplet sums to 0." },
    ],
    solve(input) {
      const a = readArray(input).sort((x, y) => x - y);
      const out = [];
      for (let i = 0; i < a.length - 2; i++) {
        if (i && a[i] === a[i - 1]) continue;
        let l = i + 1;
        let r = a.length - 1;
        while (l < r) {
          const s = a[i] + a[l] + a[r];
          if (s < 0) l++;
          else if (s > 0) r--;
          else {
            out.push(`${a[i]} ${a[l]} ${a[r]}`);
            while (l < r && a[l] === a[l + 1]) l++;
            l++;
            r--;
          }
        }
      }
      return [out.length, ...out].join("\n");
    },
    brute(input) {
      const a = readArray(input);
      const set = new Set();
      for (let i = 0; i < a.length; i++)
        for (let j = i + 1; j < a.length; j++)
          for (let k = j + 1; k < a.length; k++) if (a[i] + a[j] + a[k] === 0) set.add([a[i], a[j], a[k]].sort((x, y) => x - y).join(" "));
      const out = [...set].map((t) => t.split(" ").map(Number)).sort((x, y) => x[0] - y[0] || x[1] - y[1]);
      return [out.length, ...out.map((t) => t.join(" "))].join("\n");
    },
    gen: (r, i) => arrayInput(r.arr(i < 3 ? r.int(3, 8) : r.int(20, i % 2 ? 1500 : 120), i % 2 ? -100000 : -20, i % 2 ? 100000 : 20)),
  },
  {
    key: "top-k-frequent-elements",
    title: "K Most Frequent Values",
    topic: "Heap",
    tags: ["hash map", "sorting"],
    statement: `Print the k values that appear most often in the array. Order them from most to least frequent; when two values appear equally often, the smaller value comes first.

Input
The first line has n and k. The second line has n integers.

Output
Print the k values on one line.`,
    constraints: "1 ≤ n ≤ 10^4\n1 ≤ k ≤ number of distinct values\n-10^4 ≤ value ≤ 10^4",
    examples: [
      { input: "6 2\n1 1 1 2 2 3\n", explanation: "1 appears 3 times, 2 appears twice." },
      { input: "1 1\n1\n", explanation: "Only one value." },
    ],
    solve(input) {
      const ls = lines(input);
      const [, k] = nums(ls[0]);
      const c = new Map();
      for (const x of nums(ls[1])) c.set(x, (c.get(x) || 0) + 1);
      return [...c.entries()]
        .sort((a, b) => b[1] - a[1] || a[0] - b[0])
        .slice(0, k)
        .map((e) => e[0])
        .join(" ");
    },
    gen(r, i) {
      const n = i < 2 ? r.int(1, 6) : r.int(20, 3000);
      const a = r.arr(n, -r.int(1, 50), r.int(1, 50));
      const k = r.int(1, new Set(a).size);
      return `${n} ${k}\n${a.join(" ")}\n`;
    },
  },
  {
    key: "container-with-most-water",
    title: "Container With Most Water",
    topic: "Two Pointers",
    tags: ["greedy", "arrays"],
    statement: `Vertical lines stand at positions 0 … n-1 with the given heights. Choose two lines; together with the ground they form a container holding (distance between them) × (shorter height) units of water. Find the largest amount any container can hold.

Input
The first line has n. The second line has the n heights.

Output
Print the largest amount.`,
    constraints: "2 ≤ n ≤ 10^4\n0 ≤ height ≤ 10^4",
    examples: [{ input: "9\n1 8 6 2 5 4 8 3 7\n", explanation: "Lines at 1 and 8: 7 × 7 = 49." }],
    solve(input) {
      const h = readArray(input);
      let l = 0;
      let r = h.length - 1;
      let best = 0;
      while (l < r) {
        best = Math.max(best, (r - l) * Math.min(h[l], h[r]));
        if (h[l] < h[r]) l++;
        else r--;
      }
      return String(best);
    },
    brute(input) {
      const h = readArray(input);
      let best = 0;
      for (let i = 0; i < h.length; i++) for (let j = i + 1; j < h.length; j++) best = Math.max(best, (j - i) * Math.min(h[i], h[j]));
      return String(best);
    },
    gen: (r, i) => arrayInput(r.arr(i < 3 ? r.int(2, 6) : r.int(10, 3000), 0, 10000)),
  },
  {
    key: "sliding-window-maximum",
    title: "Sliding Window Maximum",
    topic: "Sliding Window",
    tags: ["deque", "monotonic queue"],
    statement: `A window of size k slides over the array from left to right, one position at a time. Print the largest value inside the window at each position.

Input
The first line has n and k. The second line has n integers.

Output
Print the n - k + 1 maxima on one line.`,
    constraints: "1 ≤ k ≤ n ≤ 10^4\n-10^4 ≤ value ≤ 10^4",
    examples: [{ input: "8 3\n1 3 -1 -3 5 3 6 7\n", explanation: "Maxima of each window of 3." }],
    solve(input) {
      const ls = lines(input);
      const [, k] = nums(ls[0]);
      const a = nums(ls[1]);
      const dq = [];
      let head = 0;
      const out = [];
      for (let i = 0; i < a.length; i++) {
        while (dq.length > head && a[dq[dq.length - 1]] <= a[i]) dq.pop();
        dq.push(i);
        if (dq[head] <= i - k) head++;
        if (i >= k - 1) out.push(a[dq[head]]);
      }
      return out.join(" ");
    },
    brute(input) {
      const ls = lines(input);
      const [, k] = nums(ls[0]);
      const a = nums(ls[1]);
      const out = [];
      for (let i = 0; i + k <= a.length; i++) out.push(Math.max(...a.slice(i, i + k)));
      return out.join(" ");
    },
    gen(r, i) {
      const n = i < 3 ? r.int(1, 6) : r.int(10, 2500);
      const k = r.int(1, n);
      return `${n} ${k}\n${r.arr(n, -10000, 10000).join(" ")}\n`;
    },
  },
  {
    key: "rotting-oranges",
    title: "Spreading Spoilage",
    topic: "Graphs",
    tags: ["bfs", "matrix"],
    statement: `A crate is a grid where each cell is empty (0), a fresh fruit (1) or a spoiled fruit (2). Every minute, each fresh fruit next to a spoiled one (up, down, left or right) becomes spoiled. Find how many minutes pass until no fresh fruit remains, or -1 if some fruit never spoils.

Input
The first line has r and c. Each of the next r lines has c numbers (0, 1 or 2).

Output
Print the number of minutes, or -1.`,
    constraints: "1 ≤ r, c ≤ 50",
    examples: [
      { input: "3 3\n2 1 1\n1 1 0\n0 1 1\n", explanation: "Everything is spoiled after 4 minutes." },
      { input: "3 3\n2 1 1\n0 1 1\n1 0 1\n", explanation: "The bottom-left fruit is never reached." },
      { input: "1 2\n0 2\n", explanation: "No fresh fruit at the start: 0 minutes." },
    ],
    solve(input) {
      const g = numGrid(input);
      const R = g.length;
      const C = g[0].length;
      let q = [];
      let fresh = 0;
      for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) g[i][j] === 2 ? q.push([i, j]) : g[i][j] === 1 && fresh++;
      let t = 0;
      while (q.length && fresh) {
        const nq = [];
        for (const [x, y] of q)
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const a = x + dx;
            const b = y + dy;
            if (a >= 0 && b >= 0 && a < R && b < C && g[a][b] === 1) (g[a][b] = 2), fresh--, nq.push([a, b]);
          }
        q = nq;
        t++;
      }
      return String(fresh ? -1 : t);
    },
    gen(r, i) {
      const R = i < 2 ? r.int(1, 3) : r.int(3, 50);
      const C = i < 2 ? r.int(1, 3) : r.int(3, 50);
      return gridInput(Array.from({ length: R }, () => Array.from({ length: C }, () => (r.bool(0.1) ? 0 : r.bool(0.05) ? 2 : 1))));
    },
  },
  {
    key: "merge-k-sorted-lists",
    title: "Merge K Sorted Lists",
    topic: "Heap",
    tags: ["linked list", "divide and conquer"],
    statement: `You are given k lists, each already sorted in non-decreasing order. Merge them into one sorted list.

Input
The first line has k. Each of the next k lines starts with m (the list's length) followed by its m values.

Output
Print the merged list on one line.`,
    constraints: "1 ≤ k ≤ 500\n0 ≤ m ≤ 500, total values between 1 and 3000\n-10^4 ≤ value ≤ 10^4",
    examples: [{ input: "3\n3 1 4 5\n3 1 3 4\n2 2 6\n", explanation: "1 1 2 3 4 4 5 6." }],
    solve(input) {
      const ls = lines(input);
      const k = Number(ls[0]);
      // k-way merge with a binary heap of [value, list, index]
      const lists = [];
      for (let i = 1; i <= k; i++) lists.push(nums(ls[i]).slice(1));
      const heap = [];
      const push = (x) => {
        heap.push(x);
        let i = heap.length - 1;
        while (i && heap[(i - 1) >> 1][0] > heap[i][0]) [heap[i], heap[(i - 1) >> 1]] = [heap[(i - 1) >> 1], heap[i]], (i = (i - 1) >> 1);
      };
      const pop = () => {
        const top = heap[0];
        const last = heap.pop();
        if (heap.length) {
          heap[0] = last;
          let i = 0;
          for (;;) {
            let m = i;
            for (const c of [2 * i + 1, 2 * i + 2]) if (c < heap.length && heap[c][0] < heap[m][0]) m = c;
            if (m === i) break;
            [heap[i], heap[m]] = [heap[m], heap[i]];
            i = m;
          }
        }
        return top;
      };
      lists.forEach((l, i) => l.length && push([l[0], i, 0]));
      const out = [];
      while (heap.length) {
        const [v, li, idx] = pop();
        out.push(v);
        if (idx + 1 < lists[li].length) push([lists[li][idx + 1], li, idx + 1]);
      }
      return out.join(" ");
    },
    brute(input) {
      const ls = lines(input);
      const k = Number(ls[0]);
      const all = [];
      for (let i = 1; i <= k; i++) all.push(...nums(ls[i]).slice(1));
      return all.sort((a, b) => a - b).join(" ");
    },
    gen(r, i) {
      const k = i < 2 ? r.int(1, 3) : r.int(2, 60);
      const rows = [];
      let total = 0;
      for (let j = 0; j < k; j++) {
        const m = j === 0 ? r.int(1, 40) : r.int(0, 40);
        total += m;
        rows.push([m, ...r.arr(m, -10000, 10000).sort((a, b) => a - b)].join(" "));
      }
      return `${k}\n${rows.join("\n")}\n`;
    },
  },
  {
    key: "search-in-rotated-sorted-array",
    title: "Search a Rotated Sorted Array",
    topic: "Binary Search",
    tags: ["arrays"],
    statement: `A sorted array of distinct integers was rotated at an unknown point (for example 0 1 2 4 5 6 7 might become 4 5 6 7 0 1 2). Find the position of target in it, using O(log n) time.

Input
The first line has n and target. The second line has the n integers.

Output
Print the 0-based position of target, or -1 if it is not present.`,
    constraints: "1 ≤ n ≤ 10^4\n-10^4 ≤ values, target ≤ 10^4\nValues are distinct.",
    examples: [
      { input: "7 0\n4 5 6 7 0 1 2\n", explanation: "0 is at position 4." },
      { input: "7 3\n4 5 6 7 0 1 2\n", explanation: "3 is missing." },
    ],
    solve(input) {
      const ls = lines(input);
      const [, t] = nums(ls[0]);
      const a = nums(ls[1]);
      let lo = 0;
      let hi = a.length - 1;
      while (lo <= hi) {
        const m = (lo + hi) >> 1;
        if (a[m] === t) return String(m);
        if (a[lo] <= a[m]) {
          if (a[lo] <= t && t < a[m]) hi = m - 1;
          else lo = m + 1;
        } else if (a[m] < t && t <= a[hi]) lo = m + 1;
        else hi = m - 1;
      }
      return "-1";
    },
    brute(input) {
      const ls = lines(input);
      const [, t] = nums(ls[0]);
      return String(nums(ls[1]).indexOf(t));
    },
    gen(r, i) {
      const n = i < 3 ? r.int(1, 5) : r.int(10, 2500);
      const s = r.distinct(n, -10000, 10000).sort((a, b) => a - b);
      const k = r.int(0, n - 1);
      const a = [...s.slice(k), ...s.slice(0, k)];
      const t = r.bool(0.7) ? r.pick(a) : r.int(-10000, 10000);
      return `${n} ${t}\n${a.join(" ")}\n`;
    },
  },
  {
    key: "course-schedule",
    title: "Can You Finish All Courses?",
    topic: "Graphs",
    tags: ["topological sort", "cycle detection"],
    statement: `There are n courses numbered 0 to n-1. Each requirement "a b" means course b must be finished before course a. Decide whether it is possible to finish every course.

Input
The first line has n and m. Each of the next m lines has a requirement "a b".

Output
Print true if all courses can be finished, otherwise false.`,
    constraints: "1 ≤ n ≤ 2000\n0 ≤ m ≤ 5000\n0 ≤ a, b < n",
    examples: [
      { input: "2 1\n1 0\n", explanation: "Take 0, then 1." },
      { input: "2 2\n1 0\n0 1\n", explanation: "Each course needs the other first." },
    ],
    solve(input) {
      const ls = lines(input);
      const [n, m] = nums(ls[0]);
      const adj = Array.from({ length: n }, () => []);
      const indeg = new Array(n).fill(0);
      for (let i = 1; i <= m; i++) {
        const [a, b] = nums(ls[i]);
        adj[b].push(a);
        indeg[a]++;
      }
      const q = [];
      indeg.forEach((d, i) => d === 0 && q.push(i));
      let done = 0;
      while (q.length) {
        const u = q.pop();
        done++;
        for (const v of adj[u]) if (--indeg[v] === 0) q.push(v);
      }
      return yesNo(done === n);
    },
    gen(r, i) {
      const n = i < 2 ? r.int(1, 4) : r.int(5, 2000);
      const m = r.int(0, Math.min(5000, n * 2));
      const order = r.shuffle([...Array(n).keys()]);
      const pos = new Map(order.map((v, k) => [v, k]));
      const edges = [];
      for (let j = 0; j < m; j++) {
        let a = r.int(0, n - 1);
        let b = r.int(0, n - 1);
        if (i % 2 === 0 && pos.get(a) < pos.get(b)) [a, b] = [b, a]; // acyclic: b before a
        if (a !== b || i % 2) edges.push(`${a} ${b}`);
      }
      return `${n} ${edges.length}\n${edges.join("\n")}\n`;
    },
  },
  {
    key: "spiral-matrix",
    title: "Spiral Order of a Matrix",
    topic: "Matrix",
    tags: ["simulation"],
    statement: `Print all elements of a matrix in spiral order: start at the top-left corner, go right along the top row, down the right column, left along the bottom row, up the left column, then continue inward.

Input
The first line has r and c. Each of the next r lines has c integers.

Output
Print the elements in spiral order on one line.`,
    constraints: "1 ≤ r, c ≤ 100\n-100 ≤ value ≤ 100",
    examples: [
      { input: "3 3\n1 2 3\n4 5 6\n7 8 9\n", explanation: "1 2 3 6 9 8 7 4 5." },
      { input: "3 4\n1 2 3 4\n5 6 7 8\n9 10 11 12\n", explanation: "1 2 3 4 8 12 11 10 9 5 6 7." },
    ],
    solve(input) {
      const g = numGrid(input);
      const out = [];
      let top = 0;
      let bot = g.length - 1;
      let left = 0;
      let right = g[0].length - 1;
      while (top <= bot && left <= right) {
        for (let j = left; j <= right; j++) out.push(g[top][j]);
        for (let i = top + 1; i <= bot; i++) out.push(g[i][right]);
        if (top < bot) for (let j = right - 1; j >= left; j--) out.push(g[bot][j]);
        if (left < right) for (let i = bot - 1; i > top; i--) out.push(g[i][left]);
        top++, bot--, left++, right--;
      }
      return out.join(" ");
    },
    gen(r, i) {
      const R = i < 3 ? r.int(1, 3) : r.int(2, 60);
      const C = i < 3 ? r.int(1, 3) : r.int(2, 60);
      return gridInput(Array.from({ length: R }, () => r.arr(C, -100, 100)));
    },
  },
  {
    key: "median-of-two-sorted-arrays",
    title: "Median of Two Sorted Arrays",
    topic: "Binary Search",
    tags: ["divide and conquer"],
    statement: `Two arrays are each sorted in non-decreasing order. Find the median of all their values combined. (With an even total count, the median is the average of the two middle values.) Aim for O(log(n + m)) time.

Input
The first line has n and m. The second line has the n values of the first array (empty if n = 0). The third line has the m values of the second array (empty if m = 0).

Output
Print the median with exactly one digit after the decimal point.`,
    constraints: "0 ≤ n, m ≤ 2000, n + m ≥ 1\n-10^6 ≤ value ≤ 10^6",
    examples: [
      { input: "2 1\n1 3\n2\n", explanation: "Combined 1 2 3: median 2.0." },
      { input: "2 2\n1 2\n3 4\n", explanation: "(2 + 3) / 2 = 2.5." },
    ],
    solve(input) {
      const ls = lines(input);
      const [n, m] = nums(ls[0]);
      let a = n ? nums(ls[1]) : [];
      let b = m ? nums(ls[2]) : [];
      if (a.length > b.length) [a, b] = [b, a];
      const total = a.length + b.length;
      const half = (total + 1) >> 1;
      let lo = 0;
      let hi = a.length;
      while (lo <= hi) {
        const i = (lo + hi) >> 1;
        const j = half - i;
        const aL = i ? a[i - 1] : -Infinity;
        const aR = i < a.length ? a[i] : Infinity;
        const bL = j ? b[j - 1] : -Infinity;
        const bR = j < b.length ? b[j] : Infinity;
        if (aL <= bR && bL <= aR) return fmt1(total % 2 ? Math.max(aL, bL) : (Math.max(aL, bL) + Math.min(aR, bR)) / 2);
        if (aL > bR) hi = i - 1;
        else lo = i + 1;
      }
      return "";
    },
    brute(input) {
      const ls = lines(input);
      const [n, m] = nums(ls[0]);
      const all = [...(n ? nums(ls[1]) : []), ...(m ? nums(ls[2]) : [])].sort((x, y) => x - y);
      const t = all.length;
      return fmt1(t % 2 ? all[t >> 1] : (all[t / 2 - 1] + all[t / 2]) / 2);
    },
    gen(r, i) {
      const n = i === 0 ? 0 : r.int(0, i < 4 ? 4 : 2000);
      const m = n === 0 ? r.int(1, 2000) : r.int(0, i < 4 ? 4 : 2000);
      const a = r.arr(n, -1000000, 1000000).sort((x, y) => x - y);
      const b = r.arr(m, -1000000, 1000000).sort((x, y) => x - y);
      return `${n} ${m}\n${a.join(" ")}\n${b.join(" ")}\n`;
    },
  },
  {
    key: "decode-string",
    title: "Expand an Encoded String",
    topic: "Stack",
    tags: ["strings", "recursion"],
    statement: `A string is encoded with the rule k[text], meaning text repeated k times. Encodings can be nested. Expand the whole string.

Input
One line with the encoded string. It contains lowercase letters, digits and square brackets, and is always well formed. Numbers only appear as repeat counts.

Output
Print the expanded string.`,
    constraints: "1 ≤ encoded length ≤ 100\n1 ≤ k ≤ 50\nThe expanded string has at most 10^4 characters.",
    examples: [
      { input: "3[a]2[bc]\n", explanation: "aaabcbc." },
      { input: "3[a2[c]]\n", explanation: "accaccacc." },
      { input: "2[abc]3[cd]ef\n", explanation: "abcabccdcdcdef." },
    ],
    solve(input) {
      const s = lines(input)[0].trim();
      const st = [];
      let cur = "";
      let k = 0;
      for (const c of s) {
        if (c >= "0" && c <= "9") k = k * 10 + Number(c);
        else if (c === "[") st.push([cur, k]), (cur = ""), (k = 0);
        else if (c === "]") {
          const [prev, times] = st.pop();
          cur = prev + cur.repeat(times);
        } else cur += c;
      }
      return cur;
    },
    gen(r) {
      const build = (depth) => {
        let s = "";
        const parts = r.int(1, 3);
        for (let p = 0; p < parts; p++) {
          if (depth < 3 && r.bool(0.6)) s += `${r.int(1, 4)}[${build(depth + 1)}]`;
          else s += r.str(r.int(1, 3), "abcxyz");
        }
        return s;
      };
      return `${build(0)}\n`;
    },
  },
  {
    key: "find-median-from-data-stream",
    title: "Running Median",
    topic: "Heap",
    tags: ["design", "two heaps"],
    statement: `Numbers arrive one at a time. Support two operations:
- "add x": record the number x.
- "median": print the median of all numbers recorded so far. With an even count, the median is the average of the two middle numbers.

Input
The first line has q. Each of the next q lines is one operation. "median" is only asked after at least one "add".

Output
For each "median", print the value with exactly one digit after the decimal point.`,
    constraints: "1 ≤ q ≤ 5000\n-10^5 ≤ x ≤ 10^5",
    examples: [{ input: "5\nadd 1\nadd 2\nmedian\nadd 3\nmedian\n", explanation: "1.5, then 2.0." }],
    solve(input) {
      const ls = lines(input);
      const q = Number(ls[0]);
      const sorted = [];
      const out = [];
      for (let i = 1; i <= q; i++) {
        const [op, x] = words(ls[i]);
        if (op === "add") {
          const v = Number(x);
          let lo = 0;
          let hi = sorted.length;
          while (lo < hi) {
            const m = (lo + hi) >> 1;
            if (sorted[m] < v) lo = m + 1;
            else hi = m;
          }
          sorted.splice(lo, 0, v);
        } else {
          const t = sorted.length;
          out.push(fmt1(t % 2 ? sorted[t >> 1] : (sorted[t / 2 - 1] + sorted[t / 2]) / 2));
        }
      }
      return out.join("\n");
    },
    gen(r, i) {
      const q = i < 2 ? r.int(2, 6) : r.int(20, 4000);
      const ops = [`add ${r.int(-100000, 100000)}`];
      for (let j = 1; j < q; j++) ops.push(r.bool(0.6) ? `add ${r.int(-100000, 100000)}` : "median");
      ops.push("median");
      return `${ops.length}\n${ops.join("\n")}\n`;
    },
  },
  {
    key: "subarray-sum-equals-k",
    title: "Count Subarrays With Sum K",
    topic: "Hashing",
    tags: ["prefix sum", "arrays"],
    statement: `Count the contiguous non-empty blocks of the array whose values add up to exactly k.

Input
The first line has n and k. The second line has n integers.

Output
Print the count.`,
    constraints: "1 ≤ n ≤ 2 × 10^4\n-1000 ≤ value ≤ 1000\n-10^7 ≤ k ≤ 10^7",
    examples: [
      { input: "3 2\n1 1 1\n", explanation: "[1,1] twice." },
      { input: "3 3\n1 2 3\n", explanation: "[1,2] and [3]." },
    ],
    solve(input) {
      const ls = lines(input);
      const [, k] = nums(ls[0]);
      const seen = new Map([[0, 1]]);
      let s = 0;
      let c = 0;
      for (const x of nums(ls[1])) {
        s += x;
        c += seen.get(s - k) || 0;
        seen.set(s, (seen.get(s) || 0) + 1);
      }
      return String(c);
    },
    brute(input) {
      const ls = lines(input);
      const [, k] = nums(ls[0]);
      const a = nums(ls[1]);
      let c = 0;
      for (let i = 0; i < a.length; i++) {
        let s = 0;
        for (let j = i; j < a.length; j++) if ((s += a[j]) === k) c++;
      }
      return String(c);
    },
    gen(r, i) {
      const n = i < 3 ? r.int(1, 6) : r.int(10, 3000);
      return `${n} ${r.int(-10, 10)}\n${r.arr(n, -5, 5).join(" ")}\n`;
    },
  },
];
