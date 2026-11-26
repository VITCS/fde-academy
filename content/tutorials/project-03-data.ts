import type { ConceptDef, FileEntry } from "@/components/Teach";

export const projectDir = "03-legacy-ingestor";

export const concepts: ConceptDef[] = [
  {
    term: "Unstructured vs structured data",
    eli5: "A **toy box** (everything thrown in: letters, drawings, receipts) versus a **sticker album** (every sticker has a numbered spot). Companies have both, and AI needs both turned into tidy sentences.",
    grown: "Unstructured: PDFs, scans, emails, free-text notes. Structured: fixed-layout records and database tables. Both have to become clean text plus metadata before they can be embedded.",
    why: "Most enterprise knowledge lives in the messy toy box. Whoever can empty it cleanly unlocks the AI project.",
  },
  {
    term: "Text layer vs scanned image",
    eli5: "Some PDFs are like a **typed letter**: the computer can read the words. Others are a **photo of a letter**: just dots, so the computer has to look at the shapes to guess the words.",
    grown: "Born-digital PDFs carry a text layer you can extract in milliseconds. Scanned PDFs are images and need OCR. Many archives mix both inside the same file.",
    why: "Deciding **per page** whether OCR is needed is the biggest speed-up in the whole project. We measured about 2 ms vs 700 ms per page.",
  },
  {
    term: "OCR (Optical Character Recognition)",
    eli5: "Teaching the computer to **read pictures of letters**, like learning to read handwriting.",
    grown: "Tesseract's LSTM engine segments the page into blocks, lines and words, recognises characters, and reports a **confidence** (0-100) per word.",
    why: "Confidence is what lets you flag bad pages for a human instead of silently feeding garbage to the AI.",
  },
  {
    term: "Image preprocessing (clean before you read)",
    eli5: "Before reading a crumpled, tilted, coffee-stained note, you **flatten it, turn it straight and wipe it**. Then it's easy to read.",
    grown: "Background normalisation (removes shadows and yellow paper), median blur (speckles), deskew (tilt), Otsu binarisation (pure black on white), and orientation detection (sideways pages).",
    why: "On our scans this raised OCR confidence from about 66 to about 94, and the key facts went from 0/5 read correctly to 5/5.",
  },
  {
    term: "DPI (dots per inch)",
    eli5: "How **sharp** the photo is. Too blurry and letters smudge together; too sharp and it just takes forever.",
    grown: "We render scanned pages at 300 DPI, Tesseract's sweet spot. 150 loses small fonts, and 600 is about 4x slower for little gain.",
    why: "One number that trades accuracy against cost for millions of pages.",
  },
  {
    term: "EBCDIC",
    eli5: "Mainframes speak a **different alphabet code**. The letter A is number 193 instead of 65. Read it with the wrong code book and you get gibberish.",
    grown: "IBM's character encodings (code pages cp037, cp500, cp1140…). Python decodes them with the built-in codecs, as long as you know which one.",
    why: "Always ask the mainframe team for the CCSID (code page). Guessing wrong corrupts names and addresses in subtle ways.",
  },
  {
    term: "COBOL copybook",
    eli5: "The **map** for a treasure chest of bytes: \"bytes 1-8 are the customer number, bytes 9-38 are the name…\". Without the map, the chest is just noise.",
    grown: "A COBOL source fragment with level numbers, PIC clauses, USAGE, OCCURS and REDEFINES that defines the exact byte layout of each record.",
    why: "The copybook is the schema. We parse it instead of hard-coding offsets, so a new file type means a new copybook, not new code.",
  },
  {
    term: "Packed decimal (COMP-3), zoned decimal and binary",
    eli5: "Three ways to **squeeze numbers into bytes**. Packed puts **two digits in each byte**. Zoned uses one byte per digit and hides the minus sign in the last one. Binary is how computers count natively.",
    grown: "COMP-3: two BCD digits per byte with the sign in the last nibble (C/F positive, D negative). Zoned: F-zone digits with an \"overpunched\" sign. COMP: big-endian two's complement. Implied decimals (V99) are applied with `Decimal`, never floats.",
    why: "Money in banks is stored this way. One wrong decoder and every balance is off. Using floats instead of Decimal is a classic audit finding.",
  },
  {
    term: "Record formats: FB, VB and the RDW",
    eli5: "**FB**: every box in the train is exactly the same size. **VB**: boxes are different sizes, so each one has a **label in front** saying how big it is.",
    grown: "RECFM=FB: fixed LRECL with no separators or newlines. RECFM=VB: each record is prefixed by a 4-byte Record Descriptor Word (2-byte length + 2 zero bytes).",
    why: "If someone transfers the file in TEXT mode or strips the RDW, it's ruined. We detect that and explain it instead of decoding garbage.",
  },
  {
    term: "REDEFINES and OCCURS DEPENDING ON",
    eli5: "**REDEFINES**: the same box can hold a *domestic* address or a *foreign* one, and a **sticker** says which. **OCCURS DEPENDING ON**: a box holding \"how many\", followed by that many items.",
    grown: "REDEFINES overlays two layouts on the same bytes. A business rule (a discriminator field) picks one. ODO makes a field repeat a variable number of times, so later offsets shift.",
    why: "No byte-level logic can choose a REDEFINES branch. You must **ask the mainframe team** for the rule. Asking that question is a real FDE skill.",
  },
  {
    term: "Keyset pagination and watermarks (DB2)",
    eli5: "Reading a huge book by remembering **the last page number you read**, instead of counting from page 1 every time. And next week, only reading the **new pages**.",
    grown: "`WHERE key > last_key ORDER BY key FETCH FIRST n ROWS ONLY WITH UR` keeps every page equally fast. A watermark (the highest UPDATED_TS seen) makes runs incremental.",
    why: "OFFSET pagination gets slower and slower and can lock tables. Mainframe DBAs will shut you down for that. Read-only, uncommitted read and keyset pagination keep you welcome.",
  },
  {
    term: "Near-duplicate detection (MinHash + LSH)",
    eli5: "Finding photocopies of the same drawing, even if one copy is a bit smudged. Instead of comparing every drawing with every other drawing, you **sort them into buckets** of look-alikes first.",
    grown: "MinHash compresses each document's word-shingle set into 128 numbers whose agreement estimates Jaccard similarity. LSH bands make candidate pairs in roughly O(n) instead of O(n²).",
    why: "Archives are full of copies and re-scans. Duplicates waste storage, skew search results and confuse the LLM. We keep the **best** copy (digital over scan).",
  },
  {
    term: "PII pseudonymisation",
    eli5: "Replacing everyone's real name with a **secret nickname**. The same person always gets the same nickname, so you can still tell two notes are about the same person, but you can't find out who they are.",
    grown: "Detect SSNs, Luhn-valid card numbers, emails and account numbers, then replace each with `[SSN#<HMAC prefix>]` using a secret key, **before** embedding.",
    why: "Vectors can leak their source text, and vector stores get copied. Sensitive data must never reach the embedder.",
  },
  {
    term: "Chunking",
    eli5: "Cutting a long book into **index cards**. Each card is small enough to read quickly, has a title on top saying which book and chapter it's from, and repeats the last line of the previous card.",
    grown: "Split by section, then paragraph, then sentence under a token budget, with overlap between neighbours, tables kept whole (header repeated if split), and a contextual header (title | date | section).",
    why: "Too big and embeddings get vague (and get silently truncated). Too small and chunks lose meaning. Headers help retrieval a lot for chunks like \"the fee is $35\".",
  },
  {
    term: "Dense vs sparse embeddings, and hybrid search",
    eli5: "**Dense** finds things that *mean* the same (\"cash machine\" ≈ \"ATM\"). **Sparse** finds the *exact words* (\"00010017\"). **Hybrid** asks both friends and combines their answers.",
    grown: "Dense: a 384-dimensional bge-small vector. Sparse: BM25 term weights with IDF. Reciprocal Rank Fusion: score = Σ 1/(60 + rank).",
    why: "We **measured** it. Sparse missed a paraphrase, dense missed exact codes, and hybrid found 25/25 within the top 5.",
  },
  {
    term: "Idempotent and incremental pipelines",
    eli5: "Pressing the button twice gives the **same result**, not double. And next time it only does the **new homework**.",
    grown: "Deterministic point IDs (UUIDv5), replace-by-source, content fingerprints, a manifest, a dead-letter queue, an extraction cache and transform versioning.",
    why: "Real archives take hours or days to process. Crashes, re-runs and code changes must be cheap and safe.",
  },
  {
    term: "Retrieval evaluation (hit@1, recall@5, MRR)",
    eli5: "A **quiz** for the search engine. We ask questions whose answers we already know and count how often the right page comes first, or at least in the top 5.",
    grown: "A golden set of question → expected source. hit@1 = right source ranked first. recall@5 = right source in the top 5. MRR = mean of 1/rank.",
    why: "Without a quiz, \"hybrid is better\" is just an opinion. With one, it's a number you can defend to the customer.",
  },
];

