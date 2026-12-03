// Study paths: the pages of this site in the order of well-known algorithms
// courses, following their public syllabi as closely as the site allows.
// Items are algorithm ids or page routes ('#/lower', '#/np', '#/lp', '#/master').
// Course names are proper names and stay untranslated (`course` is skipped by
// the content extractor).
export const PATHS = [
  {
    key: 'mit-6006',
    course: 'MIT 6.006 Introduction to Algorithms',
    level: 'Undergraduate',
    blurb: 'The first algorithms course at MIT: sorting, search trees, hashing, graph search, shortest paths and dynamic programming.',
    units: [
      { name: 'Sorting', items: ['insertion-sort', 'merge-sort', 'heap-sort', 'counting-sort', 'radix-sort', '#/lower'] },
      { name: 'Searching and balanced trees', items: ['binary-search', 'binary-search-tree', 'avl-tree', 'binary-heap-insert'] },
      { name: 'Hashing', items: ['hash-table', 'rabin-karp'] },
      { name: 'Graph search', items: ['breadth-first-search', 'depth-first-search', 'topological-sort'] },
      { name: 'Shortest paths', items: ['bellman-ford', 'dijkstra', 'floyd-warshall'] },
      { name: 'Dynamic programming', items: ['fibonacci-iterative', 'longest-common-subsequence', 'longest-increasing-subsequence', 'edit-distance', 'knapsack-01', 'subset-sum'] },
      { name: 'Complexity', items: ['#/np'] },
    ],
  },
  {
    key: 'stanford-cs161',
    course: 'Stanford CS161 Design and Analysis of Algorithms',
    level: 'Undergraduate',
    blurb: 'Stanford\'s core course, organised by technique: divide and conquer, randomisation, graphs, dynamic programming, greedy algorithms and flows.',
    units: [
      { name: 'Divide and conquer', items: ['merge-sort', 'karatsuba', 'strassen', '#/master', 'quickselect', 'median-of-medians'] },
      { name: 'Randomised algorithms and sorting', items: ['quick-sort', '#/lower', 'counting-sort', 'radix-sort', 'bucket-sort'] },
      { name: 'Search trees and hashing', items: ['binary-search-tree', 'red-black-tree', 'hash-table', 'skip-list'] },
      { name: 'Graphs', items: ['depth-first-search', 'breadth-first-search', 'kosaraju-scc', 'tarjan-scc', 'dijkstra', 'bellman-ford', 'floyd-warshall'] },
      { name: 'Dynamic programming', items: ['longest-common-subsequence', 'knapsack-01', 'edit-distance', 'matrix-chain'] },
      { name: 'Greedy algorithms', items: ['interval-scheduling', 'huffman-coding', 'union-find', 'kruskal-mst', 'prim-mst'] },
      { name: 'Network flow', items: ['edmonds-karp', 'bipartite-matching'] },
    ],
  },
  {
    key: 'princeton-cos226',
    course: 'Princeton COS 226 Algorithms and Data Structures',
    level: 'Undergraduate',
    blurb: 'The course behind Sedgewick and Wayne\'s Algorithms: data structures, sorting, searching, graphs and strings, implemented and measured.',
    units: [
      { name: 'Fundamentals', items: ['union-find', 'binary-search', 'two-pointer-sum'] },
      { name: 'Sorting', items: ['selection-sort', 'insertion-sort', 'shell-sort', 'merge-sort', 'quick-sort', 'dutch-national-flag', 'binary-heap-insert', 'heap-sort'] },
      { name: 'Searching', items: ['binary-search-tree', 'red-black-tree', 'hash-table'] },
      { name: 'Graphs', items: ['depth-first-search', 'breadth-first-search', 'topological-sort', 'kosaraju-scc', 'prim-mst', 'kruskal-mst', 'dijkstra', 'bellman-ford', 'edmonds-karp'] },
      { name: 'Strings', items: ['radix-sort', 'trie', 'kmp', 'boyer-moore', 'rabin-karp', 'huffman-coding'] },
      { name: 'Advanced topics', items: ['#/lp', '#/np'] },
    ],
  },
  {
    key: 'gatech-cs6515',
    course: 'Georgia Tech CS 6515 Graduate Algorithms',
    level: 'Graduate',
    blurb: 'A graduate course that starts from dynamic programming and ends at linear programming and NP-completeness.',
    units: [
      { name: 'Dynamic programming', items: ['longest-increasing-subsequence', 'longest-common-subsequence', 'knapsack-01', 'matrix-chain', 'bellman-ford', 'floyd-warshall'] },
      { name: 'Divide and conquer', items: ['fast-power', 'karatsuba', 'median-of-medians', 'fft', '#/master'] },
      { name: 'Number theory and cryptography', items: ['extended-euclid', 'rsa', 'miller-rabin'] },
      { name: 'Graphs', items: ['depth-first-search', 'kosaraju-scc', 'tarjan-scc', 'dijkstra', 'prim-mst', 'kruskal-mst'] },
      { name: 'Network flow', items: ['edmonds-karp', 'bipartite-matching'] },
      { name: 'Linear programming', items: ['#/lp', 'simplex'] },
      { name: 'NP-completeness', items: ['#/np', 'vertex-cover-approx', 'set-cover-greedy', 'tsp-mst-approx'] },
    ],
  },
  {
    key: 'mit-65210',
    course: 'MIT 6.5210 Advanced Algorithms',
    level: 'Graduate',
    blurb: 'The graduate topics that follow a first course: amortisation, linear programming, approximation, online and streaming algorithms.',
    units: [
      { name: 'Amortised analysis and data structures', items: ['dynamic-array', 'union-find', 'skip-list', 'van-emde-boas'] },
      { name: 'Linear programming and duality', items: ['#/lp', 'simplex', 'edmonds-karp'] },
      { name: 'Approximation algorithms', items: ['#/np', 'vertex-cover-approx', 'set-cover-greedy', 'tsp-mst-approx'] },
      { name: 'Online algorithms', items: ['ski-rental', 'paging-competitive', 'lru-cache'] },
      { name: 'Streaming and sketching', items: ['reservoir-sampling', 'morris-counter', 'misra-gries', 'count-min', 'hyperloglog'] },
      { name: 'Randomised algorithms', items: ['quickselect', 'hash-table', 'miller-rabin'] },
    ],
  },
];
