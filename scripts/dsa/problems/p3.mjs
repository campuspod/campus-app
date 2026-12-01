import { lines, nums, words, readArray, arrayInput, yesNo, buildTree, treeTokens, randomTree } from "../lib.mjs";
import { toRoman } from "./p2.mjs";

export default [
  {
    key: "merge-two-sorted-lists",
    title: "Merge Two Sorted Linked Lists",
    topic: "Linked List",
    tags: ["two pointers", "recursion"],
    statement: `Two linked lists are each sorted in non-decreasing order. Splice them together into one sorted list.

Input
The first line has n and m. The second line has the n values of the first list, the third line the m values of the second (empty when the length is 0).

Output
Print the merged list on one line, or "empty" if both lists are empty.`,
    constraints: "0 ≤ n, m ≤ 50\n-100 ≤ value ≤ 100",
    examples: [
      { input: "3 3\n1 2 4\n1 3 4\n", explanation: "1 1 2 3 4 4." },
      { input: "0 0\n\n\n", explanation: "Nothing to merge." },
      { input: "0 1\n\n0\n", explanation: "Just 0." },
    ],
    solve(input) {
      const ls = lines(input);
      const [n, m] = nums(ls[0]);
      const a = n ? nums(ls[1]) : [];
      const b = m ? nums(ls[2]) : [];
      const out = [];
      let i = 0;
      let j = 0;
      while (i < a.length || j < b.length) out.push(j >= b.length || (i < a.length && a[i] <= b[j]) ? a[i++] : b[j++]);
      return out.length ? out.join(" ") : "empty";
    },
    gen(r) {
      const n = r.int(0, 50);
      const m = r.int(0, 50);
      return `${n} ${m}\n${r.arr(n, -100, 100).sort((x, y) => x - y).join(" ")}\n${r.arr(m, -100, 100).sort((x, y) => x - y).join(" ")}\n`;
    },
  },
  {
    key: "minimum-window-substring",
    title: "Smallest Window Containing All Characters",
    topic: "Sliding Window",
    tags: ["strings", "hash map"],
    statement: `Find the shortest contiguous part of s that contains every character of t, including repeats (if t has two a's, the window needs at least two a's). If several windows have the same shortest length, print the leftmost one.

Input
Two lines: s, then t.

Output
Print the window, or -1 if no window exists.`,
    constraints: "1 ≤ |s|, |t| ≤ 10^4\nUppercase and lowercase English letters.",
    examples: [
      { input: "ADOBECODEBANC\nABC\n", explanation: '"BANC".' },
      { input: "a\naa\n", explanation: "s has only one a." },
    ],
    solve(input) {
      const [s, t] = lines(input).map((x) => x.trim());
      const need = new Map();
      for (const c of t) need.set(c, (need.get(c) || 0) + 1);
      let missing = t.length;
      let best = [0, Infinity];
      let l = 0;
      for (let r = 0; r < s.length; r++) {
        if (need.has(s[r])) {
          if (need.get(s[r]) > 0) missing--;
          need.set(s[r], need.get(s[r]) - 1);
        }
        while (missing === 0) {
          if (r - l < best[1] - best[0]) best = [l, r];
          if (need.has(s[l])) {
            need.set(s[l], need.get(s[l]) + 1);
            if (need.get(s[l]) > 0) missing++;
          }
          l++;
        }
      }
      return best[1] === Infinity ? "-1" : s.slice(best[0], best[1] + 1);
    },
    brute(input) {
      const [s, t] = lines(input).map((x) => x.trim());
      if (s.length > 200) return this.solve(input);
      const ok = (w) => {
        const c = new Map();
        for (const ch of w) c.set(ch, (c.get(ch) || 0) + 1);
        for (const ch of t) {
          if (!c.get(ch)) return false;
          c.set(ch, c.get(ch) - 1);
        }
        return true;
      };
      for (let len = 1; len <= s.length; len++) for (let i = 0; i + len <= s.length; i++) if (ok(s.slice(i, i + len))) return s.slice(i, i + len);
      return "-1";
    },
    gen(r, i) {
      const alpha = i % 2 ? "abcAB" : "abcdefXYZ";
      return `${r.str(i < 6 ? r.int(1, 60) : r.int(100, 8000), alpha)}\n${r.str(r.int(1, i < 6 ? 5 : 20), alpha)}\n`;
    },
  },
  {
    key: "time-based-key-value-store",
    title: "Versioned Key-Value Store",
    topic: "Design",
    tags: ["binary search", "hash map"],
    statement: `Store values that change over time. Operations:
- "set key value time": record that key had this value from this time on. Times passed to "set" strictly increase across the whole input.
- "get key time": print the value most recently set for key at or before this time, or "none" if there isn't one.

Input
The first line has q. Each of the next q lines is one operation. Keys and values are lowercase words.

Output
Print one line for each "get".`,
    constraints: "1 ≤ q ≤ 5000\n1 ≤ time ≤ 10^7",
    examples: [
      { input: "5\nset foo bar 1\nget foo 1\nget foo 3\nset foo bar2 4\nget foo 4\n", explanation: "bar, bar, bar2." },
      { input: "2\nset a x 10\nget a 5\n", explanation: "Nothing was set before time 5." },
    ],
    solve(input) {
      const ls = lines(input);
      const q = Number(ls[0]);
      const m = new Map();
      const out = [];
      for (let i = 1; i <= q; i++) {
        const w = words(ls[i]);
        if (w[0] === "set") {
          if (!m.has(w[1])) m.set(w[1], []);
          m.get(w[1]).push([Number(w[3]), w[2]]);
        } else {
          const list = m.get(w[1]) || [];
          const t = Number(w[2]);
          let lo = 0;
          let hi = list.length - 1;
          let ans = "none";
          while (lo <= hi) {
            const mid = (lo + hi) >> 1;
            if (list[mid][0] <= t) (ans = list[mid][1]), (lo = mid + 1);
            else hi = mid - 1;
          }
          out.push(ans);
        }
      }
      return out.join("\n");
    },
    gen(r, i) {
      const q = i < 2 ? r.int(2, 6) : r.int(50, 3000);
      const keys = Array.from({ length: r.int(1, 8) }, () => r.str(r.int(1, 4), "abc"));
      let t = 0;
      const ops = [];
      for (let j = 0; j < q; j++) {
        if (r.bool(0.5)) {
          t += r.int(1, 1000);
          ops.push(`set ${r.pick(keys)} ${r.str(r.int(1, 5))} ${t}`);
        } else ops.push(`get ${r.pick(keys)} ${r.int(1, t + 2000)}`);
      }
      if (!ops.some((o) => o.startsWith("get"))) ops.push(`get ${keys[0]} 1`);
      return `${ops.length}\n${ops.join("\n")}\n`;
    },
  },
  {
    key: "jump-game",
    title: "Can You Reach the End?",
    topic: "Greedy",
    tags: ["arrays", "dynamic programming"],
    statement: `You start at the first position of the array. The value at each position is the furthest you may jump forward from there. Can you reach the last position?

Input
The first line has n. The second line has n non-negative integers.

Output
Print true or false.`,
    constraints: "1 ≤ n ≤ 10^4\n0 ≤ value ≤ 10^5",
    examples: [
      { input: "5\n2 3 1 1 4\n", explanation: "Jump 1 then 3." },
      { input: "5\n3 2 1 0 4\n", explanation: "Every path stops at the 0." },
    ],
    solve(input) {
      let reach = 0;
      const a = readArray(input);
      for (let i = 0; i < a.length && i <= reach; i++) reach = Math.max(reach, i + a[i]);
      return yesNo(reach >= a.length - 1);
    },
    brute(input) {
      const a = readArray(input);
      const ok = new Array(a.length).fill(false);
      ok[a.length - 1] = true;
      for (let i = a.length - 2; i >= 0; i--) for (let j = 1; j <= a[i] && i + j < a.length; j++) if (ok[i + j]) ok[i] = true;
      return yesNo(ok[0]);
    },
    gen: (r, i) => arrayInput(Array.from({ length: i < 3 ? r.int(1, 6) : r.int(10, 2000) }, () => (r.bool(0.25) ? 0 : r.int(0, i % 2 ? 3 : 6)))),
  },
  {
    key: "first-missing-positive",
    title: "Smallest Missing Positive",
    topic: "Arrays",
    tags: ["hashing", "in-place"],
    statement: `Find the smallest positive integer that does not appear in the unsorted array. Aim for O(n) time and O(1) extra space.

Input
The first line has n. The second line has n integers.

Output
Print the smallest missing positive integer.`,
    constraints: "1 ≤ n ≤ 10^4\n-2^31 ≤ value < 2^31",
    examples: [
      { input: "3\n1 2 0\n", explanation: "3 is missing." },
      { input: "4\n3 4 -1 1\n", explanation: "2 is missing." },
      { input: "5\n7 8 9 11 12\n", explanation: "1 is missing." },
    ],
    solve(input) {
      const a = readArray(input);
      const n = a.length;
      for (let i = 0; i < n; i++) while (a[i] > 0 && a[i] <= n && a[a[i] - 1] !== a[i]) [a[a[i] - 1], a[i]] = [a[i], a[a[i] - 1]];
      for (let i = 0; i < n; i++) if (a[i] !== i + 1) return String(i + 1);
      return String(n + 1);
    },
    brute(input) {
      const s = new Set(readArray(input));
      for (let k = 1; ; k++) if (!s.has(k)) return String(k);
    },
    gen(r, i) {
      const n = i < 3 ? r.int(1, 6) : r.int(10, 3000);
      const a = Array.from({ length: n }, () => (r.bool(0.8) ? r.int(-5, n + 3) : r.int(-2147483648, 2147483647)));
      return arrayInput(a);
    },
  },
  {
    key: "palindrome-number",
    title: "Palindromic Integer",
    topic: "Math",
    tags: [],
    statement: `Decide whether an integer reads the same forwards and backwards. Negative numbers never do (because of the minus sign). Try it without converting the number to a string.

Input
One line with the integer x.

Output
Print true or false.`,
    constraints: "-2^31 ≤ x < 2^31",
    examples: [
      { input: "121\n", explanation: "Reads 121 both ways." },
      { input: "-121\n", explanation: "Backwards it is 121-." },
      { input: "10\n", explanation: "Backwards it is 01." },
    ],
    solve(input) {
      let x = Number(lines(input)[0]);
      if (x < 0 || (x % 10 === 0 && x !== 0)) return "false";
      let rev = 0;
      while (x > rev) (rev = rev * 10 + (x % 10)), (x = Math.floor(x / 10));
      return yesNo(x === rev || x === Math.floor(rev / 10));
    },
    brute(input) {
      const s = lines(input)[0].trim();
      return yesNo(s === [...s].reverse().join(""));
    },
    edge: ["0\n", "2147483647\n", "-2147483648\n", "1000000001\n"],
    gen(r, i) {
      if (i % 2) {
        const h = String(r.int(1, 99999));
        return `${h}${r.bool() ? String(r.int(0, 9)) : ""}${[...h].reverse().join("")}\n`;
      }
      return `${r.int(-2147483648, 2147483647)}\n`;
    },
  },
  {
    key: "next-permutation",
    title: "Next Permutation",
    topic: "Arrays",
    tags: ["two pointers"],
    statement: `Rearrange the array into the next larger arrangement in dictionary order. If it is already the largest arrangement, wrap around to the smallest one (sorted ascending). Do it in place with O(1) extra memory.

Input
The first line has n. The second line has n integers.

Output
Print the next arrangement on one line.`,
    constraints: "1 ≤ n ≤ 5000\n0 ≤ value ≤ 100",
    examples: [
      { input: "3\n1 2 3\n", explanation: "1 3 2." },
      { input: "3\n3 2 1\n", explanation: "Largest, so wrap to 1 2 3." },
      { input: "3\n1 1 5\n", explanation: "1 5 1." },
    ],
    solve(input) {
      const a = readArray(input);
      let i = a.length - 2;
      while (i >= 0 && a[i] >= a[i + 1]) i--;
      if (i >= 0) {
        let j = a.length - 1;
        while (a[j] <= a[i]) j--;
        [a[i], a[j]] = [a[j], a[i]];
      }
      let l = i + 1;
      let r = a.length - 1;
      while (l < r) [a[l], a[r]] = [a[r], a[l]], l++, r--;
      return a.join(" ");
    },
    gen: (r, i) => arrayInput(r.arr(i < 4 ? r.int(1, 5) : r.int(6, 3000), 0, i % 2 ? 3 : 100)),
  },
  {
    key: "find-first-and-last-position-of-element-in-sorted-array",
    title: "First and Last Position in a Sorted Array",
    topic: "Binary Search",
    tags: ["arrays"],
    statement: `In an array sorted in non-decreasing order, find the first and last positions of target using O(log n) time.

Input
The first line has n and target. The second line has n integers (empty when n = 0).

Output
Print the first and last 0-based positions, or "-1 -1" if target is absent.`,
    constraints: "0 ≤ n ≤ 10^4\n-10^9 ≤ value, target ≤ 10^9",
    examples: [
      { input: "6 8\n5 7 7 8 8 10\n", explanation: "8 is at positions 3 and 4." },
      { input: "6 6\n5 7 7 8 8 10\n", explanation: "6 is absent." },
      { input: "0 0\n\n", explanation: "Empty array." },
    ],
    solve(input) {
      const ls = lines(input);
      const [n, t] = nums(ls[0]);
      const a = n ? nums(ls[1]) : [];
      const bound = (strict) => {
        let lo = 0;
        let hi = a.length;
        while (lo < hi) {
          const m = (lo + hi) >> 1;
          if (a[m] < t || (strict && a[m] === t)) lo = m + 1;
          else hi = m;
        }
        return lo;
      };
      const l = bound(false);
      if (l === a.length || a[l] !== t) return "-1 -1";
      return `${l} ${bound(true) - 1}`;
    },
    brute(input) {
      const ls = lines(input);
      const [n, t] = nums(ls[0]);
      const a = n ? nums(ls[1]) : [];
      return `${a.indexOf(t)} ${a.lastIndexOf(t)}`;
    },
    gen(r, i) {
      const n = i < 3 ? r.int(1, 5) : r.int(5, 3000);
      const a = r.arr(n, -20, 20).sort((x, y) => x - y);
      return `${n} ${r.bool(0.7) ? r.pick(a) : r.int(-25, 25)}\n${a.join(" ")}\n`;
    },
  },
  {
    key: "product-of-array-except-self",
    title: "Product of Everything Else",
    topic: "Arrays",
    tags: ["prefix sum"],
    statement: `For each position, find the product of all the other values in the array. Do it in O(n) time without using division.

Input
The first line has n. The second line has n integers. Every product of a prefix or suffix of the array fits in a 32-bit signed integer.

Output
Print the n products on one line.`,
    constraints: "2 ≤ n ≤ 10^4\n-30 ≤ value ≤ 30",
    examples: [
      { input: "4\n1 2 3 4\n", explanation: "24 12 8 6." },
      { input: "5\n-1 1 0 -3 3\n", explanation: "Only position 2 avoids the zero." },
    ],
    solve(input) {
      const a = readArray(input);
      const n = a.length;
      const out = new Array(n).fill(1);
      let p = 1;
      for (let i = 0; i < n; i++) (out[i] = p), (p *= a[i]);
      p = 1;
      for (let i = n - 1; i >= 0; i--) (out[i] *= p), (p *= a[i]);
      return out.map((x) => (Object.is(x, -0) ? 0 : x)).join(" ");
    },
    brute(input) {
      const a = readArray(input);
      return a.map((_, i) => a.reduce((p, x, j) => (j === i ? p : p * x), 1)).map((x) => (Object.is(x, -0) ? 0 : x)).join(" ");
    },
    gen(r, i) {
      const n = i < 3 ? r.int(2, 6) : r.int(10, 3000);
      let big = 0;
      const a = Array.from({ length: n }, () => {
        if (big < 18 && r.bool(0.05)) return big++, r.pick([-3, -2, 2, 3]);
        return r.bool(0.02) ? 0 : r.pick([-1, 1]);
      });
      return arrayInput(a);
    },
  },
  {
    key: "find-peak-element",
    title: "Peak of a Mountain Array",
    topic: "Binary Search",
    tags: ["arrays"],
    statement: `The array strictly increases up to a single highest point and then strictly decreases (either side may be empty). Find the position of that highest point in O(log n) time.

Input
The first line has n. The second line has the n integers.

Output
Print the 0-based position of the peak.`,
    constraints: "1 ≤ n ≤ 10^4\n-2^31 ≤ value < 2^31",
    examples: [
      { input: "4\n1 2 3 1\n", explanation: "3 is the peak, at position 2." },
      { input: "5\n1 3 5 4 2\n", explanation: "Peak 5 at position 2." },
    ],
    solve(input) {
      const a = readArray(input);
      let lo = 0;
      let hi = a.length - 1;
      while (lo < hi) {
        const m = (lo + hi) >> 1;
        if (a[m] < a[m + 1]) lo = m + 1;
        else hi = m;
      }
      return String(lo);
    },
    brute(input) {
      const a = readArray(input);
      return String(a.indexOf(Math.max(...a)));
    },
    gen(r, i) {
      const n = i < 3 ? r.int(1, 5) : r.int(5, 3000);
      const vals = r.distinct(n, -1000000, 1000000).sort((x, y) => x - y);
      const top = vals.pop();
      const left = [];
      const right = [];
      for (const v of vals) (r.bool() ? left : right).push(v);
      left.sort((x, y) => x - y);
      right.sort((x, y) => y - x);
      return arrayInput([...left, top, ...right]);
    },
  },
  {
    key: "integer-to-roman",
    title: "Number to Roman Numeral",
    topic: "Strings",
    tags: ["math", "greedy"],
    statement: `Write a number as a Roman numeral. Symbols: I=1, V=5, X=10, L=50, C=100, D=500, M=1000. Use the subtractive forms IV=4, IX=9, XL=40, XC=90, CD=400 and CM=900 instead of four repeated symbols.

Input
One line with the number.

Output
Print the Roman numeral.`,
    constraints: "1 ≤ number ≤ 3999",
    examples: [
      { input: "3749\n", explanation: "MMMDCCXLIX." },
      { input: "58\n", explanation: "LVIII." },
      { input: "1994\n", explanation: "MCMXCIV." },
    ],
    solve: (input) => toRoman(Number(lines(input)[0])),
    edge: ["1\n", "3999\n", "4\n", "9\n"],
    gen: (r) => `${r.int(1, 3999)}\n`,
  },
  {
    key: "lfu-cache",
    title: "LFU Cache",
    topic: "Design",
    tags: ["hash map", "linked list"],
    statement: `Build a cache with a fixed capacity that evicts the key used the fewest times. Each "get" of a present key and each "put" counts as one use of that key. When a new key must be added to a full cache, remove the key with the lowest use count; if several are tied, remove the one used least recently.

Operations:
- "put k v": store v under k.
- "get k": print the value under k, or -1 if absent.

Input
The first line has the capacity and q. Each of the next q lines is one operation.

Output
Print one line for each "get".`,
    constraints: "1 ≤ capacity ≤ 1000\n1 ≤ q ≤ 3000\n0 ≤ k, v ≤ 10^5",
    examples: [
      {
        input: "2 10\nput 1 1\nput 2 2\nget 1\nput 3 3\nget 2\nget 3\nput 4 4\nget 1\nget 3\nget 4\n",
        explanation: "Key 2 (1 use) is evicted for 3; then 1 and 3 tie on 2 uses and 1 is older, so 1 goes.",
      },
    ],
    solve(input) {
      const ls = lines(input);
      const [cap, q] = nums(ls[0]);
      const val = new Map();
      const freq = new Map();
      const buckets = new Map(); // freq -> Set (insertion order = recency)
      let minF = 0;
      const touch = (k) => {
        const f = freq.get(k);
        buckets.get(f).delete(k);
        if (!buckets.get(f).size) {
          buckets.delete(f);
          if (minF === f) minF++;
        }
        freq.set(k, f + 1);
        if (!buckets.has(f + 1)) buckets.set(f + 1, new Set());
        buckets.get(f + 1).add(k);
      };
      const out = [];
      for (let i = 1; i <= q; i++) {
        const [op, a, b] = words(ls[i]);
        const k = Number(a);
        if (op === "get") {
          if (!val.has(k)) out.push(-1);
          else touch(k), out.push(val.get(k));
        } else if (val.has(k)) val.set(k, Number(b)), touch(k);
        else {
          if (val.size >= cap) {
            const set = buckets.get(minF);
            const old = set.values().next().value;
            set.delete(old);
            if (!set.size) buckets.delete(minF);
            val.delete(old);
            freq.delete(old);
          }
          val.set(k, Number(b));
          freq.set(k, 1);
          if (!buckets.has(1)) buckets.set(1, new Set());
          buckets.get(1).add(k);
          minF = 1;
        }
      }
      return out.join("\n");
    },
    brute(input) {
      const ls = lines(input);
      const [cap, q] = nums(ls[0]);
      const items = new Map(); // k -> {v, f, t}
      let clock = 0;
      const out = [];
      for (let i = 1; i <= q; i++) {
        const [op, a, b] = words(ls[i]);
        const k = Number(a);
        clock++;
        if (op === "get") {
          const it = items.get(k);
          if (!it) out.push(-1);
          else it.f++, (it.t = clock), out.push(it.v);
        } else if (items.has(k)) {
          const it = items.get(k);
          (it.v = Number(b)), it.f++, (it.t = clock);
        } else {
          if (items.size >= cap) {
            let worst = null;
            for (const [kk, it] of items) if (!worst || it.f < worst[1].f || (it.f === worst[1].f && it.t < worst[1].t)) worst = [kk, it];
            items.delete(worst[0]);
          }
          items.set(k, { v: Number(b), f: 1, t: clock });
        }
      }
      return out.join("\n");
    },
    gen(r, i) {
      const cap = i < 2 ? 1 : r.int(1, 20);
      const q = i < 2 ? 10 : r.int(50, 600);
      const keys = r.int(cap, cap * 3);
      const ops = Array.from({ length: q }, () => (r.bool(0.5) ? `get ${r.int(0, keys)}` : `put ${r.int(0, keys)} ${r.int(0, 100000)}`));
      if (!ops.some((o) => o.startsWith("get"))) ops.push("get 0");
      return `${cap} ${ops.length}\n${ops.join("\n")}\n`;
    },
  },
  {
    key: "largest-rectangle-in-histogram",
    title: "Largest Rectangle in a Histogram",
    topic: "Stack",
    tags: ["monotonic stack"],
    statement: `Bars of width 1 stand side by side with the given heights. Find the area of the largest rectangle that fits entirely inside the bars.

Input
The first line has n. The second line has the n heights.

Output
Print the largest area.`,
    constraints: "1 ≤ n ≤ 10^4\n0 ≤ height ≤ 10^4",
    examples: [
      { input: "6\n2 1 5 6 2 3\n", explanation: "Bars 5 and 6 give 5 × 2 = 10." },
      { input: "2\n2 4\n", explanation: "4 alone, or 2 × 2." },
    ],
    solve(input) {
      const h = [...readArray(input), 0];
      const st = [];
      let best = 0;
      for (let i = 0; i < h.length; i++) {
        while (st.length && h[st[st.length - 1]] >= h[i]) {
          const height = h[st.pop()];
          const left = st.length ? st[st.length - 1] + 1 : 0;
          best = Math.max(best, height * (i - left));
        }
        st.push(i);
      }
      return String(best);
    },
    brute(input) {
      const h = readArray(input);
      let best = 0;
      for (let i = 0; i < h.length; i++) {
        let m = Infinity;
        for (let j = i; j < h.length; j++) (m = Math.min(m, h[j])), (best = Math.max(best, m * (j - i + 1)));
      }
      return String(best);
    },
    gen: (r, i) => arrayInput(r.arr(i < 3 ? r.int(1, 6) : r.int(10, 2500), 0, i % 2 ? 10 : 10000)),
  },
  {
    key: "jump-game-ii",
    title: "Fewest Jumps to the End",
    topic: "Greedy",
    tags: ["arrays", "bfs"],
    statement: `You start at the first position. The value at each position is the furthest you may jump forward from there. The last position is always reachable. Find the fewest jumps needed to reach it.

Input
The first line has n. The second line has n non-negative integers.

Output
Print the fewest jumps.`,
    constraints: "1 ≤ n ≤ 10^4\n0 ≤ value ≤ 1000",
    examples: [
      { input: "5\n2 3 1 1 4\n", explanation: "Jump to position 1, then to the end: 2 jumps." },
      { input: "5\n2 3 0 1 4\n", explanation: "2 jumps." },
    ],
    solve(input) {
      const a = readArray(input);
      let jumps = 0;
      let end = 0;
      let far = 0;
      for (let i = 0; i < a.length - 1; i++) {
        far = Math.max(far, i + a[i]);
        if (i === end) jumps++, (end = far);
      }
      return String(jumps);
    },
    brute(input) {
      const a = readArray(input);
      const d = new Array(a.length).fill(Infinity);
      d[0] = 0;
      for (let i = 0; i < a.length; i++) for (let j = 1; j <= a[i] && i + j < a.length; j++) d[i + j] = Math.min(d[i + j], d[i] + 1);
      return String(d[a.length - 1]);
    },
    gen(r, i) {
      const n = i < 3 ? r.int(1, 6) : r.int(10, 2000);
      const a = Array.from({ length: n }, () => r.int(0, i % 2 ? 3 : 10));
      // keep it reachable: no position is a dead end
      for (let k = 0; k < n - 1; k++) if (a[k] === 0) a[k] = 1;
      if (n > 2 && r.bool()) a[r.int(1, n - 2)] = 0, (a[0] = Math.max(a[0], 2));
      // repair reachability greedily
      let reach = 0;
      for (let k = 0; k < n - 1; k++) {
        if (k > reach) a[k - 1] = Math.max(a[k - 1], 1), (reach = k);
        reach = Math.max(reach, k + a[k]);
      }
      if (n > 1 && reach < n - 1) a[n - 2] = Math.max(a[n - 2], 1);
      return arrayInput(a);
    },
  },
  {
    key: "gas-station",
    title: "Circular Fuel Route",
    topic: "Greedy",
    tags: ["arrays"],
    statement: `Fuel stations stand in a circle. Station i gives gas[i] units of fuel, and driving from station i to the next one costs cost[i] units. Your tank starts empty and has no limit. Find the starting station from which you can drive all the way around once, or -1 if none works. When a solution exists it is unique.

Input
The first line has n. The second line has gas[0..n-1]; the third line has cost[0..n-1].

Output
Print the starting station (0-based) or -1.`,
    constraints: "1 ≤ n ≤ 10^4\n0 ≤ gas, cost ≤ 10^4",
    examples: [
      { input: "5\n1 2 3 4 5\n3 4 5 1 2\n", explanation: "Starting at station 3 works." },
      { input: "3\n2 3 4\n3 4 3\n", explanation: "Total fuel is less than total cost." },
    ],
    solve(input) {
      const ls = lines(input);
      const g = nums(ls[1]);
      const c = nums(ls[2]);
      let total = 0;
      let tank = 0;
      let start = 0;
      for (let i = 0; i < g.length; i++) {
        total += g[i] - c[i];
        tank += g[i] - c[i];
        if (tank < 0) (start = i + 1), (tank = 0);
      }
      return String(total < 0 ? -1 : start);
    },
    brute(input) {
      const ls = lines(input);
      const g = nums(ls[1]);
      const c = nums(ls[2]);
      const n = g.length;
      for (let s = 0; s < n; s++) {
        let t = 0;
        let ok = true;
        for (let k = 0; k < n && ok; k++) (t += g[(s + k) % n] - c[(s + k) % n]), (ok = t >= 0);
        if (ok) return String(s);
      }
      return "-1";
    },
    gen(r, i) {
      for (;;) {
        const n = i < 3 ? r.int(1, 5) : r.int(5, 1500);
        const g = r.arr(n, 0, 50);
        const c = r.arr(n, 0, 50);
        // keep the unique-answer guarantee: reject inputs with several valid starts
        let valid = 0;
        for (let s = 0; s < n && valid < 2 && n <= 300; s++) {
          let t = 0;
          let ok = true;
          for (let k = 0; k < n && ok; k++) (t += g[(s + k) % n] - c[(s + k) % n]), (ok = t >= 0);
          if (ok) valid++;
        }
        if (n > 300) {
          const sum = g.reduce((a, b) => a + b, 0) - c.reduce((a, b) => a + b, 0);
          if (sum !== 0 && sum < 0 === (i % 2 === 0)) continue;
          if (sum > 0) {
            // positive total gives one start only when every other start fails; build that shape
            const start = r.int(0, n - 1);
            const gg = new Array(n).fill(0);
            const cc = new Array(n).fill(1);
            gg[start] = n;
            return `${n}\n${gg.join(" ")}\n${cc.join(" ")}\n`;
          }
          if (sum < 0) return `${n}\n${g.join(" ")}\n${c.join(" ")}\n`;
          continue;
        }
        if (valid <= 1) return `${n}\n${g.join(" ")}\n${c.join(" ")}\n`;
      }
    },
  },
  {
    key: "best-time-to-buy-and-sell-stock-ii",
    title: "Many Trades for Maximum Profit",
    topic: "Greedy",
    tags: ["arrays", "dynamic programming"],
    statement: `You know a share's price for each of n days. You may hold at most one share at a time, but you can buy and sell as many times as you like (even buy and sell on the same day). Find the largest total profit.

Input
The first line has n. The second line has the n prices.

Output
Print the largest profit.`,
    constraints: "1 ≤ n ≤ 3 × 10^4\n0 ≤ price ≤ 10^4",
    examples: [
      { input: "6\n7 1 5 3 6 4\n", explanation: "Buy 1 sell 5, buy 3 sell 6: 7." },
      { input: "5\n1 2 3 4 5\n", explanation: "Buy 1, sell 5: 4." },
    ],
    solve(input) {
      const a = readArray(input);
      let p = 0;
      for (let i = 1; i < a.length; i++) p += Math.max(0, a[i] - a[i - 1]);
      return String(p);
    },
    brute(input) {
      const a = readArray(input);
      let hold = -Infinity;
      let free = 0;
      for (const x of a) [hold, free] = [Math.max(hold, free - x), Math.max(free, hold + x)];
      return String(free);
    },
    gen: (r, i) => arrayInput(r.arr(i < 3 ? r.int(1, 6) : r.int(10, 3000), 0, 10000)),
  },
  {
    key: "basic-calculator-ii",
    title: "Evaluate an Arithmetic Expression",
    topic: "Stack",
    tags: ["strings", "math"],
    statement: `Evaluate an expression made of non-negative integers, the operators + - * / and spaces. * and / are done before + and -. Division keeps only the integer part (rounding toward zero). Don't use a built-in eval.

Input
One line with the expression. It is always valid, and every intermediate result fits in a 32-bit signed integer.

Output
Print the value.`,
    constraints: "1 ≤ length ≤ 10^4\nNumbers are between 0 and 2^31 - 1.\nThere is no division by zero.",
    examples: [
      { input: "3+2*2\n", explanation: "3 + 4 = 7." },
      { input: " 3/2 \n", explanation: "1." },
      { input: " 3+5 / 2 \n", explanation: "3 + 2 = 5." },
    ],
    solve(input) {
      const s = lines(input)[0];
      const st = [];
      let num = 0;
      let op = "+";
      for (let i = 0; i <= s.length; i++) {
        const c = s[i];
        if (c >= "0" && c <= "9") num = num * 10 + (c.charCodeAt(0) - 48);
        if ((c && "+-*/".includes(c)) || i === s.length) {
          if (op === "+") st.push(num);
          else if (op === "-") st.push(-num);
          else if (op === "*") st.push(st.pop() * num);
          else st.push(Math.trunc(st.pop() / num));
          op = c;
          num = 0;
        }
      }
      return String(st.reduce((a, b) => a + b, 0));
    },
    gen(r, i) {
      for (;;) {
        const terms = r.int(1, i < 3 ? 4 : 40);
        let s = String(r.int(0, 100));
        for (let k = 1; k < terms; k++) {
          const op = r.pick(["+", "-", "*", "/"]);
          const n = op === "/" ? r.int(1, 9) : op === "*" ? r.int(0, 9) : r.int(0, 1000);
          s += (r.bool(0.3) ? " " : "") + op + (r.bool(0.3) ? " " : "") + n;
        }
        const v = Number(this.solve(`${s}\n`));
        if (Math.abs(v) < 2 ** 31) return `${s}\n`;
      }
    },
  },
  {
    key: "combination-sum",
    title: "Combinations Reaching a Target",
    topic: "Backtracking",
    tags: ["recursion", "arrays"],
    statement: `Given distinct positive candidate numbers and a target, list every combination of candidates (each candidate may be used any number of times) that adds up to the target. Two combinations are the same if they use the same numbers the same number of times.

Input
The first line has n and target. The second line has the n candidates.

Output
Print the number of combinations. Then print each combination with its numbers in non-decreasing order, one per line, with the combinations in dictionary order (compare number by number).`,
    constraints: "1 ≤ n ≤ 30\n2 ≤ candidate ≤ 40\n1 ≤ target ≤ 40\nThere are fewer than 150 combinations.",
    examples: [
      { input: "4 7\n2 3 6 7\n", explanation: "2 2 3 and 7." },
      { input: "3 8\n2 3 5\n", explanation: "2 2 2 2, 2 3 3, 3 5." },
      { input: "1 1\n2\n", explanation: "Nothing adds up to 1." },
    ],
    solve(input) {
      const ls = lines(input);
      const [, t] = nums(ls[0]);
      const c = nums(ls[1]).sort((a, b) => a - b);
      const out = [];
      const go = (start, left, path) => {
        if (left === 0) return out.push(path.join(" "));
        for (let i = start; i < c.length && c[i] <= left; i++) go(i, left - c[i], [...path, c[i]]);
      };
      go(0, t, []);
      return [out.length, ...out].join("\n");
    },
    gen(r) {
      for (;;) {
        const n = r.int(1, 8);
        const c = r.distinct(n, 2, 40);
        const t = r.int(1, 40);
        const out = this.solve(`${n} ${t}\n${c.join(" ")}\n`);
        if (Number(out.split("\n")[0]) < 150) return `${n} ${t}\n${c.join(" ")}\n`;
      }
    },
  },
  {
    key: "word-break",
    title: "Split Text Into Dictionary Words",
    topic: "Dynamic Programming",
    tags: ["strings", "trie"],
    statement: `Can the string be split into a sequence of one or more dictionary words? Dictionary words may be reused.

Input
The first line has s. The second line has n, and the third line has the n dictionary words.

Output
Print true or false.`,
    constraints: "1 ≤ |s| ≤ 300\n1 ≤ n ≤ 1000\n1 ≤ word length ≤ 20\nLowercase letters only.",
    examples: [
      { input: "leetcode\n2\nleet code\n", explanation: '"leet" + "code".' },
      { input: "applepenapple\n2\napple pen\n", explanation: "apple + pen + apple." },
      { input: "catsandog\n5\ncats dog sand and cat\n", explanation: "No split works." },
    ],
    solve(input) {
      const ls = lines(input);
      const s = ls[0].trim();
      const dict = new Set(words(ls[2]));
      const ok = new Array(s.length + 1).fill(false);
      ok[0] = true;
      for (let i = 1; i <= s.length; i++) for (let j = Math.max(0, i - 20); j < i && !ok[i]; j++) if (ok[j] && dict.has(s.slice(j, i))) ok[i] = true;
      return yesNo(ok[s.length]);
    },
    gen(r, i) {
      const dict = [...new Set(Array.from({ length: r.int(1, 30) }, () => r.str(r.int(1, 5), "ab")))];
      let s = "";
      while (s.length < (i < 3 ? 6 : 250)) s += r.pick(dict);
      s = s.slice(0, 300);
      if (i % 2) s = s.slice(0, -1) + "c";
      return `${s}\n${dict.length}\n${dict.join(" ")}\n`;
    },
  },
  {
    key: "rotate-array",
    title: "Rotate an Array Right",
    topic: "Arrays",
    tags: ["two pointers", "in-place"],
    statement: `Shift every element of the array k places to the right; elements that fall off the end wrap around to the front. Try to use O(1) extra memory.

Input
The first line has n and k. The second line has n integers.

Output
Print the rotated array on one line.`,
    constraints: "1 ≤ n ≤ 10^4\n0 ≤ k ≤ 10^5\n-2^31 ≤ value < 2^31",
    examples: [
      { input: "7 3\n1 2 3 4 5 6 7\n", explanation: "5 6 7 1 2 3 4." },
      { input: "4 2\n-1 -100 3 99\n", explanation: "3 99 -1 -100." },
    ],
    solve(input) {
      const ls = lines(input);
      const [n, k0] = nums(ls[0]);
      const a = nums(ls[1]);
      const k = k0 % n;
      const rev = (l, r) => {
        while (l < r) [a[l], a[r]] = [a[r], a[l]], l++, r--;
      };
      rev(0, n - 1);
      rev(0, k - 1);
      rev(k, n - 1);
      return a.join(" ");
    },
    brute(input) {
      const ls = lines(input);
      const [n, k] = nums(ls[0]);
      const a = nums(ls[1]);
      return a.map((_, i) => a[(((i - k) % n) + n) % n]).join(" ");
    },
    gen(r, i) {
      const n = i < 3 ? r.int(1, 5) : r.int(5, 2500);
      return `${n} ${r.int(0, 100000)}\n${r.arr(n, -2147483648, 2147483647).join(" ")}\n`;
    },
  },
  {
    key: "happy-number",
    title: "Happy Number",
    topic: "Math",
    tags: ["hashing", "cycle detection"],
    statement: `Repeatedly replace a number with the sum of the squares of its digits. The number is happy if this process reaches 1; otherwise it loops forever without reaching 1. Decide whether n is happy.

Input
One line with n.

Output
Print true or false.`,
    constraints: "1 ≤ n < 2^31",
    examples: [
      { input: "19\n", explanation: "19 → 82 → 68 → 100 → 1." },
      { input: "2\n", explanation: "2 falls into a loop." },
    ],
    solve(input) {
      const step = (x) => [...String(x)].reduce((s, d) => s + d * d, 0);
      let slow = Number(lines(input)[0]);
      let fast = step(slow);
      while (fast !== 1 && slow !== fast) (slow = step(slow)), (fast = step(step(fast)));
      return yesNo(fast === 1);
    },
    brute(input) {
      const seen = new Set();
      let x = Number(lines(input)[0]);
      while (x !== 1 && !seen.has(x)) seen.add(x), (x = [...String(x)].reduce((s, d) => s + d * d, 0));
      return yesNo(x === 1);
    },
    edge: ["1\n", "7\n", "2147483647\n"],
    gen: (r, i) => `${i % 2 ? r.int(1, 1000) : r.int(1, 2147483647)}\n`,
  },
  {
    key: "reverse-words-in-a-string",
    title: "Reverse the Words",
    topic: "Strings",
    tags: ["two pointers"],
    statement: `Reverse the order of the words in a line. Words are separated by one or more spaces, and the line may have spaces at the start or end. Print the words in reverse order separated by single spaces, with no leading or trailing spaces.

Input
One line of text containing at least one word.

Output
Print the reversed line.`,
    constraints: "1 ≤ length ≤ 10^4\nWords contain letters and digits.",
    examples: [
      { input: "the sky is blue\n", explanation: "blue is sky the." },
      { input: "  hello world  \n", explanation: "world hello." },
      { input: "a good   example\n", explanation: "example good a." },
    ],
    solve: (input) => words(lines(input)[0]).reverse().join(" "),
    gen(r) {
      const ws = Array.from({ length: r.int(1, 300) }, () => r.str(r.int(1, 8), "abcxyz019"));
      return `${" ".repeat(r.int(0, 3))}${ws.map((w) => w + " ".repeat(r.int(1, 3))).join("").trimEnd()}${" ".repeat(r.int(0, 3))}\n`;
    },
  },
  {
    key: "longest-increasing-subsequence",
    title: "Longest Increasing Subsequence",
    topic: "Dynamic Programming",
    tags: ["binary search"],
    statement: `A subsequence keeps some elements of the array in their original order. Find the length of the longest subsequence whose values strictly increase. Aim for O(n log n).

Input
The first line has n. The second line has n integers.

Output
Print the length.`,
    constraints: "1 ≤ n ≤ 2500\n-10^4 ≤ value ≤ 10^4",
    examples: [
      { input: "8\n10 9 2 5 3 7 101 18\n", explanation: "2 3 7 101." },
      { input: "6\n0 1 0 3 2 3\n", explanation: "0 1 2 3." },
      { input: "7\n7 7 7 7 7 7 7\n", explanation: "Equal values don't increase." },
    ],
    solve(input) {
      const tails = [];
      for (const x of readArray(input)) {
        let lo = 0;
        let hi = tails.length;
        while (lo < hi) {
          const m = (lo + hi) >> 1;
          if (tails[m] < x) lo = m + 1;
          else hi = m;
        }
        tails[lo] = x;
      }
      return String(tails.length);
    },
    brute(input) {
      const a = readArray(input);
      const d = a.map(() => 1);
      for (let i = 0; i < a.length; i++) for (let j = 0; j < i; j++) if (a[j] < a[i]) d[i] = Math.max(d[i], d[j] + 1);
      return String(Math.max(...d));
    },
    gen: (r, i) => arrayInput(r.arr(i < 3 ? r.int(1, 6) : r.int(10, 2500), i % 2 ? 0 : -10000, i % 2 ? 20 : 10000)),
  },
  {
    key: "longest-valid-parentheses",
    title: "Longest Balanced Bracket Substring",
    topic: "Stack",
    tags: ["dynamic programming", "strings"],
    statement: `Find the length of the longest contiguous part of a string of round brackets that is balanced.

Input
One line with the string (it may be empty).

Output
Print the length.`,
    constraints: "0 ≤ length ≤ 3 × 10^4",
    examples: [
      { input: "(()\n", explanation: '"()" has length 2.' },
      { input: ")()())\n", explanation: '"()()" has length 4.' },
      { input: "\n", explanation: "Empty string: 0." },
    ],
    solve(input) {
      const s = lines(input)[0].trim();
      const st = [-1];
      let best = 0;
      for (let i = 0; i < s.length; i++) {
        if (s[i] === "(") st.push(i);
        else {
          st.pop();
          if (!st.length) st.push(i);
          else best = Math.max(best, i - st[st.length - 1]);
        }
      }
      return String(best);
    },
    brute(input) {
      const s = lines(input)[0].trim();
      let best = 0;
      for (let i = 0; i < s.length; i++) {
        let bal = 0;
        for (let j = i; j < s.length; j++) {
          bal += s[j] === "(" ? 1 : -1;
          if (bal < 0) break;
          if (bal === 0) best = Math.max(best, j - i + 1);
        }
      }
      return String(best);
    },
    gen: (r, i) => `${r.str(i < 3 ? r.int(1, 8) : r.int(20, i % 2 ? 2000 : 15000), "()")}\n`,
  },
  {
    key: "binary-tree-maximum-path-sum",
    title: "Maximum Path Sum in a Binary Tree",
    topic: "Trees",
    tags: ["dfs", "dynamic programming"],
    statement: `A path in a binary tree is a sequence of nodes where each pair of neighbours is joined by an edge, and no node appears twice. The path does not have to pass through the root. Find the largest sum of node values on any non-empty path.

Input
One line with the tree in level order: node values separated by spaces, with N marking a missing child. For example "1 2 3 N 4" is a root 1 with children 2 and 3, where 2 has a right child 4.

Output
Print the largest path sum.`,
    constraints: "1 ≤ nodes ≤ 3000\n-1000 ≤ value ≤ 1000",
    examples: [
      { input: "1 2 3\n", explanation: "2 → 1 → 3 = 6." },
      { input: "-10 9 20 N N 15 7\n", explanation: "15 → 20 → 7 = 42." },
    ],
    solve(input) {
      const root = buildTree(words(lines(input)[0]));
      let best = -Infinity;
      const go = (n) => {
        if (!n) return 0;
        const l = Math.max(0, go(n.left));
        const r = Math.max(0, go(n.right));
        best = Math.max(best, n.val + l + r);
        return n.val + Math.max(l, r);
      };
      go(root);
      return String(best);
    },
    gen(r, i) {
      const t = randomTree(r, i < 3 ? r.int(1, 5) : r.int(10, 1500), -1000, i % 2 ? 1000 : 50);
      return `${treeTokens(t).join(" ")}\n`;
    },
  },
];