export interface FilePhase {
  id: string;
  title: string;
  intro: string;
  files: FileEntry[];
}

export const phases: FilePhase[] = [
  {
    id: "p3-setup",
    title: "Phase A — Project setup: dependencies, commands, settings",
    intro: "A Python 3.12 project managed by **uv**, with one Makefile command per step, a Dockerfile for any machine, and every setting overridable from the environment.",
    files: [
      {
        path: "pyproject.toml",
        role: "Project metadata, dependencies and the `legacy-ingestor` command.",
        eli5: "The shopping list. `uv sync` buys exactly these items, at exactly the versions recorded in `uv.lock`.",
        why: [
          "**pymupdf**: fast PDF text, tables and rendering. **pytesseract**: calls the Tesseract binary. **opencv-python-headless**: image clean-up.",
          "**fastembed**: dense and sparse embeddings on CPU with ONNX, no PyTorch (hundreds of MB lighter). **qdrant-client**: the vector store, including an embedded local mode.",
          "reportlab (the sample generator) and pytest are **dev** dependencies, so production installs stay lean.",
          "`[project.scripts]` creates the `legacy-ingestor` command.",
        ],
      },
      {
        path: "Makefile",
        role: "`make setup / samples / ingest / search / eval / test / bench / docker-run`.",
        eli5: "A row of labelled buttons, so you never have to remember long commands.",
        why: ["Every command in this tutorial is a make target, so the docs and the code can't drift apart."],
      },
      {
        path: "Dockerfile",
        role: "Python 3.12 + Tesseract + dependencies, running as a non-root user.",
        eli5: "A lunchbox with everything packed, so the project runs the same on any computer.",
        why: [
          "Dependencies are installed **before** copying the code, so code edits don't redo the slow install (layer caching).",
          "`uv sync --frozen` installs exactly the lockfile.",
          "Every cache (`FASTEMBED_CACHE_PATH`, `HF_HOME`, `HOME`) points at the mounted data folder. A non-root container has no writable home, and our first run crashed on exactly this.",
        ],
      },
      {
        path: ".gitignore",
        role: "Keeps generated data, the vector store and the virtualenv out of git.",
        eli5: "The \"don't pack\" list.",
        why: ["Everything under `data/` is regenerated by `make samples` and `make ingest`. Only code and copybooks are committed."],
      },
      {
        path: "src/legacy_ingestor/config.py",
        role: "Every setting with a default, overridable by environment variable.",
        eli5: "The control panel: DPI, chunk size, number of workers, models, all as knobs.",
        why: [
          "`QDRANT_URL` unset means an embedded local store in a folder. Set it to use a Qdrant server, with no code change.",
          "`WORKERS` defaults to CPU count − 1, leaving one core for the OS and the main process.",
          "`EMBEDDER=hash` swaps in a tiny offline embedder **for tests only**.",
          "`PII_HMAC_KEY` should come from a secrets manager in production. The default is deliberately named `dev-only-change-me`.",
        ],
      },
      {
        path: "src/legacy_ingestor/models.py",
        role: "The two shapes data takes: `Unit` (before chunking) and `Chunk` (what gets embedded).",
        eli5: "A whole letter (Unit) and the index cards cut from it (Chunks).",
        why: ["Every source (PDF, mainframe record, DB2 row) becomes the same `Unit` shape, so everything downstream is shared code."],
      },
    ],
  },
  {
    id: "p3-mainframe",
    title: "Phase B — The mainframe connector: copybooks, EBCDIC, COMP-3, DB2",
    intro: "Decoding bank-style mainframe exports byte by byte, then turning rows into text an embedding model understands. Start with the copybooks: they are what the customer hands you.",
    files: [
      {
        path: "samples/copybooks/CUSTMAST.cpy",
        role: "The customer master layout: PIC X/9, COMP-3, COMP, a signed zoned field, REDEFINES, OCCURS, 88-levels and FILLER.",
        eli5: "The treasure map for the customer file.",
        why: [
          "Columns 1-6 are sequence numbers, column 7 `*` is a comment, and code lives in columns 8-72. Real copybooks look exactly like this.",
          "`CUST-ADDRESS-FOREIGN REDEFINES CUST-ADDRESS`: two layouts on the same 57 bytes, chosen by `CUST-ADDR-TYPE`.",
          "88-levels (`STATUS-DELINQUENT VALUE 'D'`) are the code tables we use to turn 'D' into \"delinquent\".",
        ],
      },
      {
        path: "samples/copybooks/TXNHIST.cpy",
        role: "Transaction history: variable-length records with `OCCURS 0 TO 200 TIMES DEPENDING ON`.",
        eli5: "A map where the last part says \"the memo is as long as this number says\".",
        why: [
          "CYYMMDD dates (a Y2K-era trick): C=0 means 19YY and C=1 means 20YY.",
          "Max record = 225 data bytes + 4 RDW = 229. The original comment said 240. Never trust a comment over the layout you compute.",
        ],
      },
      {
        path: "src/legacy_ingestor/sources/ebcdic.py",
        role: "Decoders (and encoders, for tests) for EBCDIC text, zoned, packed and binary numbers, plus FB/VB record framing.",
        eli5: "The code books that turn mainframe bytes back into letters and numbers.",
        why: [
          "Money comes back as `Decimal` with the implied decimal applied (`scaleb(-scale)`). Floats would turn $0.10 + $0.20 into $0.30000000000000004.",
          "LOW-VALUES (0x00) and HIGH-VALUES (0xFF) mean \"empty\" in COBOL. We treat them as empty strings, not garbage characters.",
          "Bad bytes raise `BadData` instead of producing a guess. Silent wrong numbers are worse than a loud error.",
          "Records are **streamed** with a 1 MB buffer: constant memory, whether the file is 1 MB or 50 GB.",
          "A bad RDW produces a helpful message: \"was the file transferred in TEXT mode?\", the most common real cause.",
        ],
      },
      {
        path: "src/legacy_ingestor/sources/copybook.py",
        role: "Parses copybooks into a field tree, computes offsets, and decodes records, quarantining bad fields.",
        eli5: "Reading the treasure map, measuring where each treasure is buried, and digging them all up.",
        why: [
          "Fixed-format handling: sequence numbers, the comment indicator and columns 73-80 are ignored. Free-format copybooks work too.",
          "PIC analysis: `S9(9)V99 COMP-3` = 11 digits, scale 2, signed, 6 bytes. `S9(4) COMP` = 2-byte binary.",
          "Layout: REDEFINES reuse the redefined offset, OCCURS multiply, and ODO reserves its maximum size.",
          "Decoding is **sequential**, so OCCURS DEPENDING ON shifts every later field correctly.",
          "REDEFINES alternatives are chosen by **business rules** you pass in. The bytes alone can't tell you.",
          "A field that fails becomes `None` plus a problem message. The record is kept, never silently dropped.",
          "`PIC X OCCURS n` is decoded as **one** string. Decoding it per character trimmed every space, a bug we caught on real data (`NSFCHGRETURNEDCHK1043`).",
        ],
      },
      {
        path: "src/legacy_ingestor/records.py",
        role: "Turns decoded rows into entity cards: codes decoded, dates normalised, related rows grouped, abbreviations expanded.",
        eli5: "Turning a row of numbers into a short story: \"Customer 42 is a bakery in Riverside, delinquent, last charged an NSF fee…\".",
        why: [
          "**Grouping:** a customer and their recent transactions become **one** card. Questions are about entities, not single rows.",
          "Dates: `00000000` and `99999999` mean \"unknown\", never 0000-00-00.",
          "`both_forms` keeps the expanded text (for meaning) **and** the raw mainframe text (for exact keyword search). Expanding only broke exact-code queries in our evaluation.",
          "Raw values stay in metadata (`customer_id`, `status`, `year`) for exact filtering.",
        ],
      },
      {
        path: "src/legacy_ingestor/sources/db2.py",
        role: "Reads DB2 tables safely through DB-API: read-only, keyset pagination, watermark for incremental loads.",
        eli5: "Reading the big database book page by page, remembering where you stopped, and never scribbling in it.",
        why: [
          "The same code works with `ibm_db_dbi` (real DB2) and `sqlite3` (our tests). The only difference is `dialect`.",
          "`WITH UR` (uncommitted read) takes no locks, so the bank's nightly batch is never slowed down by your AI project.",
          "Table and column names can't be bound as SQL parameters, so they're validated against a strict pattern (SQL-injection safe).",
          "Keyset pagination: page 10,000 costs the same as page 1. OFFSET would scan every skipped row.",
        ],
      },
    ],
  },
  {
    id: "p3-docs",
    title: "Phase C — Documents: text layer, OCR, cleaning, dates",
    intro: "Get the best possible text out of every page, as cheaply as possible, and measure how much to trust it.",
    files: [
      {
        path: "src/legacy_ingestor/sources/pdf.py",
        role: "Per-page decision between text layer and OCR, Markdown table extraction, and one Tesseract thread per worker.",
        eli5: "If the page is typed, just read it. If it's a photo, send it to the OCR reader. Tables get copied as tables, not jumbled words.",
        why: [
          "`text_layer_is_usable` also rejects **junk** text layers (`(cid:12)`, mostly symbols) that broken PDF producers leave behind.",
          "Tables: `find_tables()` → Markdown rows. Text blocks inside table areas are skipped, so nothing is duplicated.",
          "Reading order = sort blocks top to bottom, so tables land where they were on the page.",
          "`worker_init` sets `OMP_THREAD_LIMIT=1`. N processes × N Tesseract threads would fight over cores and make parallel OCR slower.",
        ],
      },
      {
        path: "src/legacy_ingestor/sources/ocr.py",
        role: "Image clean-up, deskew, orientation detection, and Tesseract with per-word confidence.",
        eli5: "Flatten the paper, wipe off the dots, turn it straight, then read it, and say how sure you are.",
        why: [
          "Background normalisation (divide by a heavily blurred copy) removes shadows and yellowed paper better than any global threshold.",
          "Deskew uses a **projection profile**: straight text gives sharp row peaks. The coarse-to-fine search tries ~35 angles instead of 120.",
          "Otsu binarisation picks the best black/white threshold per page automatically.",
          "Orientation detection (OSD) is slow, so it **only** runs when confidence is low. That's how the sideways page got fixed (rotated 90°, confidence 29 → 94).",
          "`--oem 1` = LSTM engine and `--psm 3` = automatic layout. The text is rebuilt from word boxes, so we get confidence too.",
        ],
      },
      {
        path: "src/legacy_ingestor/clean.py",
        role: "Unicode normalisation, de-hyphenation, OCR digit fixes, header/footer removal and paragraph reflow.",
        eli5: "Tidying the text: gluing broken words back together, fixing letters that look like numbers, and throwing away the page numbers.",
        why: [
          "NFKC turns ligatures (ﬁ → fi), full-width digits and odd spaces into plain text.",
          "De-hyphenation only joins `pro-\\ncessing` when the next line starts lowercase, so `Jean-\\nPaul` survives.",
          "OCR digit fixes (`2O17` → `2017`) apply **only** to OCR pages and **only** to tokens that are mostly digits. Never \"correct\" a born-digital page.",
          "Header/footer removal counts lines repeated at the top or bottom of most pages, with digits masked. The zone shrinks on short pages, after a test caught it deleting real content.",
          "Reflow joins lines broken only for page width, and keeps headings, list items and table rows on their own lines.",
        ],
      },
      {
        path: "src/legacy_ingestor/metadata.py",
        role: "Finds a document date in the text (or filename) for filtering.",
        eli5: "Finding the date written at the top of the letter, so you can later ask for \"only letters from 2018\".",
        why: [
          "Three date formats. The earliest match in the first 3,000 characters wins (letterheads come first).",
          "Falls back to a year in the filename. Archives are often organised that way.",
        ],
      },
    ],
  },
  {
    id: "p3-quality",
    title: "Phase D — Data quality: duplicates and personal data",
    intro: "Before anything is embedded: keep one best copy of each document, and make sure no personal data reaches the vectors.",
    files: [
      {
        path: "src/legacy_ingestor/dedup.py",
        role: "Exact (SHA-256 of normalised text) and near-duplicate (MinHash + LSH) detection.",
        eli5: "Spotting photocopies, even smudgy ones, without comparing every page to every other page.",
        why: [
          "Normalising before hashing (lowercase, no punctuation, single spaces) catches copies that differ only in formatting.",
          "The MinHash signature is computed with **numpy** in one vectorised step: no Python loop over 128 permutations.",
          "LSH with 32 bands × 4 rows is tuned to catch pairs above ~0.8 similarity.",
          "On our archive it matched a re-scan to the digital original at **0.95** similarity despite OCR noise.",
        ],
      },
      {
        path: "src/legacy_ingestor/pii.py",
        role: "Pseudonymises SSNs, Luhn-valid card numbers, emails and account numbers with a keyed hash.",
        eli5: "Swapping secret numbers for secret nicknames before anyone else sees the page.",
        why: [
          "HMAC with a secret key: the same SSN always becomes the same token, but the token can't be reversed or brute-forced without the key.",
          "The Luhn check stops us redacting every 16-digit reference number, keeping false positives low.",
          "It runs **before** chunking and embedding, so sensitive values never exist in the vector store.",
        ],
        watch: "Regex PII detection is a baseline, not a guarantee. Production adds names and addresses (NER models such as Presidio), review of samples, and customer sign-off.",
      },
    ],
  },
  {
    id: "p3-retrieval",
    title: "Phase E — Retrieval: chunking, embeddings, the vector store",
    intro: "Turn clean text into well-shaped chunks, embed each chunk two ways, and store them so that re-runs never duplicate anything.",
    files: [
      {
        path: "src/legacy_ingestor/chunking.py",
        role: "Structure-aware chunking with token budget, overlap, atomic tables and contextual headers.",
        eli5: "Cutting the book into index cards at chapter breaks, each with a title on top and the last line of the previous card repeated.",
        why: [
          "`approx_tokens` (words × 1.3) is close enough for budgeting and far faster than running the tokenizer on every split.",
          "Order of preference: section → paragraph → sentence → words. Cut at the biggest natural boundary that fits.",
          "Tables split by rows, with the **header repeated** in every piece, so each piece is still a readable table.",
          "Overlap carries the boundary sentence forward. Tables are never overlapped.",
          "The contextual header `Title | date | Section` goes into the embedded text, while the stored `body` stays clean for display.",
          "The sentence splitter re-joins abbreviations (\"No. 5\"). Our first version used a variable-width lookbehind, which Python's `re` rejects.",
        ],
      },
      {
        path: "src/legacy_ingestor/embed.py",
        role: "Dense (bge-small) and sparse (BM25) embeddings with fastembed, plus a hash embedder for tests.",
        eli5: "Two fingerprints per card: one for **meaning**, one for **exact words**.",
        why: [
          "Batching: one model call per 64 texts instead of 64 calls.",
          "`query_embed` adds the retrieval instruction the bge model was trained with. Skipping it quietly lowers quality.",
          "Everything runs locally with ONNX, so once the model files are cached it works air-gapped (Project 2!).",
        ],
      },
      {
        path: "src/legacy_ingestor/store.py",
        role: "Qdrant collection with named dense and sparse vectors, deterministic IDs, replace-by-source and hybrid RRF search.",
        eli5: "The card catalogue. Each card has a fixed slot, so filing it twice just replaces it. Searching asks both fingerprints and merges the answers.",
        why: [
          "`point_id = uuid5(source_id#index)`: re-runs overwrite, never duplicate. We verified 170 points before and after a full reprocess.",
          "`delete_source` before upsert: a shorter new version can't leave stale chunks behind.",
          "The sparse vectors use the `IDF` modifier, so Qdrant computes how rare each word is across the whole collection (that's BM25).",
          "Hybrid = prefetch dense top-N and sparse top-N, then Reciprocal Rank Fusion. No score normalisation is needed.",
          "Filters (`kind`, `year`, `customer_id`) are applied inside both prefetches, before fusion.",
        ],
      },
    ],
  },
  {
    id: "p3-engineering",
    title: "Phase F — Pipeline engineering: state, orchestration, CLI",
    intro: "What makes this a production pipeline rather than a notebook: incremental runs, crash safety, caching, versioning, reports.",
    files: [
      {
        path: "src/legacy_ingestor/state.py",
        role: "SQLite manifest: per-source fingerprint and status, MinHash signatures and watermarks.",
        eli5: "The pipeline's diary: what it already did, what failed, and where it stopped reading.",
        why: [
          "`is_current` makes runs incremental. Unchanged sources are skipped entirely (a re-run took 0.9 s).",
          "Status `failed` is a dead-letter queue. Those sources are retried next run, and the batch never stops for one bad file.",
          "Stored MinHash signatures let a document arriving **next month** be matched against everything indexed before.",
        ],
      },
      {
        path: "src/legacy_ingestor/pipeline.py",
        role: "Orchestration: parallel extraction with a cache, cross-run dedup, mainframe and DB2 loads, redact → chunk → embed → store, and reports.",
        eli5: "The conductor: tells every section of the orchestra when to play, and writes down how it went.",
        why: [
          "`ProcessPoolExecutor` for OCR (CPU-bound): 15 scans took 14.8 s with 1 worker and 3.6 s with 14.",
          "The **extraction cache** (by file hash + `EXTRACT_VERSION`) means changing chunking or cleaning never re-runs OCR.",
          "`TRANSFORM_VERSION` is part of every fingerprint and watermark. Without it, a code change silently never reached DB2 rows that had already been loaded, which happened to us.",
          "Duplicate groups use union-find over exact and near matches. The highest-quality copy wins, and a worse copy indexed in an earlier run is deleted.",
          "The DB2 watermark advances only **after** its rows are stored (at-least-once delivery).",
          "Blank pages are recorded as `empty`, low-confidence pages go to `review_queue.csv`, bad mainframe fields go to `report.json`.",
        ],
      },
      {
        path: "src/legacy_ingestor/cli.py",
        role: "The `legacy-ingestor` command: samples, ingest, search, eval, layout, decode.",
        eli5: "The buttons on the front of the machine.",
        why: [
          "`layout` and `decode` are debugging tools for mainframe files. Use them in your first meeting with the mainframe team.",
          "Heavy imports happen inside each command, so `--help` stays instant.",
        ],
      },
    ],
  },
  {
    id: "p3-proof",
    title: "Phase G — Proof: evaluation, benchmarks, tests, sample data",
    intro: "Every claim on this page is backed by a number from one of these files.",
    files: [
      {
        path: "src/legacy_ingestor/evaluate.py",
        role: "hit@1, recall@5 and MRR for sparse, dense and hybrid search, plus the rank for every question.",
        eli5: "The quiz that grades the search engine.",
        why: [
          "Chunks are de-duplicated to sources before ranking: two chunks from the same document count once.",
          "Per-question ranks show **why** a mode wins, not just that it does.",
        ],
      },
      {
        path: "scripts/benchmark.py",
        role: "Measures preprocessing gain, text layer vs OCR cost, and parallel speed-up.",
        eli5: "The stopwatch and the ruler.",
        why: [
          "Warm timings (ignoring the first call) and whitespace-insensitive fact checks. Our first version was unfair on both counts.",
        ],
      },
      {
        path: "tests/test_mainframe.py",
        role: "Byte-level tests for every number format, record framing and copybook feature.",
        eli5: "Checking every code book against examples we already know the answer to.",
        why: ["Round-trip tests (encode → decode) for packed, zoned and binary catch off-by-one-nibble bugs instantly."],
      },
      {
        path: "tests/test_text.py",
        role: "Cleaning, PII, dedup, chunking, dates, both-forms and DB2 pagination.",
        eli5: "A small check for every tidy-up trick.",
        why: ["Each test encodes one rule from this page, so if someone \"improves\" a regex later, the test explains what it was protecting."],
      },
      {
        path: "tests/test_pipeline.py",
        role: "End to end: generate the archive, ingest, assert every promise, re-run and assert nothing was duplicated.",
        eli5: "The full fire drill, start to finish, twice.",
        why: ["Real OCR, offline embeddings: about 8 seconds for the whole thing."],
      },
      {
        path: "src/legacy_ingestor/samples.py",
        role: "Builds the messy archive: digital, scanned, faxed, sideways, mixed, duplicated, blank and corrupted PDFs, EBCDIC files, DB2 notes and the golden set.",
        eli5: "The practice toy box, made extra messy on purpose.",
        why: [
          "Scans are made by rendering the digital version and then **degrading** it (tilt, uneven light, blur, speckles, JPEG), so every OCR technique has something to fix.",
          "The golden set mixes easy questions, paraphrases and exact codes. Our first golden set was too easy and made every mode look identical.",
          "Our first \"mixed\" test document was secretly all digital. Test data must actually exercise what you claim to support.",
          "Output is **byte-reproducible** (`invariant=1`, `no_new_id=True`), so two generations hash identically and incremental runs can be demonstrated honestly.",
        ],
      },
    ],
  },
];

