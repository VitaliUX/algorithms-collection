// Where each algorithm is used in practice: two or three concrete examples,
// keyed by algorithm id. Merged into the algorithms by index.js as `uses`.
export const USES = {
  'gauss-sum': [
    'Finding the one missing number in a list of 1 to n by subtracting its sum.',
    'Counting the pairs that two nested loops visit when analysing an algorithm.',
    'Totalling evenly growing series, such as triangular numbers.',
  ],
  'power-of-two': [
    'Sizing hash tables and ring buffers so that wrapping an index is a bit mask.',
    'Buddy memory allocators, which split memory into power-of-two blocks.',
    'Checking that texture sizes and FFT lengths are powers of two.',
  ],
  'hash-table': [
    'Python dictionaries and sets, JavaScript objects and maps.',
    'Hash indexes and hash joins in databases.',
    'Caches, compiler symbol tables and removing duplicate records.',
  ],
  'lru-cache': [
    "Python's `functools.lru_cache`, which remembers recent function results.",
    'Web, CDN and database buffer caches that keep recently used items.',
    'Operating-system page caches, usually in an approximate form.',
  ],
  'interpolation-search': [
    'Looking up keys in large sorted data that is evenly spread, such as numeric IDs.',
    'Finding a name in a phone book by opening it near where the name should be.',
  ],
  'binary-search': [
    "Python's `bisect` module and C++'s `std::lower_bound`.",
    '`git bisect`, which finds the commit that introduced a bug.',
    'Sorted indexes and B-tree nodes in databases.',
  ],
  'exponential-search': [
    'Searching sorted data of unknown or unbounded length.',
    'The galloping mode of Timsort, the sort in Python and Java, when merging runs.',
    'Intersecting sorted lists of document IDs in search engines.',
  ],
  'binary-search-tree': [
    "Ordered maps and sets, such as C++'s `std::map` and Java's `TreeMap` (balanced variants).",
    'Range queries, such as all events between two times.',
    'The basis of the balanced trees used for database indexes.',
  ],
  'avl-tree': [
    'Ordered maps and sets that must guarantee logarithmic lookups.',
    'Lookup-heavy in-memory indexes, since AVL trees stay more tightly balanced than red-black trees.',
    'Interval and order-statistic trees built on a balanced tree.',
  ],
  'binary-heap-insert': [
    "Priority queues: Python's `heapq` and Java's `PriorityQueue`.",
    'Task schedulers and event simulations that always pick the next event.',
    "Dijkstra's and Prim's algorithms, and finding the top k items.",
  ],
  'fenwick-tree': [
    'Running totals that keep changing, such as leaderboards and cumulative frequencies.',
    'Counting the inversions in an array in n log n time.',
    'Arithmetic coding in data compression, the use it was invented for.',
  ],
  'segment-tree': [
    'Range minimum, maximum or sum queries on data that keeps changing.',
    'Computational geometry, such as the area covered by a set of rectangles.',
    'Queries over time series, such as the peak value in any interval.',
  ],
  'skip-list': [
    'Sorted sets in Redis.',
    'The in-memory tables of LevelDB and RocksDB.',
    "Concurrent ordered maps, such as Java's `ConcurrentSkipListMap`.",
  ],
  'fast-power': [
    'Modular exponentiation in RSA and Diffie–Hellman key exchange.',
    "Python's three-argument `pow(base, exp, mod)`.",
    'Raising matrices to a power, for example to get Fibonacci numbers in log n steps.',
  ],
  'euclid-gcd': [
    "Reducing fractions, as Python's `math.gcd` and `fractions` do.",
    'Its extended form computes modular inverses for RSA keys.',
    'Lining up repeating schedules and gear ratios through the least common multiple.',
  ],
  'jump-search': [
    'Sorted data stored in blocks: jump between blocks, then scan one.',
    'Skip pointers in search-engine indexes, often spaced about √n apart.',
    'Media where stepping backwards is costly, such as tape.',
  ],
  'trial-division': [
    'Quick primality checks for small numbers.',
    'Removing small prime factors before heavier factoring methods take over.',
    'Checking the results of faster probabilistic primality tests.',
  ],
  'linear-search': [
    "Python's `in` and `list.index` on lists.",
    'Scanning logs and files line by line, as `grep` does.',
    'Short arrays, where a scan beats the cost of sorting or hashing.',
  ],
  'two-pointer-sum': [
    'Finding two prices or timestamps in a sorted list that add up to a target.',
    'Merging two sorted lists, as in merge sort and database merge joins.',
    'Removing duplicates in place and solving the 3-sum problem.',
  ],
  quickselect: [
    "Finding medians and percentiles without sorting, as C++'s `std::nth_element` does.",
    "NumPy's `partition`, which uses a quickselect variant.",
    'Choosing the splitting point when building k-d trees.',
  ],
  kadane: [
    'Finding the best period to hold a stock from its daily price changes.',
    'Locating the strongest stretch of a signal or a genome score track.',
    'The brightest rectangle in an image, by running it once per pair of rows.',
  ],
  'prefix-sums': [
    'Summed-area tables in image processing, used for fast box blurs and face detection.',
    'Range-sum queries in analytics dashboards and databases.',
    'Parallel scans on GPUs, used for stream compaction and radix sort.',
  ],
  'sliding-window-max': [
    'Moving maximum and minimum lines on stock and monitoring charts.',
    'Rate limiters and alerts that track the peak over the last minute.',
    'Fast max and min filters in image processing (dilation and erosion).',
  ],
  'dutch-national-flag': [
    'Three-way partitioning in quicksort, which copes with many equal keys.',
    'Sorting items with three labels, such as 0, 1 and 2, in one pass.',
    'Splitting data into values below, equal to and above a pivot.',
  ],
  'boyer-moore-majority': [
    'Finding the value that holds a majority of votes in one pass.',
    'Spotting a dominant value in a data stream with constant memory.',
    'Agreeing on the value that most replicas report in fault-tolerant systems.',
  ],
  'reservoir-sampling': [
    'Sampling rows from a file or stream too large to fit in memory.',
    'Taking uniform samples of incoming events in logging and databases.',
    'Picking random items from a feed whose length is unknown.',
  ],
  'fibonacci-iterative': [
    'The bottom-up dynamic programming pattern that keeps only the last few values.',
    'Fibonacci heaps and Fibonacci search, which rely on how the numbers grow.',
    'Counting tilings, paths and other growth processes.',
  ],
  'counting-sort': [
    'Sorting small integer keys, such as grades, ages or bytes.',
    'The inner step of radix sort, one digit at a time.',
    'Building histograms and suffix arrays over small alphabets.',
  ],
  'radix-sort': [
    'Sorting large numbers of fixed-length keys, such as integers, IP addresses and dates.',
    'Sorting on GPUs, where most fast sorts are radix sorts.',
    'Punched-card sorting machines, the method’s original use.',
  ],
  'bucket-sort': [
    'Sorting values spread evenly over a range, such as random fractions.',
    'Splitting data into ranges that are sorted separately, as in external sorting.',
    'Binning values into a histogram before sorting each bin.',
  ],
  kmp: [
    'Finding a pattern in a stream without ever re-reading a character.',
    'Matching DNA sequences.',
    'Finding the periods and repeated borders of a string.',
  ],
  'z-algorithm': [
    'Pattern matching, by running it on the pattern, a separator and the text.',
    'Finding repeats and periods in strings and DNA.',
    'A building block in string compression.',
  ],
  'rabin-karp': [
    'Plagiarism detection, comparing the hashes of many passages at once.',
    'Rolling hashes in `rsync` and in backup tools that split files into chunks.',
    'Searching for many patterns at the same time.',
  ],
  manacher: [
    'Finding the longest palindrome in a long text in linear time.',
    'Counting all palindromic substrings of a string.',
  ],
  trie: [
    'Autocomplete and spell-checking dictionaries.',
    'IP routing tables, which look up the longest matching prefix.',
    'Word games and predictive text on phone keypads.',
  ],
  'breadth-first-search': [
    'Shortest paths when every step costs the same, as in maze solvers.',
    'Friends of friends and degrees of separation in social networks.',
    'Web crawlers and copying garbage collectors.',
  ],
  'depth-first-search': [
    'Finding cycles and dependencies, as package managers and build tools do.',
    'Generating and solving mazes.',
    'The mark phase of garbage collectors, which finds every reachable object.',
  ],
  'bipartite-check': [
    'Checking whether people or tasks can be split into two groups with no clash.',
    'The first step of matching applicants to jobs or students to schools.',
    'Finding odd cycles in a network.',
  ],
  'topological-sort': [
    'Build systems such as Make and Bazel ordering their steps.',
    'Package managers installing dependencies first.',
    'Spreadsheet recalculation and workflow schedulers such as Airflow.',
  ],
  'kosaraju-scc': [
    'Finding groups of web pages or users that can all reach each other.',
    'Solving 2-SAT problems in constraint solvers.',
    'Detecting circular dependencies between modules.',
  ],
  'union-find': [
    "Kruskal's minimum spanning tree algorithm.",
    'Labelling the connected regions of an image.',
    'Type inference in compilers and tracking which computers in a network are connected.',
  ],
  'floyd-cycle-detection': [
    'Detecting loops in linked lists and corrupted pointer chains.',
    "Pollard's rho method for factoring integers.",
    'Measuring the period of pseudo-random number generators.',
  ],
  'sieve-of-eratosthenes': [
    'Building tables of primes for number theory and testing.',
    'Precomputing smallest prime factors to factor many numbers quickly.',
    'Segmented sieves that list the primes in huge ranges.',
  ],
  'merge-sort': [
    'Timsort, the merge-sort hybrid that sorts lists in Python and objects in Java.',
    'Sorting data larger than memory, as databases do.',
    'Stable sorting of linked lists and counting inversions.',
  ],
  'quick-sort': [
    "C++'s `std::sort` (introsort, a quicksort hybrid) and Java's sort for primitive arrays.",
    'In-memory sorting where speed and little extra memory matter.',
    'Its partition step drives quickselect for medians.',
  ],
  'heap-sort': [
    'The fallback in introsort when quicksort recurses too deeply.',
    'Embedded and real-time systems that need guaranteed n log n time and no extra memory.',
    'Partial sorting, such as the top k items of a large list.',
  ],
  'longest-increasing-subsequence': [
    'Patience diff, which matches unchanged lines between file versions.',
    'Box-stacking and scheduling problems.',
    'Measuring how close a sequence is to sorted.',
  ],
  'huffman-coding': [
    'DEFLATE compression in ZIP, gzip and PNG.',
    'The final coding stage of JPEG and MP3.',
    'Fax machines, which use a fixed Huffman code.',
  ],
  'convex-hull': [
    'Collision detection in games and robotics.',
    'Drawing the boundary around a set of locations on a map.',
    'Finding the two points of a set that are farthest apart.',
  ],
  'closest-pair': [
    'Air traffic control: the two aircraft closest to each other.',
    'The first merge step of hierarchical clustering.',
    'Collision checks among many moving objects.',
  ],
  'sweep-line-intersection': [
    'Map overlays in GIS, where roads, rivers and borders cross.',
    'Checking chip layouts for wires that touch.',
    'Clipping polygons and combining shapes in graphics software.',
  ],
  fft: [
    'Wi-Fi and 4G/5G radios, which send data on many frequencies at once.',
    'Audio analysis, equalisers and spectrum displays.',
    'Multiplying very large numbers and polynomials.',
  ],
  dijkstra: [
    'Route planners and map apps.',
    'Internet routing protocols such as OSPF and IS-IS.',
    'Finding the lowest-latency path through a network.',
  ],
  'a-star': [
    'Pathfinding for characters in video games.',
    'Motion planning for robots and drones.',
    'Road routing, guided by the straight-line distance to the goal.',
  ],
  'prim-mst': [
    'Designing the cheapest cable, pipe or road network that connects every site.',
    'Generating random mazes.',
    'A quick approximate route for the travelling salesman problem.',
  ],
  'kruskal-mst': [
    'Laying out the cheapest network that connects all sites.',
    'Single-link clustering: stop before adding the last few edges.',
    'Graph-based image segmentation.',
  ],
  'boruvka-mst': [
    'Parallel and distributed spanning trees, since every component works at once.',
    "The first minimum spanning tree algorithm, designed in 1926 for Moravia's power grid.",
    'A building block of the fastest known spanning tree algorithms.',
  ],
  karatsuba: [
    "Multiplying large integers in Python, GMP and Java's `BigInteger`.",
    'Cryptography with numbers thousands of bits long.',
    'Polynomial multiplication in computer algebra systems.',
  ],
  'bubble-sort': [
    'Teaching sorting and loop invariants.',
    'Checking that a tiny list is already sorted with a single pass.',
    'Keeping a list of objects in depth order when it changes only slightly between frames.',
  ],
  'selection-sort': [
    'Memory where writes are costly, such as flash, since it makes at most n − 1 swaps.',
    'Very small arrays on microcontrollers.',
    'Teaching; its idea grows into heap sort.',
  ],
  'insertion-sort': [
    'Sorting short runs inside Timsort and introsort.',
    'Keeping a nearly sorted list in order as new items arrive.',
    'Sorting a hand of playing cards.',
  ],
  'shell-sort': [
    'A fallback sorting step in the bzip2 compressor.',
    'Embedded systems with small stacks, since it needs no recursion and no extra memory.',
  ],
  'naive-string-search': [
    'Short patterns in short texts, where it is often fastest in practice.',
    'A simple baseline for testing faster string matchers.',
  ],
  'longest-palindrome': [
    'Finding palindromes in short strings, where its simplicity wins.',
    'A stepping stone to Manacher’s linear-time algorithm.',
  ],
  'longest-common-subsequence': [
    '`diff` and `git`, showing which lines changed between versions.',
    'Comparing DNA and protein sequences.',
    'Merge tools that combine two edited copies of a file.',
  ],
  'edit-distance': [
    'Spell checkers suggesting the closest word.',
    'Aligning DNA reads and fuzzy text search.',
    'Word error rate, the standard score for speech recognition.',
  ],
  'bellman-ford': [
    'Distance-vector routing protocols such as RIP.',
    'Spotting currency arbitrage as a negative cycle of exchange rates.',
    "Shortest paths with negative costs, as in Johnson's algorithm.",
  ],
  strassen: [
    'Multiplying very large dense matrices in some numerical libraries.',
    'The starting point of research into faster matrix multiplication.',
  ],
  'matrix-multiplication': [
    'Neural networks, where every layer is a matrix product.',
    '3D graphics: rotating, scaling and projecting points.',
    'Scientific simulations, through BLAS libraries.',
  ],
  'gaussian-elimination': [
    'Solving systems of linear equations in engineering and physics.',
    'Computing determinants and inverse matrices.',
    'Electrical circuit analysis and decoding error-correcting codes.',
  ],
  'matrix-chain': [
    "Choosing the order of matrix products, as NumPy's `multi_dot` does.",
    'Database query optimisers choosing the order of joins.',
    'The interval dynamic programming pattern behind optimal search trees and parsing.',
  ],
  'floyd-warshall': [
    'Distance tables between every pair of places in a small network.',
    'Transitive closure: which nodes can reach which.',
    'Finding the centre of a network, for example where to place a facility.',
  ],
  'hungarian-assignment': [
    'Assigning workers to tasks, or drivers to riders, at the least total cost.',
    'Tracking objects from one video frame to the next.',
    'Matching predictions to targets when training object detectors such as DETR.',
  ],
  'edmonds-karp': [
    'Planning network capacity: the most traffic, water or goods that can flow.',
    'Bipartite matching, such as applicants to jobs.',
    'Image segmentation with graph cuts, since a minimum cut equals the maximum flow.',
  ],
  'knapsack-01': [
    'Choosing projects or investments under a fixed budget.',
    'Packing cargo or cloud workloads into a fixed capacity.',
    'Early public-key cryptosystems such as Merkle–Hellman.',
  ],
  'coin-change': [
    'Making change with the fewest coins when the greedy choice fails.',
    'Counting the ways to reach a total, a classic combinatorics problem.',
  ],
  'subset-sum': [
    'Finding invoices or payments that add up to an exact amount.',
    'Splitting jobs between two machines as evenly as possible.',
    'A standard NP-complete problem in complexity theory.',
  ],
  'fibonacci-recursive': [
    'Teaching recursion and why memoisation matters.',
    'Benchmarking how fast a language makes function calls.',
  ],
  'tower-of-hanoi': [
    'Teaching recursion and proof by induction.',
    'The Tower of Hanoi rotation scheme for backup tapes.',
    'Psychology tests of planning and problem solving.',
  ],
  'power-set': [
    'Trying every combination of a few features or options.',
    'Generating exhaustive test cases.',
    'Bitmask dynamic programming, which loops over all subsets.',
  ],
  'held-karp': [
    'Exact routes for small delivery problems, up to about 20 stops.',
    'The bitmask dynamic programming pattern used for many scheduling problems.',
  ],
  'sudoku-backtracking': [
    'Sudoku and other puzzle solvers.',
    'Constraint problems such as timetables and exam schedules.',
    'The search-with-pruning idea inside SAT and constraint solvers.',
  ],
  'graph-coloring': [
    'Register allocation in compilers.',
    'Timetabling exams and meetings without clashes.',
    'Assigning radio frequencies to transmitters that would interfere.',
  ],
  'permutations-heap': [
    'Brute-force search over orders, such as small schedules or test sequences.',
    'Generating anagrams and puzzle candidates.',
  ],
  'n-queens': [
    'A standard benchmark for constraint solvers.',
    'Teaching backtracking and pruning.',
  ],
  'tsp-brute-force': [
    'Exact answers for tiny route problems.',
    'Checking heuristics against the true optimum.',
  ],
  bogosort: [
    'Teaching how to analyse expected running time.',
    'A well-known joke: the slowest sort anyone takes seriously.',
  ],
  'red-black-tree': [
    "Ordered maps and sets: C++'s `std::map`, Java's `TreeMap` and `TreeSet`.",
    'The Linux kernel, for scheduler queues and memory areas.',
    'Database and file-system indexes kept in memory.',
  ],
  'median-of-medians': [
    'The worst-case fallback inside introselect, which `std::nth_element` implementations use.',
    'Choosing guaranteed-good pivots so that quicksort can never degrade to n².',
    'A classic proof that selection is easier than sorting.',
  ],
  'interval-scheduling': [
    'Booking as many meetings, talks or classes as possible into one room.',
    'Scheduling jobs on a single machine to finish as many as possible.',
    'Choosing non-overlapping advertising or broadcast slots.',
  ],
  'dynamic-array': [
    "Python lists, Java's `ArrayList`, C++'s `std::vector` and JavaScript arrays.",
    'String builders and growable buffers for network and file input.',
    'Hash tables, which double their table in the same amortized way.',
  ],
  'tarjan-scc': [
    'Finding circular dependencies between modules or packages.',
    'Solving 2-SAT problems in constraint solvers.',
    'Its low-link idea finds bridges and single points of failure in networks.',
  ],
  'boyer-moore': [
    'The fast string search inside `grep` and many text editors.',
    'Searching for a fixed word in large logs or documents.',
    'Scanning network traffic for known signatures.',
  ],
  'vertex-cover-approx': [
    'Placing the fewest monitors or guards so that every link or corridor is watched.',
    'Choosing which network nodes to probe so that every connection is seen.',
    'A starting point for exact algorithms that solve vertex cover fast when the cover is small.',
  ],
  'set-cover-greedy': [
    'Choosing the fewest test cases that still cover every line of code or requirement.',
    'Placing the fewest cell towers, sensors or warehouses to serve every area.',
    'Airline crew scheduling, where each set is one possible crew rotation.',
  ],
  'tsp-mst-approx': [
    'A quick first tour that improvement heuristics such as 2-opt then shorten.',
    'Delivery and pick-up routes that need a guaranteed-good answer fast.',
    'Drilling and plotting order for circuit boards and pen plotters.',
  ],
  simplex: [
    'Airline, crew and production planning in commercial solvers such as CPLEX and Gurobi.',
    'Blending, diet and transport problems: the cheapest mix that meets every requirement.',
    'The inner loop of branch-and-bound for integer programs.',
  ],
  'bipartite-matching': [
    'Assigning applicants to jobs, students to schools or reviewers to papers.',
    'Scheduling tasks on machines when each task fits only certain machines.',
    'Matching pixels or features between two images in computer vision.',
  ],
  'extended-euclid': [
    'Computing the private RSA exponent from the public one.',
    'Modular inverses in elliptic-curve cryptography and in the Chinese remainder theorem.',
    'Solving linear Diophantine equations such as 3x + 5y = 1.',
  ],
  rsa: [
    'Digital signatures and certificates on the web (TLS).',
    'Exchanging keys for faster symmetric ciphers.',
    'Signing software updates and e-mail (PGP).',
  ],
  'miller-rabin': [
    'Generating the large primes behind RSA and Diffie–Hellman keys.',
    "Python's `sympy.isprime` and the primality checks in OpenSSL and GMP.",
    'Quick screening before slower proofs of primality.',
  ],
  'morris-counter': [
    'Counting events in tiny memory, as in early network and storage hardware.',
    'Approximate counters in databases and stream processors with millions of keys.',
    'Teaching randomised estimation and unbiased estimators.',
  ],
  'misra-gries': [
    'Finding the heaviest users or IP addresses in network traffic.',
    'Spotting trending search terms or hashtags in a stream.',
    'Frequent-item summaries that can be merged across servers.',
  ],
  'count-min': [
    'Counting how often each flow or URL appears in network monitoring.',
    'Approximate frequency tables in stream processors and databases.',
    'Finding heavy hitters and estimating query frequencies in search logs.',
  ],
  hyperloglog: [
    "Counting unique visitors or users: Redis's `PFCOUNT`, BigQuery's `APPROX_COUNT_DISTINCT`.",
    'Estimating the number of distinct values when planning database queries.',
    'Monitoring how many different IP addresses hit a server.',
  ],
  'ski-rental': [
    'Deciding when to spin a disk down or keep a cloud machine reserved.',
    'Spinning on a lock before going to sleep in operating systems.',
    'Rent-or-buy decisions in network design and cloud budgeting.',
  ],
  'paging-competitive': [
    'Page replacement in operating systems and database buffer pools.',
    'CPU and web caches, usually with approximations of LRU.',
    'Evaluating cache policies against the offline optimum in simulations.',
  ],
  'van-emde-boas': [
    'Priority queues over small integer keys, such as timers and network ports.',
    'Fast routers and schedulers that need the next free slot or address.',
    'The theory behind faster integer sorting and predecessor search.',
  ],
  ackermann: [
    'Its inverse bounds the running time of union-find.',
    'A classic computable function that is not primitive recursive.',
    'Stress-testing how compilers and interpreters handle deep recursion.',
  ],
};
