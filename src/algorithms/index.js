import { CLASSES, CLASS_BY_KEY } from '../lib/complexity.js';
import { parsePython } from '../lib/python.js';
import * as sorting from './sorting.js';
import * as searching from './searching.js';
import * as arrays from './arrays.js';
import * as math from './math.js';
import * as strings from './strings.js';
import * as dp from './dp.js';
import * as graphs from './graphs.js';
import * as structures from './structures.js';
import * as geometry from './geometry.js';
import * as backtracking from './backtracking.js';
import * as graphs2 from './graphs2.js';
import * as numeric from './numeric.js';
import * as structures2 from './structures2.js';
import * as classics from './classics.js';
import * as approx from './approx.js';
import * as lp from './lp.js';
import * as numtheory from './numtheory.js';
import * as advanced from './advanced.js';
import { SCALES, EXAMPLES, QUIZZES, LINE_COSTS } from './learn.js';
import { USES } from './uses.js';
import { INVARIANTS } from './invariants.js';
import { QUIZ2 } from './quiz2.js';
import { TECHNIQUES, TECH } from './techniques.js';
import { CALCS } from './calcs.js';

// Within a complexity class, algorithms keep the order listed here.
const ORDER = [
  math.gaussSum, math.powerOfTwo, structures.hashTable, structures2.lruCache, classics.dynamicArray,
  searching.interpolationSearch, advanced.vanEmdeBoas,
  searching.binarySearch, searching.exponentialSearch, structures.bstSearch, structures2.avl, classics.redBlack, structures.heapPush,
  structures2.fenwick, structures2.segmentTree, structures2.skipList, math.fastPower, math.gcd, numtheory.extEuclid, numtheory.rsa, numtheory.millerRabin,
  searching.jumpSearch, math.trialDivision,
  searching.linearSearch, searching.twoPointers, searching.quickselect, classics.medianOfMedians, arrays.kadane, arrays.prefixSums, arrays.slidingWindowMax,
  arrays.dutchFlag, arrays.majorityVote, arrays.reservoirSampling, advanced.morris, advanced.misraGries, advanced.countMin, advanced.hyperLogLog, advanced.skiRental, advanced.paging, math.fibonacciDP, sorting.countingSort, sorting.radixSort, sorting.bucketSort,
  strings.kmp, strings.zAlgorithm, strings.rabinKarp, classics.boyerMoore, strings.manacher, structures2.trie,
  graphs.bfs, graphs.dfs, graphs2.bipartite, graphs.topoSort, graphs2.kosaraju, classics.tarjan, approx.vertexCover, structures.unionFind, structures.floydCycle,
  math.sieve, sorting.mergeSort, sorting.quickSort, sorting.heapSort, dp.lis, structures.huffman, classics.intervalScheduling, geometry.convexHull,
  geometry.closestPair, geometry.sweepIntersection, math.fft, graphs.dijkstra, graphs.aStar, graphs.prim, graphs.kruskal, graphs2.boruvka,
  numeric.karatsuba,
  sorting.bubbleSort, sorting.selectionSort, sorting.insertionSort, sorting.shellSort, strings.naiveMatch,
  strings.longestPalindrome, dp.lcs, dp.editDistance, graphs.bellmanFord, approx.setCover, approx.tspMst, lp.bipartiteMatching,
  numeric.strassen,
  math.matrixMultiply, numeric.gaussianElimination, dp.matrixChain, graphs.floydWarshall, graphs2.hungarian,
  graphs2.edmondsKarp,
  dp.knapsack, dp.coinChange, dp.subsetSum,
  math.fibonacciNaive, backtracking.hanoi, backtracking.powerSet, graphs2.heldKarp, backtracking.sudoku, backtracking.graphColoring, lp.simplexMethod,
  backtracking.permutations, backtracking.nQueens, backtracking.tspBrute, sorting.bogosort,
  numeric.ackermann,
];

export const ALGORITHMS = [...ORDER]
  .map((a, i) => ({
    ...a,
    order: i,
    parsed: parsePython(a.python),
    scale: SCALES[a.id],
    example: EXAMPLES[a.id],
    quiz: [...(QUIZZES[a.id] || []), ...(QUIZ2[a.id] ? [QUIZ2[a.id]] : [])],
    uses: USES[a.id] || [],
    invariant: INVARIANTS[a.id] || null,
    techniques: TECH[a.id] || [],
    lineCosts: LINE_COSTS[a.id],
    calc: CALCS[a.id],
  }))
  .sort((a, b) => CLASS_BY_KEY[a.cls].rank - CLASS_BY_KEY[b.cls].rank || a.order - b.order);

export const BY_ID = Object.fromEntries(ALGORITHMS.map((a) => [a.id, a]));

// Techniques with their algorithms (slowest-growing first). The objects are
// shared, so translating a technique's name updates every place that shows it.
TECHNIQUES.forEach((t) => (t.items = ALGORITHMS.filter((a) => a.techniques.includes(t.key))));
export { TECHNIQUES };
export const TECHNIQUE_BY_KEY = Object.fromEntries(TECHNIQUES.map((t) => [t.key, t]));

export const GROUPS = CLASSES.map((c) => ({ ...c, items: ALGORITHMS.filter((a) => a.cls === c.key) })).filter((g) => g.items.length);

export const CATEGORIES = [...new Set(ALGORITHMS.map((a) => a.category))].sort();

export const initialInput = (algo) => {
  const init = algo.input?.initial;
  return typeof init === 'function' ? init() : { ...(init || {}) };
};