export const techniques: [string, string, string, string, string][] = [
  // [area, problem, naive approach, optimized solution, where]
  ["Extraction", "OCR is slow", "OCR every page", "Use the text layer when usable; OCR only the pages that need it (~2 ms vs ~700 ms)", "sources/pdf.py"],
  ["Extraction", "Junk text layers", "Trust any text layer", "Reject `(cid:` and low printable-ratio layers, then OCR", "sources/pdf.py"],
  ["Extraction", "Tables become word soup", "Plain text extraction", "`find_tables()` → Markdown rows; skip text inside table areas", "sources/pdf.py"],
  ["OCR", "Grey, shadowed scans", "Global threshold", "Background normalisation (divide by blurred copy) + Otsu", "sources/ocr.py"],
  ["OCR", "Tilted pages", "Hough lines on full image", "Projection-profile deskew, coarse-to-fine, on a downscaled copy", "sources/ocr.py"],
  ["OCR", "Sideways pages", "Always run OSD (slow)", "OSD only when confidence is low", "sources/ocr.py"],
  ["OCR", "Silent bad OCR", "Accept all output", "Per-word confidence → page score → human review queue", "sources/ocr.py, pipeline.py"],
  ["OCR", "Parallel OCR gets slower", "N processes × default threads", "ProcessPool + OMP_THREAD_LIMIT=1 per worker (14.8 s → 3.6 s)", "sources/pdf.py"],
  ["Mainframe", "Unknown byte layout", "Hard-code offsets", "Parse the copybook; compile layout once, decode millions of records", "sources/copybook.py"],
  ["Mainframe", "Money precision", "float", "Decimal with implied scale (V99)", "sources/ebcdic.py"],
  ["Mainframe", "One bad field", "Drop the record / crash", "Quarantine the field (None + problem), keep the record, report it", "sources/copybook.py"],
  ["Mainframe", "REDEFINES", "Decode both / guess", "Business rule on a discriminator field, supplied by the mainframe team", "sources/copybook.py"],
  ["Mainframe", "Huge files", "Read the whole file", "Stream records with a large buffer: constant memory", "sources/ebcdic.py"],
  ["Database", "Paging a big table", "OFFSET n", "Keyset pagination `WHERE key > ?` + `FETCH FIRST n ROWS ONLY`", "sources/db2.py"],
  ["Database", "Locking prod tables", "Default isolation", "Read-only, `WITH UR`", "sources/db2.py"],
  ["Database", "Re-reading everything", "Full reload each run", "Watermark on UPDATED_TS, advanced only after a successful store", "pipeline.py"],
  ["Records", "Codes don't embed well", "Embed raw rows", "Entity cards: decode 88-levels, normalise dates, group related rows", "records.py"],
  ["Records", "Abbreviations", "Expand only", "Index **both** expanded and raw forms (meaning + exact codes)", "records.py"],
  ["Cleaning", "Ligatures, odd spaces", "Leave them", "NFKC + targeted replacements", "clean.py"],
  ["Cleaning", "Hyphenated line breaks", "Join every `-\\n`", "Join only when the next line starts lowercase", "clean.py"],
  ["Cleaning", "Page furniture", "Hand-written regexes per doc", "Cross-page repetition count with digits masked; adaptive zone", "clean.py"],
  ["Cleaning", "OCR O/0, l/1 confusion", "Global replace", "Only inside mostly-digit tokens, only on OCR pages", "clean.py"],
  ["Dedup", "Exact copies", "Compare file bytes", "SHA-256 of normalised text", "dedup.py"],
  ["Dedup", "Re-scans", "Compare all pairs O(n²)", "MinHash (numpy-vectorised) + LSH bands ≈ O(n)", "dedup.py"],
  ["Dedup", "Which copy to keep", "First seen", "Highest quality (digital > scan > fax), even across runs", "pipeline.py"],
  ["PII", "Sensitive data in vectors", "Embed as-is", "HMAC pseudonyms before embedding; Luhn-checked cards", "pii.py"],
  ["Chunking", "Chunks too big/small", "Fixed N characters", "Section → paragraph → sentence under a token budget", "chunking.py"],
  ["Chunking", "Boundary facts lost", "No overlap", "Sentence overlap (never through tables)", "chunking.py"],
  ["Chunking", "Context-free chunks", "Body only", "Contextual header: title | date | section", "chunking.py"],
  ["Search", "Exact IDs/codes missed", "Dense only", "Hybrid dense + BM25 with RRF (recall@5 0.88 → 1.00)", "store.py"],
  ["Search", "Filtering", "Post-filter results", "Filter inside each prefetch (payload indexes on a server)", "store.py"],
  ["Pipeline", "Duplicate points on re-run", "Random IDs", "Deterministic UUIDv5 + replace-by-source", "store.py"],
  ["Pipeline", "Re-processing unchanged data", "Process everything", "Fingerprints in a manifest (re-run 0.9 s)", "state.py"],
  ["Pipeline", "Code change re-runs OCR", "Re-extract all", "Extraction cache + separate EXTRACT/TRANSFORM versions", "pipeline.py"],
  ["Pipeline", "One bad file stops the batch", "Exceptions propagate", "Dead-letter status, retried next run", "pipeline.py"],
  ["Embedding", "Slow embedding", "One call per text", "Batches of 64, local ONNX models", "embed.py"],
  ["Quality", "\"It seems better\"", "Eyeballing", "Golden set + hit@1 / recall@5 / MRR per mode", "evaluate.py"],
];

