import { lines, nums, words, readArray, arrayInput, grid, numGrid, gridInput, yesNo } from "../lib.mjs";

const ROMAN = [
  [1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"],
  [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"],
];
export const toRoman = (n) => {
  let s = "";
  for (const [v, r] of ROMAN) while (n >= v) (s += r), (n -= v);
  return s;
};

export default [
  {
    key: "koko-eating-bananas",
    title: "Minimum Eating Speed",
    topic: "Binary Search",
    tags: ["binary search on answer"],
    statement: `There are n piles of sweets. Each hour you choose one pile and eat up to k sweets from it (if the pile has fewer, you finish it and wait out the rest of the hour). Find the smallest whole number k that lets you finish every pile within h hours.

Input
The first line has n and h. The second line has the n pile sizes.

Output
Print the smallest k.`,
    constraints: "1 ≤ n ≤ 10^4\nn ≤ h ≤ 10^9\n1 ≤ pile ≤ 10^9",
    examples: [
      { input: "4 8\n3 6 7 11\n", explanation: "At k = 4 it takes 1+2+2+3 = 8 hours." },
      { input: "5 5\n30 11 23 4 20\n", explanation: "One hour per pile needs k = 30." },
    ],
    solve(input) {
      const ls = lines(input);
      const [, h] = nums(ls[0]);
      const p = nums(ls[1]);
      let lo = 1;
      let hi = Math.max(...p);
      while (lo < hi) {
        const k = Math.floor((lo + hi) / 2);
        let t = 0;
        for (const x of p) t += Math.ceil(x / k);
        if (t <= h) hi = k;
        else lo = k + 1;
      }
      return String(lo);
    },
    brute(input) {
      const ls = lines(input);
      const [, h] = nums(ls[0]);
      const p = nums(ls[1]);
      if (Math.max(...p) > 5000) return this.solve(input);
      for (let k = 1; ; k++) if (p.reduce((t, x) => t + Math.ceil(x / k), 0) <= h) return String(k);
    },
    gen(r, i) {
      const n = i < 3 ? r.int(1, 5) : r.int(10, 2000);
      const big = i % 2 ? 1000000000 : 3000;
      const p = r.arr(n, 1, big);
      return `${n} ${r.int(n, n * 4)}\n${p.join(" ")}\n`;
    },
  },
  {
    key: "meeting-rooms-ii",
    title: "Minimum Meeting Rooms",
    topic: "Intervals",
    tags: ["sorting", "heap", "sweep line"],
    statement: `Each meeting runs over the half-open time range [start, end): a meeting ending at time t and another starting at t can share a room. Find the fewest rooms needed to hold all meetings.

Input
The first line has n. Each of the next n lines has start and end.

Output
Print the number of rooms.`,
    constraints: "1 ≤ n ≤ 10^4\n0 ≤ start < end ≤ 10^6",
    examples: [
      { input: "3\n0 30\n5 10\n15 20\n", explanation: "The long meeting overlaps both short ones." },
      { input: "2\n7 10\n2 4\n", explanation: "No overlap." },
    ],
    solve(input) {
      const ls = lines(input);
      const n = Number(ls[0]);
      const ev = [];
      for (let i = 1; i <= n; i++) {
        const [s, e] = nums(ls[i]);
        ev.push([s, 1], [e, -1]);
      }
      ev.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      let cur = 0;
      let best = 0;
      for (const [, d] of ev) (cur += d), (best = Math.max(best, cur));
      return String(best);
    },
    brute(input) {
      const ls = lines(input);
      const n = Number(ls[0]);
      const iv = [];
      for (let i = 1; i <= n; i++) iv.push(nums(ls[i]));
      let best = 0;
      for (const [t] of iv) best = Math.max(best, iv.filter(([s, e]) => s <= t && t < e).length);
      return String(best);
    },
    gen(r, i) {
      const n = i < 3 ? r.int(1, 5) : r.int(10, 1500);
      const span = i % 2 ? 50 : 1000000;
      return `${n}\n${Array.from({ length: n }, () => {
        const s = r.int(0, span - 1);
        return `${s} ${r.int(s + 1, Math.min(span, s + Math.max(2, span / 10)))}`;
      }).join("\n")}\n`;
    },
  },
  {
    key: "valid-palindrome",
    title: "Palindrome After Cleaning",
    topic: "Two Pointers",
    tags: ["strings"],
    statement: `Ignore everything in a sentence except letters and digits, and treat upper and lower case letters as the same. Does what remains read the same forwards and backwards?

Input
One line of text (it may contain spaces and punctuation, and may contain no letters or digits at all).

Output
Print true or false. Text with no letters or digits counts as a palindrome.`,
    constraints: "1 ≤ length ≤ 10^4\nPrintable ASCII characters.",
    examples: [
      { input: "A man, a plan, a canal: Panama\n", explanation: '"amanaplanacanalpanama" reads the same both ways.' },
      { input: "race a car\n", explanation: '"raceacar" does not.' },
    ],
    solve(input) {
      const s = lines(input)[0].toLowerCase().replace(/[^a-z0-9]/g, "");
      return yesNo(s === [...s].reverse().join(""));
    },
    edge: [" \n", ".,\n"],
    gen(r, i) {
      const alpha = "abcAB01 ,.:!";
      if (i % 2) {
        const half = r.str(r.int(0, 300), alpha);
        return `${half}${r.bool() ? r.pick([..."aB1"]) : ""}${[...half].reverse().join("")}\n`.replace(/^\s+/, "x");
      }
      return `${r.str(r.int(1, 400), alpha).replace(/^ /, "x")}\n`;
    },
  },
  {
    key: "string-compression",
    title: "Run-Length Compression",
    topic: "Strings",
    tags: ["two pointers"],
    statement: `Compress a string by replacing each run of the same character with the character followed by the run's length. Runs of length 1 are written as the character alone. For example "aabcccccaaa" becomes "a2bc5a3".

Input
One line with the string s.

Output
Print the compressed string.`,
    constraints: "1 ≤ |s| ≤ 10^4\ns contains lowercase letters, digits and symbols !@#$%.",
    examples: [
      { input: "aabcccccaaa\n", explanation: "a2 b c5 a3." },
      { input: "abc\n", explanation: "No runs longer than 1." },
    ],
    solve(input) {
      const s = lines(input)[0].trim();
      let out = "";
      for (let i = 0; i < s.length; ) {
        let j = i;
        while (j < s.length && s[j] === s[i]) j++;
        out += s[i] + (j - i > 1 ? j - i : "");
        i = j;
      }
      return out;
    },
    gen(r, i) {
      let s = "";
      while (s.length < (i < 3 ? 5 : 3000)) s += r.pick([..."abz!#"]).repeat(r.bool(0.3) ? r.int(1, 30) : r.int(1, 3));
      return `${s}\n`;
    },
  },
  {
    key: "longest-consecutive-sequence",
    title: "Longest Run of Consecutive Numbers",
    topic: "Hashing",
    tags: ["arrays", "union find"],
    statement: `Find the length of the longest set of values that are consecutive integers (like 4, 5, 6, 7), taken from anywhere in the unsorted array. Aim for O(n) time.

Input
The first line has n. The second line has n integers (n may be 0, with an empty second line).

Output
Print the length.`,
    constraints: "0 ≤ n ≤ 10^4\n-10^9 ≤ value ≤ 10^9",
    examples: [
      { input: "6\n100 4 200 1 3 2\n", explanation: "1 2 3 4." },
      { input: "10\n0 3 7 2 5 8 4 6 0 1\n", explanation: "0 through 8." },
    ],
    solve(input) {
      const s = new Set(readArray(input));
      let best = 0;
      for (const x of s)
        if (!s.has(x - 1)) {
          let y = x;
          while (s.has(y + 1)) y++;
          best = Math.max(best, y - x + 1);
        }
      return String(best);
    },
    brute(input) {
      const a = [...new Set(readArray(input))].sort((x, y) => x - y);
      let best = a.length ? 1 : 0;
      let cur = 1;
      for (let i = 1; i < a.length; i++) (cur = a[i] === a[i - 1] + 1 ? cur + 1 : 1), (best = Math.max(best, cur));
      return String(best);
    },
    edge: ["0\n\n"],
    gen: (r, i) => arrayInput(r.arr(i < 3 ? r.int(1, 6) : r.int(10, 3000), i % 2 ? -1000 : -1000000000, i % 2 ? 1000 : 1000000000)),
  },
  {
    key: "move-zeroes",
    title: "Move Zeros to the End",
    topic: "Two Pointers",
    tags: ["arrays", "in-place"],
    statement: `Move every 0 in the array to the end while keeping the other values in their original order. Do it in place.

Input
The first line has n. The second line has n integers.

Output
Print the rearranged array on one line.`,
    constraints: "1 ≤ n ≤ 10^4\n-2^31 ≤ value < 2^31",
    examples: [
      { input: "5\n0 1 0 3 12\n", explanation: "1 3 12 0 0." },
      { input: "1\n0\n", explanation: "0." },
    ],
    solve(input) {
      const a = readArray(input);
      const nz = a.filter((x) => x !== 0);
      return [...nz, ...new Array(a.length - nz.length).fill(0)].join(" ");
    },
    gen: (r, i) => arrayInput(Array.from({ length: i < 3 ? r.int(1, 6) : r.int(10, 2500) }, () => (r.bool(0.4) ? 0 : r.int(-1000000, 1000000)))),
  },
  {
    key: "kth-largest-element-in-an-array",
    title: "Kth Largest Element",
    topic: "Heap",
    tags: ["quickselect", "sorting"],
    statement: `Find the k-th largest value in the array, counting repeats (so in 3 3 2, the 2nd largest is 3). Try to do better than sorting.

Input
The first line has n and k. The second line has n integers.

Output
Print the k-th largest value.`,
    constraints: "1 ≤ k ≤ n ≤ 10^4\n-10^4 ≤ value ≤ 10^4",
    examples: [
      { input: "6 2\n3 2 1 5 6 4\n", explanation: "Sorted descending: 6 5 … so 5." },
      { input: "9 4\n3 2 3 1 2 4 5 5 6\n", explanation: "6 5 5 4 … so 4." },
    ],
    solve(input) {
      const ls = lines(input);
      const [, k] = nums(ls[0]);
      const cnt = new Map();
      for (const x of nums(ls[1])) cnt.set(x, (cnt.get(x) || 0) + 1);
      let left = k;
      for (const v of [...cnt.keys()].sort((a, b) => b - a)) if ((left -= cnt.get(v)) <= 0) return String(v);
      return "";
    },
    brute(input) {
      const ls = lines(input);
      const [, k] = nums(ls[0]);
      return String(nums(ls[1]).sort((a, b) => b - a)[k - 1]);
    },
    gen(r, i) {
      const n = i < 3 ? r.int(1, 6) : r.int(10, 3000);
      return `${n} ${r.int(1, n)}\n${r.arr(n, -10000, 10000).join(" ")}\n`;
    },
  },
  {
    key: "sort-colors",
    title: "Sort Three Colours",
    topic: "Two Pointers",
    tags: ["dutch national flag", "in-place"],
    statement: `An array holds only the values 0, 1 and 2 (three colours). Sort it in place in a single pass, without using a library sort or counting first.

Input
The first line has n. The second line has n values, each 0, 1 or 2.

Output
Print the sorted array on one line.`,
    constraints: "1 ≤ n ≤ 10^4",
    examples: [
      { input: "6\n2 0 2 1 1 0\n", explanation: "0 0 1 1 2 2." },
      { input: "3\n2 0 1\n", explanation: "0 1 2." },
    ],
    solve(input) {
      const a = readArray(input);
      let lo = 0;
      let mid = 0;
      let hi = a.length - 1;
      while (mid <= hi) {
        if (a[mid] === 0) [a[lo], a[mid]] = [a[mid], a[lo]], lo++, mid++;
        else if (a[mid] === 1) mid++;
        else [a[mid], a[hi]] = [a[hi], a[mid]], hi--;
      }
      return a.join(" ");
    },
    brute: (input) => readArray(input).sort((a, b) => a - b).join(" "),
    gen: (r, i) => arrayInput(r.arr(i < 3 ? r.int(1, 6) : r.int(10, 4000), 0, 2)),
  },
  {
    key: "min-stack",
    title: "Stack With Minimum",
    topic: "Stack",
    tags: ["design"],
    statement: `Build a stack that also reports its smallest value in constant time. Operations:
- "push x": put x on top.
- "pop": remove the top value.
- "top": print the top value.
- "min": print the smallest value currently in the stack.

Input
The first line has q. Each of the next q lines is one operation. "pop", "top" and "min" are only used when the stack is not empty.

Output
Print one line for each "top" and "min".`,
    constraints: "1 ≤ q ≤ 10^4\n-2^31 ≤ x < 2^31",
    examples: [{ input: "8\npush -2\npush 0\npush -3\nmin\npop\ntop\nmin\npush 5\n", explanation: "-3, then 0, then -2." }],
    solve(input) {
      const ls = lines(input);
      const q = Number(ls[0]);
      const st = [];
      const mins = [];
      const out = [];
      for (let i = 1; i <= q; i++) {
        const [op, x] = words(ls[i]);
        if (op === "push") {
          const v = Number(x);
          st.push(v);
          mins.push(mins.length ? Math.min(v, mins[mins.length - 1]) : v);
        } else if (op === "pop") st.pop(), mins.pop();
        else if (op === "top") out.push(st[st.length - 1]);
        else out.push(mins[mins.length - 1]);
      }
      return out.join("\n");
    },
    gen(r, i) {
      const q = i < 2 ? r.int(2, 8) : r.int(50, 3000);
      const ops = [];
      let size = 0;
      for (let j = 0; j < q; j++) {
        if (!size || r.bool(0.45)) ops.push(`push ${r.int(-2147483648, 2147483647)}`), size++;
        else {
          const op = r.pick(["pop", "top", "min", "min"]);
          ops.push(op);
          if (op === "pop") size--;
        }
      }
      ops.push(size ? "min" : "push 1");
      return `${ops.length}\n${ops.join("\n")}\n`;
    },
  },
  {
    key: "house-robber",
    title: "Non-Adjacent Maximum Sum",
    topic: "Dynamic Programming",
    tags: ["arrays"],
    statement: `Houses stand in a row, each holding some money. You may take money from any houses, but never from two houses that are next to each other. Find the most money you can take.

Input
The first line has n. The second line has n non-negative integers.

Output
Print the largest total.`,
    constraints: "1 ≤ n ≤ 10^4\n0 ≤ value ≤ 400",
    examples: [
      { input: "4\n1 2 3 1\n", explanation: "Houses 1 and 3: 1 + 3 = 4." },
      { input: "5\n2 7 9 3 1\n", explanation: "2 + 9 + 1 = 12." },
    ],
    solve(input) {
      let a = 0;
      let b = 0;
      for (const x of readArray(input)) [a, b] = [b, Math.max(b, a + x)];
      return String(b);
    },
    brute(input) {
      const v = readArray(input);
      if (v.length > 16) return this.solve(input);
      let best = 0;
      for (let m = 0; m < 1 << v.length; m++) {
        if (m & (m >> 1)) continue;
        let s = 0;
        for (let i = 0; i < v.length; i++) if (m & (1 << i)) s += v[i];
        best = Math.max(best, s);
      }
      return String(best);
    },
    gen: (r, i) => arrayInput(r.arr(i < 6 ? r.int(1, 14) : r.int(20, 4000), 0, 400)),
  },
  {
    key: "course-schedule-ii",
    title: "Course Order",
    topic: "Graphs",
    tags: ["topological sort"],
    statement: `There are n courses numbered 0 to n-1. Each requirement "a b" means course b must be taken before course a. Print an order in which every course can be taken. Among all valid orders, print the one that is smallest when compared position by position (always take the lowest-numbered course that is available).

Input
The first line has n and m. Each of the next m lines has a requirement "a b".

Output
Print the order on one line, or -1 if no order exists.`,
    constraints: "1 ≤ n ≤ 2000\n0 ≤ m ≤ 5000",
    examples: [
      { input: "4 4\n1 0\n2 0\n3 1\n3 2\n", explanation: "0 first, then 1 and 2, then 3." },
      { input: "2 2\n0 1\n1 0\n", explanation: "Circular requirement." },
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
      const heap = [];
      const push = (x) => {
        heap.push(x);
        let i = heap.length - 1;
        while (i && heap[(i - 1) >> 1] > heap[i]) [heap[i], heap[(i - 1) >> 1]] = [heap[(i - 1) >> 1], heap[i]], (i = (i - 1) >> 1);
      };
      const pop = () => {
        const top = heap[0];
        const last = heap.pop();
        if (heap.length) {
          heap[0] = last;
          let i = 0;
          for (;;) {
            let s = i;
            for (const c of [2 * i + 1, 2 * i + 2]) if (c < heap.length && heap[c] < heap[s]) s = c;
            if (s === i) break;
            [heap[i], heap[s]] = [heap[s], heap[i]];
            i = s;
          }
        }
        return top;
      };
      indeg.forEach((d, i) => d === 0 && push(i));
      const order = [];
      while (heap.length) {
        const u = pop();
        order.push(u);
        for (const v of adj[u]) if (--indeg[v] === 0) push(v);
      }
      return order.length === n ? order.join(" ") : "-1";
    },
    gen(r, i) {
      const n = i < 2 ? r.int(1, 5) : r.int(5, 1500);
      const m = r.int(0, Math.min(5000, n * 2));
      const pos = new Map(r.shuffle([...Array(n).keys()]).map((v, k) => [v, k]));
      const edges = [];
      for (let j = 0; j < m; j++) {
        let a = r.int(0, n - 1);
        let b = r.int(0, n - 1);
        if (a === b) continue;
        if (i % 3 && pos.get(a) < pos.get(b)) [a, b] = [b, a];
        edges.push(`${a} ${b}`);
      }
      return `${n} ${edges.length}\n${edges.join("\n")}\n`;
    },
  },
  {
    key: "asteroid-collision",
    title: "Colliding Rocks",
    topic: "Stack",
    tags: ["simulation"],
    statement: `Rocks fly along a line. Each value's size is its absolute value; positive means moving right, negative means moving left. All move at the same speed. When a right-moving rock meets a left-moving rock, the smaller one is destroyed; if they are the same size, both are. Rocks moving in the same direction never meet. Find what remains after all collisions.

Input
The first line has n. The second line has n non-zero integers.

Output
Print the remaining rocks in order on one line, or "none" if nothing remains.`,
    constraints: "2 ≤ n ≤ 10^4\n-1000 ≤ value ≤ 1000, value ≠ 0",
    examples: [
      { input: "3\n5 10 -5\n", explanation: "10 destroys -5." },
      { input: "2\n8 -8\n", explanation: "Equal sizes destroy each other." },
      { input: "3\n10 2 -5\n", explanation: "-5 destroys 2, then 10 destroys -5." },
    ],
    solve(input) {
      const st = [];
      for (const x of readArray(input)) {
        let alive = true;
        while (alive && x < 0 && st.length && st[st.length - 1] > 0) {
          const top = st[st.length - 1];
          if (top < -x) st.pop();
          else {
            if (top === -x) st.pop();
            alive = false;
          }
        }
        if (alive) st.push(x);
      }
      return st.length ? st.join(" ") : "none";
    },
    gen: (r, i) => arrayInput(Array.from({ length: i < 3 ? r.int(2, 6) : r.int(10, 3000) }, () => r.int(1, i % 2 ? 5 : 1000) * (r.bool() ? 1 : -1))),
  },
  {
    key: "coin-change",
    title: "Fewest Coins",
    topic: "Dynamic Programming",
    tags: ["unbounded knapsack"],
    statement: `You have unlimited coins of each given value. Find the fewest coins that add up to exactly the amount, or -1 if it can't be done.

Input
The first line has n (number of coin values) and amount. The second line has the n coin values.

Output
Print the fewest number of coins, or -1.`,
    constraints: "1 ≤ n ≤ 12\n1 ≤ coin ≤ 2^31 - 1\n0 ≤ amount ≤ 10^4",
    examples: [
      { input: "3 11\n1 2 5\n", explanation: "5 + 5 + 1." },
      { input: "1 3\n2\n", explanation: "3 can't be made from 2s." },
      { input: "1 0\n1\n", explanation: "Zero coins make 0." },
    ],
    solve(input) {
      const ls = lines(input);
      const [, amt] = nums(ls[0]);
      const coins = nums(ls[1]);
      const dp = new Array(amt + 1).fill(Infinity);
      dp[0] = 0;
      for (let a = 1; a <= amt; a++) for (const c of coins) if (c <= a && dp[a - c] + 1 < dp[a]) dp[a] = dp[a - c] + 1;
      return String(dp[amt] === Infinity ? -1 : dp[amt]);
    },
    gen(r, i) {
      const n = r.int(1, 12);
      const coins = r.distinct(n, 1, i % 3 === 0 ? 30 : 500);
      return `${n} ${r.int(0, i < 4 ? 50 : 10000)}\n${coins.join(" ")}\n`;
    },
  },
  {
    key: "generate-parentheses",
    title: "All Balanced Bracket Strings",
    topic: "Backtracking",
    tags: ["recursion", "strings"],
    statement: `List every balanced string made of n pairs of round brackets.

Input
One line with n.

Output
Print the number of strings, then each string on its own line in dictionary order, where "(" comes before ")".`,
    constraints: "1 ≤ n ≤ 7",
    examples: [
      { input: "3\n", explanation: "Five strings." },
      { input: "1\n", explanation: "Just ()." },
    ],
    solve(input) {
      const n = Number(lines(input)[0]);
      const out = [];
      const go = (s, open, close) => {
        if (s.length === 2 * n) return out.push(s);
        if (open < n) go(s + "(", open + 1, close);
        if (close < open) go(s + ")", open, close + 1);
      };
      go("", 0, 0);
      return [out.length, ...out].join("\n");
    },
    edge: ["2\n", "4\n", "5\n", "6\n", "7\n"],
    gen: (r) => `${r.int(1, 7)}\n`,
  },
  {
    key: "word-ladder",
    title: "Shortest Word Ladder",
    topic: "Graphs",
    tags: ["bfs", "strings"],
    statement: `Turn a start word into an end word by changing one letter at a time. Every word you pass through after the start must be in the dictionary (the end word too). Find the number of words in the shortest such ladder, counting both the start and the end word, or 0 if it is impossible.

Input
The first line has the start word, the end word and n. The second line has the n dictionary words. All words have the same length.

Output
Print the ladder length, or 0.`,
    constraints: "1 ≤ word length ≤ 8\n1 ≤ n ≤ 3000\nThe start and end words differ.",
    examples: [
      { input: "hit cog 6\nhot dot dog lot log cog\n", explanation: "hit → hot → dot → dog → cog." },
      { input: "hit cog 5\nhot dot dog lot log\n", explanation: "cog isn't in the dictionary." },
    ],
    solve(input) {
      const ls = lines(input);
      const [start, end] = words(ls[0]);
      const dict = new Set(words(ls[1]));
      if (!dict.has(end)) return "0";
      let frontier = [start];
      const seen = new Set([start]);
      for (let depth = 1; frontier.length; depth++) {
        const next = [];
        for (const w of frontier) {
          if (w === end) return String(depth);
          for (let i = 0; i < w.length; i++)
            for (let c = 97; c < 123; c++) {
              const t = w.slice(0, i) + String.fromCharCode(c) + w.slice(i + 1);
              if (dict.has(t) && !seen.has(t)) seen.add(t), next.push(t);
            }
        }
        frontier = next;
      }
      return "0";
    },
    gen(r, i) {
      const L = r.int(2, 4);
      const alpha = "abcde".slice(0, r.int(2, 5));
      const n = i < 2 ? r.int(1, 5) : r.int(10, 400);
      const dict = new Set(Array.from({ length: n }, () => r.str(L, alpha)));
      const start = r.str(L, alpha);
      let end = r.bool(0.8) ? r.pick([...dict]) : r.str(L, alpha);
      if (end === start) end = start.slice(0, -1) + (start.endsWith("a") ? "b" : "a");
      return `${start} ${end} ${dict.size}\n${[...dict].join(" ")}\n`;
    },
  },
  {
    key: "climbing-stairs",
    title: "Ways to Climb Stairs",
    topic: "Dynamic Programming",
    tags: ["fibonacci"],
    statement: `You climb a staircase of n steps, taking either 1 or 2 steps at a time. How many different ways can you reach the top?

Input
One line with n.

Output
Print the number of ways.`,
    constraints: "1 ≤ n ≤ 45",
    examples: [
      { input: "2\n", explanation: "1+1 or 2." },
      { input: "3\n", explanation: "1+1+1, 1+2, 2+1." },
    ],
    solve(input) {
      const n = Number(lines(input)[0]);
      let a = 1;
      let b = 1;
      for (let i = 2; i <= n; i++) [a, b] = [b, a + b];
      return String(b);
    },
    edge: ["1\n", "45\n"],
    gen: (r) => `${r.int(1, 45)}\n`,
  },
  {
    key: "valid-anagram",
    title: "Are They Anagrams?",
    topic: "Hashing",
    tags: ["strings", "counting"],
    statement: `Decide whether string t is a rearrangement of the letters of string s.

Input
Two lines: s, then t.

Output
Print true or false.`,
    constraints: "1 ≤ |s|, |t| ≤ 5 × 10^4\nLowercase letters only.",
    examples: [
      { input: "anagram\nnagaram\n", explanation: "Same letters." },
      { input: "rat\ncar\n", explanation: "Different letters." },
    ],
    solve(input) {
      const [s, t] = lines(input).map((x) => x.trim());
      return yesNo(s.length === t.length && [...s].sort().join("") === [...t].sort().join(""));
    },
    gen(r, i) {
      const s = r.str(i < 3 ? r.int(1, 6) : r.int(10, 8000), "abcd");
      let t = r.shuffle([...s]).join("");
      if (i % 2) t = t.slice(0, -1) + (t.endsWith("a") ? "b" : "a");
      if (i % 5 === 4) t += "a";
      return `${s}\n${t}\n`;
    },
  },
  {
    key: "merge-sorted-array",
    title: "Merge Two Sorted Arrays",
    topic: "Two Pointers",
    tags: ["arrays", "sorting"],
    statement: `Two arrays are each sorted in non-decreasing order. Merge them into a single sorted array (as you would in place, filling from the back).

Input
The first line has n and m. The second line has the n values of the first array, the third line the m values of the second (a line is empty when its length is 0).

Output
Print the merged array on one line.`,
    constraints: "0 ≤ n, m ≤ 5000, n + m ≥ 1\n-10^9 ≤ value ≤ 10^9",
    examples: [
      { input: "3 3\n1 2 3\n2 5 6\n", explanation: "1 2 2 3 5 6." },
      { input: "1 0\n1\n\n", explanation: "Nothing to merge in." },
    ],
    solve(input) {
      const ls = lines(input);
      const [n, m] = nums(ls[0]);
      const a = n ? nums(ls[1]) : [];
      const b = m ? nums(ls[2]) : [];
      const out = new Array(n + m);
      let i = n - 1;
      let j = m - 1;
      for (let k = n + m - 1; k >= 0; k--) out[k] = j < 0 || (i >= 0 && a[i] > b[j]) ? a[i--] : b[j--];
      return out.join(" ");
    },
    brute(input) {
      const ls = lines(input);
      const [n, m] = nums(ls[0]);
      return [...(n ? nums(ls[1]) : []), ...(m ? nums(ls[2]) : [])].sort((x, y) => x - y).join(" ");
    },
    gen(r, i) {
      const n = r.int(i === 1 ? 0 : 1, i < 3 ? 4 : 1500);
      const m = r.int(0, i < 3 ? 4 : 1500);
      const a = r.arr(n, -1000000000, 1000000000).sort((x, y) => x - y);
      const b = r.arr(m, -1000000000, 1000000000).sort((x, y) => x - y);
      return `${n} ${m}\n${a.join(" ")}\n${b.join(" ")}\n`;
    },
  },
  {
    key: "roman-to-integer",
    title: "Roman Numeral to Number",
    topic: "Strings",
    tags: ["hash map", "math"],
    statement: `Convert a Roman numeral to an ordinary number. The symbols are I=1, V=5, X=10, L=50, C=100, D=500, M=1000. A smaller symbol placed before a larger one is subtracted (IV = 4, IX = 9, XL = 40, XC = 90, CD = 400, CM = 900); otherwise symbols are added.

Input
One line with a valid Roman numeral.

Output
Print its value.`,
    constraints: "The value is between 1 and 3999.",
    examples: [
      { input: "LVIII\n", explanation: "50 + 5 + 3 = 58." },
      { input: "MCMXCIV\n", explanation: "1000 + 900 + 90 + 4 = 1994." },
    ],
    solve(input) {
      const s = lines(input)[0].trim();
      const v = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
      let t = 0;
      for (let i = 0; i < s.length; i++) t += v[s[i]] < (v[s[i + 1]] || 0) ? -v[s[i]] : v[s[i]];
      return String(t);
    },
    edge: ["I\n", "MMMCMXCIX\n"],
    gen: (r) => `${toRoman(r.int(1, 3999))}\n`,
  },
  {
    key: "add-two-numbers",
    title: "Add Numbers Stored as Digit Lists",
    topic: "Linked List",
    tags: ["math"],
    statement: `Two non-negative numbers are stored as linked lists of digits, least significant digit first (so 342 is stored as 2 → 4 → 3). Add them and return the sum in the same form.

Input
The first line has n and m. The second line has the n digits of the first number, the third line the m digits of the second, each starting with the least significant digit. Neither number has leading zeros, except the number 0 itself.

Output
Print the digits of the sum, least significant first, separated by spaces.`,
    constraints: "1 ≤ n, m ≤ 100",
    examples: [
      { input: "3 3\n2 4 3\n5 6 4\n", explanation: "342 + 465 = 807." },
      { input: "1 1\n0\n0\n", explanation: "0 + 0 = 0." },
      { input: "7 4\n9 9 9 9 9 9 9\n9 9 9 9\n", explanation: "9999999 + 9999 = 10009998." },
    ],
    solve(input) {
      const ls = lines(input);
      const a = nums(ls[1]);
      const b = nums(ls[2]);
      const out = [];
      let carry = 0;
      for (let i = 0; i < Math.max(a.length, b.length) || carry; i++) {
        const s = (a[i] || 0) + (b[i] || 0) + carry;
        out.push(s % 10);
        carry = Math.floor(s / 10);
      }
      return out.join(" ");
    },
    brute(input) {
      const ls = lines(input);
      const toBig = (d) => BigInt([...d].reverse().join("") || "0");
      return [...String(toBig(nums(ls[1])) + toBig(nums(ls[2])))].reverse().join(" ");
    },
    gen(r) {
      const num = () => {
        const n = r.int(1, 100);
        const d = r.arr(n, 0, 9);
        if (n > 1 && d[n - 1] === 0) d[n - 1] = r.int(1, 9);
        return d;
      };
      const a = num();
      const b = num();
      return `${a.length} ${b.length}\n${a.join(" ")}\n${b.join(" ")}\n`;
    },
  },
  {
    key: "text-justification",
    title: "Justify Text",
    topic: "Strings",
    tags: ["simulation", "greedy"],
    statement: `Lay out words in lines of exactly W characters.
- Put as many words on each line as fit, with at least one space between words.
- Fully justify every line except the last: spread the extra spaces between words as evenly as possible, giving any leftover spaces to the gaps on the left first.
- A line with only one word is padded with spaces on the right.
- The last line is left-justified: single spaces between words, padded with spaces on the right.

Input
The first line has n and W. The second line has the n words.

Output
Print each line between two "|" characters so the spaces are visible, e.g. |This    is    an|.`,
    constraints: "1 ≤ n ≤ 300\n1 ≤ word length ≤ W ≤ 100",
    examples: [
      { input: "7 16\nThis is an example of text justification.\n", explanation: "Three lines of 16 characters." },
      { input: "6 16\nWhat must be acknowledgment shall be\n", explanation: "The last line is left-justified." },
    ],
    solve(input) {
      const ls = lines(input);
      const [, W] = nums(ls[0]);
      const ws = words(ls[1]);
      const out = [];
      for (let i = 0; i < ws.length; ) {
        let j = i;
        let len = 0;
        while (j < ws.length && len + ws[j].length + (j - i) <= W) len += ws[j++].length;
        const gaps = j - i - 1;
        let line;
        if (j === ws.length || gaps === 0) line = ws.slice(i, j).join(" ").padEnd(W);
        else {
          const spaces = W - len;
          line = "";
          for (let k = i; k < j; k++) {
            line += ws[k];
            if (k < j - 1) line += " ".repeat(Math.floor(spaces / gaps) + (k - i < spaces % gaps ? 1 : 0));
          }
        }
        out.push(`|${line}|`);
        i = j;
      }
      return out.join("\n");
    },
    gen(r, i) {
      const W = i < 3 ? r.int(5, 12) : r.int(10, 60);
      const n = r.int(1, i < 3 ? 6 : 120);
      const ws = Array.from({ length: n }, () => r.str(r.int(1, Math.min(W, 10)), "abcdefghij."));
      return `${n} ${W}\n${ws.join(" ")}\n`;
    },
  },
  {
    key: "reverse-linked-list",
    title: "Reverse a Linked List",
    topic: "Linked List",
    tags: ["pointers"],
    statement: `Reverse a singly linked list and print its values from the new head.

Input
The first line has n. The second line has the n values from head to tail (empty when n = 0).

Output
Print the reversed list on one line, or "empty" when the list has no nodes.`,
    constraints: "0 ≤ n ≤ 5000\n-5000 ≤ value ≤ 5000",
    examples: [
      { input: "5\n1 2 3 4 5\n", explanation: "5 4 3 2 1." },
      { input: "0\n\n", explanation: "An empty list stays empty." },
    ],
    solve(input) {
      const a = readArray(input);
      // pointer reversal on an explicit list
      let head = null;
      for (let i = a.length - 1; i >= 0; i--) head = { v: a[i], next: head };
      let prev = null;
      while (head) [head.next, prev, head] = [prev, head, head.next];
      const out = [];
      for (let n = prev; n; n = n.next) out.push(n.v);
      return out.length ? out.join(" ") : "empty";
    },
    gen: (r, i) => arrayInput(r.arr(i < 3 ? r.int(1, 4) : r.int(5, 3000), -5000, 5000)),
  },
  {
    key: "letter-combinations-of-a-phone-number",
    title: "Phone Keypad Letter Combinations",
    topic: "Backtracking",
    tags: ["recursion", "strings"],
    statement: `On a phone keypad 2=abc, 3=def, 4=ghi, 5=jkl, 6=mno, 7=pqrs, 8=tuv, 9=wxyz. Given a string of digits from 2 to 9, list every letter string it could spell.

Input
One line with the digits.

Output
Print all letter strings in alphabetical order, separated by spaces.`,
    constraints: "1 ≤ length ≤ 5",
    examples: [
      { input: "23\n", explanation: "Nine combinations." },
      { input: "2\n", explanation: "a b c." },
    ],
    solve(input) {
      const d = lines(input)[0].trim();
      const keys = { 2: "abc", 3: "def", 4: "ghi", 5: "jkl", 6: "mno", 7: "pqrs", 8: "tuv", 9: "wxyz" };
      let out = [""];
      for (const c of d) out = out.flatMap((p) => [...keys[c]].map((ch) => p + ch));
      return out.join(" ");
    },
    edge: ["79\n", "99999\n"],
    gen: (r) => `${r.str(r.int(1, 5), "23456789")}\n`,
  },
  {
    key: "rotate-image",
    title: "Rotate a Square Matrix",
    topic: "Matrix",
    tags: ["in-place"],
    statement: `Rotate an n × n matrix by 90 degrees clockwise, in place.

Input
The first line has n. Each of the next n lines has n integers.

Output
Print the rotated matrix, one row per line.`,
    constraints: "1 ≤ n ≤ 100\n-1000 ≤ value ≤ 1000",
    examples: [{ input: "3\n1 2 3\n4 5 6\n7 8 9\n", explanation: "The first column read upwards becomes the first row." }],
    solve(input) {
      const ls = lines(input);
      const n = Number(ls[0]);
      const g = ls.slice(1, 1 + n).map(nums);
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) [g[i][j], g[j][i]] = [g[j][i], g[i][j]];
      for (const row of g) row.reverse();
      return g.map((r) => r.join(" ")).join("\n");
    },
    brute(input) {
      const ls = lines(input);
      const n = Number(ls[0]);
      const g = ls.slice(1, 1 + n).map(nums);
      return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => g[n - 1 - j][i]).join(" ")).join("\n");
    },
    gen(r, i) {
      const n = i < 3 ? r.int(1, 3) : r.int(4, 60);
      return `${n}\n${Array.from({ length: n }, () => r.arr(n, -1000, 1000).join(" ")).join("\n")}\n`;
    },
  },
  {
    key: "word-search",
    title: "Find a Word in a Letter Grid",
    topic: "Backtracking",
    tags: ["dfs", "matrix"],
    statement: `Can the word be spelled by moving through neighbouring cells of the grid (up, down, left or right), without using any cell twice?

Input
The first line has r and c. The next r lines each hold a string of c letters. The last line has the word.

Output
Print true or false.`,
    constraints: "1 ≤ r, c ≤ 6\n1 ≤ word length ≤ 15\nLetters are uppercase or lowercase English letters.",
    examples: [
      { input: "3 4\nABCE\nSFCS\nADEE\nABCCED\n", explanation: "Path A-B-C-C-E-D exists." },
      { input: "3 4\nABCE\nSFCS\nADEE\nABCB\n", explanation: "The second B would reuse a cell." },
    ],
    solve(input) {
      const ls = lines(input);
      const [R, C] = nums(ls[0]);
      const g = ls.slice(1, 1 + R).map((l) => l.trim().split(""));
      const w = ls[1 + R].trim();
      const dfs = (i, j, k) => {
        if (k === w.length) return true;
        if (i < 0 || j < 0 || i >= R || j >= C || g[i][j] !== w[k]) return false;
        const ch = g[i][j];
        g[i][j] = "#";
        const ok = dfs(i + 1, j, k + 1) || dfs(i - 1, j, k + 1) || dfs(i, j + 1, k + 1) || dfs(i, j - 1, k + 1);
        g[i][j] = ch;
        return ok;
      };
      for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) if (dfs(i, j, 0)) return "true";
      return "false";
    },
    gen(r, i) {
      const R = r.int(1, 6);
      const C = r.int(1, 6);
      const alpha = i % 2 ? "AB" : "ABCDE";
      const rows = Array.from({ length: R }, () => r.str(C, alpha));
      let word;
      if (r.bool(0.6)) {
        // walk a random path to build a word that may exist
        let x = r.int(0, R - 1);
        let y = r.int(0, C - 1);
        word = rows[x][y];
        const used = new Set([`${x},${y}`]);
        for (let k = 0; k < r.int(0, 10); k++) {
          const opts = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [x + dx, y + dy]).filter(([a, b]) => a >= 0 && b >= 0 && a < R && b < C && !used.has(`${a},${b}`));
          if (!opts.length) break;
          [x, y] = r.pick(opts);
          used.add(`${x},${y}`);
          word += rows[x][y];
        }
      } else word = r.str(r.int(1, 8), alpha);
      return `${R} ${C}\n${rows.join("\n")}\n${word}\n`;
    },
  },
];
