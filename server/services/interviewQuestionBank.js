export const INTERVIEW_QUESTION_BANK = {
  Java: [
    {
      questionText: 'Explain the internal working of HashMap in Java. How are hash collisions resolved in Java 8+?',
      difficulty: 'Intermediate',
      expectedAnswerGuidelines:
        'Mention hashing, bucket array, linked list traversal, and threshold conversion to red-black tree (TREEIFY_THRESHOLD = 8) for O(log n) worst-case performance.',
      keyConcepts: ['Hashing', 'Buckets', 'Red-Black Trees', 'Load Factor', 'HashCode & Equals'],
      suggestedModelAnswer:
        'Java HashMap operates as an array of buckets. When a key-value pair is inserted, hash(key) calculates the bucket index. If collisions occur, entries were traditionally chained as a linked list (O(n)). In Java 8, once bucket items exceed TREEIFY_THRESHOLD (8) and array capacity reaches 64, the chain converts to a balanced Red-Black Tree, improving lookup complexity from O(n) to O(log n).'
    },
    {
      questionText: 'What is the difference between an Abstract Class and an Interface in modern Java (Java 8/11+)?',
      difficulty: 'Beginner',
      expectedAnswerGuidelines:
        'Discuss multiple inheritance via interfaces, default/static methods in Java 8+, private methods in Java 9, state (instance variables), and constructor usage.',
      keyConcepts: ['Multiple Inheritance', 'Default Methods', 'Instance State', 'Polymorphism'],
      suggestedModelAnswer:
        'An abstract class can maintain mutable instance state, declare constructors, and define non-static fields, but Java permits single class inheritance. An interface represents a capability contract that supports multiple implementation. While modern Java interfaces support default, static, and private methods, they cannot hold instance state or define constructors.'
    },
    {
      questionText: 'How does Garbage Collection work in the Java Virtual Machine (JVM)? Explain generational garbage collection.',
      difficulty: 'Advanced',
      expectedAnswerGuidelines:
        'Explain heap division (Young Generation with Eden and Survivor spaces S0/S1, Old/Tenured Generation, Metaspace), minor GC vs major GC, and collectors like G1 or ZGC.',
      keyConcepts: ['JVM Heap', 'Eden & Survivor', 'Tenured Generation', 'Minor/Major GC', 'Stop-the-World'],
      suggestedModelAnswer:
        'JVM generational GC relies on the weak generational hypothesis: most objects die young. The heap is split into the Young Generation (Eden, S0, S1) and the Old Generation. Minor GC collects short-lived objects from Eden; survivors transition between S0 and S1 with an aging counter. Objects surviving the threshold move to the Old Generation, where full/major GC collects them using algorithms like G1 GC.'
    }
  ],

  Python: [
    {
      questionText: 'What is the Global Interpreter Lock (GIL) in CPython, and how does it impact multi-threaded CPU-bound programs?',
      difficulty: 'Intermediate',
      expectedAnswerGuidelines:
        'Explain that the GIL is a mutex preventing multiple native threads from executing Python bytecodes concurrently, making CPU-bound tasks single-threaded unless multiprocessing is used.',
      keyConcepts: ['GIL', 'CPython Mutex', 'Thread Safety', 'Multiprocessing vs Multithreading'],
      suggestedModelAnswer:
        'The GIL is a mutex mechanism used by CPython to ensure only one thread executes Python bytecode at any given moment. This simplifies CPython memory management and C extensions, but prevents multi-threaded Python programs from leveraging multiple CPU cores for CPU-bound computations. For CPU-bound workloads, developers employ the multiprocessing module or run tasks in asynchronous workers.'
    },
    {
      questionText: 'How do Python generators work, and what are the memory benefits of using "yield" instead of "return"?',
      difficulty: 'Beginner',
      expectedAnswerGuidelines:
        'Explain lazy evaluation, state retention across iterations, iterable protocol, and O(1) memory consumption compared to constructing entire lists.',
      keyConcepts: ['yield keyword', 'Generators', 'Lazy Evaluation', 'Memory Efficiency'],
      suggestedModelAnswer:
        'Generators in Python produce values on-demand using the yield keyword rather than generating and storing an entire collection in RAM upfront. When yield is executed, the function pauses execution, yields the current value, and preserves its local state. This enables streaming large datasets with constant O(1) memory overhead.'
    },
    {
      questionText: 'Explain Python decorators. How would you implement a custom execution timing decorator?',
      difficulty: 'Intermediate',
      expectedAnswerGuidelines:
        'Discuss higher-order functions, functools.wraps, closure state, and passing arbitrary arguments (*args, **kwargs).',
      keyConcepts: ['Higher-Order Functions', 'Closures', 'functools.wraps', 'Metaprogramming'],
      suggestedModelAnswer:
        'A decorator is a callable that takes a function as input and returns an augmented function without altering original source code. To measure execution duration, we define a wrapper using functools.wraps that records time.time() before and after invoking the target function with *args and **kwargs, printing the elapsed duration before returning the target result.'
    }
  ],

  JavaScript: [
    {
      questionText: 'Explain the JavaScript Event Loop, Call Stack, Microtask Queue, and Macrotask Queue execution order.',
      difficulty: 'Intermediate',
      expectedAnswerGuidelines:
        'Describe synchronous execution on Call Stack, execution of microtasks (Promises, queueMicrotask) before the next macrotask (setTimeout, setInterval, I/O).',
      keyConcepts: ['Call Stack', 'Microtasks', 'Macrotasks', 'Event Loop Cycle', 'Promises'],
      suggestedModelAnswer:
        'JavaScript executes synchronously on a single-threaded Call Stack. When asynchronous tasks finish, their callbacks queue up. The Event Loop prioritizes the Microtask Queue (Promise .then callbacks, MutationObservers) immediately after the call stack empties, draining all microtasks completely before executing the next item from the Macrotask Queue (setTimeout, setInterval, I/O).'
    },
    {
      questionText: 'What is a Closure in JavaScript, and what are common real-world use cases?',
      difficulty: 'Beginner',
      expectedAnswerGuidelines:
        'Define lexical scoping and bundled references. Mention data encapsulation/privacy, currying, and memoization.',
      keyConcepts: ['Lexical Scoping', 'Encapsulation', 'Function Factories', 'Data Privacy'],
      suggestedModelAnswer:
        'A closure is the combination of a function bundled with references to its surrounding lexical environment. It allows an inner function to access variables from an outer enclosing scope even after the outer function has finished executing. Real-world applications include creating private variables in factory functions, function currying, and event handlers maintaining contextual state.'
    },
    {
      questionText: 'Explain the difference between Prototypal Inheritance in JavaScript and Classical Inheritance in languages like Java or C++.',
      difficulty: 'Advanced',
      expectedAnswerGuidelines:
        'Discuss object-to-object delegation via [[Prototype]] / __proto__, prototype chain lookup, and syntactic sugar of ES6 class keywords.',
      keyConcepts: ['[[Prototype]]', '__proto__', 'Object.create', 'Prototype Chain', 'ES6 Classes'],
      suggestedModelAnswer:
        'In classical inheritance, classes act as blueprints that instantiate distinct object copies. In JavaScript prototypal inheritance, objects link directly to other objects via their prototype chain ([[Prototype]]). When a property or method is accessed, JavaScript searches the object instance first, delegating up the prototype chain until found or reaching null. ES6 classes provide syntactic sugar over this prototype delegation.'
    }
  ],

  React: [
    {
      questionText: 'How does React Virtual DOM and the Reconciliation (Diffing) algorithm work? Why are keys important in lists?',
      difficulty: 'Intermediate',
      expectedAnswerGuidelines:
        'Explain in-memory virtual tree representation, O(n) diffing heuristics, fiber architecture, and key attributes for tracking element identity across re-renders.',
      keyConcepts: ['Virtual DOM', 'Reconciliation', 'Fiber', 'Key Prop', 'DOM Manipulation'],
      suggestedModelAnswer:
        'React keeps an in-memory representation of UI elements called the Virtual DOM. When state changes occur, React creates a new VDOM tree and diffs it against the previous one using its reconciliation algorithm. By assuming elements of different types generate different trees and relying on stable key props to identify list items, React computes minimal DOM mutations in O(n) time, preventing expensive full DOM repaints.'
    },
    {
      questionText: 'Explain the lifecycle of the useEffect hook and how cleanup functions prevent memory leaks.',
      difficulty: 'Beginner',
      expectedAnswerGuidelines:
        'Discuss mount, dependency array changes, unmount, and returning a cleanup function to unsubscribe listeners or clear timers.',
      keyConcepts: ['Side Effects', 'Dependency Array', 'Cleanup Function', 'Memory Leaks'],
      suggestedModelAnswer:
        'useEffect executes after the browser paints the DOM. An empty dependency array runs the effect once on mount. If dependencies are specified, it re-runs when those values change. Returning a cleanup function ensures that previous timers, socket subscriptions, or abort controllers are torn down before the effect runs again or when the component unmounts, preventing memory leaks.'
    },
    {
      questionText: 'What are React Server Components (RSC) and how do they differ from traditional Client Components?',
      difficulty: 'Advanced',
      expectedAnswerGuidelines:
        'Explain zero bundle size on client, direct server-side data fetching without API waterfalls, and boundaries with "use client".',
      keyConcepts: ['RSC', 'Zero Client Bundle', 'use client', 'Streaming SSR', 'Data Fetching'],
      suggestedModelAnswer:
        'React Server Components execute exclusively on the server and render into a JSON-like stream rather than client JavaScript bundles. They allow direct access to databases and backend resources without extra API waterfalls, reducing client-side bundle size to zero for static parts of the page. Client Components ("use client") remain responsible for interactivity, state, and browser event listeners.'
    }
  ],

  'Node.js': [
    {
      questionText: 'Explain the Node.js Event Loop phases (Timers, Poll, Check) and how process.nextTick() differs from setImmediate().',
      difficulty: 'Advanced',
      expectedAnswerGuidelines:
        'Cover libuv event loop phases, microtask queue execution between phases, process.nextTick running immediately after current operation, and setImmediate executing in the check phase.',
      keyConcepts: ['libuv', 'Timers Phase', 'Poll Phase', 'Check Phase', 'process.nextTick vs setImmediate'],
      suggestedModelAnswer:
        'The Node.js event loop is powered by libuv and cycles through specific phases: Timers (setTimeout/setInterval callbacks), Pending callbacks (I/O errors), Poll (retrieves new I/O events), Check (setImmediate callbacks), and Close. process.nextTick is not technically part of the event loop—its queue drains immediately after the current operation finishes before the event loop advances, whereas setImmediate fires in the Check phase.'
    },
    {
      questionText: 'How do Streams work in Node.js, and why are they crucial for handling large files or HTTP uploads?',
      difficulty: 'Intermediate',
      expectedAnswerGuidelines:
        'Mention chunked data transfer, backpressure management, readable/writable/duplex/transform streams, and memory limits.',
      keyConcepts: ['Readable & Writable Streams', 'pipe / pipeline', 'Backpressure', 'RAM Efficiency'],
      suggestedModelAnswer:
        'Streams process data incrementally in chunks rather than buffering entire payloads into RAM all at once. For multi-gigabyte video files or network transfers, streams prevent out-of-memory crashes by piping chunks sequentially. Node.js built-in stream pipelines also manage backpressure, pausing reading when the downstream consumer is busy.'
    },
    {
      questionText: 'How should unhandled Promise rejections and uncaught exceptions be managed in an Express production backend?',
      difficulty: 'Intermediate',
      expectedAnswerGuidelines:
        'Discuss global error handling middleware, process.on("unhandledRejection"), logging with correlation IDs, and process restart with process managers (PM2/Docker).',
      keyConcepts: ['Error Middleware', 'unhandledRejection', 'Process Exit & Restart', 'Health Checks'],
      suggestedModelAnswer:
        'In an Express app, route handlers should route errors to central error handling middleware via next(err) or asyncHandler wrappers. At the process level, process.on("unhandledRejection") and "uncaughtException" must log the error telemetry. For critical exceptions where state may be corrupted, the process should exit cleanly and let process managers like PM2 or Kubernetes restart the container.'
    }
  ],

  SQL: [
    {
      questionText: 'Explain the difference between clustered and non-clustered indexes. How does an index speed up SELECT queries?',
      difficulty: 'Intermediate',
      expectedAnswerGuidelines:
        'Explain that a clustered index determines the physical storage order of table data (one per table), while a non-clustered index stores a sorted copy of key columns with pointers back to table rows.',
      keyConcepts: ['B-Tree Indexing', 'Clustered vs Non-Clustered', 'Table Scans', 'Index Seek'],
      suggestedModelAnswer:
        'A clustered index dictates the physical order in which rows are stored on disk; therefore, a table can possess only one clustered index (typically the primary key). Non-clustered indexes create separate B-tree structures containing indexed columns alongside row pointers to the physical data. Indexes replace slow O(n) table scans with fast O(log n) tree lookups for equality and range filters.'
    },
    {
      questionText: 'What are SQL Window Functions? Explain the difference between RANK(), DENSE_RANK(), and ROW_NUMBER().',
      difficulty: 'Intermediate',
      expectedAnswerGuidelines:
        'Explain OVER(PARTITION BY ... ORDER BY ...), ROW_NUMBER assigning strictly sequential integers, RANK leaving gaps on ties, and DENSE_RANK without gaps.',
      keyConcepts: ['OVER clause', 'PARTITION BY', 'ROW_NUMBER', 'RANK vs DENSE_RANK'],
      suggestedModelAnswer:
        'Window functions perform calculations across related row subsets defined by an OVER() clause without collapsing them into a single aggregate row. ROW_NUMBER assigns a unique sequential integer (1, 2, 3) regardless of duplicate values. RANK assigns equal ranks to tied values but leaves gaps (e.g. 1, 2, 2, 4), while DENSE_RANK assigns tied ranks without gaps (e.g. 1, 2, 2, 3).'
    },
    {
      questionText: 'What is SQL Injection and how do parameterized queries / prepared statements prevent it?',
      difficulty: 'Beginner',
      expectedAnswerGuidelines:
        'Explain untrusted user input being parsed as executable SQL commands, and how prepared statements separate query structure from user parameters.',
      keyConcepts: ['SQL Injection', 'Prepared Statements', 'Query Parameterization', 'Input Sanitization'],
      suggestedModelAnswer:
        'SQL Injection occurs when untrusted user input is directly concatenated into a dynamic SQL query string, enabling attackers to alter the SQL logic (e.g., OR 1=1). Parameterized queries prevent this by compiling the query syntax template first on the database server; user inputs are subsequently treated strictly as literal data values rather than executable code.'
    }
  ],

  DBMS: [
    {
      questionText: 'Explain the ACID properties of a Relational Database Management System with practical examples.',
      difficulty: 'Beginner',
      expectedAnswerGuidelines:
        'Define Atomicity (all or nothing), Consistency (schema rules & invariants), Isolation (concurrent transaction isolation), and Durability (WAL / disk persistence).',
      keyConcepts: ['Atomicity', 'Consistency', 'Isolation', 'Durability', 'Transactions'],
      suggestedModelAnswer:
        'ACID guarantees transactional reliability: Atomicity ensures all operations succeed or all rollback (e.g., deducting money from account A and crediting B). Consistency ensures the database transitions between valid states respecting constraints. Isolation prevents concurrent transactions from seeing partial uncommitted states. Durability ensures committed changes survive crashes via write-ahead logging.'
    },
    {
      questionText: 'What is Database Normalization? Walk through 1NF, 2NF, 3NF, and explain why denormalization is sometimes used in production.',
      difficulty: 'Intermediate',
      expectedAnswerGuidelines:
        '1NF (atomic values, no repeating groups), 2NF (in 1NF and no partial dependencies on composite keys), 3NF (in 2NF and no transitive dependencies). Denormalization reduces expensive multi-table joins for read-heavy OLAP systems.',
      keyConcepts: ['1NF, 2NF, 3NF', 'Transitive Dependency', 'Redundancy', 'Denormalization trade-offs'],
      suggestedModelAnswer:
        'Normalization organizes data to reduce redundancy and anomalies. 1NF requires atomic column values and unique row identification. 2NF removes partial key dependencies where non-prime attributes depend on only part of a composite key. 3NF removes transitive dependencies where non-prime attributes depend on other non-prime attributes. In read-heavy production architectures, controlled denormalization is used to pre-compute joins and optimize read throughput.'
    },
    {
      questionText: 'What is the CAP Theorem in distributed databases, and why can a distributed system only guarantee two of the three?',
      difficulty: 'Advanced',
      expectedAnswerGuidelines:
        'Define Consistency (every read gets the most recent write), Availability (every non-failing node returns a response), and Partition Tolerance (system continues functioning despite network packet loss). In network partitions, choosing Consistency requires failing writes (loss of Availability).',
      keyConcepts: ['Consistency', 'Availability', 'Partition Tolerance', 'Network Partitions', 'Eventual Consistency'],
      suggestedModelAnswer:
        'The CAP Theorem states that a distributed database can guarantee at most two out of Consistency, Availability, and Partition Tolerance simultaneously. Because network partitions (P) are an unavoidable reality of physical hardware, distributed systems must trade off between Consistency (CP—rejecting writes if nodes cannot synchronize, e.g. MongoDB/Spanner) or Availability (AP—accepting writes on both sides and reconciling later, e.g. Cassandra/DynamoDB).'
    }
  ],

  OOP: [
    {
      questionText: 'Explain the SOLID design principles in Object-Oriented Programming with brief examples.',
      difficulty: 'Intermediate',
      expectedAnswerGuidelines:
        'Single Responsibility, Open/Closed, Liskov Substitution, Interface Segregation, Dependency Inversion.',
      keyConcepts: ['SRP', 'OCP', 'LSP', 'ISP', 'DIP', 'Clean Code Architecture'],
      suggestedModelAnswer:
        'SOLID represents five clean design principles: S (Single Responsibility): A class should have only one reason to change. O (Open/Closed): Classes should be open for extension but closed for modification. L (Liskov Substitution): Subtypes must be substitutable for their base types without altering correctness. I (Interface Segregation): Clients should not be forced to depend on interface methods they do not use. D (Dependency Inversion): High-level modules should depend on abstractions rather than concrete implementations.'
    },
    {
      questionText: 'What is the difference between Method Overloading (Compile-Time Polymorphism) and Method Overriding (Runtime Polymorphism)?',
      difficulty: 'Beginner',
      expectedAnswerGuidelines:
        'Overloading: same method name, different parameter signature in the same class. Overriding: child class redefines a superclass method with identical signature.',
      keyConcepts: ['Static vs Dynamic Binding', 'Signature Matching', 'Inheritance', 'Polymorphism'],
      suggestedModelAnswer:
        'Method overloading occurs within the same class when multiple methods share the same name but differ in parameter count, types, or order; this is resolved at compile time (static binding). Method overriding occurs when a subclass provides a specific implementation of a method already defined in its parent class with identical signature and return type; this is resolved at runtime (dynamic binding).'
    },
    {
      questionText: 'Why is Composition often favored over Inheritance in modern software engineering ("Composition over Inheritance")?',
      difficulty: 'Intermediate',
      expectedAnswerGuidelines:
        'Tight coupling in deep inheritance hierarchies, fragile base class problem, inflexibility at runtime, and modular reusability via composition.',
      keyConcepts: ['Has-A vs Is-A', 'Fragile Base Class', 'Loose Coupling', 'Runtime Flexibility'],
      suggestedModelAnswer:
        'Inheritance creates tight compile-time coupling ("is-a" relationship), where modifications to a superclass can unintentionally break subclasses (fragile base class problem). Composition ("has-a" relationship) promotes loose coupling by assembling smaller, focused components into larger systems. This allows behaviors to be swapped dynamically at runtime without rigid class hierarchies.'
    }
  ],

  DSA: [
    {
      questionText: 'Explain the Two-Pointer and Sliding Window techniques. When would you use Sliding Window instead of brute force?',
      difficulty: 'Intermediate',
      expectedAnswerGuidelines:
        'Explain expanding and contracting window boundaries to track subarray/substring properties, reducing nested O(n^2) brute force to linear O(n) single pass.',
      keyConcepts: ['Sliding Window', 'Two Pointers', 'Subarrays / Substrings', 'O(n) Optimization'],
      suggestedModelAnswer:
        'The sliding window technique maintains contiguous subarray or substring bounds using start and end pointers. Instead of recalculating overlapping subproblems from scratch in nested O(n^2) loops, the window expands the right pointer to add new elements and contracts the left pointer when constraints are violated. This achieves linear O(n) time complexity for problems like finding the longest substring with K distinct characters.'
    },
    {
      questionText: 'What is the difference between Breadth-First Search (BFS) and Depth-First Search (DFS) on Graphs and Trees?',
      difficulty: 'Beginner',
      expectedAnswerGuidelines:
        'BFS uses a Queue and traverses level by level, finding the shortest path on unweighted graphs. DFS uses a Stack/Recursion and traverses paths deeply first.',
      keyConcepts: ['Queue vs Stack', 'Shortest Path', 'Level-order', 'Backtracking'],
      suggestedModelAnswer:
        'BFS explores nodes level by level using a FIFO Queue, making it optimal for finding the shortest path in unweighted graphs and minimum tree depth. DFS explores as deeply as possible along each branch before backtracking using a LIFO Stack or recursion, making it well-suited for topological sorting, cycle detection, and maze/puzzle exploration.'
    },
    {
      questionText: 'Explain the principles of Dynamic Programming. What are Memoization (Top-Down) and Tabulation (Bottom-Up)?',
      difficulty: 'Intermediate',
      expectedAnswerGuidelines:
        'Define Optimal Substructure and Overlapping Subproblems. Top-down uses recursion + cache; bottom-up solves smallest subproblems iteratively.',
      keyConcepts: ['Optimal Substructure', 'Overlapping Subproblems', 'Top-Down Memoization', 'Bottom-Up Tabulation'],
      suggestedModelAnswer:
        'Dynamic Programming solves complex problems by breaking them down into simpler overlapping subproblems that exhibit optimal substructure. Top-Down Memoization retains natural recursive logic while caching computed subproblem outputs in an array or map to prevent duplicate work. Bottom-Up Tabulation builds solutions iteratively starting from base cases, often enabling space optimizations by keeping only recent states.'
    }
  ],

  HR: [
    {
      questionText: 'Tell me about a challenging technical project or bug you encountered. How did you diagnose and resolve it?',
      difficulty: 'Beginner',
      expectedAnswerGuidelines:
        'Use the STAR method (Situation, Task, Action, Result). Focus on systematic debugging, telemetry/logging, problem solving, and what was learned.',
      keyConcepts: ['STAR Method', 'Root Cause Analysis', 'Resilience', 'Learning Mindset'],
      suggestedModelAnswer:
        'Using the STAR framework: During my recent full-stack project, our API encountered intermittent 504 timeouts under test concurrency (Situation). My task was to identify the root cause and restore sub-200ms latency (Task). I analyzed server logs, identified unindexed compound database queries causing sequential collection scans, and added compound indexes while implementing connection pooling (Action). Query latency dropped by 85%, eliminating the timeouts (Result).'
    },
    {
      questionText: 'Describe a situation where you had a disagreement with a team member on a technical approach. How did you handle it?',
      difficulty: 'Beginner',
      expectedAnswerGuidelines:
        'Emphasize active listening, objective evaluation with data/proof-of-concepts, focusing on project goals over ego, and professional alignment.',
      keyConcepts: ['Empathy', 'Data-Driven Decision', 'Team Alignment', 'Collaboration'],
      suggestedModelAnswer:
        'In a university capstone project, a teammate wanted to use a NoSQL database while I advocated for PostgreSQL due to strict relational constraints between students, courses, and grades. Rather than arguing in the abstract, I set up a quick whiteboard session mapping out our entity relationships, demonstrating the foreign key integrity risks. We agreed to build a 1-day spike test that validated PostgreSQL, keeping our project on schedule and maintaining a collaborative relationship.'
    },
    {
      questionText: 'Why are you interested in joining our engineering team as an Associate Software Engineer?',
      difficulty: 'Beginner',
      expectedAnswerGuidelines:
        'Demonstrate company research, alignment with product mission, passion for learning modern scalable architectures, and commitment to contributing quality code.',
      keyConcepts: ['Company Mission', 'Continuous Learning', 'Engineering Rigor', 'Culture Fit'],
      suggestedModelAnswer:
        'I am excited about this role because your engineering team balances rapid product delivery with high technical rigor. In my degree and personal full-stack projects, I focused heavily on building production-ready architectures with test suites and clean layering. Your platform solves real-world scale challenges where I can contribute solid full-stack fundamentals while learning under experienced staff engineers.'
    }
  ]
};