export const lessons: [string, string, string][] = [
  ["A memo lost all its spaces", "`TXN-MEMO PIC X OCCURS … DEPENDING ON` came out as `NSFCHGRETURNEDCHK1043`. Each character was decoded on its own, and every space was trimmed as \"trailing\".", "Decode `PIC X OCCURS n` as one string. Covered by `test_occurs_depending_on`."],
  ["Python rejected the sentence splitter", "A lookbehind like `(?<!Mr|Dr|e\\.g)` has variable width, and Python's `re` refuses it at import time.", "Split first, then re-join pieces that ended in a known abbreviation."],
  ["The \"mixed\" PDF wasn't mixed", "The first incident report fitted on one page, so \"keep page 1 digital, scan page 2\" produced an all-digital file and the mixed case was never tested.", "Make the sample longer, and assert the page methods in the end-to-end test. Test data must exercise what you claim."],
  ["A blank scan became a document", "The back of a page OCR'd to nothing, but was still indexed as an empty source.", "Status `empty`, skip indexing, keep it in the review queue."],
  ["The evaluation couldn't tell the modes apart", "With 13 easy questions, sparse, dense and hybrid all scored 0.92. That didn't mean they were equal; the quiz was too easy.", "Add paraphrases and exact-code questions. The modes then separated: recall@5 0.96 / 0.88 / 1.00."],
  ["Expanding abbreviations hid exact codes", "After `NSF` → \"non-sufficient funds\", a keyword search for the raw memo `NSF CHG RETURNED CHK 1043` lost its exact tokens.", "Index both forms: expanded text plus `(original: …)`."],
  ["A code change never reached the DB2 notes", "After improving note formatting, re-running ingested 0 notes: the watermark said nothing had changed since last time.", "Put `TRANSFORM_VERSION` in fingerprints and watermark names, and add an extraction cache so bumping it doesn't re-run OCR."],
  ["Header removal deleted real content", "On short pages, the \"top 3 + bottom 3 lines\" zones covered the whole page, and with digits masked `Real content 1/2/3` looked like a repeated header.", "Shrink the zone on short pages. A unit test now guards it."],
  ["The first benchmark was unfair", "Fact checks failed on line breaks (\"12\\nmonthly\"), and cold timings included start-up costs (text layer looked only 3× faster).", "Normalise whitespace and time warm runs. Real numbers: 5/5 facts, and about 400× faster text layer."],
  ["The container couldn't download models", "Running as a non-root user with no home folder, the Hugging Face cache had nowhere to write: `Permission denied`.", "Point `HF_HOME`, `FASTEMBED_CACHE_PATH` and `HOME` at the mounted data volume."],
  ["The sample archive wasn't reproducible", "Regenerating the samples gave the mainframe file identical bytes, but every PDF changed: ReportLab and PyMuPDF embed a creation time and a random document ID. So \"regenerated archive → nothing to do\" was false.", "`Canvas(invariant=1)` and `tobytes(no_new_id=True)`. Two generations now hash identically, and incremental runs skip everything. Reproducible inputs are a prerequisite for trustworthy tests and benchmarks."],
  ["Residual OCR errors remain", "\"Eastern\" is read as \"Eastem\" (rn → m), a classic confusion that preprocessing doesn't fix.", "Hybrid search tolerates it (the right doc still ranks first). For critical fields, add dictionary or LLM post-correction, and send low-confidence pages to humans."],
];

