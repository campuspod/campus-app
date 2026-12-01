import { lines, nums, words, readArray, arrayInput, grid, gridInput, yesNo, buildTree, treeTokens, randomTree } from "../lib.mjs";

export default [
  {
    key: "daily-temperatures",
    title: "Days Until a Warmer Day",
    topic: "Stack",
    tags: ["monotonic stack", "arrays"],
    statement: `For each day's temperature, find how many days you must wait for a strictly warmer day. If no warmer day comes, the answer is 0.

Input
The first line has n. The second line has the n temperatures.

Output
Print the n waits on one line.`,
    constraints: "1 ≤ n ≤ 10^4\n30 ≤ temperature ≤ 100",
    examples: [
      { input: "8\n73 74 75 71 69 72 76 73\n", explanation: "1 1 4 2 1 1 0 0." },
      { input: "4\n30 40 50 60\n", explanation: "1 1 1 0." },
    ],
    solve(input) {
      const t = readArray(input);
      const out = new Array(t.length).fill(0);
      const st = [];
      for (let i = 0; i < t.length; i++) {
        while (st.length && t[st[st.length - 1]] < t[i]) {
          const j = st.pop();
          out[j] = i - j;
        }
        st.push(i);
      }
      return out.join(" ");
    },
    brute(input) {
      const t = readArray(input);
      return t.map((x, i) => {
        for (let j = i + 1; j < t.length; j++) if (t[j] > x) return j - i;
        return 0;
      }).join(" ");
    },
    gen: (r, i) => arrayInput(r.arr(i < 3 ? r.int(1, 6) : r.int(10, 3000), 30, 100)),
  },
  {
    key: "maximal-square",
    title: "Largest Square of Ones",
    topic: "Dynamic Programming",
    tags: ["matrix"],
    statement: `In a grid of 0s and 1s, find the area of the largest square made entirely of 1s.

Input
The first line has r and c. Each of the next r lines is a string of c characters, each 0 or 1.

Output
Print the area.`,
    constraints: "1 ≤ r, c ≤ 200",
    examples: [
      { input: "4 5\n10100\n10111\n11111\n10010\n", explanation: "A 2 × 2 square." },
      { input: "1 1\n0\n", explanation: "No 1s." },
    ],
    solve(input) {
      const g = grid(input);
      const R = g.length;
      const C = g[0].length;
      const dp = Array.from({ length: R + 1 }, () => new Array(C + 1).fill(0));
      let best = 0;
      for (let i = 1; i <= R; i++)
        for (let j = 1; j <= C; j++)
          if (g[i - 1][j - 1] === "1") (dp[i][j] = 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1])), (best = Math.max(best, dp[i][j]));
      return String(best * best);
    },
    brute(input) {
      const g = grid(input);
      const R = g.length;
      const C = g[0].length;
      let best = 0;
      for (let i = 0; i < R; i++)
        for (let j = 0; j < C; j++)
          for (let k = 1; i + k <= R && j + k <= C; k++) {
            let ok = true;
            for (let a = i; a < i + k && ok; a++) for (let b = j; b < j + k && ok; b++) ok = g[a][b] === "1";
            if (!ok) break;
            best = Math.max(best, k * k);
          }
      return String(best);
    },
    gen(r, i) {
      const R = i < 4 ? r.int(1, 8) : r.int(5, 120);
      const C = i < 4 ? r.int(1, 8) : r.int(5, 120);
      const p = [0.5, 0.8, 0.95][i % 3];
      return gridInput(Array.from({ length: R }, () => Array.from({ length: C }, () => (r.bool(p) ? "1" : "0")).join("")));
    },
  },
  {
    key: "regular-expression-matching",
    title: "Pattern Matching With . and *",
    topic: "Dynamic Programming",
    tags: ["strings", "recursion"],
    statement: `Decide whether the pattern matches the whole string. In the pattern, "." matches any single character and "*" means zero or more of the character just before it. Every "*" follows a letter or ".".

Input
Two lines: the string s, then the pattern p.

Output
Print true or false.`,
    constraints: "1 ≤ |s| ≤ 20\n1 ≤ |p| ≤ 20\ns has lowercase letters; p has lowercase letters, . and *.",
    examples: [
      { input: "aa\na\n", explanation: "a matches only one character." },
      { input: "aa\na*\n", explanation: "a* can be aa." },
      { input: "ab\n.*\n", explanation: ".* matches anything." },
    ],
    solve(input) {
      const [s, p] = lines(input).map((x) => x.trim());
      const dp = Array.from({ length: s.length + 1 }, () => new Array(p.length + 1).fill(false));
      dp[s.length][p.length] = true;
      for (let i = s.length; i >= 0; i--)
        for (let j = p.length - 1; j >= 0; j--) {
          const first = i < s.length && (p[j] === s[i] || p[j] === ".");
          dp[i][j] = p[j + 1] === "*" ? dp[i][j + 2] || (first && dp[i + 1][j]) : first && dp[i + 1][j + 1];
        }
      return yesNo(dp[0][0]);
    },
    brute(input) {
      const [s, p] = lines(input).map((x) => x.trim());
      return yesNo(new RegExp(`^${p}$`).test(s));
    },
    gen(r) {
      const s = r.str(r.int(1, 12), "ab");
      let p = "";
      while (p.length < r.int(1, 12)) {
        p += r.pick(["a", "b", "."]);
        if (r.bool(0.4)) p += "*";
      }
      return `${s}\n${p.slice(0, 20).replace(/^\*/, "a")}\n`;
    },
  },
  {
    key: "palindromic-substrings",
    title: "Count Palindromic Substrings",
    topic: "Strings",
    tags: ["dynamic programming", "two pointers"],
    statement: `Count the contiguous substrings of s that read the same forwards and backwards. Substrings at different positions count separately even if they are equal.

Input
One line with s.

Output
Print the count.`,
    constraints: "1 ≤ |s| ≤ 1000\nLowercase letters.",
    examples: [
      { input: "abc\n", explanation: "a, b, c." },
      { input: "aaa\n", explanation: "a, a, a, aa, aa, aaa." },
    ],
    solve(input) {
      const s = lines(input)[0].trim();
      let c = 0;
      for (let m = 0; m < s.length; m++)
        for (const [l0, r0] of [[m, m], [m, m + 1]]) {
          let l = l0;
          let r = r0;
          while (l >= 0 && r < s.length && s[l] === s[r]) c++, l--, r++;
        }
      return String(c);
    },
    brute(input) {
      const s = lines(input)[0].trim();
      let c = 0;
      for (let i = 0; i < s.length; i++) for (let j = i + 1; j <= s.length; j++) {
        const t = s.slice(i, j);
        if (t === [...t].reverse().join("")) c++;
      }
      return String(c);
    },
    gen: (r, i) => `${r.str(i < 4 ? r.int(1, 10) : r.int(20, 1000), i % 2 ? "ab" : "abcd")}\n`,
  },
  {
    key: "permutations",
    title: "All Permutations",
    topic: "Backtracking",
    tags: ["recursion"],
    statement: `List every ordering of the given distinct integers.

Input
The first line has n. The second line has n distinct integers.

Output
Print the number of orderings, then each one on its own line, in dictionary order (compare number by number).`,
    constraints: "1 ≤ n ≤ 6\n-10 ≤ value ≤ 10",
    examples: [
      { input: "3\n1 2 3\n", explanation: "Six orderings." },
      { input: "2\n0 1\n", explanation: "0 1 and 1 0." },
    ],
    solve(input) {
      const a = readArray(input).sort((x, y) => x - y);
      const out = [];
      const used = new Array(a.length).fill(false);
      const go = (path) => {
        if (path.length === a.length) return out.push(path.join(" "));
        for (let i = 0; i < a.length; i++) if (!used[i]) (used[i] = true), go([...path, a[i]]), (used[i] = false);
      };
      go([]);
      return [out.length, ...out].join("\n");
    },
    gen: (r) => arrayInput(r.distinct(r.int(1, 6), -10, 10)),
  },
  {
    key: "reverse-nodes-in-k-group",
    title: "Reverse a Linked List in Groups of K",
    topic: "Linked List",
    tags: ["pointers", "recursion"],
    statement: `Reverse the nodes of a linked list k at a time. If the number of nodes left at the end is less than k, leave them as they are. Change the links, not the values.

Input
The first line has n and k. The second line has the n values from head to tail.

Output
Print the resulting list on one line.`,
    constraints: "1 ≤ k ≤ n ≤ 5000\n0 ≤ value ≤ 1000",
    examples: [
      { input: "5 2\n1 2 3 4 5\n", explanation: "2 1 4 3 5." },
      { input: "5 3\n1 2 3 4 5\n", explanation: "3 2 1 4 5." },
    ],
    solve(input) {
      const ls = lines(input);
      const [, k] = nums(ls[0]);
      const a = nums(ls[1]);
      let head = null;
      for (let i = a.length - 1; i >= 0; i--) head = { v: a[i], next: head };
      const dummy = { next: head };
      let groupPrev = dummy;
      for (;;) {
        let kth = groupPrev;
        for (let i = 0; i < k && kth; i++) kth = kth.next;
        if (!kth) break;
        const groupNext = kth.next;
        let prev = groupNext;
        let cur = groupPrev.next;
        while (cur !== groupNext) [cur.next, prev, cur] = [prev, cur, cur.next];
        const first = groupPrev.next;
        groupPrev.next = kth;
        groupPrev = first;
      }
      const out = [];
      for (let n = dummy.next; n; n = n.next) out.push(n.v);
      return out.join(" ");
    },
    brute(input) {
      const ls = lines(input);
      const [, k] = nums(ls[0]);
      const a = nums(ls[1]);
      const out = [];
      for (let i = 0; i < a.length; i += k) {
        const g = a.slice(i, i + k);
        out.push(...(g.length === k ? g.reverse() : g));
      }
      return out.join(" ");
    },
    gen(r, i) {
      const n = i < 3 ? r.int(1, 6) : r.int(5, 3000);
      return `${n} ${r.int(1, n)}\n${r.arr(n, 0, 1000).join(" ")}\n`;
    },
  },
  {
    key: "remove-duplicates-from-sorted-array",
    title: "Remove Duplicates From a Sorted Array",
    topic: "Two Pointers",
    tags: ["arrays", "in-place"],
    statement: `The array is sorted in non-decreasing order. Remove repeated values in place so each value appears once, keeping their order, and report how many unique values there are.

Input
The first line has n. The second line has n integers.

Output
Print k, the number of unique values, on the first line, and the k unique values on the second line.`,
    constraints: "1 ≤ n ≤ 3 × 10^4\n-100 ≤ value ≤ 100",
    examples: [
      { input: "3\n1 1 2\n", explanation: "k = 2: 1 2." },
      { input: "10\n0 0 1 1 1 2 2 3 3 4\n", explanation: "k = 5: 0 1 2 3 4." },
    ],
    solve(input) {
      const a = readArray(input);
      let k = 0;
      for (let i = 0; i < a.length; i++) if (i === 0 || a[i] !== a[k - 1]) a[k++] = a[i];
      return `${k}\n${a.slice(0, k).join(" ")}`;
    },
    gen: (r, i) => arrayInput(r.arr(i < 3 ? r.int(1, 6) : r.int(10, 4000), -100, 100).sort((x, y) => x - y)),
  },
  {
    key: "maximum-profit-in-job-scheduling",
    title: "Most Profitable Non-Overlapping Jobs",
    topic: "Dynamic Programming",
    tags: ["binary search", "sorting"],
    statement: `Each job runs from its start time to its end time and earns a profit. Choose jobs that don't overlap (a job may start at the exact time another ends) to earn the most total profit.

Input
The first line has n. Each of the next n lines has start, end and profit.

Output
Print the largest total profit.`,
    constraints: "1 ≤ n ≤ 5000\n1 ≤ start < end ≤ 10^9\n1 ≤ profit ≤ 10^4",
    examples: [
      { input: "4\n1 3 50\n2 4 10\n3 5 40\n3 6 70\n", explanation: "Jobs 1 and 4: 120." },
      { input: "3\n1 2 5\n1 3 6\n1 4 4\n", explanation: "All overlap: best single job is 6." },
    ],
    solve(input) {
      const ls = lines(input);
      const n = Number(ls[0]);
      const jobs = [];
      for (let i = 1; i <= n; i++) jobs.push(nums(ls[i]));
      jobs.sort((a, b) => a[1] - b[1]);
      const ends = jobs.map((j) => j[1]);
      const dp = new Array(n + 1).fill(0);
      for (let i = 1; i <= n; i++) {
        const [s, , p] = jobs[i - 1];
        let lo = 0;
        let hi = i - 1;
        while (lo < hi) {
          const m = (lo + hi + 1) >> 1;
          if (ends[m - 1] <= s) lo = m;
          else hi = m - 1;
        }
        dp[i] = Math.max(dp[i - 1], dp[lo] + p);
      }
      return String(dp[n]);
    },
    brute(input) {
      const ls = lines(input);
      const n = Number(ls[0]);
      const jobs = [];
      for (let i = 1; i <= n; i++) jobs.push(nums(ls[i]));
      if (n > 14) return this.solve(input);
      let best = 0;
      for (let m = 0; m < 1 << n; m++) {
        const pick = jobs.filter((_, i) => m & (1 << i)).sort((a, b) => a[0] - b[0]);
        if (pick.every((j, i) => i === 0 || pick[i - 1][1] <= j[0])) best = Math.max(best, pick.reduce((s, j) => s + j[2], 0));
      }
      return String(best);
    },
    gen(r, i) {
      const n = i < 6 ? r.int(1, 12) : r.int(20, 1500);
      const span = i % 2 ? 100 : 1000000000;
      return `${n}\n${Array.from({ length: n }, () => {
        const s = r.int(1, span - 1);
        return `${s} ${r.int(s + 1, Math.min(span, s + Math.max(2, Math.floor(span / 8))))} ${r.int(1, 10000)}`;
      }).join("\n")}\n`;
    },
  },
  {
    key: "task-scheduler",
    title: "CPU Task Scheduling With Cooldown",
    topic: "Greedy",
    tags: ["counting", "heap"],
    statement: `A CPU runs tasks labelled with capital letters, one task or one idle step per time unit, in any order. Two runs of the same task must be at least n time units apart (there must be n other units between them). Find the fewest time units needed to finish all tasks.

Input
The first line has the number of tasks m and the cooldown n. The second line has the m task letters separated by spaces.

Output
Print the fewest time units.`,
    constraints: "1 ≤ m ≤ 10^4\n0 ≤ n ≤ 100",
    examples: [
      { input: "6 2\nA A A B B B\n", explanation: "A B idle A B idle A B: 8." },
      { input: "6 0\nA A A B B B\n", explanation: "No cooldown: 6." },
    ],
    solve(input) {
      const ls = lines(input);
      const [m, n] = nums(ls[0]);
      const c = new Map();
      for (const t of words(ls[1])) c.set(t, (c.get(t) || 0) + 1);
      const mx = Math.max(...c.values());
      const top = [...c.values()].filter((x) => x === mx).length;
      return String(Math.max(m, (mx - 1) * (n + 1) + top));
    },
    brute(input) {
      const ls = lines(input);
      const [, n] = nums(ls[0]);
      const left = new Map();
      for (const t of words(ls[1])) left.set(t, (left.get(t) || 0) + 1);
      const ready = new Map();
      let time = 0;
      let remaining = [...left.values()].reduce((a, b) => a + b, 0);
      while (remaining) {
        let pick = null;
        for (const [t, k] of left) if (k > 0 && (ready.get(t) || 0) <= time && (!pick || k > left.get(pick))) pick = t;
        if (pick) left.set(pick, left.get(pick) - 1), ready.set(pick, time + n + 1), remaining--;
        time++;
      }
      return String(time);
    },
    gen(r, i) {
      const m = i < 3 ? r.int(1, 8) : r.int(10, 3000);
      const alpha = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".slice(0, r.int(1, 26));
      return `${m} ${r.int(0, i % 2 ? 5 : 100)}\n${Array.from({ length: m }, () => r.pick([...alpha])).join(" ")}\n`;
    },
  },
  {
    key: "valid-sudoku",
    title: "Check a Sudoku Board",
    topic: "Hashing",
    tags: ["matrix"],
    statement: `A partly filled 9 × 9 Sudoku board is valid when no digit repeats within any row, any column, or any of the nine 3 × 3 boxes. Empty cells are ".". (The board does not have to be solvable.)

Input
Nine lines, each a string of 9 characters (digits 1-9 or ".").

Output
Print true or false.`,
    constraints: "The board is exactly 9 × 9.",
    examples: [
      {
        input: "53..7....\n6..195...\n.98....6.\n8...6...3\n4..8.3..1\n7...2...6\n.6....28.\n...419..5\n....8..79\n",
        explanation: "No repeats.",
      },
      {
        input: "83..7....\n6..195...\n.98....6.\n8...6...3\n4..8.3..1\n7...2...6\n.6....28.\n...419..5\n....8..79\n",
        explanation: "Two 8s in the first column and top-left box.",
      },
    ],
    solve(input) {
      const g = lines(input).slice(0, 9).map((l) => l.trim());
      const seen = new Set();
      for (let i = 0; i < 9; i++)
        for (let j = 0; j < 9; j++) {
          const c = g[i][j];
          if (c === ".") continue;
          for (const key of [`r${i}${c}`, `c${j}${c}`, `b${Math.floor(i / 3)}${Math.floor(j / 3)}${c}`]) {
            if (seen.has(key)) return "false";
            seen.add(key);
          }
        }
      return "true";
    },
    gen(r, i) {
      // start from a valid solved grid, blank most cells, sometimes add a conflict
      const base = Array.from({ length: 9 }, (_, a) => Array.from({ length: 9 }, (_, b) => ((a * 3 + Math.floor(a / 3) + b) % 9) + 1));
      const perm = r.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
      const g = base.map((row) => row.map((v) => (r.bool(0.6) ? "." : String(perm[v - 1]))));
      if (i % 2) {
        const a = r.int(0, 8);
        const b = r.int(0, 8);
        g[a][b] = String(r.int(1, 9));
      }
      return `${g.map((row) => row.join("")).join("\n")}\n`;
    },
  },
  {
    key: "linked-list-cycle",
    title: "Does the Linked List Loop?",
    topic: "Linked List",
    tags: ["two pointers", "floyd cycle detection"],
    statement: `A linked list has n nodes numbered 0 to n-1, and you are given where each node's "next" pointer leads (-1 means no next node). Starting from node 0 and following next pointers, do you ever return to a node you have already visited? Solve it with O(1) extra memory.

Input
The first line has n. The second line has n integers: next[0] … next[n-1].

Output
Print true if following the list from node 0 loops forever, otherwise false.`,
    constraints: "1 ≤ n ≤ 10^4\n-1 ≤ next[i] < n",
    examples: [
      { input: "4\n1 2 3 1\n", explanation: "0 → 1 → 2 → 3 → 1 → …" },
      { input: "3\n1 2 -1\n", explanation: "0 → 1 → 2 → end." },
      { input: "1\n-1\n", explanation: "A single node with no next." },
    ],
    solve(input) {
      const nx = readArray(input);
      const step = (x) => (x === -1 ? -1 : nx[x]);
      let slow = 0;
      let fast = 0;
      for (;;) {
        fast = step(step(fast));
        slow = step(slow);
        if (fast === -1) return "false";
        if (fast === slow) return "true";
      }
    },
    brute(input) {
      const nx = readArray(input);
      const seen = new Set();
      for (let x = 0; x !== -1; x = nx[x]) {
        if (seen.has(x)) return "true";
        seen.add(x);
      }
      return "false";
    },
    gen(r, i) {
      const n = i < 3 ? r.int(1, 5) : r.int(5, 3000);
      const order = [0, ...r.shuffle([...Array(n).keys()].slice(1))];
      const nx = new Array(n).fill(-1);
      const len = r.int(1, n);
      for (let k = 0; k < len - 1; k++) nx[order[k]] = order[k + 1];
      if (i % 2) nx[order[len - 1]] = order[r.int(0, len - 1)];
      for (let k = len; k < n; k++) nx[order[k]] = r.bool(0.3) ? -1 : r.int(0, n - 1);
      return arrayInput(nx);
    },
  },
  {
    key: "maximum-product-subarray",
    title: "Maximum Product Subarray",
    topic: "Dynamic Programming",
    tags: ["arrays"],
    statement: `Find the largest product of a non-empty contiguous block of the array. The answer fits in a 32-bit signed integer.

Input
The first line has n. The second line has n integers.

Output
Print the largest product.`,
    constraints: "1 ≤ n ≤ 2 × 10^4\n-10 ≤ value ≤ 10",
    examples: [
      { input: "4\n2 3 -2 4\n", explanation: "2 × 3 = 6." },
      { input: "3\n-2 0 -1\n", explanation: "0." },
    ],
    solve(input) {
      const a = readArray(input);
      let hi = a[0];
      let lo = a[0];
      let best = a[0];
      for (let i = 1; i < a.length; i++) {
        const x = a[i];
        [hi, lo] = [Math.max(x, hi * x, lo * x), Math.min(x, hi * x, lo * x)];
        best = Math.max(best, hi);
      }
      return String(best === 0 ? 0 : best);
    },
    brute(input) {
      const a = readArray(input);
      let best = -Infinity;
      for (let i = 0; i < a.length; i++) {
        let p = 1;
        for (let j = i; j < a.length; j++) (p *= a[j]), (best = Math.max(best, p));
      }
      return String(best === 0 ? 0 : best);
    },
    gen(r, i) {
      const n = i < 3 ? r.int(1, 6) : r.int(10, 400);
      let big = 0;
      return arrayInput(Array.from({ length: n }, () => {
        if (r.bool(0.1)) return 0;
        if (big < 8 && r.bool(0.15)) return big++, r.pick([-10, -5, -3, 2, 3, 7, 10]);
        return r.pick([-1, 1, 1]);
      }));
    },
  },
  {
    key: "reconstruct-itinerary",
    title: "Rebuild a Flight Itinerary",
    topic: "Graphs",
    tags: ["eulerian path", "dfs"],
    statement: `You have a set of one-way plane tickets "from to", each to be used exactly once. Starting at the given airport, build a route that uses every ticket. A valid route always exists. If several exist, print the one that comes first in alphabetical order when the routes are compared airport by airport.

Input
The first line has the start airport and m, the number of tickets. Each of the next m lines has a ticket "from to". Airport codes are three capital letters.

Output
Print the route (m + 1 airports) on one line.`,
    constraints: "1 ≤ m ≤ 300",
    examples: [
      { input: "JFK 4\nMUC LHR\nJFK MUC\nSFO SJC\nLHR SFO\n", explanation: "JFK MUC LHR SFO SJC." },
      { input: "JFK 5\nJFK SFO\nJFK ATL\nSFO ATL\nATL JFK\nATL SFO\n", explanation: "JFK ATL JFK SFO ATL SFO." },
    ],
    solve(input) {
      const ls = lines(input);
      const [start, mm] = words(ls[0]);
      const adj = new Map();
      for (let i = 1; i <= Number(mm); i++) {
        const [a, b] = words(ls[i]);
        if (!adj.has(a)) adj.set(a, []);
        adj.get(a).push(b);
      }
      for (const l of adj.values()) l.sort().reverse();
      const route = [];
      const st = [start];
      while (st.length) {
        const top = st[st.length - 1];
        const l = adj.get(top);
        if (l && l.length) st.push(l.pop());
        else route.push(st.pop());
      }
      return route.reverse().join(" ");
    },
    gen(r, i) {
      const codes = Array.from({ length: r.int(2, 8) }, () => r.str(3, "ABCDEFGHIJKLMNOPQRSTUVWXYZ"));
      const start = codes[0];
      const m = i < 3 ? r.int(1, 5) : r.int(10, 300);
      const tickets = [];
      let cur = start;
      for (let k = 0; k < m; k++) {
        let nxt = r.pick(codes);
        if (nxt === cur) nxt = codes[(codes.indexOf(cur) + 1) % codes.length];
        tickets.push(`${cur} ${nxt}`);
        cur = nxt;
      }
      return `${start} ${m}\n${r.shuffle(tickets).join("\n")}\n`;
    },
  },
  {
    key: "basic-calculator",
    title: "Evaluate an Expression With Brackets",
    topic: "Stack",
    tags: ["strings", "recursion"],
    statement: `Evaluate an expression made of non-negative integers, "+", "-", round brackets and spaces. "-" may also be used as a unary minus (for example "-(2 + 3)" or "-5"), but "+" is never unary. Don't use a built-in eval.

Input
One line with a valid expression. Every intermediate result fits in a 32-bit signed integer.

Output
Print the value.`,
    constraints: "1 ≤ length ≤ 10^4",
    examples: [
      { input: "1 + 1\n", explanation: "2." },
      { input: " 2-1 + 2 \n", explanation: "3." },
      { input: "(1+(4+5+2)-3)+(6+8)\n", explanation: "23." },
    ],
    solve(input) {
      const s = lines(input)[0];
      let result = 0;
      let sign = 1;
      let num = 0;
      const st = [];
      for (const c of s) {
        if (c >= "0" && c <= "9") num = num * 10 + Number(c);
        else if (c === "+" || c === "-") (result += sign * num), (num = 0), (sign = c === "+" ? 1 : -1);
        else if (c === "(") st.push(result, sign), (result = 0), (sign = 1);
        else if (c === ")") {
          result += sign * num;
          num = 0;
          const sg = st.pop();
          result = st.pop() + sg * result;
        }
      }
      return String(result + sign * num);
    },
    brute(input) {
      // independent recursive-descent evaluator
      const s = lines(input)[0].replace(/\s+/g, "");
      let i = 0;
      const expr = () => {
        let v = term();
        while (s[i] === "+" || s[i] === "-") v += s[i++] === "+" ? term() : -term();
        return v;
      };
      const term = () => {
        if (s[i] === "-") return i++, -term();
        if (s[i] === "(") {
          i++;
          const v = expr();
          i++;
          return v;
        }
        let v = 0;
        while (s[i] >= "0" && s[i] <= "9") v = v * 10 + Number(s[i++]);
        return v;
      };
      return String(expr());
    },
    gen(r, i) {
      const build = (depth) => {
        const parts = r.int(1, 4);
        let e = "";
        for (let k = 0; k < parts; k++) {
          const op = k === 0 ? (r.bool(0.2) ? "-" : "") : r.pick([" + ", " - ", "+", "-"]);
          e += op + (depth < 4 && r.bool(0.35) ? `(${build(depth + 1)})` : String(r.int(0, 1000)));
        }
        return e;
      };
      return `${build(i < 3 ? 3 : 0)}\n`;
    },
  },
  {
    key: "design-hit-counter",
    title: "Hit Counter for the Last 5 Minutes",
    topic: "Design",
    tags: ["queue", "binary search"],
    statement: `Count page hits over a sliding five-minute window. Operations:
- "hit t": a hit happened at second t.
- "count t": print how many hits happened in the 300 seconds ending at t, that is at times in (t - 300, t].

Timestamps never decrease from one operation to the next, and several hits may share a timestamp.

Input
The first line has q. Each of the next q lines is one operation.

Output
Print one line for each "count".`,
    constraints: "1 ≤ q ≤ 10^4\n1 ≤ t ≤ 2 × 10^9",
    examples: [
      { input: "6\nhit 1\nhit 2\nhit 3\ncount 4\nhit 300\ncount 300\n", explanation: "3, then 4." },
      { input: "3\nhit 1\nhit 300\ncount 301\n", explanation: "The hit at 1 is now outside the window: 1." },
    ],
    solve(input) {
      const ls = lines(input);
      const q = Number(ls[0]);
      const hits = [];
      let head = 0;
      const out = [];
      for (let i = 1; i <= q; i++) {
        const [op, ts] = words(ls[i]);
        const t = Number(ts);
        if (op === "hit") hits.push(t);
        else {
          while (head < hits.length && hits[head] <= t - 300) head++;
          out.push(hits.length - head);
        }
      }
      return out.join("\n");
    },
    brute(input) {
      const ls = lines(input);
      const q = Number(ls[0]);
      const hits = [];
      const out = [];
      for (let i = 1; i <= q; i++) {
        const [op, ts] = words(ls[i]);
        if (op === "hit") hits.push(Number(ts));
        else out.push(hits.filter((h) => h > Number(ts) - 300 && h <= Number(ts)).length);
      }
      return out.join("\n");
    },
    gen(r, i) {
      const q = i < 3 ? r.int(2, 8) : r.int(50, 3000);
      let t = r.int(1, 1000);
      const ops = [];
      for (let k = 0; k < q; k++) {
        t += r.bool(0.5) ? 0 : r.int(0, i % 2 ? 50 : 400);
        ops.push(`${r.bool(0.6) ? "hit" : "count"} ${t}`);
      }
      ops.push(`count ${t}`);
      return `${ops.length}\n${ops.join("\n")}\n`;
    },
  },
  {
    key: "first-unique-character-in-a-string",
    title: "First Non-Repeating Character",
    topic: "Hashing",
    tags: ["strings", "counting"],
    statement: `Find the position of the first character in the string that appears exactly once.

Input
One line with s.

Output
Print its 0-based position, or -1 if every character repeats.`,
    constraints: "1 ≤ |s| ≤ 10^5\nLowercase letters.",
    examples: [
      { input: "leetcode\n", explanation: "l is unique, at position 0." },
      { input: "loveleetcode\n", explanation: "v, at position 2." },
      { input: "aabb\n", explanation: "No unique character." },
    ],
    solve(input) {
      const s = lines(input)[0].trim();
      const c = new Map();
      for (const ch of s) c.set(ch, (c.get(ch) || 0) + 1);
      for (let i = 0; i < s.length; i++) if (c.get(s[i]) === 1) return String(i);
      return "-1";
    },
    gen: (r, i) => `${r.str(i < 3 ? r.int(1, 8) : r.int(20, 15000), i % 2 ? "abcdefghijklmnopqrstuvwxyz" : "abc")}\n`,
  },
  {
    key: "split-array-largest-sum",
    title: "Split an Array to Minimise the Largest Sum",
    topic: "Binary Search",
    tags: ["binary search on answer", "dynamic programming"],
    statement: `Split the array into k non-empty contiguous parts so that the largest part sum is as small as possible. Print that smallest possible largest sum.

Input
The first line has n and k. The second line has n non-negative integers.

Output
Print the minimised largest sum.`,
    constraints: "1 ≤ n ≤ 1000\n1 ≤ k ≤ min(50, n)\n0 ≤ value ≤ 10^6",
    examples: [
      { input: "5 2\n7 2 5 10 8\n", explanation: "7 2 5 | 10 8: largest sum 18." },
      { input: "5 2\n1 2 3 4 5\n", explanation: "1 2 3 | 4 5: 9." },
    ],
    solve(input) {
      const ls = lines(input);
      const [, k] = nums(ls[0]);
      const a = nums(ls[1]);
      let lo = Math.max(...a);
      let hi = a.reduce((x, y) => x + y, 0);
      while (lo < hi) {
        const m = Math.floor((lo + hi) / 2);
        let parts = 1;
        let cur = 0;
        for (const x of a) {
          if (cur + x > m) parts++, (cur = 0);
          cur += x;
        }
        if (parts <= k) hi = m;
        else lo = m + 1;
      }
      return String(lo);
    },
    brute(input) {
      const ls = lines(input);
      const [n, k] = nums(ls[0]);
      const a = nums(ls[1]);
      if (n > 60) return this.solve(input);
      const pre = [0];
      for (const x of a) pre.push(pre[pre.length - 1] + x);
      const dp = Array.from({ length: k + 1 }, () => new Array(n + 1).fill(Infinity));
      dp[0][0] = 0;
      for (let p = 1; p <= k; p++) for (let i = 1; i <= n; i++) for (let j = p - 1; j < i; j++) dp[p][i] = Math.min(dp[p][i], Math.max(dp[p - 1][j], pre[i] - pre[j]));
      return String(dp[k][n]);
    },
    gen(r, i) {
      const n = i < 6 ? r.int(1, 40) : r.int(50, 1000);
      return `${n} ${r.int(1, Math.min(50, n))}\n${r.arr(n, 0, i % 2 ? 20 : 1000000).join(" ")}\n`;
    },
  },
  {
    key: "edit-distance",
    title: "Edit Distance",
    topic: "Dynamic Programming",
    tags: ["strings"],
    statement: `Find the fewest single-character edits (insert a character, delete a character, or replace a character) that turn word1 into word2.

Input
Two lines: word1, then word2. Either may be empty.

Output
Print the number of edits.`,
    constraints: "0 ≤ length ≤ 500\nLowercase letters.",
    examples: [
      { input: "horse\nros\n", explanation: "horse → rorse → rose → ros: 3." },
      { input: "intention\nexecution\n", explanation: "5." },
    ],
    solve(input) {
      const [a, b] = lines(input).map((x) => (x || "").trim());
      let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
      for (let i = 1; i <= a.length; i++) {
        const cur = [i];
        for (let j = 1; j <= b.length; j++) cur[j] = a[i - 1] === b[j - 1] ? prev[j - 1] : 1 + Math.min(prev[j - 1], prev[j], cur[j - 1]);
        prev = cur;
      }
      return String(prev[b.length]);
    },
    edge: ["\nabc\n", "abc\n\n"],
    gen: (r, i) => `${r.str(i < 4 ? r.int(1, 6) : r.int(10, 500), "abcd")}\n${r.str(i < 4 ? r.int(1, 6) : r.int(10, 500), "abcd")}\n`,
  },
  {
    key: "remove-k-digits",
    title: "Remove K Digits for the Smallest Number",
    topic: "Stack",
    tags: ["greedy", "monotonic stack"],
    statement: `Remove exactly k digits from the number (given as a string) so the remaining digits, in their original order, form the smallest possible number. Leading zeros are dropped from the answer; if nothing is left, the answer is 0.

Input
The first line has the number. The second line has k.

Output
Print the smallest number.`,
    constraints: "1 ≤ k ≤ length ≤ 10^4\nThe number has no leading zeros except for 0 itself.",
    examples: [
      { input: "1432219\n3\n", explanation: "Remove 4, 3 and 2: 1219." },
      { input: "10200\n1\n", explanation: "Remove 1: 0200 → 200." },
      { input: "10\n2\n", explanation: "Nothing left: 0." },
    ],
    solve(input) {
      const ls = lines(input);
      const s = ls[0].trim();
      let k = Number(ls[1]);
      const st = [];
      for (const d of s) {
        while (k && st.length && st[st.length - 1] > d) st.pop(), k--;
        st.push(d);
      }
      st.length -= k;
      return st.join("").replace(/^0+/, "") || "0";
    },
    brute(input) {
      const ls = lines(input);
      const s = ls[0].trim();
      const k = Number(ls[1]);
      if (s.length > 14) return this.solve(input);
      let best = null;
      const keep = s.length - k;
      for (let m = 0; m < 1 << s.length; m++) {
        let bits = 0;
        for (let x = m; x; x &= x - 1) bits++;
        if (bits !== keep) continue;
        let t = "";
        for (let i = 0; i < s.length; i++) if (m & (1 << i)) t += s[i];
        t = t.replace(/^0+/, "") || "0";
        if (best === null || t.length < best.length || (t.length === best.length && t < best)) best = t;
      }
      return best;
    },
    gen(r, i) {
      const n = i < 6 ? r.int(1, 12) : r.int(20, 8000);
      let s = r.str(n, i % 2 ? "019" : "0123456789");
      s = s.replace(/^0+/, "") || "0";
      return `${s}\n${r.int(1, s.length)}\n`;
    },
  },
  {
    key: "lowest-common-ancestor-of-a-binary-tree",
    title: "Lowest Common Ancestor in a Binary Tree",
    topic: "Trees",
    tags: ["dfs", "recursion"],
    statement: `The lowest common ancestor of two nodes p and q is the deepest node that has both of them as descendants (a node counts as a descendant of itself). Find it.

Input
The first line has the tree in level order (values separated by spaces, N for a missing child). All values are distinct. The second line has the values of p and q, which are both in the tree.

Output
Print the value of their lowest common ancestor.`,
    constraints: "2 ≤ nodes ≤ 3000\n-10^9 ≤ value ≤ 10^9",
    examples: [
      { input: "3 5 1 6 2 0 8 N N 7 4\n5 1\n", explanation: "3 is the first node above both." },
      { input: "3 5 1 6 2 0 8 N N 7 4\n5 4\n", explanation: "5 is an ancestor of 4." },
    ],
    solve(input) {
      const ls = lines(input);
      const root = buildTree(words(ls[0]));
      const [p, q] = nums(ls[1]);
      const go = (n) => {
        if (!n || n.val === p || n.val === q) return n;
        const l = go(n.left);
        const r = go(n.right);
        return l && r ? n : l || r;
      };
      return String(go(root).val);
    },
    brute(input) {
      const ls = lines(input);
      const root = buildTree(words(ls[0]));
      const [p, q] = nums(ls[1]);
      const path = (n, t, acc) => {
        if (!n) return null;
        acc = [...acc, n.val];
        if (n.val === t) return acc;
        return path(n.left, t, acc) || path(n.right, t, acc);
      };
      const a = path(root, p, []);
      const b = path(root, q, []);
      let i = 0;
      while (i < a.length && i < b.length && a[i] === b[i]) i++;
      return String(a[i - 1]);
    },
    gen(r, i) {
      const n = i < 3 ? r.int(2, 6) : r.int(10, 400);
      const t = randomTree(r, n, -1000000000, 1000000000, { distinct: true });
      const vals = treeTokens(t).filter((x) => x !== "N");
      return `${treeTokens(t).join(" ")}\n${r.pick(vals)} ${r.pick(vals)}\n`;
    },
  },
  {
    key: "top-k-frequent-words",
    title: "K Most Frequent Words",
    topic: "Heap",
    tags: ["hash map", "sorting", "strings"],
    statement: `Print the k words that appear most often. Order them from most to least frequent; words with the same count are ordered alphabetically.

Input
The first line has n and k. The second line has n lowercase words.

Output
Print the k words on one line.`,
    constraints: "1 ≤ n ≤ 10^4\n1 ≤ k ≤ number of distinct words\n1 ≤ word length ≤ 10",
    examples: [
      { input: "6 2\ni love leetcode i love coding\n", explanation: "i and love appear twice; i comes first alphabetically." },
      { input: "10 4\nthe day is sunny the the the sunny is is\n", explanation: "the (4), is (3), sunny (2), day (1)." },
    ],
    solve(input) {
      const ls = lines(input);
      const [, k] = nums(ls[0]);
      const c = new Map();
      for (const w of words(ls[1])) c.set(w, (c.get(w) || 0) + 1);
      return [...c.entries()]
        .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))
        .slice(0, k)
        .map((e) => e[0])
        .join(" ");
    },
    gen(r, i) {
      const vocab = Array.from({ length: r.int(1, 40) }, () => r.str(r.int(1, 4), "abcde"));
      const n = i < 3 ? r.int(1, 6) : r.int(20, 2500);
      const ws = Array.from({ length: n }, () => r.pick(vocab));
      return `${n} ${r.int(1, new Set(ws).size)}\n${ws.join(" ")}\n`;
    },
  },
  {
    key: "max-consecutive-ones-iii",
    title: "Longest Run of Ones With K Flips",
    topic: "Sliding Window",
    tags: ["arrays", "two pointers"],
    statement: `The array holds only 0s and 1s. You may change up to k zeros into ones. Find the longest possible block of consecutive ones.

Input
The first line has n and k. The second line has the n values.

Output
Print the longest length.`,
    constraints: "1 ≤ n ≤ 10^4\n0 ≤ k ≤ n",
    examples: [
      { input: "11 2\n1 1 1 0 0 0 1 1 1 1 0\n", explanation: "Flip the last two zeros: 6." },
      { input: "19 3\n0 0 1 1 0 0 1 1 1 0 1 1 0 0 0 1 1 1 1\n", explanation: "10." },
    ],
    solve(input) {
      const ls = lines(input);
      const [, k] = nums(ls[0]);
      const a = nums(ls[1]);
      let l = 0;
      let zeros = 0;
      let best = 0;
      for (let r = 0; r < a.length; r++) {
        if (a[r] === 0) zeros++;
        while (zeros > k) if (a[l++] === 0) zeros--;
        best = Math.max(best, r - l + 1);
      }
      return String(best);
    },
    brute(input) {
      const ls = lines(input);
      const [, k] = nums(ls[0]);
      const a = nums(ls[1]);
      let best = 0;
      for (let i = 0; i < a.length; i++) {
        let z = 0;
        for (let j = i; j < a.length; j++) {
          if (a[j] === 0) z++;
          if (z > k) break;
          best = Math.max(best, j - i + 1);
        }
      }
      return String(best);
    },
    gen(r, i) {
      const n = i < 3 ? r.int(1, 8) : r.int(10, 2500);
      return `${n} ${r.int(0, i % 2 ? 3 : n)}\n${r.arr(n, 0, 1).join(" ")}\n`;
    },
  },
  {
    key: "powx-n",
    title: "Fast Power Modulo a Prime",
    topic: "Math",
    tags: ["recursion", "binary exponentiation"],
    statement: `Compute x raised to the power n, modulo 1 000 000 007. The exponent can be huge, so multiplying x by itself n times is too slow: use repeated squaring (O(log n) multiplications). The result must be between 0 and 1 000 000 006, so a negative base gives a non-negative remainder.

Input
One line with x and n.

Output
Print x^n mod 1 000 000 007. (0^0 counts as 1.)`,
    constraints: "-10^9 ≤ x ≤ 10^9\n0 ≤ n ≤ 10^18",
    examples: [
      { input: "2 10\n", explanation: "1024." },
      { input: "-2 3\n", explanation: "-8 mod 1000000007 = 999999999." },
      { input: "5 0\n", explanation: "Anything to the power 0 is 1." },
    ],
    solve(input) {
      const [xs, ns] = words(lines(input)[0]);
      const M = 1000000007n;
      let b = ((BigInt(xs) % M) + M) % M;
      let e = BigInt(ns);
      let res = 1n;
      while (e > 0n) {
        if (e & 1n) res = (res * b) % M;
        b = (b * b) % M;
        e >>= 1n;
      }
      return String(res);
    },
    brute(input) {
      const [xs, ns] = words(lines(input)[0]);
      if (BigInt(ns) > 2000n) return this.solve(input);
      const M = 1000000007n;
      let res = 1n;
      for (let k = 0n; k < BigInt(ns); k++) res = (res * BigInt(xs)) % M;
      return String((res + M) % M);
    },
    edge: ["0 0\n", "0 5\n", "1000000007 3\n", "-1 999999999999999999\n"],
    gen(r, i) {
      const x = r.int(-1000000000, 1000000000);
      const n = i % 2 ? String(r.int(0, 2000)) : `${r.int(1, 999999999)}${String(r.int(0, 999999999)).padStart(9, "0")}`;
      return `${x} ${n}\n`;
    },
  },
  {
    key: "subarray-product-less-than-k",
    title: "Subarrays With Product Below K",
    topic: "Sliding Window",
    tags: ["two pointers", "arrays"],
    statement: `Count the contiguous non-empty blocks of the array whose product is strictly less than k.

Input
The first line has n and k. The second line has n positive integers.

Output
Print the count.`,
    constraints: "1 ≤ n ≤ 3 × 10^4\n1 ≤ value ≤ 1000\n0 ≤ k ≤ 10^6",
    examples: [
      { input: "4 100\n10 5 2 6\n", explanation: "8 blocks: 10, 5, 2, 6, 10·5, 5·2, 2·6, 5·2·6." },
      { input: "3 0\n1 2 3\n", explanation: "No product is below 0." },
    ],
    solve(input) {
      const ls = lines(input);
      const [, k] = nums(ls[0]);
      const a = nums(ls[1]);
      if (k <= 1) return "0";
      let p = 1;
      let l = 0;
      let c = 0;
      for (let r = 0; r < a.length; r++) {
        p *= a[r];
        while (p >= k) p /= a[l++];
        c += r - l + 1;
      }
      return String(c);
    },
    brute(input) {
      const ls = lines(input);
      const [, k] = nums(ls[0]);
      const a = nums(ls[1]);
      let c = 0;
      for (let i = 0; i < a.length; i++) {
        let p = 1;
        for (let j = i; j < a.length; j++) {
          p *= a[j];
          if (p >= k) break;
          c++;
        }
      }
      return String(c);
    },
    gen(r, i) {
      const n = i < 3 ? r.int(1, 6) : r.int(10, 4000);
      return `${n} ${r.int(0, i % 2 ? 1000 : 1000000)}\n${r.arr(n, 1, i % 2 ? 5 : 1000).join(" ")}\n`;
    },
  },
  {
    key: "simplify-path",
    title: "Simplify a Unix Path",
    topic: "Stack",
    tags: ["strings"],
    statement: `Rewrite an absolute Unix-style path in its simplest form:
- "." means the current directory and is dropped.
- ".." means the parent directory (at the root it stays at the root).
- Repeated slashes count as one slash.
- Any other name, including "...", is a normal directory name.

The result starts with "/", has single slashes between names, and has no trailing slash (unless it is just "/").

Input
One line with the path.

Output
Print the simplified path.`,
    constraints: "1 ≤ length ≤ 3000\nThe path starts with / and contains letters, digits, ., / and _.",
    examples: [
      { input: "/home/\n", explanation: "/home." },
      { input: "/home//foo/\n", explanation: "/home/foo." },
      { input: "/home/user/Documents/../Pictures\n", explanation: "/home/user/Pictures." },
      { input: "/../\n", explanation: "/." },
    ],
    solve(input) {
      const st = [];
      for (const part of lines(input)[0].trim().split("/")) {
        if (!part || part === ".") continue;
        if (part === "..") st.pop();
        else st.push(part);
      }
      return "/" + st.join("/");
    },
    gen(r) {
      const parts = Array.from({ length: r.int(1, 60) }, () => r.pick([".", "..", "...", "a", "b_1", "dir", "x.y", ""]));
      return `/${parts.join(r.pick(["/", "//"]))}${r.bool() ? "/" : ""}\n`;
    },
  },
];
