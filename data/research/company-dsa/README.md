# Company-tagged DSA questions: research snapshot (2026-11-22)

**Reference data only.** Nothing here has been imported into Campus Pod. See *Using this data* before doing anything with it.

## What this is

- **16,922** company → question pairs across **423** companies and **3,396** distinct LeetCode questions.
- **15,461** pairs (91%) also appear in the second snapshot. 403 companies are covered by both snapshots.
- Full data: [`company-dsa.csv`](company-dsa.csv) (company, title, LeetCode link, difficulty, topics, frequency, most recent window, second-snapshot match).

## Where it comes from, and how far to trust it

- **Primary source:** [liquidslr/leetcode-company-wise-problems](https://github.com/liquidslr/leetcode-company-wise-problems), last pushed 2026-10-21. It has 30-day, 3-month, 6-month, older and all-time lists per company.
- **Cross-check:** [snehasishroy/leetcode-companywise-interview-questions](https://github.com/snehasishroy/leetcode-companywise-interview-questions), snapshot of 2026-07-12.
- Both are **community scrapes of LeetCode Premium's company tags**. They aren't independent: a match means two snapshots of the same source agree, not that two different sources confirm it.
- LeetCode's tags are **self-reported by users after interviews**. They mean "someone reported being asked this at X", not that the company published or confirmed it. *Frequency* is LeetCode's relative score within that company (100 = most reported) and is not a count.
- **Neither repo has a licence.** The original problem statements are LeetCode's copyrighted content. This file holds only titles, links and tags.
- Indian service and product companies are thinly covered. Not present: Tata Consultancy Services, J.P. Morgan, Ola. For those, interview-experience write-ups (e.g. GeeksforGeeks) are the usual source, but they are unstructured and would need manual review.

## Using this data

- `CLAUDE.md` forbids seeding data into any environment. The only exception is the verified college import. **Don't import this into `dsaProblems`.**
- If you want it in the product, it needs an owner decision (like the college exception) and an admin-reviewed flow:
  - an admin picks a question here, writes an **original** statement and tests, and sets company tags;
  - the problem keeps a link back to this source and a "reported in interviews" label.
- Company names are trademarks. Show them as "reported at", never as an endorsement.

## Overall

| Difficulty | Pairs |
|---|---|
| Medium | 9,552 |
| Easy | 4,148 |
| Hard | 3,222 |

Most common topics: Array (9,577), String (4,182), Hash Table (3,921), Dynamic Programming (2,849), Sorting (2,538), Math (2,364), Depth-First Search (1,816), Two Pointers (1,765), Greedy (1,723), Binary Search (1,620), Breadth-First Search (1,619), Matrix (1,393), Stack (1,264), Heap (Priority Queue) (1,163), Tree (1,113).

### Questions reported at the most companies

| # | Question | Difficulty | Companies |
|---|---|---|---|
| 1 | [Two Sum](https://leetcode.com/problems/two-sum/) | Easy | 114 |
| 2 | [LRU Cache](https://leetcode.com/problems/lru-cache/) | Medium | 103 |
| 3 | [Merge Intervals](https://leetcode.com/problems/merge-intervals/) | Medium | 100 |
| 4 | [Longest Substring Without Repeating Characters](https://leetcode.com/problems/longest-substring-without-repeating-characters/) | Medium | 96 |
| 5 | [Valid Parentheses](https://leetcode.com/problems/valid-parentheses/) | Easy | 90 |
| 6 | [Best Time to Buy and Sell Stock](https://leetcode.com/problems/best-time-to-buy-and-sell-stock/) | Easy | 82 |
| 7 | [Number of Islands](https://leetcode.com/problems/number-of-islands/) | Medium | 82 |
| 8 | [Group Anagrams](https://leetcode.com/problems/group-anagrams/) | Medium | 76 |
| 9 | [Trapping Rain Water](https://leetcode.com/problems/trapping-rain-water/) | Hard | 71 |
| 10 | [Longest Palindromic Substring](https://leetcode.com/problems/longest-palindromic-substring/) | Medium | 66 |
| 11 | [Maximum Subarray](https://leetcode.com/problems/maximum-subarray/) | Medium | 56 |
| 12 | [Longest Common Prefix](https://leetcode.com/problems/longest-common-prefix/) | Easy | 52 |
| 13 | [3Sum](https://leetcode.com/problems/3sum/) | Medium | 49 |
| 14 | [Top K Frequent Elements](https://leetcode.com/problems/top-k-frequent-elements/) | Medium | 49 |
| 15 | [Container With Most Water](https://leetcode.com/problems/container-with-most-water/) | Medium | 48 |
| 16 | [Sliding Window Maximum](https://leetcode.com/problems/sliding-window-maximum/) | Hard | 48 |
| 17 | [Rotting Oranges](https://leetcode.com/problems/rotting-oranges/) | Medium | 47 |
| 18 | [Merge k Sorted Lists](https://leetcode.com/problems/merge-k-sorted-lists/) | Hard | 46 |
| 19 | [Search in Rotated Sorted Array](https://leetcode.com/problems/search-in-rotated-sorted-array/) | Medium | 45 |
| 20 | [Course Schedule](https://leetcode.com/problems/course-schedule/) | Medium | 43 |
| 21 | [Spiral Matrix](https://leetcode.com/problems/spiral-matrix/) | Medium | 42 |
| 22 | [Median of Two Sorted Arrays](https://leetcode.com/problems/median-of-two-sorted-arrays/) | Hard | 41 |
| 23 | [Decode String](https://leetcode.com/problems/decode-string/) | Medium | 41 |
| 24 | [Find Median from Data Stream](https://leetcode.com/problems/find-median-from-data-stream/) | Hard | 41 |
| 25 | [Subarray Sum Equals K](https://leetcode.com/problems/subarray-sum-equals-k/) | Medium | 40 |
| 26 | [Koko Eating Bananas](https://leetcode.com/problems/koko-eating-bananas/) | Medium | 40 |
| 27 | [Meeting Rooms II](https://leetcode.com/problems/meeting-rooms-ii/) | Medium | 40 |
| 28 | [Valid Palindrome](https://leetcode.com/problems/valid-palindrome/) | Easy | 39 |
| 29 | [String Compression](https://leetcode.com/problems/string-compression/) | Medium | 38 |
| 30 | [Longest Consecutive Sequence](https://leetcode.com/problems/longest-consecutive-sequence/) | Medium | 38 |
| 31 | [Move Zeroes](https://leetcode.com/problems/move-zeroes/) | Easy | 37 |
| 32 | [Kth Largest Element in an Array](https://leetcode.com/problems/kth-largest-element-in-an-array/) | Medium | 37 |
| 33 | [Sort Colors](https://leetcode.com/problems/sort-colors/) | Medium | 37 |
| 34 | [Min Stack](https://leetcode.com/problems/min-stack/) | Medium | 36 |
| 35 | [House Robber](https://leetcode.com/problems/house-robber/) | Medium | 36 |
| 36 | [Course Schedule II](https://leetcode.com/problems/course-schedule-ii/) | Medium | 36 |
| 37 | [Asteroid Collision](https://leetcode.com/problems/asteroid-collision/) | Medium | 35 |
| 38 | [Coin Change](https://leetcode.com/problems/coin-change/) | Medium | 35 |
| 39 | [Generate Parentheses](https://leetcode.com/problems/generate-parentheses/) | Medium | 35 |
| 40 | [Word Ladder](https://leetcode.com/problems/word-ladder/) | Hard | 35 |

## Top questions by company

Sorted by most recent window first, then frequency. 15 per company; the full lists are in the CSV.

### Amazon

2015 questions; 443 reported in the last 3 months.

| Question | Difficulty | Topics | Most recent | Freq | 2nd snapshot |
|---|---|---|---|---|---|
| [Two Sum](https://leetcode.com/problems/two-sum/) | Easy | Array, Hash Table | 30 days | 100.0 | yes |
| [Trapping Rain Water](https://leetcode.com/problems/trapping-rain-water/) | Hard | Array, Two Pointers, Dynamic Programming | 30 days | 87.9 | yes |
| [LRU Cache](https://leetcode.com/problems/lru-cache/) | Medium | Hash Table, Linked List, Design | 30 days | 87.9 | yes |
| [Number of Islands](https://leetcode.com/problems/number-of-islands/) | Medium | Array, Depth-First Search, Breadth-First Search | 30 days | 85.0 | yes |
| [Longest Substring Without Repeating Characters](https://leetcode.com/problems/longest-substring-without-repeating-characters/) | Medium | Hash Table, String, Sliding Window | 30 days | 83.9 | yes |
| [Best Time to Buy and Sell Stock](https://leetcode.com/problems/best-time-to-buy-and-sell-stock/) | Easy | Array, Dynamic Programming | 30 days | 83.8 | yes |
| [Group Anagrams](https://leetcode.com/problems/group-anagrams/) | Medium | Array, Hash Table, String | 30 days | 80.1 | yes |
| [Add Two Numbers](https://leetcode.com/problems/add-two-numbers/) | Medium | Linked List, Math, Recursion | 30 days | 79.7 | yes |
| [3Sum](https://leetcode.com/problems/3sum/) | Medium | Array, Two Pointers, Sorting | 30 days | 78.6 | yes |
| [Longest Palindromic Substring](https://leetcode.com/problems/longest-palindromic-substring/) | Medium | Two Pointers, String, Dynamic Programming | 30 days | 78.6 | yes |
| [Reorganize String](https://leetcode.com/problems/reorganize-string/) | Medium | Hash Table, String, Greedy | 30 days | 78.0 | yes |
| [Median of Two Sorted Arrays](https://leetcode.com/problems/median-of-two-sorted-arrays/) | Hard | Array, Binary Search, Divide and Conquer | 30 days | 76.8 | yes |
| [Merge Intervals](https://leetcode.com/problems/merge-intervals/) | Medium | Array, Sorting, Quicksort | 30 days | 76.4 | yes |
| [Container With Most Water](https://leetcode.com/problems/container-with-most-water/) | Medium | Array, Two Pointers, Greedy | 30 days | 76.2 | yes |
| [Koko Eating Bananas](https://leetcode.com/problems/koko-eating-bananas/) | Medium | Array, Binary Search | 30 days | 74.9 | yes |

### Google

2324 questions; 452 reported in the last 3 months.

| Question | Difficulty | Topics | Most recent | Freq | 2nd snapshot |
|---|---|---|---|---|---|
| [Two Sum](https://leetcode.com/problems/two-sum/) | Easy | Array, Hash Table | 30 days | 100.0 | yes |
| [Add Two Numbers](https://leetcode.com/problems/add-two-numbers/) | Medium | Linked List, Math, Recursion | 30 days | 78.6 | yes |
| [Median of Two Sorted Arrays](https://leetcode.com/problems/median-of-two-sorted-arrays/) | Hard | Array, Binary Search, Divide and Conquer | 30 days | 74.3 | yes |
| [Palindrome Number](https://leetcode.com/problems/palindrome-number/) | Easy | Math | 30 days | 73.8 | yes |
| [Longest Common Prefix](https://leetcode.com/problems/longest-common-prefix/) | Easy | Array, String, Trie | 30 days | 73.8 | yes |
| [Trapping Rain Water](https://leetcode.com/problems/trapping-rain-water/) | Hard | Array, Two Pointers, Dynamic Programming | 30 days | 73.5 | yes |
| [3Sum](https://leetcode.com/problems/3sum/) | Medium | Array, Two Pointers, Sorting | 30 days | 72.8 | yes |
| [Longest Substring Without Repeating Characters](https://leetcode.com/problems/longest-substring-without-repeating-characters/) | Medium | Hash Table, String, Sliding Window | 30 days | 72.6 | yes |
| [Best Time to Buy and Sell Stock](https://leetcode.com/problems/best-time-to-buy-and-sell-stock/) | Easy | Array, Dynamic Programming | 30 days | 71.9 | yes |
| [Longest Consecutive Sequence](https://leetcode.com/problems/longest-consecutive-sequence/) | Medium | Array, Hash Table, Union-Find | 30 days | 70.8 | yes |
| [Longest Palindromic Substring](https://leetcode.com/problems/longest-palindromic-substring/) | Medium | Two Pointers, String, Dynamic Programming | 30 days | 69.4 | yes |
| [Merge Sorted Array](https://leetcode.com/problems/merge-sorted-array/) | Easy | Array, Two Pointers, Sorting | 30 days | 69.2 | yes |
| [Container With Most Water](https://leetcode.com/problems/container-with-most-water/) | Medium | Array, Two Pointers, Greedy | 30 days | 68.4 | yes |
| [Valid Parentheses](https://leetcode.com/problems/valid-parentheses/) | Easy | String, Stack, Bracket Sequences | 30 days | 67.4 | yes |
| [Majority Element](https://leetcode.com/problems/majority-element/) | Easy | Array, Hash Table, Divide and Conquer | 30 days | 66.6 | yes |

### Microsoft

1371 questions; 207 reported in the last 3 months.

| Question | Difficulty | Topics | Most recent | Freq | 2nd snapshot |
|---|---|---|---|---|---|
| [Two Sum](https://leetcode.com/problems/two-sum/) | Easy | Array, Hash Table | 30 days | 100.0 | yes |
| [Longest Substring Without Repeating Characters](https://leetcode.com/problems/longest-substring-without-repeating-characters/) | Medium | Hash Table, String, Sliding Window | 30 days | 80.0 | yes |
| [Longest Palindromic Substring](https://leetcode.com/problems/longest-palindromic-substring/) | Medium | Two Pointers, String, Dynamic Programming | 30 days | 79.9 | yes |
| [Best Time to Buy and Sell Stock](https://leetcode.com/problems/best-time-to-buy-and-sell-stock/) | Easy | Array, Dynamic Programming | 30 days | 78.0 | yes |
| [LRU Cache](https://leetcode.com/problems/lru-cache/) | Medium | Hash Table, Linked List, Design | 30 days | 77.9 | yes |
| [Trapping Rain Water](https://leetcode.com/problems/trapping-rain-water/) | Hard | Array, Two Pointers, Dynamic Programming | 30 days | 77.9 | yes |
| [Subarray Sum Equals K](https://leetcode.com/problems/subarray-sum-equals-k/) | Medium | Array, Hash Table, Prefix Sum | 30 days | 75.2 | yes |
| [Median of Two Sorted Arrays](https://leetcode.com/problems/median-of-two-sorted-arrays/) | Hard | Array, Binary Search, Divide and Conquer | 30 days | 75.2 | yes |
| [3Sum](https://leetcode.com/problems/3sum/) | Medium | Array, Two Pointers, Sorting | 30 days | 74.9 | yes |
| [Longest Common Prefix](https://leetcode.com/problems/longest-common-prefix/) | Easy | Array, String, Trie | 30 days | 72.4 | yes |
| [Valid Parentheses](https://leetcode.com/problems/valid-parentheses/) | Easy | String, Stack, Bracket Sequences | 30 days | 72.0 | yes |
| [Remove Duplicates from Sorted Array](https://leetcode.com/problems/remove-duplicates-from-sorted-array/) | Easy | Array, Two Pointers | 30 days | 72.0 | yes |
| [Group Anagrams](https://leetcode.com/problems/group-anagrams/) | Medium | Array, Hash Table, String | 30 days | 70.0 | yes |
| [Majority Element](https://leetcode.com/problems/majority-element/) | Easy | Array, Hash Table, Divide and Conquer | 30 days | 69.8 | yes |
| [Climbing Stairs](https://leetcode.com/problems/climbing-stairs/) | Easy | Math, Dynamic Programming, Memoization | 30 days | 66.3 | yes |

### Meta

1396 questions; 162 reported in the last 3 months.

| Question | Difficulty | Topics | Most recent | Freq | 2nd snapshot |
|---|---|---|---|---|---|
| [Two Sum](https://leetcode.com/problems/two-sum/) | Easy | Array, Hash Table | 30 days | 92.9 | yes |
| [Diameter of Binary Tree](https://leetcode.com/problems/diameter-of-binary-tree/) | Easy | Tree, Depth-First Search, Binary Tree | 30 days | 87.9 | yes |
| [Merge Sorted Array](https://leetcode.com/problems/merge-sorted-array/) | Easy | Array, Two Pointers, Sorting | 30 days | 86.8 | yes |
| [Best Time to Buy and Sell Stock](https://leetcode.com/problems/best-time-to-buy-and-sell-stock/) | Easy | Array, Dynamic Programming | 30 days | 84.2 | yes |
| [Valid Palindrome](https://leetcode.com/problems/valid-palindrome/) | Easy | Two Pointers, String | 30 days | 83.8 | yes |
| [Valid Parentheses](https://leetcode.com/problems/valid-parentheses/) | Easy | String, Stack, Bracket Sequences | 30 days | 76.4 | yes |
| [Add Two Numbers](https://leetcode.com/problems/add-two-numbers/) | Medium | Linked List, Math, Recursion | 30 days | 75.3 | yes |
| [3Sum](https://leetcode.com/problems/3sum/) | Medium | Array, Two Pointers, Sorting | 30 days | 72.4 | yes |
| [Minimum Add to Make Parentheses Valid](https://leetcode.com/problems/minimum-add-to-make-parentheses-valid/) | Medium | String, Stack, Greedy | 30 days | 72.0 | yes |
| [Median of Two Sorted Arrays](https://leetcode.com/problems/median-of-two-sorted-arrays/) | Hard | Array, Binary Search, Divide and Conquer | 30 days | 69.9 | yes |
| [Remove Duplicates from Sorted Array](https://leetcode.com/problems/remove-duplicates-from-sorted-array/) | Easy | Array, Two Pointers | 30 days | 69.2 | yes |
| [Palindrome Number](https://leetcode.com/problems/palindrome-number/) | Easy | Math | 30 days | 65.6 | yes |
| [Subsets](https://leetcode.com/problems/subsets/) | Medium | Array, Backtracking, Bit Manipulation | 30 days | 63.8 | yes |
| [Merge Two Sorted Lists](https://leetcode.com/problems/merge-two-sorted-lists/) | Easy | Linked List, Recursion | 30 days | 60.2 | yes |
| [Spiral Matrix](https://leetcode.com/problems/spiral-matrix/) | Medium | Array, Matrix, Simulation | 30 days | 53.1 | yes |

### Apple

282 questions; 26 reported in the last 3 months.

| Question | Difficulty | Topics | Most recent | Freq | 2nd snapshot |
|---|---|---|---|---|---|
| [LRU Cache](https://leetcode.com/problems/lru-cache/) | Medium | Hash Table, Linked List, Design | 30 days | 100.0 | yes |
| [Merge Intervals](https://leetcode.com/problems/merge-intervals/) | Medium | Array, Sorting, Quicksort | 30 days | 84.1 | yes |
| [Best Time to Buy and Sell Stock](https://leetcode.com/problems/best-time-to-buy-and-sell-stock/) | Easy | Array, Dynamic Programming | 30 days | 79.9 | yes |
| [Longest Substring Without Repeating Characters](https://leetcode.com/problems/longest-substring-without-repeating-characters/) | Medium | Hash Table, String, Sliding Window | 30 days | 69.0 | yes |
| [Number of Islands](https://leetcode.com/problems/number-of-islands/) | Medium | Array, Depth-First Search, Breadth-First Search | 3 months | 79.9 | yes |
| [Rotate Array](https://leetcode.com/problems/rotate-array/) | Medium | Array, Math, Two Pointers | 3 months | 77.7 | yes |
| [Reverse Linked List](https://leetcode.com/problems/reverse-linked-list/) | Easy | Linked List, Recursion | 3 months | 77.1 | yes |
| [Longest Common Prefix](https://leetcode.com/problems/longest-common-prefix/) | Easy | Array, String, Trie | 3 months | 75.8 | yes |
| [Group Anagrams](https://leetcode.com/problems/group-anagrams/) | Medium | Array, Hash Table, String | 3 months | 73.8 | yes |
| [Course Schedule II](https://leetcode.com/problems/course-schedule-ii/) | Medium | Depth-First Search, Breadth-First Search, Graph Theory | 3 months | 73.8 | yes |
| [Time Based Key-Value Store](https://leetcode.com/problems/time-based-key-value-store/) | Medium | Hash Table, String, Binary Search | 3 months | 68.1 | yes |
| [Subarray Product Less Than K](https://leetcode.com/problems/subarray-product-less-than-k/) | Medium | Array, Binary Search, Sliding Window | 3 months | 68.1 | yes |
| [Minimum Cost to Hire K Workers](https://leetcode.com/problems/minimum-cost-to-hire-k-workers/) | Hard | Array, Greedy, Sorting | 3 months | 66.1 | no |
| [Word Ladder](https://leetcode.com/problems/word-ladder/) | Hard | Hash Table, String, Breadth-First Search | 3 months | 65.0 | yes |
| [Insert Delete GetRandom O(1)](https://leetcode.com/problems/insert-delete-getrandom-o1/) | Medium | Array, Hash Table, Math | 3 months | 65.0 | yes |

### Adobe

147 questions; 8 reported in the last 3 months.

| Question | Difficulty | Topics | Most recent | Freq | 2nd snapshot |
|---|---|---|---|---|---|
| [Design Authentication Manager](https://leetcode.com/problems/design-authentication-manager/) | Medium | Hash Table, Linked List, Design | 30 days | 63.1 | no |
| [Find Peak Element](https://leetcode.com/problems/find-peak-element/) | Medium | Array, Binary Search | 30 days | 55.2 | no |
| [Longest Palindromic Substring](https://leetcode.com/problems/longest-palindromic-substring/) | Medium | Two Pointers, String, Dynamic Programming | 3 months | 82.4 | yes |
| [Find Median from Data Stream](https://leetcode.com/problems/find-median-from-data-stream/) | Hard | Two Pointers, Design, Sorting | 3 months | 69.3 | no |
| [Count Subarrays With Fixed Bounds](https://leetcode.com/problems/count-subarrays-with-fixed-bounds/) | Hard | Array, Queue, Sliding Window | 3 months | 63.1 | no |
| [Building Boxes](https://leetcode.com/problems/building-boxes/) | Hard | Math, Binary Search, Greedy | 3 months | 55.2 | no |
| [Second Highest Salary](https://leetcode.com/problems/second-highest-salary/) | Medium | Database | 3 months | 55.2 | no |
| [Maximize Distance to Closest Person](https://leetcode.com/problems/maximize-distance-to-closest-person/) | Medium | Array | 3 months | 44.1 | no |
| [LRU Cache](https://leetcode.com/problems/lru-cache/) | Medium | Hash Table, Linked List, Design | 6 months | 91.3 | yes |
| [Best Time to Buy and Sell Stock](https://leetcode.com/problems/best-time-to-buy-and-sell-stock/) | Easy | Array, Dynamic Programming | 6 months | 78.7 | yes |
| [Fruit Into Baskets](https://leetcode.com/problems/fruit-into-baskets/) | Medium | Array, Hash Table, Sliding Window | 6 months | 74.4 | yes |
| [Gas Station](https://leetcode.com/problems/gas-station/) | Medium | Array, Greedy | 6 months | 63.1 | yes |
| [Flatten Nested List Iterator](https://leetcode.com/problems/flatten-nested-list-iterator/) | Medium | Stack, Tree, Depth-First Search | 6 months | 63.1 | yes |
| [Flatten a Multilevel Doubly Linked List](https://leetcode.com/problems/flatten-a-multilevel-doubly-linked-list/) | Medium | Linked List, Depth-First Search, Doubly-Linked List | 6 months | 55.2 | no |
| [Merge Two Sorted Lists](https://leetcode.com/problems/merge-two-sorted-lists/) | Easy | Linked List, Recursion | 6 months | 55.2 | no |

### Flipkart

93 questions; 5 reported in the last 3 months.

| Question | Difficulty | Topics | Most recent | Freq | 2nd snapshot |
|---|---|---|---|---|---|
| [Container With Most Water](https://leetcode.com/problems/container-with-most-water/) | Medium | Array, Two Pointers, Greedy | 30 days | 84.6 | yes |
| [Contain Virus](https://leetcode.com/problems/contain-virus/) | Hard | Array, Depth-First Search, Breadth-First Search | 3 months | 100.0 | yes |
| [Next Greater Element I](https://leetcode.com/problems/next-greater-element-i/) | Easy | Array, Hash Table, Stack | 3 months | 63.9 | yes |
| [Minimum Number of Days to Make m Bouquets](https://leetcode.com/problems/minimum-number-of-days-to-make-m-bouquets/) | Medium | Array, Binary Search | 3 months | 52.0 | yes |
| [Loud and Rich](https://leetcode.com/problems/loud-and-rich/) | Medium | Array, Depth-First Search, Graph Theory | 3 months | 42.5 | no |
| [Rotting Oranges](https://leetcode.com/problems/rotting-oranges/) | Medium | Array, Breadth-First Search, Matrix | 6 months | 80.3 | yes |
| [Cheapest Flights Within K Stops](https://leetcode.com/problems/cheapest-flights-within-k-stops/) | Medium | Dynamic Programming, Depth-First Search, Breadth-First Search | 6 months | 63.9 | yes |
| [Best Time to Buy and Sell Stock](https://leetcode.com/problems/best-time-to-buy-and-sell-stock/) | Easy | Array, Dynamic Programming | 6 months | 52.0 | yes |
| [Jump Game II](https://leetcode.com/problems/jump-game-ii/) | Medium | Array, Dynamic Programming, Greedy | 6 months | 52.0 | no |
| [Maximum Points You Can Obtain from Cards](https://leetcode.com/problems/maximum-points-you-can-obtain-from-cards/) | Medium | Array, Sliding Window, Prefix Sum | older | 96.7 | yes |
| [Transform Array to All Equal Elements](https://leetcode.com/problems/transform-array-to-all-equal-elements/) | Medium | Array, Greedy | older | 82.6 | yes |
| [Two Sum](https://leetcode.com/problems/two-sum/) | Easy | Array, Hash Table | older | 75.0 | yes |
| [Gas Station](https://leetcode.com/problems/gas-station/) | Medium | Array, Greedy | older | 71.9 | yes |
| [Trapping Rain Water](https://leetcode.com/problems/trapping-rain-water/) | Hard | Array, Two Pointers, Dynamic Programming | older | 68.2 | yes |
| [Largest Rectangle in Histogram](https://leetcode.com/problems/largest-rectangle-in-histogram/) | Hard | Array, Stack, Monotonic Stack | older | 68.2 | yes |

### Uber

336 questions; 5 reported in the last 3 months.

| Question | Difficulty | Topics | Most recent | Freq | 2nd snapshot |
|---|---|---|---|---|---|
| [Escape the Spreading Fire](https://leetcode.com/problems/escape-the-spreading-fire/) | Hard | Array, Binary Search, Breadth-First Search | 30 days | 63.2 | yes |
| [Alien Dictionary](https://leetcode.com/problems/alien-dictionary/) | Hard | Array, String, Depth-First Search | 3 months | 96.4 | yes |
| [Number of Islands II](https://leetcode.com/problems/number-of-islands-ii/) | Hard | Array, Hash Table, Union-Find | 3 months | 93.2 | yes |
| [Minimum Number of Refueling Stops](https://leetcode.com/problems/minimum-number-of-refueling-stops/) | Hard | Array, Dynamic Programming, Greedy | 3 months | 43.8 | yes |
| [Maximize Sum of Weights after Edge Removals](https://leetcode.com/problems/maximize-sum-of-weights-after-edge-removals/) | Hard | Dynamic Programming, Tree, Depth-First Search | 3 months | 35.4 | no |
| [Bus Routes](https://leetcode.com/problems/bus-routes/) | Hard | Array, Hash Table, Breadth-First Search | 6 months | 100.0 | yes |
| [Longest Continuous Subarray With Absolute Diff Less Than or Equal to Limit](https://leetcode.com/problems/longest-continuous-subarray-with-absolute-diff-less-than-or-equal-to-limit/) | Medium | Array, Queue, Sliding Window | 6 months | 93.9 | yes |
| [Construct Quad Tree](https://leetcode.com/problems/construct-quad-tree/) | Medium | Array, Divide and Conquer, Tree | 6 months | 89.3 | yes |
| [Squares of a Sorted Array](https://leetcode.com/problems/squares-of-a-sorted-array/) | Easy | Array, Two Pointers, Sorting | 6 months | 88.5 | yes |
| [Number of Islands](https://leetcode.com/problems/number-of-islands/) | Medium | Array, Depth-First Search, Breadth-First Search | 6 months | 88.5 | yes |
| [First Unique Number](https://leetcode.com/problems/first-unique-number/) | Medium | Array, Hash Table, Design | 6 months | 86.7 | yes |
| [Kth Smallest Element in a BST](https://leetcode.com/problems/kth-smallest-element-in-a-bst/) | Medium | Tree, Depth-First Search, Binary Search Tree | 6 months | 83.6 | yes |
| [Find the Closest Palindrome](https://leetcode.com/problems/find-the-closest-palindrome/) | Hard | Math, String | 6 months | 80.7 | yes |
| [Minimum Edge Reversals So Every Node Is Reachable](https://leetcode.com/problems/minimum-edge-reversals-so-every-node-is-reachable/) | Hard | Dynamic Programming, Depth-First Search, Breadth-First Search | 6 months | 80.0 | yes |
| [Word Search](https://leetcode.com/problems/word-search/) | Medium | Array, String, Backtracking | 6 months | 79.4 | yes |

### Goldman Sachs

246 questions; 18 reported in the last 3 months.

| Question | Difficulty | Topics | Most recent | Freq | 2nd snapshot |
|---|---|---|---|---|---|
| [Trapping Rain Water](https://leetcode.com/problems/trapping-rain-water/) | Hard | Array, Two Pointers, Dynamic Programming | 30 days | 100.0 | yes |
| [Palindromic Substrings](https://leetcode.com/problems/palindromic-substrings/) | Medium | Two Pointers, String, Dynamic Programming | 30 days | 42.2 | yes |
| [Median of Two Sorted Arrays](https://leetcode.com/problems/median-of-two-sorted-arrays/) | Hard | Array, Binary Search, Divide and Conquer | 3 months | 80.0 | yes |
| [First Unique Character in a String](https://leetcode.com/problems/first-unique-character-in-a-string/) | Easy | Hash Table, String, Queue | 3 months | 77.6 | yes |
| [High Five](https://leetcode.com/problems/high-five/) | Easy | Array, Hash Table, Sorting | 3 months | 75.8 | yes |
| [Minimum Path Sum](https://leetcode.com/problems/minimum-path-sum/) | Medium | Array, Dynamic Programming, Matrix | 3 months | 70.3 | yes |
| [Container With Most Water](https://leetcode.com/problems/container-with-most-water/) | Medium | Array, Two Pointers, Greedy | 3 months | 65.8 | yes |
| [Sell Diminishing-Valued Colored Balls](https://leetcode.com/problems/sell-diminishing-valued-colored-balls/) | Medium | Array, Math, Binary Search | 3 months | 55.5 | no |
| [Longest Palindromic Subsequence](https://leetcode.com/problems/longest-palindromic-subsequence/) | Medium | String, Dynamic Programming | 3 months | 54.3 | yes |
| [Longest Palindromic Substring](https://leetcode.com/problems/longest-palindromic-substring/) | Medium | Two Pointers, String, Dynamic Programming | 3 months | 44.5 | yes |
| [Search a 2D Matrix](https://leetcode.com/problems/search-a-2d-matrix/) | Medium | Array, Binary Search, Matrix | 3 months | 42.2 | yes |
| [Make Lexicographically Smallest Array by Swapping Elements](https://leetcode.com/problems/make-lexicographically-smallest-array-by-swapping-elements/) | Medium | Array, Union-Find, Sorting | 3 months | 39.5 | no |
| [Count Paths That Can Form a Palindrome in a Tree](https://leetcode.com/problems/count-paths-that-can-form-a-palindrome-in-a-tree/) | Hard | Hash Table, Bit Manipulation, Tree | 3 months | 39.5 | no |
| [Rotting Oranges](https://leetcode.com/problems/rotting-oranges/) | Medium | Array, Breadth-First Search, Matrix | 3 months | 39.5 | yes |
| [Domino and Tromino Tiling](https://leetcode.com/problems/domino-and-tromino-tiling/) | Medium | Dynamic Programming | 3 months | 36.4 | no |

### Walmart Labs

135 questions; 6 reported in the last 3 months.

| Question | Difficulty | Topics | Most recent | Freq | 2nd snapshot |
|---|---|---|---|---|---|
| [Delete and Earn](https://leetcode.com/problems/delete-and-earn/) | Medium | Array, Hash Table, Dynamic Programming | 30 days | 81.7 | no |
| [Top K Frequent Elements](https://leetcode.com/problems/top-k-frequent-elements/) | Medium | Array, Hash Table, Divide and Conquer | 30 days | 75.1 | yes |
| [Valid Parentheses](https://leetcode.com/problems/valid-parentheses/) | Easy | String, Stack, Bracket Sequences | 3 months | 95.2 | yes |
| [Merge Intervals](https://leetcode.com/problems/merge-intervals/) | Medium | Array, Sorting, Quicksort | 3 months | 93.4 | yes |
| [Course Schedule II](https://leetcode.com/problems/course-schedule-ii/) | Medium | Depth-First Search, Breadth-First Search, Graph Theory | 3 months | 60.4 | yes |
| [Minimum Absolute Difference](https://leetcode.com/problems/minimum-absolute-difference/) | Easy | Array, Sorting | 3 months | 60.4 | yes |
| [Number of Islands](https://leetcode.com/problems/number-of-islands/) | Medium | Array, Depth-First Search, Breadth-First Search | 6 months | 96.9 | yes |
| [Group Anagrams](https://leetcode.com/problems/group-anagrams/) | Medium | Array, Hash Table, String | 6 months | 84.5 | yes |
| [Word Break](https://leetcode.com/problems/word-break/) | Medium | Array, Hash Table, String | 6 months | 81.7 | yes |
| [3Sum](https://leetcode.com/problems/3sum/) | Medium | Array, Two Pointers, Sorting | 6 months | 78.6 | yes |
| [Max Stack](https://leetcode.com/problems/max-stack/) | Hard | Linked List, Stack, Design | 6 months | 75.1 | yes |
| [Advantage Shuffle](https://leetcode.com/problems/advantage-shuffle/) | Medium | Array, Two Pointers, Greedy | 6 months | 71.1 | yes |
| [Sort Colors](https://leetcode.com/problems/sort-colors/) | Medium | Array, Two Pointers, Sorting | 6 months | 71.1 | yes |
| [Sliding Window Maximum](https://leetcode.com/problems/sliding-window-maximum/) | Hard | Array, Queue, Sliding Window | 6 months | 52.9 | yes |
| [Longest Substring Without Repeating Characters](https://leetcode.com/problems/longest-substring-without-repeating-characters/) | Medium | Hash Table, String, Sliding Window | older | 100.0 | yes |

### Oracle

282 questions; 10 reported in the last 3 months.

| Question | Difficulty | Topics | Most recent | Freq | 2nd snapshot |
|---|---|---|---|---|---|
| [Longest Substring Without Repeating Characters](https://leetcode.com/problems/longest-substring-without-repeating-characters/) | Medium | Hash Table, String, Sliding Window | 30 days | 84.6 | yes |
| [Number of Islands](https://leetcode.com/problems/number-of-islands/) | Medium | Array, Depth-First Search, Breadth-First Search | 30 days | 83.3 | yes |
| [Decode String](https://leetcode.com/problems/decode-string/) | Medium | String, Stack, Recursion | 30 days | 63.8 | yes |
| [Two Sum](https://leetcode.com/problems/two-sum/) | Easy | Array, Hash Table | 3 months | 85.3 | yes |
| [Merge k Sorted Lists](https://leetcode.com/problems/merge-k-sorted-lists/) | Hard | Linked List, Divide and Conquer, Heap (Priority Queue) | 3 months | 75.7 | yes |
| [Meeting Rooms II](https://leetcode.com/problems/meeting-rooms-ii/) | Medium | Array, Two Pointers, Greedy | 3 months | 71.2 | yes |
| [Search in Rotated Sorted Array](https://leetcode.com/problems/search-in-rotated-sorted-array/) | Medium | Array, Binary Search | 3 months | 69.9 | yes |
| [Maximum Subarray](https://leetcode.com/problems/maximum-subarray/) | Medium | Array, Divide and Conquer, Dynamic Programming | 3 months | 62.0 | yes |
| [Cheapest Flights Within K Stops](https://leetcode.com/problems/cheapest-flights-within-k-stops/) | Medium | Dynamic Programming, Depth-First Search, Breadth-First Search | 3 months | 34.7 | no |
| [4Sum](https://leetcode.com/problems/4sum/) | Medium | Array, Two Pointers, Sorting | 3 months | 26.6 | no |
| [Group Anagrams](https://leetcode.com/problems/group-anagrams/) | Medium | Array, Hash Table, String | 6 months | 81.0 | yes |
| [Remove All Adjacent Duplicates in String II](https://leetcode.com/problems/remove-all-adjacent-duplicates-in-string-ii/) | Medium | String, Stack | 6 months | 65.5 | yes |
| [Valid Parenthesis String](https://leetcode.com/problems/valid-parenthesis-string/) | Medium | String, Dynamic Programming, Stack | 6 months | 34.7 | no |
| [Accounts Merge](https://leetcode.com/problems/accounts-merge/) | Medium | Array, Hash Table, String | 6 months | 26.6 | no |
| [LRU Cache](https://leetcode.com/problems/lru-cache/) | Medium | Hash Table, Linked List, Design | older | 100.0 | yes |

### Salesforce

196 questions; 11 reported in the last 3 months.

| Question | Difficulty | Topics | Most recent | Freq | 2nd snapshot |
|---|---|---|---|---|---|
| [Minimum Operations to Reduce an Integer to 0](https://leetcode.com/problems/minimum-operations-to-reduce-an-integer-to-0/) | Medium | Dynamic Programming, Greedy, Bit Manipulation | 30 days | 100.0 | yes |
| [Put Marbles in Bags](https://leetcode.com/problems/put-marbles-in-bags/) | Hard | Array, Greedy, Sorting | 30 days | 45.3 | no |
| [String Compression](https://leetcode.com/problems/string-compression/) | Medium | Two Pointers, String | 3 months | 87.9 | yes |
| [LFU Cache](https://leetcode.com/problems/lfu-cache/) | Hard | Hash Table, Linked List, Design | 3 months | 80.1 | yes |
| [Course Schedule II](https://leetcode.com/problems/course-schedule-ii/) | Medium | Depth-First Search, Breadth-First Search, Graph Theory | 3 months | 62.6 | yes |
| [Asteroid Collision](https://leetcode.com/problems/asteroid-collision/) | Medium | Array, Stack, Simulation | 3 months | 54.5 | yes |
| [Course Schedule](https://leetcode.com/problems/course-schedule/) | Medium | Depth-First Search, Breadth-First Search, Graph Theory | 3 months | 51.9 | yes |
| [Optimal Account Balancing](https://leetcode.com/problems/optimal-account-balancing/) | Hard | Array, Dynamic Programming, Backtracking | 3 months | 45.3 | yes |
| [Distance to a Cycle in Undirected Graph](https://leetcode.com/problems/distance-to-a-cycle-in-undirected-graph/) | Hard | Depth-First Search, Breadth-First Search, Graph Theory | 3 months | 27.6 | no |
| [Sum of Matrix After Queries](https://leetcode.com/problems/sum-of-matrix-after-queries/) | Medium | Array, Hash Table | 3 months | 27.6 | no |
| [Path Sum II](https://leetcode.com/problems/path-sum-ii/) | Medium | Backtracking, Tree, Depth-First Search | 3 months | 27.6 | no |
| [Time Needed to Rearrange a Binary String](https://leetcode.com/problems/time-needed-to-rearrange-a-binary-string/) | Medium | String, Dynamic Programming, Simulation | 6 months | 78.7 | yes |
| [Maximum Product of Three Numbers](https://leetcode.com/problems/maximum-product-of-three-numbers/) | Easy | Array, Math, Sorting | 6 months | 67.0 | yes |
| [Merge Intervals](https://leetcode.com/problems/merge-intervals/) | Medium | Array, Sorting, Quicksort | 6 months | 59.0 | yes |
| [Minimum Removals to Balance Array](https://leetcode.com/problems/minimum-removals-to-balance-array/) | Medium | Array, Binary Search, Sliding Window | 6 months | 54.5 | yes |

### PayPal

93 questions; 1 reported in the last 3 months.

| Question | Difficulty | Topics | Most recent | Freq | 2nd snapshot |
|---|---|---|---|---|---|
| [Zigzag Conversion](https://leetcode.com/problems/zigzag-conversion/) | Medium | String | 3 months | 100.0 | yes |
| [Longest Increasing Subsequence](https://leetcode.com/problems/longest-increasing-subsequence/) | Medium | Array, Binary Search, Dynamic Programming | 6 months | 91.9 | yes |
| [Minimum Absolute Difference](https://leetcode.com/problems/minimum-absolute-difference/) | Easy | Array, Sorting | older | 93.2 | yes |
| [Find Words That Can Be Formed by Characters](https://leetcode.com/problems/find-words-that-can-be-formed-by-characters/) | Easy | Array, Hash Table, String | older | 83.7 | yes |
| [Count Vowel Strings in Ranges](https://leetcode.com/problems/count-vowel-strings-in-ranges/) | Medium | Array, String, Prefix Sum | older | 81.6 | yes |
| [LRU Cache](https://leetcode.com/problems/lru-cache/) | Medium | Hash Table, Linked List, Design | older | 79.4 | yes |
| [Pythagorean Distance Nodes in a Tree](https://leetcode.com/problems/pythagorean-distance-nodes-in-a-tree/) | Medium | Tree, Breadth-First Search | older | 79.4 | yes |
| [Maximal Square](https://leetcode.com/problems/maximal-square/) | Medium | Array, Dynamic Programming, Matrix | older | 76.9 | yes |
| [Product of Array Except Self](https://leetcode.com/problems/product-of-array-except-self/) | Medium | Array, Prefix Sum | older | 74.1 | yes |
| [Word Search](https://leetcode.com/problems/word-search/) | Medium | Array, String, Backtracking | older | 74.1 | yes |
| [Coin Change](https://leetcode.com/problems/coin-change/) | Medium | Array, Dynamic Programming, Breadth-First Search | older | 74.1 | yes |
| [Longest Substring Without Repeating Characters](https://leetcode.com/problems/longest-substring-without-repeating-characters/) | Medium | Hash Table, String, Sliding Window | older | 71.0 | yes |
| [Merge Intervals](https://leetcode.com/problems/merge-intervals/) | Medium | Array, Sorting, Quicksort | older | 71.0 | yes |
| [Number of Islands](https://leetcode.com/problems/number-of-islands/) | Medium | Array, Depth-First Search, Breadth-First Search | older | 71.0 | yes |
| [Group Anagrams](https://leetcode.com/problems/group-anagrams/) | Medium | Array, Hash Table, String | older | 67.4 | yes |

### Atlassian

57 questions; 2 reported in the last 3 months.

| Question | Difficulty | Topics | Most recent | Freq | 2nd snapshot |
|---|---|---|---|---|---|
| [Minimum Difficulty of a Job Schedule](https://leetcode.com/problems/minimum-difficulty-of-a-job-schedule/) | Hard | Array, Dynamic Programming | 3 months | 47.5 | no |
| [Alphabet Board Path](https://leetcode.com/problems/alphabet-board-path/) | Medium | Hash Table, String | 3 months | 34.3 | no |
| [Rank Teams by Votes](https://leetcode.com/problems/rank-teams-by-votes/) | Medium | Array, Hash Table, String | 6 months | 100.0 | yes |
| [Merge Intervals](https://leetcode.com/problems/merge-intervals/) | Medium | Array, Sorting, Quicksort | 6 months | 83.5 | yes |
| [Best Time to Buy and Sell Stock](https://leetcode.com/problems/best-time-to-buy-and-sell-stock/) | Easy | Array, Dynamic Programming | 6 months | 55.3 | yes |
| [Maximum Xor Product](https://leetcode.com/problems/maximum-xor-product/) | Medium | Math, Greedy, Bit Manipulation | 6 months | 47.5 | yes |
| [Maximum Score with Co-Prime Element](https://leetcode.com/problems/maximum-score-with-co-prime-element/) | Hard | Array, Hash Table, Math | 6 months | 34.3 | yes |
| [Stock Price Fluctuation](https://leetcode.com/problems/stock-price-fluctuation/) | Medium | Hash Table, Design, Heap (Priority Queue) | older | 96.5 | yes |
| [All O`one Data Structure](https://leetcode.com/problems/all-oone-data-structure/) | Hard | Hash Table, Linked List, Design | older | 94.6 | yes |
| [Design Snake Game](https://leetcode.com/problems/design-snake-game/) | Medium | Array, Hash Table, Design | older | 88.7 | yes |
| [Lowest Common Ancestor of a Binary Tree](https://leetcode.com/problems/lowest-common-ancestor-of-a-binary-tree/) | Medium | Tree, Depth-First Search, Binary Tree | older | 76.4 | yes |
| [High-Access Employees](https://leetcode.com/problems/high-access-employees/) | Medium | Array, Hash Table, String | older | 74.2 | yes |
| [Meeting Rooms II](https://leetcode.com/problems/meeting-rooms-ii/) | Medium | Array, Two Pointers, Greedy | older | 72.9 | yes |
| [Find the Width of Columns of a Grid](https://leetcode.com/problems/find-the-width-of-columns-of-a-grid/) | Easy | Array, Matrix | older | 66.9 | yes |
| [Text Justification](https://leetcode.com/problems/text-justification/) | Hard | Array, String, Simulation | older | 63.1 | yes |

### Samsung

55 questions; 0 reported in the last 3 months.

| Question | Difficulty | Topics | Most recent | Freq | 2nd snapshot |
|---|---|---|---|---|---|
| [Two Sum](https://leetcode.com/problems/two-sum/) | Easy | Array, Hash Table | 6 months | 85.6 | yes |
| [Longest Increasing Subsequence](https://leetcode.com/problems/longest-increasing-subsequence/) | Medium | Array, Binary Search, Dynamic Programming | older | 100.0 | yes |
| [Burst Balloons](https://leetcode.com/problems/burst-balloons/) | Hard | Array, Dynamic Programming | older | 100.0 | yes |
| [Substring with Concatenation of All Words](https://leetcode.com/problems/substring-with-concatenation-of-all-words/) | Hard | Hash Table, String, Sliding Window | older | 95.1 | yes |
| [Guess Number Higher or Lower](https://leetcode.com/problems/guess-number-higher-or-lower/) | Easy | Binary Search, Interactive | older | 95.1 | yes |
| [Trapping Rain Water](https://leetcode.com/problems/trapping-rain-water/) | Hard | Array, Two Pointers, Dynamic Programming | older | 92.3 | yes |
| [LRU Cache](https://leetcode.com/problems/lru-cache/) | Medium | Hash Table, Linked List, Design | older | 92.3 | yes |
| [Number of Islands](https://leetcode.com/problems/number-of-islands/) | Medium | Array, Depth-First Search, Breadth-First Search | older | 85.6 | yes |
| [Possible Bipartition](https://leetcode.com/problems/possible-bipartition/) | Medium | Depth-First Search, Breadth-First Search, Union-Find | older | 76.7 | yes |
| [IPO](https://leetcode.com/problems/ipo/) | Hard | Array, Greedy, Sorting | older | 76.7 | yes |
| [Is Graph Bipartite?](https://leetcode.com/problems/is-graph-bipartite/) | Medium | Depth-First Search, Breadth-First Search, Union-Find | older | 70.7 | yes |
| [Subarray Product Less Than K](https://leetcode.com/problems/subarray-product-less-than-k/) | Medium | Array, Binary Search, Sliding Window | older | 70.7 | yes |
| [Find Peak Element](https://leetcode.com/problems/find-peak-element/) | Medium | Array, Binary Search | older | 70.7 | yes |
| [Rotting Oranges](https://leetcode.com/problems/rotting-oranges/) | Medium | Array, Breadth-First Search, Matrix | older | 63.1 | yes |
| [Maximize Distance to Closest Person](https://leetcode.com/problems/maximize-distance-to-closest-person/) | Medium | Array | older | 63.1 | yes |

### Intuit

56 questions; 4 reported in the last 3 months.

| Question | Difficulty | Topics | Most recent | Freq | 2nd snapshot |
|---|---|---|---|---|---|
| [Dungeon Game](https://leetcode.com/problems/dungeon-game/) | Hard | Array, Dynamic Programming, Matrix | 3 months | 81.7 | no |
| [Find Median from Data Stream](https://leetcode.com/problems/find-median-from-data-stream/) | Hard | Two Pointers, Design, Sorting | 3 months | 66.7 | yes |
| [Climbing Stairs](https://leetcode.com/problems/climbing-stairs/) | Easy | Math, Dynamic Programming, Memoization | 3 months | 58.0 | yes |
| [Alien Dictionary](https://leetcode.com/problems/alien-dictionary/) | Hard | Array, String, Depth-First Search | 3 months | 43.1 | no |
| [Valid Parentheses](https://leetcode.com/problems/valid-parentheses/) | Easy | String, Stack, Bracket Sequences | 6 months | 100.0 | yes |
| [Basic Calculator III](https://leetcode.com/problems/basic-calculator-iii/) | Hard | Math, String, Stack | 6 months | 58.0 | yes |
| [Department Top Three Salaries](https://leetcode.com/problems/department-top-three-salaries/) | Hard | Database | 6 months | 43.1 | no |
| [Plus One](https://leetcode.com/problems/plus-one/) | Easy | Array, Math | older | 81.7 | yes |
| [Maximum Product of Three Numbers](https://leetcode.com/problems/maximum-product-of-three-numbers/) | Easy | Array, Math, Sorting | older | 79.8 | yes |
| [Count Islands With Total Value Divisible by K](https://leetcode.com/problems/count-islands-with-total-value-divisible-by-k/) | Medium | Array, Depth-First Search, Breadth-First Search | older | 79.8 | yes |
| [Maximum Difference Score in a Grid](https://leetcode.com/problems/maximum-difference-score-in-a-grid/) | Medium | Array, Dynamic Programming, Matrix | older | 77.7 | yes |
| [Most Profitable Path in a Tree](https://leetcode.com/problems/most-profitable-path-in-a-tree/) | Medium | Array, Tree, Depth-First Search | older | 77.7 | yes |
| [LRU Cache](https://leetcode.com/problems/lru-cache/) | Medium | Hash Table, Linked List, Design | older | 75.5 | yes |
| [Coin Change](https://leetcode.com/problems/coin-change/) | Medium | Array, Dynamic Programming, Breadth-First Search | older | 70.0 | yes |
| [Word Break](https://leetcode.com/problems/word-break/) | Medium | Array, Hash Table, String | older | 70.0 | yes |

### Zoho

144 questions; 3 reported in the last 3 months.

| Question | Difficulty | Topics | Most recent | Freq | 2nd snapshot |
|---|---|---|---|---|---|
| [Best Time to Buy and Sell Stock](https://leetcode.com/problems/best-time-to-buy-and-sell-stock/) | Easy | Array, Dynamic Programming | 3 months | 88.1 | yes |
| [Longest Repeating Character Replacement](https://leetcode.com/problems/longest-repeating-character-replacement/) | Medium | Hash Table, String, Sliding Window | 3 months | 52.2 | no |
| [Sort Array By Parity](https://leetcode.com/problems/sort-array-by-parity/) | Easy | Array, Two Pointers, Sorting | 3 months | 42.0 | no |
| [Longest Substring Without Repeating Characters](https://leetcode.com/problems/longest-substring-without-repeating-characters/) | Medium | Hash Table, String, Sliding Window | 6 months | 100.0 | yes |
| [Angle Between Hands of a Clock](https://leetcode.com/problems/angle-between-hands-of-a-clock/) | Medium | Math | 6 months | 74.1 | yes |
| [Median of Two Sorted Arrays](https://leetcode.com/problems/median-of-two-sorted-arrays/) | Hard | Array, Binary Search, Divide and Conquer | 6 months | 59.6 | yes |
| [Valid Anagram](https://leetcode.com/problems/valid-anagram/) | Easy | Hash Table, String, Sorting | 6 months | 52.2 | yes |
| [Koko Eating Bananas](https://leetcode.com/problems/koko-eating-bananas/) | Medium | Array, Binary Search | 6 months | 52.2 | yes |
| [Sequential Digits](https://leetcode.com/problems/sequential-digits/) | Medium | Enumeration | 6 months | 42.0 | no |
| [Spiral Matrix](https://leetcode.com/problems/spiral-matrix/) | Medium | Array, Matrix, Simulation | older | 98.6 | yes |
| [Two Sum](https://leetcode.com/problems/two-sum/) | Easy | Array, Hash Table | older | 95.5 | yes |
| [Merge Intervals](https://leetcode.com/problems/merge-intervals/) | Medium | Array, Sorting, Quicksort | older | 95.5 | yes |
| [Decode String](https://leetcode.com/problems/decode-string/) | Medium | String, Stack, Recursion | older | 95.5 | yes |
| [Trapping Rain Water](https://leetcode.com/problems/trapping-rain-water/) | Hard | Array, Two Pointers, Dynamic Programming | older | 93.9 | yes |
| [Valid Parentheses](https://leetcode.com/problems/valid-parentheses/) | Easy | String, Stack, Bracket Sequences | older | 92.1 | yes |

### Infosys

254 questions; 77 reported in the last 3 months.

| Question | Difficulty | Topics | Most recent | Freq | 2nd snapshot |
|---|---|---|---|---|---|
| [Two Sum](https://leetcode.com/problems/two-sum/) | Easy | Array, Hash Table | 30 days | 100.0 | yes |
| [Lemonade Change](https://leetcode.com/problems/lemonade-change/) | Easy | Array, Greedy | 30 days | 76.4 | no |
| [Majority Element](https://leetcode.com/problems/majority-element/) | Easy | Array, Hash Table, Divide and Conquer | 30 days | 54.1 | yes |
| [Two City Scheduling](https://leetcode.com/problems/two-city-scheduling/) | Medium | Array, Greedy, Sorting | 30 days | 45.0 | no |
| [Longest Substring Without Repeating Characters](https://leetcode.com/problems/longest-substring-without-repeating-characters/) | Medium | Hash Table, String, Sliding Window | 3 months | 92.9 | yes |
| [Second Highest Salary](https://leetcode.com/problems/second-highest-salary/) | Medium | Database | 3 months | 81.5 | yes |
| [Best Time to Buy and Sell Stock](https://leetcode.com/problems/best-time-to-buy-and-sell-stock/) | Easy | Array, Dynamic Programming | 3 months | 77.8 | yes |
| [Subarray Sum Equals K](https://leetcode.com/problems/subarray-sum-equals-k/) | Medium | Array, Hash Table, Prefix Sum | 3 months | 77.8 | yes |
| [Maximum Subarray](https://leetcode.com/problems/maximum-subarray/) | Medium | Array, Divide and Conquer, Dynamic Programming | 3 months | 76.4 | yes |
| [Gas Station](https://leetcode.com/problems/gas-station/) | Medium | Array, Greedy | 3 months | 76.4 | yes |
| [House Robber](https://leetcode.com/problems/house-robber/) | Medium | Array, Dynamic Programming | 3 months | 69.8 | yes |
| [Climbing Stairs](https://leetcode.com/problems/climbing-stairs/) | Easy | Math, Dynamic Programming, Memoization | 3 months | 67.9 | yes |
| [Stone Game VIII](https://leetcode.com/problems/stone-game-viii/) | Hard | Array, Math, Dynamic Programming | 3 months | 67.9 | yes |
| [Move Zeroes](https://leetcode.com/problems/move-zeroes/) | Easy | Array, Two Pointers | 3 months | 67.9 | yes |
| [Good Subsequence Queries](https://leetcode.com/problems/good-subsequence-queries/) | Hard | Array, Math, Segment Tree | 3 months | 67.9 | yes |

### Wipro

18 questions; 1 reported in the last 3 months.

| Question | Difficulty | Topics | Most recent | Freq | 2nd snapshot |
|---|---|---|---|---|---|
| [Best Time to Buy and Sell Stock](https://leetcode.com/problems/best-time-to-buy-and-sell-stock/) | Easy | Array, Dynamic Programming | 3 months | 72.7 | no |
| [Two Sum](https://leetcode.com/problems/two-sum/) | Easy | Array, Hash Table | 6 months | 100.0 | yes |
| [Group Anagrams](https://leetcode.com/problems/group-anagrams/) | Medium | Array, Hash Table, String | 6 months | 79.9 | yes |
| [Longest Common Prefix](https://leetcode.com/problems/longest-common-prefix/) | Easy | Array, String, Trie | older | 85.4 | yes |
| [Palindrome Number](https://leetcode.com/problems/palindrome-number/) | Easy | Math | older | 72.7 | yes |
| [Valid Anagram](https://leetcode.com/problems/valid-anagram/) | Easy | Hash Table, String, Sorting | older | 72.7 | yes |
| [Longest Substring Without Repeating Characters](https://leetcode.com/problems/longest-substring-without-repeating-characters/) | Medium | Hash Table, String, Sliding Window | older | 72.7 | yes |
| [Merge Intervals](https://leetcode.com/problems/merge-intervals/) | Medium | Array, Sorting, Quicksort | older | 62.7 | yes |
| [Add Binary](https://leetcode.com/problems/add-binary/) | Easy | Math, String, Bit Manipulation | older | 62.7 | yes |
| [Merge Sorted Array](https://leetcode.com/problems/merge-sorted-array/) | Easy | Array, Two Pointers, Sorting | older | 62.7 | yes |
| [Toeplitz Matrix](https://leetcode.com/problems/toeplitz-matrix/) | Easy | Array, Matrix | older | 62.7 | yes |
| [Pascal's Triangle](https://leetcode.com/problems/pascals-triangle/) | Easy | Array, Dynamic Programming | older | 62.7 | yes |
| [Reverse String](https://leetcode.com/problems/reverse-string/) | Easy | Two Pointers, String | older | 62.7 | yes |
| [Valid Parentheses](https://leetcode.com/problems/valid-parentheses/) | Easy | String, Stack, Bracket Sequences | unknown | 62.7 | yes |
| [Kids With the Greatest Number of Candies](https://leetcode.com/problems/kids-with-the-greatest-number-of-candies/) | Easy | Array | unknown | 62.7 | yes |

### Swiggy

35 questions; 1 reported in the last 3 months.

| Question | Difficulty | Topics | Most recent | Freq | 2nd snapshot |
|---|---|---|---|---|---|
| [Distinct Subsequences](https://leetcode.com/problems/distinct-subsequences/) | Hard | String, Dynamic Programming | 3 months | 100.0 | yes |
| [Maximize Area of Square Hole in Grid](https://leetcode.com/problems/maximize-area-of-square-hole-in-grid/) | Medium | Array, Sorting | older | 100.0 | yes |
| [Count Good Meals](https://leetcode.com/problems/count-good-meals/) | Medium | Array, Hash Table | older | 97.3 | yes |
| [Next Greater Element I](https://leetcode.com/problems/next-greater-element-i/) | Easy | Array, Hash Table, Stack | older | 82.3 | yes |
| [Happy Number](https://leetcode.com/problems/happy-number/) | Easy | Hash Table, Math, Two Pointers | older | 82.3 | yes |
| [Course Schedule](https://leetcode.com/problems/course-schedule/) | Medium | Depth-First Search, Breadth-First Search, Graph Theory | older | 76.7 | yes |
| [Edit Distance](https://leetcode.com/problems/edit-distance/) | Medium | String, Dynamic Programming | older | 76.7 | yes |
| [Best Time to Buy and Sell Stock](https://leetcode.com/problems/best-time-to-buy-and-sell-stock/) | Easy | Array, Dynamic Programming | older | 76.7 | yes |
| [Integer to Roman](https://leetcode.com/problems/integer-to-roman/) | Medium | Hash Table, Math, String | older | 69.3 | yes |
| [Daily Temperatures](https://leetcode.com/problems/daily-temperatures/) | Medium | Array, Stack, Monotonic Stack | older | 69.3 | yes |
| [Fair Candy Swap](https://leetcode.com/problems/fair-candy-swap/) | Easy | Array, Hash Table, Binary Search | older | 69.3 | yes |
| [Longest Substring Without Repeating Characters](https://leetcode.com/problems/longest-substring-without-repeating-characters/) | Medium | Hash Table, String, Sliding Window | older | 69.3 | yes |
| [Unique Binary Search Trees](https://leetcode.com/problems/unique-binary-search-trees/) | Medium | Math, Dynamic Programming, Tree | older | 69.3 | yes |
| [Count Days Without Meetings](https://leetcode.com/problems/count-days-without-meetings/) | Medium | Array, Sorting | older | 69.3 | yes |
| [Merge Sorted Array](https://leetcode.com/problems/merge-sorted-array/) | Easy | Array, Two Pointers, Sorting | older | 69.3 | yes |

### Zomato

30 questions; 2 reported in the last 3 months.

| Question | Difficulty | Topics | Most recent | Freq | 2nd snapshot |
|---|---|---|---|---|---|
| [Minimize Malware Spread](https://leetcode.com/problems/minimize-malware-spread/) | Hard | Array, Hash Table, Depth-First Search | 30 days | 73.3 | no |
| [Maximum Xor Product](https://leetcode.com/problems/maximum-xor-product/) | Medium | Math, Greedy, Bit Manipulation | 3 months | 62.4 | no |
| [Exchange Seats](https://leetcode.com/problems/exchange-seats/) | Medium | Database | 6 months | 87.2 | yes |
| [LRU Cache](https://leetcode.com/problems/lru-cache/) | Medium | Hash Table, Linked List, Design | 6 months | 62.4 | no |
| [Count the Hidden Sequences](https://leetcode.com/problems/count-the-hidden-sequences/) | Medium | Array, Prefix Sum | older | 96.4 | yes |
| [The Skyline Problem](https://leetcode.com/problems/the-skyline-problem/) | Hard | Array, Divide and Conquer, Binary Indexed Tree | older | 81.1 | yes |
| [Longest Substring Without Repeating Characters](https://leetcode.com/problems/longest-substring-without-repeating-characters/) | Medium | Hash Table, String, Sliding Window | older | 73.3 | yes |
| [Single Element in a Sorted Array](https://leetcode.com/problems/single-element-in-a-sorted-array/) | Medium | Array, Binary Search | older | 73.3 | yes |
| [Maximum Subarray](https://leetcode.com/problems/maximum-subarray/) | Medium | Array, Divide and Conquer, Dynamic Programming | older | 73.3 | yes |
| [First Missing Positive](https://leetcode.com/problems/first-missing-positive/) | Hard | Array, Hash Table | older | 62.4 | yes |
| [Isomorphic Strings](https://leetcode.com/problems/isomorphic-strings/) | Easy | Hash Table, String | older | 62.4 | yes |
| [Snakes and Ladders](https://leetcode.com/problems/snakes-and-ladders/) | Medium | Array, Breadth-First Search, Matrix | older | 62.4 | yes |
| [Move Zeroes](https://leetcode.com/problems/move-zeroes/) | Easy | Array, Two Pointers | older | 62.4 | yes |
| [Single Number III](https://leetcode.com/problems/single-number-iii/) | Medium | Array, Bit Manipulation | older | 62.4 | yes |
| [Rearrange String k Distance Apart](https://leetcode.com/problems/rearrange-string-k-distance-apart/) | Hard | Hash Table, String, Greedy | older | 62.4 | yes |

### PhonePe

92 questions; 5 reported in the last 3 months.

| Question | Difficulty | Topics | Most recent | Freq | 2nd snapshot |
|---|---|---|---|---|---|
| [Most Stones Removed with Same Row or Column](https://leetcode.com/problems/most-stones-removed-with-same-row-or-column/) | Medium | Hash Table, Depth-First Search, Union-Find | 3 months | 100.0 | yes |
| [Make Lexicographically Smallest Array by Swapping Elements](https://leetcode.com/problems/make-lexicographically-smallest-array-by-swapping-elements/) | Medium | Array, Union-Find, Sorting | 3 months | 71.9 | yes |
| [Count Subarrays With Fixed Bounds](https://leetcode.com/problems/count-subarrays-with-fixed-bounds/) | Hard | Array, Queue, Sliding Window | 3 months | 63.9 | no |
| [Predict the Winner](https://leetcode.com/problems/predict-the-winner/) | Medium | Array, Math, Dynamic Programming | 3 months | 52.8 | no |
| [Serialize and Deserialize Binary Tree](https://leetcode.com/problems/serialize-and-deserialize-binary-tree/) | Hard | String, Tree, Depth-First Search | 3 months | 52.8 | no |
| [Longest Continuous Subarray With Absolute Diff Less Than or Equal to Limit](https://leetcode.com/problems/longest-continuous-subarray-with-absolute-diff-less-than-or-equal-to-limit/) | Medium | Array, Queue, Sliding Window | 6 months | 71.9 | yes |
| [Reconstruct Itinerary](https://leetcode.com/problems/reconstruct-itinerary/) | Hard | Array, String, Depth-First Search | 6 months | 63.9 | yes |
| [Minimum Cost to Reach Destination in Time](https://leetcode.com/problems/minimum-cost-to-reach-destination-in-time/) | Hard | Array, Dynamic Programming, Graph Theory | 6 months | 63.9 | no |
| [Count the Number of Arrays with K Matching Adjacent Elements](https://leetcode.com/problems/count-the-number-of-arrays-with-k-matching-adjacent-elements/) | Hard | Math, Combinatorics, Fermat's Little Theorem | older | 97.3 | yes |
| [Maximum Amount of Money Robot Can Earn](https://leetcode.com/problems/maximum-amount-of-money-robot-can-earn/) | Medium | Array, Dynamic Programming, Matrix | older | 97.3 | yes |
| [Frequencies of Shortest Supersequences](https://leetcode.com/problems/frequencies-of-shortest-supersequences/) | Hard | Array, String, Bit Manipulation | older | 97.3 | yes |
| [Minimum Number of Days to Make m Bouquets](https://leetcode.com/problems/minimum-number-of-days-to-make-m-bouquets/) | Medium | Array, Binary Search | older | 87.4 | yes |
| [Remove K Digits](https://leetcode.com/problems/remove-k-digits/) | Medium | String, Stack, Greedy | older | 83.1 | yes |
| [Bus Routes](https://leetcode.com/problems/bus-routes/) | Hard | Array, Hash Table, Breadth-First Search | older | 83.1 | yes |
| [Longest Palindromic Substring](https://leetcode.com/problems/longest-palindromic-substring/) | Medium | Two Pointers, String, Dynamic Programming | older | 78.1 | yes |

### Paytm

25 questions; 1 reported in the last 3 months.

| Question | Difficulty | Topics | Most recent | Freq | 2nd snapshot |
|---|---|---|---|---|---|
| [Remove Duplicate Letters](https://leetcode.com/problems/remove-duplicate-letters/) | Medium | String, Stack, Greedy | 3 months | 78.8 | yes |
| [Smallest Subsequence of Distinct Characters](https://leetcode.com/problems/smallest-subsequence-of-distinct-characters/) | Medium | String, Stack, Greedy | 6 months | 78.8 | no |
| [Min Stack](https://leetcode.com/problems/min-stack/) | Medium | Stack, Design | older | 100.0 | yes |
| [Longest Consecutive Sequence](https://leetcode.com/problems/longest-consecutive-sequence/) | Medium | Array, Hash Table, Union-Find | older | 84.6 | yes |
| [Linked List Cycle II](https://leetcode.com/problems/linked-list-cycle-ii/) | Medium | Hash Table, Linked List, Two Pointers | older | 78.8 | yes |
| [Search in Rotated Sorted Array](https://leetcode.com/problems/search-in-rotated-sorted-array/) | Medium | Array, Binary Search | older | 71.3 | yes |
| [Longest Substring Without Repeating Characters](https://leetcode.com/problems/longest-substring-without-repeating-characters/) | Medium | Hash Table, String, Sliding Window | older | 71.3 | yes |
| [String Compression](https://leetcode.com/problems/string-compression/) | Medium | Two Pointers, String | older | 71.3 | yes |
| [Reverse Linked List](https://leetcode.com/problems/reverse-linked-list/) | Easy | Linked List, Recursion | older | 71.3 | yes |
| [Trapping Rain Water](https://leetcode.com/problems/trapping-rain-water/) | Hard | Array, Two Pointers, Dynamic Programming | older | 71.3 | yes |
| [Burst Balloons](https://leetcode.com/problems/burst-balloons/) | Hard | Array, Dynamic Programming | older | 60.7 | yes |
| [Car Pooling](https://leetcode.com/problems/car-pooling/) | Medium | Array, Sorting, Heap (Priority Queue) | older | 60.7 | yes |
| [Search a 2D Matrix](https://leetcode.com/problems/search-a-2d-matrix/) | Medium | Array, Binary Search, Matrix | older | 60.7 | yes |
| [Ugly Number II](https://leetcode.com/problems/ugly-number-ii/) | Medium | Hash Table, Math, Dynamic Programming | older | 60.7 | yes |
| [Lexicographically Smallest String After Deleting Duplicate Characters](https://leetcode.com/problems/lexicographically-smallest-string-after-deleting-duplicate-characters/) | Hard | Hash Table, String, Stack | unknown | 100.0 | yes |

### razorpay

11 questions; 0 reported in the last 3 months.

| Question | Difficulty | Topics | Most recent | Freq | 2nd snapshot |
|---|---|---|---|---|---|
| [Shortest Subarray to be Removed to Make Array Sorted](https://leetcode.com/problems/shortest-subarray-to-be-removed-to-make-array-sorted/) | Medium | Array, Two Pointers, Binary Search | older | 97.2 | yes |
| [LRU Cache](https://leetcode.com/problems/lru-cache/) | Medium | Hash Table, Linked List, Design | older | 90.4 | yes |
| [Decode String](https://leetcode.com/problems/decode-string/) | Medium | String, Stack, Recursion | older | 86.1 | yes |
| [Merge Intervals](https://leetcode.com/problems/merge-intervals/) | Medium | Array, Sorting, Quicksort | older | 64.5 | yes |
| [Rotate Array](https://leetcode.com/problems/rotate-array/) | Medium | Array, Math, Two Pointers | older | 64.5 | yes |
| [First Unique Character in a String](https://leetcode.com/problems/first-unique-character-in-a-string/) | Easy | Hash Table, String, Queue | older | 64.5 | yes |
| [Unique Paths](https://leetcode.com/problems/unique-paths/) | Medium | Math, Dynamic Programming, Combinatorics | older | 64.5 | yes |
| [Minimum Total Cost to Make Arrays Unequal](https://leetcode.com/problems/minimum-total-cost-to-make-arrays-unequal/) | Hard | Array, Hash Table, Greedy | unknown | 100.0 | yes |
| [Two Best Non-Overlapping Events](https://leetcode.com/problems/two-best-non-overlapping-events/) | Medium | Array, Binary Search, Dynamic Programming | unknown | 97.2 | yes |
| [Most Beautiful Item for Each Query](https://leetcode.com/problems/most-beautiful-item-for-each-query/) | Medium | Array, Binary Search, Sorting | unknown | 97.2 | yes |
| [Smallest Good Base](https://leetcode.com/problems/smallest-good-base/) | Hard | Math, Binary Search | unknown | 64.5 | no |

### CRED

2 questions; 0 reported in the last 3 months.

| Question | Difficulty | Topics | Most recent | Freq | 2nd snapshot |
|---|---|---|---|---|---|
| [Count Elements With Maximum Frequency](https://leetcode.com/problems/count-elements-with-maximum-frequency/) | Easy | Array, Hash Table, Counting | older | 100.0 | yes |
| [Longest Repeating Character Replacement](https://leetcode.com/problems/longest-repeating-character-replacement/) | Medium | Hash Table, String, Sliding Window | older | 100.0 | yes |

### Morgan Stanley

60 questions; 3 reported in the last 3 months.

| Question | Difficulty | Topics | Most recent | Freq | 2nd snapshot |
|---|---|---|---|---|---|
| [Longest Substring Without Repeating Characters](https://leetcode.com/problems/longest-substring-without-repeating-characters/) | Medium | Hash Table, String, Sliding Window | 3 months | 82.1 | yes |
| [Maximum Length Substring With Two Occurrences](https://leetcode.com/problems/maximum-length-substring-with-two-occurrences/) | Easy | Hash Table, String, Sliding Window | 3 months | 53.9 | no |
| [Maximum Employees to Be Invited to a Meeting](https://leetcode.com/problems/maximum-employees-to-be-invited-to-a-meeting/) | Hard | Array, Dynamic Programming, Depth-First Search | 3 months | 53.9 | no |
| [Merge Intervals](https://leetcode.com/problems/merge-intervals/) | Medium | Array, Sorting, Quicksort | 6 months | 77.4 | yes |
| [Best Time to Buy and Sell Stock](https://leetcode.com/problems/best-time-to-buy-and-sell-stock/) | Easy | Array, Dynamic Programming | older | 100.0 | yes |
| [Best Team With No Conflicts](https://leetcode.com/problems/best-team-with-no-conflicts/) | Medium | Array, Dynamic Programming, Sorting | older | 95.3 | yes |
| [Two Sum](https://leetcode.com/problems/two-sum/) | Easy | Array, Hash Table | older | 92.6 | yes |
| [Delete and Earn](https://leetcode.com/problems/delete-and-earn/) | Medium | Array, Hash Table, Dynamic Programming | older | 86.1 | yes |
| [Copy List with Random Pointer](https://leetcode.com/problems/copy-list-with-random-pointer/) | Medium | Hash Table, Linked List | older | 77.4 | yes |
| [First Unique Character in a String](https://leetcode.com/problems/first-unique-character-in-a-string/) | Easy | Hash Table, String, Queue | older | 71.7 | yes |
| [Palindrome Number](https://leetcode.com/problems/palindrome-number/) | Easy | Math | older | 71.7 | yes |
| [LRU Cache](https://leetcode.com/problems/lru-cache/) | Medium | Hash Table, Linked List, Design | older | 71.7 | yes |
| [Count Subarrays With Fixed Bounds](https://leetcode.com/problems/count-subarrays-with-fixed-bounds/) | Hard | Array, Queue, Sliding Window | older | 64.3 | yes |
| [Kth Largest Element in an Array](https://leetcode.com/problems/kth-largest-element-in-an-array/) | Medium | Array, Divide and Conquer, Sorting | older | 64.3 | yes |
| [Group Anagrams](https://leetcode.com/problems/group-anagrams/) | Medium | Array, Hash Table, String | older | 64.3 | yes |

### DE Shaw

107 questions; 7 reported in the last 3 months.

| Question | Difficulty | Topics | Most recent | Freq | 2nd snapshot |
|---|---|---|---|---|---|
| [Removing Minimum Number of Magic Beans](https://leetcode.com/problems/removing-minimum-number-of-magic-beans/) | Medium | Array, Greedy, Sorting | 3 months | 76.0 | yes |
| [Sliding Window Maximum](https://leetcode.com/problems/sliding-window-maximum/) | Hard | Array, Queue, Sliding Window | 3 months | 71.4 | yes |
| [Count Binary Substrings](https://leetcode.com/problems/count-binary-substrings/) | Easy | Two Pointers, String | 3 months | 62.3 | yes |
| [Minimum Number of Refueling Stops](https://leetcode.com/problems/minimum-number-of-refueling-stops/) | Hard | Array, Dynamic Programming, Greedy | 3 months | 62.3 | yes |
| [Furthest Building You Can Reach](https://leetcode.com/problems/furthest-building-you-can-reach/) | Medium | Array, Greedy, Heap (Priority Queue) | 3 months | 62.3 | yes |
| [Asteroid Collision](https://leetcode.com/problems/asteroid-collision/) | Medium | Array, Stack, Simulation | 3 months | 58.3 | yes |
| [Count Vowel Substrings of a String](https://leetcode.com/problems/count-vowel-substrings-of-a-string/) | Easy | Hash Table, String | 3 months | 46.9 | no |
| [Binary Tree Cameras](https://leetcode.com/problems/binary-tree-cameras/) | Hard | Dynamic Programming, Tree, Depth-First Search | 6 months | 100.0 | yes |
| [Reorganize String](https://leetcode.com/problems/reorganize-string/) | Medium | Hash Table, String, Greedy | 6 months | 68.8 | yes |
| [Longest Repeating Character Replacement](https://leetcode.com/problems/longest-repeating-character-replacement/) | Medium | Hash Table, String, Sliding Window | 6 months | 58.3 | yes |
| [Insert Delete GetRandom O(1)](https://leetcode.com/problems/insert-delete-getrandom-o1/) | Medium | Array, Hash Table, Math | 6 months | 58.3 | yes |
| [K-th Symbol in Grammar](https://leetcode.com/problems/k-th-symbol-in-grammar/) | Medium | Math, Bit Manipulation, Recursion | 6 months | 53.3 | yes |
| [Shortest Path in a Grid with Obstacles Elimination](https://leetcode.com/problems/shortest-path-in-a-grid-with-obstacles-elimination/) | Hard | Array, Breadth-First Search, Matrix | 6 months | 37.9 | no |
| [Max Consecutive Ones III](https://leetcode.com/problems/max-consecutive-ones-iii/) | Medium | Array, Binary Search, Sliding Window | 6 months | 37.9 | no |
| [Find Median from Data Stream](https://leetcode.com/problems/find-median-from-data-stream/) | Hard | Two Pointers, Design, Sorting | 6 months | 37.9 | no |

### Bloomberg

1239 questions; 180 reported in the last 3 months.

| Question | Difficulty | Topics | Most recent | Freq | 2nd snapshot |
|---|---|---|---|---|---|
| [Two Sum](https://leetcode.com/problems/two-sum/) | Easy | Array, Hash Table | 30 days | 100.0 | yes |
| [Best Time to Buy and Sell Stock](https://leetcode.com/problems/best-time-to-buy-and-sell-stock/) | Easy | Array, Dynamic Programming | 30 days | 83.8 | yes |
| [Valid Parentheses](https://leetcode.com/problems/valid-parentheses/) | Easy | String, Stack, Bracket Sequences | 30 days | 83.1 | yes |
| [Merge Sorted Array](https://leetcode.com/problems/merge-sorted-array/) | Easy | Array, Two Pointers, Sorting | 30 days | 72.9 | yes |
| [Palindrome Number](https://leetcode.com/problems/palindrome-number/) | Easy | Math | 30 days | 72.4 | yes |
| [Subarray Sum Equals K](https://leetcode.com/problems/subarray-sum-equals-k/) | Medium | Array, Hash Table, Prefix Sum | 30 days | 71.2 | yes |
| [Generate Parentheses](https://leetcode.com/problems/generate-parentheses/) | Medium | String, Dynamic Programming, Backtracking | 30 days | 67.4 | yes |
| [Pascal's Triangle](https://leetcode.com/problems/pascals-triangle/) | Easy | Array, Dynamic Programming | 30 days | 63.5 | yes |
| [Koko Eating Bananas](https://leetcode.com/problems/koko-eating-bananas/) | Medium | Array, Binary Search | 30 days | 63.5 | yes |
| [3Sum Closest](https://leetcode.com/problems/3sum-closest/) | Medium | Array, Two Pointers, Sorting | 30 days | 60.5 | yes |
| [Top K Frequent Elements](https://leetcode.com/problems/top-k-frequent-elements/) | Medium | Array, Hash Table, Divide and Conquer | 30 days | 58.0 | yes |
| [Search Insert Position](https://leetcode.com/problems/search-insert-position/) | Easy | Array, Binary Search | 30 days | 58.0 | yes |
| [Kth Largest Element in an Array](https://leetcode.com/problems/kth-largest-element-in-an-array/) | Medium | Array, Divide and Conquer, Sorting | 30 days | 56.9 | yes |
| [Find the Index of the First Occurrence in a String](https://leetcode.com/problems/find-the-index-of-the-first-occurrence-in-a-string/) | Easy | Two Pointers, String, String Matching | 30 days | 56.4 | yes |
| [Largest Rectangle in Histogram](https://leetcode.com/problems/largest-rectangle-in-histogram/) | Hard | Array, Stack, Monotonic Stack | 30 days | 56.4 | yes |

### LinkedIn

171 questions; 15 reported in the last 3 months.

| Question | Difficulty | Topics | Most recent | Freq | 2nd snapshot |
|---|---|---|---|---|---|
| [Max Stack](https://leetcode.com/problems/max-stack/) | Hard | Linked List, Stack, Design | 30 days | 100.0 | yes |
| [Nested List Weight Sum II](https://leetcode.com/problems/nested-list-weight-sum-ii/) | Medium | Stack, Depth-First Search, Breadth-First Search | 30 days | 96.1 | yes |
| [Valid Parentheses](https://leetcode.com/problems/valid-parentheses/) | Easy | String, Stack, Bracket Sequences | 30 days | 78.8 | yes |
| [Can Place Flowers](https://leetcode.com/problems/can-place-flowers/) | Easy | Array, Greedy | 30 days | 77.6 | yes |
| [Letter Combinations of a Phone Number](https://leetcode.com/problems/letter-combinations-of-a-phone-number/) | Medium | Hash Table, String, Backtracking | 30 days | 75.0 | yes |
| [Find K Pairs with Smallest Sums](https://leetcode.com/problems/find-k-pairs-with-smallest-sums/) | Medium | Array, Heap (Priority Queue) | 30 days | 55.5 | yes |
| [Shortest Word Distance II](https://leetcode.com/problems/shortest-word-distance-ii/) | Medium | Array, Hash Table, Two Pointers | 3 months | 82.6 | yes |
| [Maximum Subarray](https://leetcode.com/problems/maximum-subarray/) | Medium | Array, Divide and Conquer, Dynamic Programming | 3 months | 80.6 | yes |
| [Maximum Product Subarray](https://leetcode.com/problems/maximum-product-subarray/) | Medium | Array, Dynamic Programming | 3 months | 72.0 | yes |
| [Bulb Switcher](https://leetcode.com/problems/bulb-switcher/) | Medium | Math, Brainteaser | 3 months | 68.4 | yes |
| [Maximum Depth of Binary Tree](https://leetcode.com/problems/maximum-depth-of-binary-tree/) | Easy | Tree, Depth-First Search, Breadth-First Search | 3 months | 66.3 | yes |
| [Second Minimum Node In a Binary Tree](https://leetcode.com/problems/second-minimum-node-in-a-binary-tree/) | Easy | Tree, Depth-First Search, Binary Tree | 3 months | 63.0 | yes |
| [Insert Delete GetRandom O(1) - Duplicates allowed](https://leetcode.com/problems/insert-delete-getrandom-o1-duplicates-allowed/) | Hard | Array, Hash Table, Math | 3 months | 62.1 | yes |
| [Closest Binary Search Tree Value II](https://leetcode.com/problems/closest-binary-search-tree-value-ii/) | Hard | Two Pointers, Stack, Tree | 3 months | 62.1 | yes |
| [Kth Largest Element in an Array](https://leetcode.com/problems/kth-largest-element-in-an-array/) | Medium | Array, Divide and Conquer, Sorting | 3 months | 61.2 | yes |

### Nvidia

131 questions; 10 reported in the last 3 months.

| Question | Difficulty | Topics | Most recent | Freq | 2nd snapshot |
|---|---|---|---|---|---|
| [Decode String](https://leetcode.com/problems/decode-string/) | Medium | String, Stack, Recursion | 30 days | 59.8 | yes |
| [Read N Characters Given read4 II - Call Multiple Times](https://leetcode.com/problems/read-n-characters-given-read4-ii-call-multiple-times/) | Hard | Array, Simulation, Interactive | 30 days | 38.7 | no |
| [LRU Cache](https://leetcode.com/problems/lru-cache/) | Medium | Hash Table, Linked List, Design | 3 months | 93.3 | yes |
| [Best Time to Buy and Sell Stock](https://leetcode.com/problems/best-time-to-buy-and-sell-stock/) | Easy | Array, Dynamic Programming | 3 months | 86.9 | yes |
| [Merge k Sorted Lists](https://leetcode.com/problems/merge-k-sorted-lists/) | Hard | Linked List, Divide and Conquer, Heap (Priority Queue) | 3 months | 82.1 | yes |
| [Group Anagrams](https://leetcode.com/problems/group-anagrams/) | Medium | Array, Hash Table, String | 3 months | 82.1 | yes |
| [Number of Islands](https://leetcode.com/problems/number-of-islands/) | Medium | Array, Depth-First Search, Breadth-First Search | 3 months | 73.5 | yes |
| [Trapping Rain Water](https://leetcode.com/problems/trapping-rain-water/) | Hard | Array, Two Pointers, Dynamic Programming | 3 months | 70.7 | yes |
| [Top K Frequent Elements](https://leetcode.com/problems/top-k-frequent-elements/) | Medium | Array, Hash Table, Divide and Conquer | 3 months | 67.6 | yes |
| [Find First and Last Position of Element in Sorted Array](https://leetcode.com/problems/find-first-and-last-position-of-element-in-sorted-array/) | Medium | Array, Binary Search | 3 months | 38.7 | no |
| [Two Sum](https://leetcode.com/problems/two-sum/) | Easy | Array, Hash Table | 6 months | 85.4 | yes |
| [Longest Substring Without Repeating Characters](https://leetcode.com/problems/longest-substring-without-repeating-characters/) | Medium | Hash Table, String, Sliding Window | 6 months | 85.4 | yes |
| [Restore IP Addresses](https://leetcode.com/problems/restore-ip-addresses/) | Medium | String, Backtracking | 6 months | 78.1 | yes |
| [Copy List with Random Pointer](https://leetcode.com/problems/copy-list-with-random-pointer/) | Medium | Hash Table, Linked List | 6 months | 64.0 | yes |
| [Sliding Window Maximum](https://leetcode.com/problems/sliding-window-maximum/) | Hard | Array, Queue, Sliding Window | 6 months | 64.0 | yes |

### Qualcomm

52 questions; 0 reported in the last 3 months.

| Question | Difficulty | Topics | Most recent | Freq | 2nd snapshot |
|---|---|---|---|---|---|
| [Reverse Nodes in k-Group](https://leetcode.com/problems/reverse-nodes-in-k-group/) | Hard | Linked List, Recursion | 6 months | 100.0 | yes |
| [Two Sum](https://leetcode.com/problems/two-sum/) | Easy | Array, Hash Table | 6 months | 90.5 | yes |
| [Number of Islands](https://leetcode.com/problems/number-of-islands/) | Medium | Array, Depth-First Search, Breadth-First Search | 6 months | 90.5 | yes |
| [Reverse String](https://leetcode.com/problems/reverse-string/) | Easy | Two Pointers, String | 6 months | 81.6 | yes |
| [Reverse Linked List](https://leetcode.com/problems/reverse-linked-list/) | Easy | Linked List, Recursion | older | 90.5 | yes |
| [Longest Substring Without Repeating Characters](https://leetcode.com/problems/longest-substring-without-repeating-characters/) | Medium | Hash Table, String, Sliding Window | older | 90.5 | yes |
| [LRU Cache](https://leetcode.com/problems/lru-cache/) | Medium | Hash Table, Linked List, Design | older | 86.5 | yes |
| [Palindrome Number](https://leetcode.com/problems/palindrome-number/) | Easy | Math | older | 75.7 | yes |
| [Valid Parentheses](https://leetcode.com/problems/valid-parentheses/) | Easy | String, Stack, Bracket Sequences | older | 75.7 | yes |
| [Implement Queue using Stacks](https://leetcode.com/problems/implement-queue-using-stacks/) | Easy | Stack, Design, Queue | older | 75.7 | yes |
| [Majority Element](https://leetcode.com/problems/majority-element/) | Easy | Array, Hash Table, Divide and Conquer | older | 75.7 | yes |
| [Rectangle Overlap](https://leetcode.com/problems/rectangle-overlap/) | Easy | Math, Geometry | older | 75.7 | yes |
| [Count Array Pairs Divisible by K](https://leetcode.com/problems/count-array-pairs-divisible-by-k/) | Hard | Array, Hash Table, Math | older | 75.7 | yes |
| [3Sum](https://leetcode.com/problems/3sum/) | Medium | Array, Two Pointers, Sorting | older | 75.7 | yes |
| [Rotate Image](https://leetcode.com/problems/rotate-image/) | Medium | Array, Math, Matrix | older | 75.7 | yes |

### Cisco

77 questions; 1 reported in the last 3 months.

| Question | Difficulty | Topics | Most recent | Freq | 2nd snapshot |
|---|---|---|---|---|---|
| [LRU Cache](https://leetcode.com/problems/lru-cache/) | Medium | Hash Table, Linked List, Design | 3 months | 67.8 | yes |
| [Shortest Path in a Grid with Obstacles Elimination](https://leetcode.com/problems/shortest-path-in-a-grid-with-obstacles-elimination/) | Hard | Array, Breadth-First Search, Matrix | 6 months | 37.1 | yes |
| [Contiguous Array](https://leetcode.com/problems/contiguous-array/) | Medium | Array, Hash Table, Prefix Sum | 6 months | 37.1 | yes |
| [Container With Most Water](https://leetcode.com/problems/container-with-most-water/) | Medium | Array, Two Pointers, Greedy | 6 months | 37.1 | yes |
| [Collect Coins in a Tree](https://leetcode.com/problems/collect-coins-in-a-tree/) | Hard | Array, Tree, Graph Theory | older | 100.0 | yes |
| [Longest Palindromic Substring](https://leetcode.com/problems/longest-palindromic-substring/) | Medium | Two Pointers, String, Dynamic Programming | older | 91.2 | yes |
| [House Robber](https://leetcode.com/problems/house-robber/) | Medium | Array, Dynamic Programming | older | 85.2 | yes |
| [Word Search II](https://leetcode.com/problems/word-search-ii/) | Hard | Array, String, Backtracking | older | 84.2 | yes |
| [Implement Router](https://leetcode.com/problems/implement-router/) | Medium | Array, Hash Table, Binary Search | older | 71.9 | yes |
| [Power Grid Maintenance](https://leetcode.com/problems/power-grid-maintenance/) | Medium | Array, Hash Table, Depth-First Search | older | 71.9 | yes |
| [Longest Substring Without Repeating Characters](https://leetcode.com/problems/longest-substring-without-repeating-characters/) | Medium | Hash Table, String, Sliding Window | older | 71.9 | yes |
| [Rotate Image](https://leetcode.com/problems/rotate-image/) | Medium | Array, Math, Matrix | older | 70.0 | yes |
| [Lucky Numbers in a Matrix](https://leetcode.com/problems/lucky-numbers-in-a-matrix/) | Easy | Array, Matrix | older | 70.0 | yes |
| [Spiral Matrix](https://leetcode.com/problems/spiral-matrix/) | Medium | Array, Matrix, Simulation | older | 67.8 | yes |
| [Fizz Buzz](https://leetcode.com/problems/fizz-buzz/) | Easy | Math, String, Simulation | older | 62.6 | yes |

### Visa

150 questions; 7 reported in the last 3 months.

| Question | Difficulty | Topics | Most recent | Freq | 2nd snapshot |
|---|---|---|---|---|---|
| [Minimum Cost to Move Between Indices](https://leetcode.com/problems/minimum-cost-to-move-between-indices/) | Medium | Array, Greedy, Prefix Sum | 30 days | 55.2 | no |
| [Longest Substring Without Repeating Characters](https://leetcode.com/problems/longest-substring-without-repeating-characters/) | Medium | Hash Table, String, Sliding Window | 3 months | 95.7 | yes |
| [Merge Intervals](https://leetcode.com/problems/merge-intervals/) | Medium | Array, Sorting, Quicksort | 3 months | 84.0 | yes |
| [Minimize Malware Spread II](https://leetcode.com/problems/minimize-malware-spread-ii/) | Hard | Array, Hash Table, Depth-First Search | 3 months | 48.2 | no |
| [Minimize Malware Spread](https://leetcode.com/problems/minimize-malware-spread/) | Hard | Array, Hash Table, Depth-First Search | 3 months | 48.2 | no |
| [Course Schedule II](https://leetcode.com/problems/course-schedule-ii/) | Medium | Depth-First Search, Breadth-First Search, Graph Theory | 3 months | 38.6 | no |
| [Longest Increasing Path in a Matrix](https://leetcode.com/problems/longest-increasing-path-in-a-matrix/) | Hard | Array, Dynamic Programming, Depth-First Search | 3 months | 38.6 | no |
| [LRU Cache](https://leetcode.com/problems/lru-cache/) | Medium | Hash Table, Linked List, Design | 6 months | 89.1 | yes |
| [Group Anagrams](https://leetcode.com/problems/group-anagrams/) | Medium | Array, Hash Table, String | 6 months | 77.5 | yes |
| [Number of Divisible Triplet Sums](https://leetcode.com/problems/number-of-divisible-triplet-sums/) | Medium | Array, Hash Table | 6 months | 72.1 | yes |
| [Longest Palindromic Substring](https://leetcode.com/problems/longest-palindromic-substring/) | Medium | Two Pointers, String, Dynamic Programming | 6 months | 72.1 | yes |
| [Number of Islands](https://leetcode.com/problems/number-of-islands/) | Medium | Array, Depth-First Search, Breadth-First Search | 6 months | 72.1 | yes |
| [Beautiful Arrangement](https://leetcode.com/problems/beautiful-arrangement/) | Medium | Array, Dynamic Programming, Backtracking | 6 months | 65.0 | yes |
| [Exclusive Time of Functions](https://leetcode.com/problems/exclusive-time-of-functions/) | Medium | Array, Stack | 6 months | 65.0 | yes |
| [Count Palindromic Subsequences](https://leetcode.com/problems/count-palindromic-subsequences/) | Hard | String, Dynamic Programming | 6 months | 60.6 | yes |

### American Express

28 questions; 3 reported in the last 3 months.

| Question | Difficulty | Topics | Most recent | Freq | 2nd snapshot |
|---|---|---|---|---|---|
| [Maximum Area of Two Non-Overlapping Square Submatrices](https://leetcode.com/problems/maximum-area-of-two-non-overlapping-square-submatrices/) | Medium | Array, Binary Search, Dynamic Programming | 3 months | 100.0 | no |
| [Minimum Moves to Spread Stones Over Grid](https://leetcode.com/problems/minimum-moves-to-spread-stones-over-grid/) | Medium | Array, Dynamic Programming, Backtracking | 3 months | 69.0 | no |
| [Top K Frequent Elements](https://leetcode.com/problems/top-k-frequent-elements/) | Medium | Array, Hash Table, Divide and Conquer | 3 months | 52.8 | no |
| [Merge Intervals](https://leetcode.com/problems/merge-intervals/) | Medium | Array, Sorting, Quicksort | 6 months | 52.8 | no |
| [Minimum Deletions to Make Character Frequencies Unique](https://leetcode.com/problems/minimum-deletions-to-make-character-frequencies-unique/) | Medium | Hash Table, String, Greedy | older | 90.5 | yes |
| [Two Sum](https://leetcode.com/problems/two-sum/) | Easy | Array, Hash Table | older | 85.2 | yes |
| [Valid Anagram](https://leetcode.com/problems/valid-anagram/) | Easy | Hash Table, String, Sorting | older | 78.5 | yes |
| [Best Time to Buy and Sell Stock](https://leetcode.com/problems/best-time-to-buy-and-sell-stock/) | Easy | Array, Dynamic Programming | older | 74.2 | yes |
| [Longest Substring Without Repeating Characters](https://leetcode.com/problems/longest-substring-without-repeating-characters/) | Medium | Hash Table, String, Sliding Window | older | 69.0 | yes |
| [Find N Unique Integers Sum up to Zero](https://leetcode.com/problems/find-n-unique-integers-sum-up-to-zero/) | Easy | Array, Math | older | 62.2 | yes |
| [Longest Common Prefix](https://leetcode.com/problems/longest-common-prefix/) | Easy | Array, String, Trie | older | 62.2 | yes |
| [Rotate Array](https://leetcode.com/problems/rotate-array/) | Medium | Array, Math, Two Pointers | older | 52.8 | yes |
| [Permutations](https://leetcode.com/problems/permutations/) | Medium | Array, Backtracking | older | 52.8 | yes |
| [Isomorphic Strings](https://leetcode.com/problems/isomorphic-strings/) | Easy | Hash Table, String | older | 52.8 | yes |
| [Linked List Cycle II](https://leetcode.com/problems/linked-list-cycle-ii/) | Medium | Hash Table, Linked List, Two Pointers | older | 52.8 | yes |

### Deloitte

40 questions; 1 reported in the last 3 months.

| Question | Difficulty | Topics | Most recent | Freq | 2nd snapshot |
|---|---|---|---|---|---|
| [Longest Substring Without Repeating Characters](https://leetcode.com/problems/longest-substring-without-repeating-characters/) | Medium | Hash Table, String, Sliding Window | 3 months | 84.0 | yes |
| [Merge k Sorted Lists](https://leetcode.com/problems/merge-k-sorted-lists/) | Hard | Linked List, Divide and Conquer, Heap (Priority Queue) | 6 months | 100.0 | yes |
| [Group Anagrams](https://leetcode.com/problems/group-anagrams/) | Medium | Array, Hash Table, String | 6 months | 70.5 | yes |
| [Nth Highest Salary](https://leetcode.com/problems/nth-highest-salary/) | Medium | Database | 6 months | 58.8 | yes |
| [Two Sum](https://leetcode.com/problems/two-sum/) | Easy | Array, Hash Table | older | 95.8 | yes |
| [Valid Parentheses](https://leetcode.com/problems/valid-parentheses/) | Easy | String, Stack, Bracket Sequences | older | 78.3 | yes |
| [Second Highest Salary](https://leetcode.com/problems/second-highest-salary/) | Medium | Database | older | 78.3 | yes |
| [Longest Palindromic Substring](https://leetcode.com/problems/longest-palindromic-substring/) | Medium | Two Pointers, String, Dynamic Programming | older | 74.7 | yes |
| [Best Time to Buy and Sell Stock](https://leetcode.com/problems/best-time-to-buy-and-sell-stock/) | Easy | Array, Dynamic Programming | older | 70.5 | yes |
| [Palindrome Number](https://leetcode.com/problems/palindrome-number/) | Easy | Math | older | 70.5 | yes |
| [Longest Common Prefix](https://leetcode.com/problems/longest-common-prefix/) | Easy | Array, String, Trie | older | 65.4 | yes |
| [Container With Most Water](https://leetcode.com/problems/container-with-most-water/) | Medium | Array, Two Pointers, Greedy | older | 65.4 | yes |
| [Merge Intervals](https://leetcode.com/problems/merge-intervals/) | Medium | Array, Sorting, Quicksort | older | 65.4 | yes |
| [Managers with at Least 5 Direct Reports](https://leetcode.com/problems/managers-with-at-least-5-direct-reports/) | Medium | Database | older | 58.8 | yes |
| [Minimum Time to Repair Cars](https://leetcode.com/problems/minimum-time-to-repair-cars/) | Medium | Array, Binary Search | older | 58.8 | yes |

### Accenture

101 questions; 6 reported in the last 3 months.

| Question | Difficulty | Topics | Most recent | Freq | 2nd snapshot |
|---|---|---|---|---|---|
| [Second Highest Salary](https://leetcode.com/problems/second-highest-salary/) | Medium | Database | 30 days | 70.9 | yes |
| [Two Sum](https://leetcode.com/problems/two-sum/) | Easy | Array, Hash Table | 3 months | 100.0 | yes |
| [Best Time to Buy and Sell Stock](https://leetcode.com/problems/best-time-to-buy-and-sell-stock/) | Easy | Array, Dynamic Programming | 3 months | 88.4 | yes |
| [Longest Substring Without Repeating Characters](https://leetcode.com/problems/longest-substring-without-repeating-characters/) | Medium | Hash Table, String, Sliding Window | 3 months | 81.1 | yes |
| [Majority Element](https://leetcode.com/problems/majority-element/) | Easy | Array, Hash Table, Divide and Conquer | 3 months | 81.1 | yes |
| [Isomorphic Strings](https://leetcode.com/problems/isomorphic-strings/) | Easy | Hash Table, String | 3 months | 53.6 | no |
| [Subarray Sum Equals K](https://leetcode.com/problems/subarray-sum-equals-k/) | Medium | Array, Hash Table, Prefix Sum | 6 months | 86.2 | yes |
| [Palindrome Number](https://leetcode.com/problems/palindrome-number/) | Easy | Math | 6 months | 83.8 | yes |
| [Container With Most Water](https://leetcode.com/problems/container-with-most-water/) | Medium | Array, Two Pointers, Greedy | 6 months | 70.9 | yes |
| [3Sum](https://leetcode.com/problems/3sum/) | Medium | Array, Two Pointers, Sorting | 6 months | 66.3 | yes |
| [Consecutive Numbers](https://leetcode.com/problems/consecutive-numbers/) | Medium | Database | 6 months | 60.7 | yes |
| [Students and Examinations](https://leetcode.com/problems/students-and-examinations/) | Easy | Database | 6 months | 60.7 | no |
| [Next Permutation](https://leetcode.com/problems/next-permutation/) | Medium | Array, Two Pointers | 6 months | 60.7 | yes |
| [Largest Rectangle in Histogram](https://leetcode.com/problems/largest-rectangle-in-histogram/) | Hard | Array, Stack, Monotonic Stack | 6 months | 53.6 | yes |
| [LRU Cache](https://leetcode.com/problems/lru-cache/) | Medium | Hash Table, Linked List, Design | 6 months | 53.6 | yes |

### Myntra

17 questions; 0 reported in the last 3 months.

| Question | Difficulty | Topics | Most recent | Freq | 2nd snapshot |
|---|---|---|---|---|---|
| [Best Time to Buy and Sell Stock](https://leetcode.com/problems/best-time-to-buy-and-sell-stock/) | Easy | Array, Dynamic Programming | older | 73.3 | yes |
| [Target Sum](https://leetcode.com/problems/target-sum/) | Medium | Array, Dynamic Programming, Backtracking | older | 73.3 | yes |
| [Deepest Leaves Sum](https://leetcode.com/problems/deepest-leaves-sum/) | Medium | Tree, Depth-First Search, Breadth-First Search | older | 73.3 | yes |
| [Find Pivot Index](https://leetcode.com/problems/find-pivot-index/) | Easy | Array, Prefix Sum | older | 73.3 | yes |
| [Largest Rectangle in Histogram](https://leetcode.com/problems/largest-rectangle-in-histogram/) | Hard | Array, Stack, Monotonic Stack | older | 73.3 | yes |
| [3Sum](https://leetcode.com/problems/3sum/) | Medium | Array, Two Pointers, Sorting | older | 63.5 | yes |
| [First Missing Positive](https://leetcode.com/problems/first-missing-positive/) | Hard | Array, Hash Table | older | 63.5 | yes |
| [Wiggle Sort](https://leetcode.com/problems/wiggle-sort/) | Medium | Array, Greedy, Sorting | older | 63.5 | yes |
| [Rotting Oranges](https://leetcode.com/problems/rotting-oranges/) | Medium | Array, Breadth-First Search, Matrix | older | 63.5 | yes |
| [Remove Duplicates from Sorted Array](https://leetcode.com/problems/remove-duplicates-from-sorted-array/) | Easy | Array, Two Pointers | older | 63.5 | yes |
| [Minimum Moves to Equal Array Elements II](https://leetcode.com/problems/minimum-moves-to-equal-array-elements-ii/) | Medium | Array, Math, Sorting | older | 63.5 | yes |
| [Longest Substring Without Repeating Characters](https://leetcode.com/problems/longest-substring-without-repeating-characters/) | Medium | Hash Table, String, Sliding Window | older | 63.5 | yes |
| [Container With Most Water](https://leetcode.com/problems/container-with-most-water/) | Medium | Array, Two Pointers, Greedy | older | 63.5 | yes |
| [Generate Parentheses](https://leetcode.com/problems/generate-parentheses/) | Medium | String, Dynamic Programming, Backtracking | older | 63.5 | yes |
| [Longest Consecutive Sequence](https://leetcode.com/problems/longest-consecutive-sequence/) | Medium | Array, Hash Table, Union-Find | older | 63.5 | yes |

### Meesho

36 questions; 1 reported in the last 3 months.

| Question | Difficulty | Topics | Most recent | Freq | 2nd snapshot |
|---|---|---|---|---|---|
| [Jump Game II](https://leetcode.com/problems/jump-game-ii/) | Medium | Array, Dynamic Programming, Greedy | 30 days | 57.0 | no |
| [Subarray Product Less Than K](https://leetcode.com/problems/subarray-product-less-than-k/) | Medium | Array, Binary Search, Sliding Window | 6 months | 57.0 | yes |
| [Best Time to Buy and Sell Stock II](https://leetcode.com/problems/best-time-to-buy-and-sell-stock-ii/) | Medium | Array, Dynamic Programming, Greedy | 6 months | 57.0 | yes |
| [Number of Unique XOR Triplets II](https://leetcode.com/problems/number-of-unique-xor-triplets-ii/) | Medium | Array, Math, Bit Manipulation | older | 100.0 | yes |
| [Number of Unique XOR Triplets I](https://leetcode.com/problems/number-of-unique-xor-triplets-i/) | Medium | Array, Math, Bit Manipulation | older | 97.6 | yes |
| [Rising Temperature](https://leetcode.com/problems/rising-temperature/) | Easy | Database | older | 84.7 | yes |
| [Count Subarrays With Fixed Bounds](https://leetcode.com/problems/count-subarrays-with-fixed-bounds/) | Hard | Array, Queue, Sliding Window | older | 80.1 | yes |
| [Reach a Number](https://leetcode.com/problems/reach-a-number/) | Medium | Math, Binary Search | older | 80.1 | yes |
| [Number of Ways to Form a Target String Given a Dictionary](https://leetcode.com/problems/number-of-ways-to-form-a-target-string-given-a-dictionary/) | Hard | Array, String, Dynamic Programming | older | 74.5 | yes |
| [Exchange Seats](https://leetcode.com/problems/exchange-seats/) | Medium | Database | older | 74.5 | yes |
| [Minimum Edge Reversals So Every Node Is Reachable](https://leetcode.com/problems/minimum-edge-reversals-so-every-node-is-reachable/) | Hard | Dynamic Programming, Depth-First Search, Breadth-First Search | older | 67.2 | yes |
| [Design Twitter](https://leetcode.com/problems/design-twitter/) | Medium | Hash Table, Linked List, Design | older | 67.2 | yes |
| [Next Permutation](https://leetcode.com/problems/next-permutation/) | Medium | Array, Two Pointers | older | 67.2 | yes |
| [Possible Bipartition](https://leetcode.com/problems/possible-bipartition/) | Medium | Depth-First Search, Breadth-First Search, Union-Find | older | 67.2 | yes |
| [Split Array With Same Average](https://leetcode.com/problems/split-array-with-same-average/) | Hard | Array, Hash Table, Math | older | 67.2 | yes |

### Directi

8 questions; 0 reported in the last 3 months.

| Question | Difficulty | Topics | Most recent | Freq | 2nd snapshot |
|---|---|---|---|---|---|
| [Minimum Cost to Buy Apples](https://leetcode.com/problems/minimum-cost-to-buy-apples/) | Medium | Array, Graph Theory, Heap (Priority Queue) | unknown | 100.0 | yes |
| [Maximum XOR of Two Non-Overlapping Subtrees](https://leetcode.com/problems/maximum-xor-of-two-non-overlapping-subtrees/) | Hard | Tree, Depth-First Search, Graph Theory | unknown | 100.0 | yes |
| [Difference Between Maximum and Minimum Price Sum](https://leetcode.com/problems/difference-between-maximum-and-minimum-price-sum/) | Hard | Array, Dynamic Programming, Tree | unknown | 100.0 | yes |
| [Number of Sub-arrays With Odd Sum](https://leetcode.com/problems/number-of-sub-arrays-with-odd-sum/) | Medium | Array, Math, Dynamic Programming | unknown | 100.0 | yes |
| [Find the Winner of an Array Game](https://leetcode.com/problems/find-the-winner-of-an-array-game/) | Medium | Array, Simulation | unknown | 100.0 | yes |
| [Find Longest Awesome Substring](https://leetcode.com/problems/find-longest-awesome-substring/) | Hard | Hash Table, String, Bit Manipulation | unknown | 100.0 | yes |
| [Min Cost to Connect All Points](https://leetcode.com/problems/min-cost-to-connect-all-points/) | Medium | Array, Union-Find, Graph Theory | unknown | 100.0 | yes |
| [Largest Submatrix With Rearrangements](https://leetcode.com/problems/largest-submatrix-with-rearrangements/) | Medium | Array, Greedy, Sorting | unknown | 100.0 | yes |

### Media.net

39 questions; 2 reported in the last 3 months.

| Question | Difficulty | Topics | Most recent | Freq | 2nd snapshot |
|---|---|---|---|---|---|
| [Trapping Rain Water II](https://leetcode.com/problems/trapping-rain-water-ii/) | Hard | Array, Breadth-First Search, Heap (Priority Queue) | 30 days | 100.0 | yes |
| [Trapping Rain Water](https://leetcode.com/problems/trapping-rain-water/) | Hard | Array, Two Pointers, Dynamic Programming | 30 days | 76.1 | yes |
| [Longest Substring Without Repeating Characters](https://leetcode.com/problems/longest-substring-without-repeating-characters/) | Medium | Hash Table, String, Sliding Window | 6 months | 56.9 | no |
| [Best Time to Buy and Sell Stock](https://leetcode.com/problems/best-time-to-buy-and-sell-stock/) | Easy | Array, Dynamic Programming | 6 months | 47.8 | no |
| [Construct Binary Tree from Preorder and Inorder Traversal](https://leetcode.com/problems/construct-binary-tree-from-preorder-and-inorder-traversal/) | Medium | Array, Hash Table, Divide and Conquer | 6 months | 47.8 | no |
| [Difference Between Maximum and Minimum Price Sum](https://leetcode.com/problems/difference-between-maximum-and-minimum-price-sum/) | Hard | Array, Dynamic Programming, Tree | older | 88.4 | yes |
| [Count the Number of Square-Free Subsets](https://leetcode.com/problems/count-the-number-of-square-free-subsets/) | Medium | Array, Math, Dynamic Programming | older | 86.4 | yes |
| [Russian Doll Envelopes](https://leetcode.com/problems/russian-doll-envelopes/) | Hard | Array, Binary Search, Dynamic Programming | older | 76.1 | yes |
| [Most Stones Removed with Same Row or Column](https://leetcode.com/problems/most-stones-removed-with-same-row-or-column/) | Medium | Hash Table, Depth-First Search, Union-Find | older | 68.5 | yes |
| [Maximum Segment Sum After Removals](https://leetcode.com/problems/maximum-segment-sum-after-removals/) | Hard | Array, Union-Find, Prefix Sum | older | 56.9 | yes |
| [Kth Smallest Number in Multiplication Table](https://leetcode.com/problems/kth-smallest-number-in-multiplication-table/) | Hard | Math, Binary Search | older | 56.9 | yes |
| [Find Maximum Non-decreasing Array Length](https://leetcode.com/problems/find-maximum-non-decreasing-array-length/) | Hard | Array, Binary Search, Dynamic Programming | older | 56.9 | yes |
| [Minimum Number of Valid Strings to Form Target I](https://leetcode.com/problems/minimum-number-of-valid-strings-to-form-target-i/) | Medium | Array, String, Binary Search | older | 56.9 | yes |
| [Climbing Stairs](https://leetcode.com/problems/climbing-stairs/) | Easy | Math, Dynamic Programming, Memoization | older | 56.9 | yes |
| [Time Needed to Inform All Employees](https://leetcode.com/problems/time-needed-to-inform-all-employees/) | Medium | Tree, Depth-First Search, Breadth-First Search | older | 47.8 | yes |

### Sprinklr

45 questions; 1 reported in the last 3 months.

| Question | Difficulty | Topics | Most recent | Freq | 2nd snapshot |
|---|---|---|---|---|---|
| [Maximum Sum of Two Non-Overlapping Subarrays](https://leetcode.com/problems/maximum-sum-of-two-non-overlapping-subarrays/) | Medium | Array, Dynamic Programming, Sliding Window | 3 months | 86.2 | no |
| [Gas Station](https://leetcode.com/problems/gas-station/) | Medium | Array, Greedy | 6 months | 82.3 | yes |
| [Create Components With Same Value](https://leetcode.com/problems/create-components-with-same-value/) | Hard | Array, Math, Tree | older | 100.0 | yes |
| [Maximum Score of Non-overlapping Intervals](https://leetcode.com/problems/maximum-score-of-non-overlapping-intervals/) | Hard | Array, Binary Search, Dynamic Programming | older | 95.3 | yes |
| [Sum of Subarray Minimums](https://leetcode.com/problems/sum-of-subarray-minimums/) | Medium | Array, Dynamic Programming, Stack | older | 72.0 | yes |
| [Isomorphic Strings](https://leetcode.com/problems/isomorphic-strings/) | Easy | Hash Table, String | older | 72.0 | yes |
| [Subarray Sum Equals K](https://leetcode.com/problems/subarray-sum-equals-k/) | Medium | Array, Hash Table, Prefix Sum | older | 72.0 | yes |
| [Asteroid Collision](https://leetcode.com/problems/asteroid-collision/) | Medium | Array, Stack, Simulation | older | 72.0 | yes |
| [Odd Even Jump](https://leetcode.com/problems/odd-even-jump/) | Hard | Array, Dynamic Programming, Stack | older | 64.6 | yes |
| [Cherry Pickup II](https://leetcode.com/problems/cherry-pickup-ii/) | Hard | Array, Dynamic Programming, Matrix | older | 64.6 | yes |
| [Find Median from Data Stream](https://leetcode.com/problems/find-median-from-data-stream/) | Hard | Two Pointers, Design, Sorting | older | 64.6 | yes |
| [Regular Expression Matching](https://leetcode.com/problems/regular-expression-matching/) | Hard | String, Dynamic Programming, Recursion | older | 54.4 | yes |
| [Max Points on a Line](https://leetcode.com/problems/max-points-on-a-line/) | Hard | Array, Hash Table, Math | older | 54.4 | yes |
| [Student Attendance Record II](https://leetcode.com/problems/student-attendance-record-ii/) | Hard | Dynamic Programming | older | 54.4 | yes |
| [Shortest Path with Alternating Colors](https://leetcode.com/problems/shortest-path-with-alternating-colors/) | Medium | Breadth-First Search, Graph Theory | older | 54.4 | yes |

### Arcesium

14 questions; 3 reported in the last 3 months.

| Question | Difficulty | Topics | Most recent | Freq | 2nd snapshot |
|---|---|---|---|---|---|
| [Partition Array Into Two Arrays to Minimize Sum Difference](https://leetcode.com/problems/partition-array-into-two-arrays-to-minimize-sum-difference/) | Hard | Array, Two Pointers, Binary Search | 3 months | 100.0 | yes |
| [Russian Doll Envelopes](https://leetcode.com/problems/russian-doll-envelopes/) | Hard | Array, Binary Search, Dynamic Programming | 3 months | 61.4 | no |
| [Beautiful Towers II](https://leetcode.com/problems/beautiful-towers-ii/) | Medium | Array, Stack, Monotonic Stack | 3 months | 61.4 | no |
| [Maximum Length of Subarray With Positive Product](https://leetcode.com/problems/maximum-length-of-subarray-with-positive-product/) | Medium | Array, Dynamic Programming, Greedy | older | 100.0 | yes |
| [House Robber IV](https://leetcode.com/problems/house-robber-iv/) | Medium | Array, Binary Search, Dynamic Programming | older | 91.4 | yes |
| [Minimum Swaps to Group All 1's Together II](https://leetcode.com/problems/minimum-swaps-to-group-all-1s-together-ii/) | Medium | Array, Sliding Window | older | 71.1 | yes |
| [Median of Two Sorted Arrays](https://leetcode.com/problems/median-of-two-sorted-arrays/) | Hard | Array, Binary Search, Divide and Conquer | older | 61.4 | yes |
| [Sudoku Solver](https://leetcode.com/problems/sudoku-solver/) | Hard | Array, Hash Table, Backtracking | older | 61.4 | no |
| [Count Collisions on a Road](https://leetcode.com/problems/count-collisions-on-a-road/) | Medium | String, Stack, Simulation | unknown | 97.5 | yes |
| [Cycle Length Queries in a Tree](https://leetcode.com/problems/cycle-length-queries-in-a-tree/) | Hard | Array, Tree, Binary Tree | unknown | 94.6 | yes |
| [Maximize the Confusion of an Exam](https://leetcode.com/problems/maximize-the-confusion-of-an-exam/) | Medium | String, Binary Search, Sliding Window | unknown | 94.6 | yes |
| [Number of People Aware of a Secret](https://leetcode.com/problems/number-of-people-aware-of-a-secret/) | Medium | Dynamic Programming, Queue, Simulation | unknown | 94.6 | yes |
| [Find Median from Data Stream](https://leetcode.com/problems/find-median-from-data-stream/) | Hard | Two Pointers, Design, Sorting | unknown | 61.4 | no |
| [Longest Consecutive Sequence](https://leetcode.com/problems/longest-consecutive-sequence/) | Medium | Array, Hash Table, Union-Find | unknown | 61.4 | no |

### Tower Research Capital

4 questions; 1 reported in the last 3 months.

| Question | Difficulty | Topics | Most recent | Freq | 2nd snapshot |
|---|---|---|---|---|---|
| [Minimum Number of Taps to Open to Water a Garden](https://leetcode.com/problems/minimum-number-of-taps-to-open-to-water-a-garden/) | Hard | Array, Dynamic Programming, Greedy | 3 months | 100.0 | company not in second snapshot |
| [Using a Robot to Print the Lexicographically Smallest String](https://leetcode.com/problems/using-a-robot-to-print-the-lexicographically-smallest-string/) | Medium | Hash Table, String, Stack | older | 100.0 | company not in second snapshot |
| [Shortest Bridge](https://leetcode.com/problems/shortest-bridge/) | Medium | Array, Depth-First Search, Breadth-First Search | older | 100.0 | company not in second snapshot |
| [Evaluate Division](https://leetcode.com/problems/evaluate-division/) | Medium | Array, String, Depth-First Search | older | 100.0 | company not in second snapshot |

### MakeMyTrip

13 questions; 0 reported in the last 3 months.

| Question | Difficulty | Topics | Most recent | Freq | 2nd snapshot |
|---|---|---|---|---|---|
| [First Missing Positive](https://leetcode.com/problems/first-missing-positive/) | Hard | Array, Hash Table | older | 64.7 | yes |
| [Merge Intervals](https://leetcode.com/problems/merge-intervals/) | Medium | Array, Sorting, Quicksort | older | 64.7 | yes |
| [Longest Valid Parentheses](https://leetcode.com/problems/longest-valid-parentheses/) | Hard | String, Dynamic Programming, Stack | older | 64.7 | yes |
| [Group Anagrams](https://leetcode.com/problems/group-anagrams/) | Medium | Array, Hash Table, String | older | 64.7 | yes |
| [Multiply Strings](https://leetcode.com/problems/multiply-strings/) | Medium | Math, String, Simulation | older | 64.7 | yes |
| [Maximum Sum Circular Subarray](https://leetcode.com/problems/maximum-sum-circular-subarray/) | Medium | Array, Divide and Conquer, Dynamic Programming | older | 64.7 | yes |
| [House Robber](https://leetcode.com/problems/house-robber/) | Medium | Array, Dynamic Programming | older | 64.7 | yes |
| [Longest Substring Without Repeating Characters](https://leetcode.com/problems/longest-substring-without-repeating-characters/) | Medium | Hash Table, String, Sliding Window | older | 64.7 | yes |
| [House Robber II](https://leetcode.com/problems/house-robber-ii/) | Medium | Array, Dynamic Programming | older | 64.7 | yes |
| [Length of Longest Subarray With at Most K Frequency](https://leetcode.com/problems/length-of-longest-subarray-with-at-most-k-frequency/) | Medium | Array, Hash Table, Sliding Window | unknown | 100.0 | yes |
| [Sum Of Special Evenly-Spaced Elements In Array](https://leetcode.com/problems/sum-of-special-evenly-spaced-elements-in-array/) | Hard | Array, Dynamic Programming, Sqrt Decomposition | unknown | 100.0 | yes |
| [Longest Ideal Subsequence](https://leetcode.com/problems/longest-ideal-subsequence/) | Medium | Hash Table, String, Dynamic Programming | unknown | 100.0 | yes |
| [Reachable Nodes With Restrictions](https://leetcode.com/problems/reachable-nodes-with-restrictions/) | Medium | Array, Hash Table, Tree | unknown | 100.0 | yes |

## All companies in the data

Accenture (101), Accolite (17), Acko (4), Activision (3), Adobe (147), Affirm (10), Agoda (38), Airbnb (62), Airbus SE (4), Airtel (6), Airwallex (3), Akamai (15), Akuna Capital (18), Alibaba (5), Altimetrik (5), Amadeus (1), Amazon (2015), AMD (17), Amdocs (5), American Express (28), Analytics quotient (2), Anduril (56), Aon (3), Apollo.io (2), AppDynamics (2), AppFolio (3), Apple (282), Applied Intuition (10), AQR Capital Management (3), Arcesium (14), Arista Networks (37), Asana (5), athenahealth (5), Atlassian (57), Attentive (4), Audible (6), Aurora (10), Autodesk (32), Avalara (1), Avito (8), Axon (8), Baidu (10), Bank of America (3), Barclays (19), BitGo (13), BlackRock (10), BlackStone (2), blinkit (3), Bloomberg (1239), BNY Mellon (18), Bolt (5), Booking.com (17), Bosch (1), Box (7), Braze (1), Bridgewater Associates (2), ByteDance (59), Cadence (4), Canonical (2), Capgemini (33), Capital One (61), Careem (4), CARS24 (2), carwale (3), Cashfree (6), Chewy (5), Chime (3), ciena (3), Cisco (77), Citadel (75), Citigroup (7), Citrix (4), Clari (3), Cleartrip (1), Cloudera (2), Cloudflare (11), CME Group (2), Cognizant (51), Cohesity (5), Coinbase (11), Comcast (6), Commvault (3), Compass (7), Confluent (9), Coupang (48), Coursera (9), CRED (2), Criteo (10), CrowdStrike (12), Cruise (2), CureFit (1), CVENT (1), Darwinbox (4), Databricks (25), Datadog (13), Dataminr (2), DE Shaw (107), Delhivery (3), Deliveroo (3), Dell (14), Deloitte (40), DeltaX (1), Deutsche Bank (19), DevRev (5), Devsinc (1), Directi (8), Disney (9), Docusign (28), DoorDash (69), DP world (11), Dream11 (11), Dropbox (22), Druva (1), DRW (3), Dunzo (7), Duolingo (5), EarnIn (4), eBay (67), Edelweiss Group (1), EPAM Systems (52), Epic Systems (16), Expedia (68), EY (3), FactSet (6), Faire (6), Fidelity (5), Fiverr (1), Flexera (2), Flexport (7), Flipkart (93), Fortinet (4), fourkites (3), FPT (2), Freecharge (2), FreshWorks (10), Gameskraft (3), Garmin (4), GE Digital (3), GE Healthcare (3), Geico (16), General Motors (14), GoDaddy (6), Goldman Sachs (246), Google (2324), Grab (17), Grammarly (27), Groupon (2), Groww (7), Grubhub (2), GSA Capital (1), GSN Games (5), Guidewire (6), Gusto (5), Harness (6), HashedIn (28), HCL (17), HiLabs (1), Hive (6), Honeywell (3), Hotstar (2), Houzz (2), HP (5), HPE (3), HSBC (7), Huawei (13), Hubspot (10), Hudson River Trading (16), Hulu (5), IBM (166), IIT Bombay (1), IMC (5), Indeed (5), Info Edge (7), Infosys (254), InMobi (13), instabase (2), Instacart (9), Intel (15), Intuit (56), IVP (2), IXL (17), Jane Street (14), jio (4), josh technology (34), Jump Trading (2), Juniper Networks (1), Juspay (19), Kakao (2), Karat (10), KLA (8), Larsen & Toubro (3), Lendingkart Technologies (1), Lenskart (1), Liftoff (4), LINE (2), LinkedIn (171), LiveRamp (6), Lowe's (5), LTI (10), Lucid (6), Luxoft (1), Lyft (25), Machine Zone (2), MakeMyTrip (13), Mapbox (1), MAQ Software (5), Mastercard (14), MathWorks (27), McKinsey (3), Media.net (39), Meesho (36), Mercari (6), Meta (1396), Microsoft (1371), Microstrategy (8), Millennium (10), Mindtickle (4), MindTree (3), Mitsogo (10), Mixpanel (2), Moengage (1), Moloco (12), MongoDB (25), Morgan Stanley (60), Moveworks (6), Myntra (17), Nagarro (8), National Instruments (1), National Payments Corporation of India (2), Navan (3), Navi (3), NCR (3), NetApp (12), NetEase (2), Netflix (28), Netskope (7), Netsuite (2), Nextdoor (3), Niantic (2), Nielsen (4), Nike (6), Nokia (11), Nordstrom (3), Nuro (13), Nutanix (70), Nvidia (131), Nykaa (4), Odoo (3), Okta (23), OKX (1), Ola Cabs (24), OpenAI (18), opentext (7), Optiver (7), Optum (6), Oracle (282), Otter.ai (2), oyo (8), Ozon (12), Palo Alto Networks (50), Patreon (4), Paycom (1), PayPal (93), PayPay (10), Paytm (25), PayU (1), peak6 (2), Peloton (2), persistent systems (7), PhonePe (92), Pinterest (41), Pocket Gems (15), Point72 (6), Pony.ai (4), PornHub (11), Poshmark (4), Postmates (3), Publicis Sapient (9), PubMatic (2), Pure Storage (8), Pwc (7), Qualcomm (52), Qualtrics (5), Quora (19), Rakuten (8), razorpay (11), RBC (2), redbus (1), Reddit (4), Remitly (5), Revolut (10), Riot Games (4), Ripple (6), Rippling (30), Rivian (8), Robinhood (15), Roblox (58), Rokt (6), Roku (18), Rubrik (32), Salesforce (196), Samsara (3), Samsung (55), SAP (34), Scale AI (1), Sentry (1), ServiceNow (65), ShareChat (2), Shopee (7), Shopify (4), Siemens (22), SIG (10), Sigmoid (15), Slice (1), smartnews (1), Smartsheet (1), Snap (83), Snapdeal (1), Snowflake (100), Societe Generale (2), SoFi (14), Softwire (2), Sony (5), SOTI (1), SoundHound (2), Splunk (8), Spotify (15), Sprinklr (45), Squarepoint Capital (29), Squarespace (5), StackAdapt (3), Stackline (2), Stripe (12), Sumo Logic (2), Swiggy (35), Synopsys (1), Tanium (2), Target (6), tcs (264), Tech Mahindra (2), Tekion (28), Tencent (3), Teradata (8), Tesco (2), Tesla (40), Texas Instruments (3), The Trade Desk (6), Thomson Reuters (2), thoughtspot (5), ThoughtWorks (3), ThousandEyes (2), Tiger Analytics (3), TikTok (317), Tinder (3), Tinkoff (19), Toast (5), Toptal (3), Tower Research Capital (4), Trexquant (4), Trilogy (6), Tripadvisor (5), Turing (29), Turvo (2), TuSimple (4), Twilio (11), Twitch (7), Two Sigma (20), Uber (336), UBS (4), UiPath (13), UKG (11), Unity (2), Upstart (6), Urban Company (6), USAA (3), Valve (4), Veeva Systems (1), Verily (5), Veritas (1), Verkada (17), Vimeo (5), Virtu Financial (9), Virtusa (6), Visa (150), VK (12), VMware (5), Walmart Labs (135), Warnermedia (5), Wayfair (17), Waymo (28), Wealthfront (1), Wells Fargo (20), WeRide (10), Western Digital (1), Whatnot (11), Wipro (18), Wise (6), Wish (5), Wissen Technology (11), Wix (51), Workday (5), Works Applications (4), WorldQuant (4), X (51), Yahoo (30), Yandex (120), Yelp (28), Zalando (2), Zendesk (2), Zenefits (21), Zepto (5), Zeta (27), zeta suite (1), ZipRecruiter (1), Zluri (2), Zoho (144), Zomato (30), Zoom (4), Zoox (6), Zopsmart (14), ZS Associates (5), ZScaler (16), Zynga (2)