export const reviewQA: [string, string][] = [
  ["Where does our data go during ingestion?", "Nowhere outside your environment. OCR (Tesseract), embeddings (local ONNX models) and the vector store (Qdrant) all run locally or in your VPC."],
  ["Do you modify the mainframe or the database?", "No. Files are read-only exports. DB2 is read with `SELECT … WITH UR`: no locks, no writes, keyset-paginated."],
  ["How do you handle personal data?", "SSNs, cards (Luhn-checked), emails and account numbers are replaced by HMAC pseudonyms **before** embedding. The key stays in your secrets manager."],
  ["How do we know OCR quality is acceptable?", "Every page gets a confidence score. Pages below the threshold go to `review_queue.csv` for human review, and the report shows the mean confidence."],
  ["What happens to records that fail to decode?", "The bad field is set to null and listed with the exact error in `report.json`. The record is kept, nothing is silently dropped."],
  ["Can it re-run without creating duplicates?", "Yes. Deterministic IDs, replace-by-source and fingerprints. We verified an identical point count across a full reprocess."],
  ["How long would 10 years of documents take?", "Measured on a 14-core laptop: ~4 scanned pages per second in parallel, and digital pages are ~400× cheaper. So 1M scanned pages ≈ 3 days on one machine, or a few hours spread across a worker fleet (each file is independent). Re-runs only process changes."],
  ["How do you prove search quality?", "A golden question set with hit@1 / recall@5 / MRR per search mode, re-run after every change."],
];
