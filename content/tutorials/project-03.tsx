import { CodeBlock } from "@/components/CodeBlock";
import { Box, Bullets, Concept, FileWalk, H3, Md, P, Section } from "@/components/Teach";
import { cloneUrl, repoUrl, siteConfig } from "@/site.config";
import type { ProjectMeta } from "@/content/projects";
import { concepts, lessons, phases, projectDir, reviewQA, techniques } from "./project-03-data";

export const toc: { id: string; label: string; children?: { id: string; label: string }[] }[] = [
  { id: "story", label: "The story" },
  { id: "concepts", label: "Concepts, explained simply" },
  { id: "architecture", label: "How it all fits" },
  { id: "techniques", label: "Techniques catalogue" },
  { id: "environment", label: "Environment setup" },
  { id: "project-setup", label: "Folder & project setup" },
  { id: "walkthrough", label: "File-by-file walkthrough", children: phases.map((p) => ({ id: p.id, label: p.title.split(" — ")[0] + " · " + p.title.split(" — ")[1]?.split(":")[0] })) },
  { id: "run", label: "Run it" },
  { id: "measurements", label: "Measured results" },
  { id: "lessons", label: "What broke when we ran it" },
  { id: "break-it", label: "Break it on purpose" },
  { id: "production", label: "Scaling to production" },
  { id: "security-review", label: "Customer questions cheat sheet" },
  { id: "interview", label: "Interview talking points" },
  { id: "get-code", label: "Get the code" },
];

const tree = `03-legacy-ingestor/
├── pyproject.toml  uv.lock  .python-version   ← Python 3.12 project (uv)
├── Makefile  Dockerfile  .dockerignore  .gitignore  README.md
├── samples/copybooks/
│   ├── CUSTMAST.cpy          ← customer master layout (FB)
│   └── TXNHIST.cpy           ← transaction history layout (VB, ODO)
├── scripts/benchmark.py      ← the measurements on this page
├── src/legacy_ingestor/
│   ├── config.py  models.py  cli.py
│   ├── sources/
│   │   ├── ebcdic.py         ← EBCDIC, zoned, COMP-3, binary, FB/VB
│   │   ├── copybook.py       ← COBOL copybook parser + decoder
│   │   ├── db2.py            ← read-only keyset reader + watermarks
│   │   ├── pdf.py            ← text layer vs OCR, tables
│   │   └── ocr.py            ← clean-up, deskew, orientation, Tesseract
│   ├── records.py            ← rows → entity cards
│   ├── clean.py  metadata.py ← text clean-up, dates
│   ├── dedup.py  pii.py      ← duplicates, personal data
│   ├── chunking.py           ← structure-aware chunks
│   ├── embed.py  store.py    ← dense + sparse, Qdrant hybrid
│   ├── state.py  pipeline.py ← incremental orchestration
│   ├── evaluate.py           ← hit@1 / recall@5 / MRR
│   └── samples.py            ← the messy sample archive
└── tests/  test_mainframe.py  test_text.py  test_pipeline.py`;

export default async function Project03({ project }: { project: ProjectMeta }) {
  const gh = project.repo ? repoUrl(project.repo) : null;
  const zip = `/downloads/${project.dir}.zip`;
  const phaseStart = phases.map((_, i) => phases.slice(0, i).reduce((n, p) => n + p.files.length, 0));
  const areas = [...new Set(techniques.map((t) => t[0]))];

  return (
    <>
      <Section id="story" title="The story (start here)">
        <Box kind="eli5" title="Like you're 5: the attic full of boxes">
          <p className="mb-2">A bank has an <b>attic</b> stuffed with ten years of boxes. Some hold <b>typed letters</b>, some hold <b>blurry photocopies</b>, some hold <b>faxes</b> turned sideways. In the corner sits an old robot (the <b>mainframe</b>) that only speaks a strange number language.</p>
          <p className="mb-2">The bank wants a smart assistant that can answer questions about <i>all</i> of it. The assistant can only read <b>neat index cards</b>.</p>
          <ol className="list-decimal space-y-1 pl-6">
            <li>We <b>read</b> every page. Typed ones directly; photos get cleaned, straightened, then read letter by letter (<b>OCR</b>).</li>
            <li>We <b>translate</b> the robot&apos;s number language using its <b>map</b> (the copybook).</li>
            <li>We <b>tidy</b>: throw away photocopies, hide secret numbers, fix smudged letters.</li>
            <li>We cut everything into <b>index cards</b> with a title on each one, and file them two ways: by <b>meaning</b> and by <b>exact words</b>.</li>
            <li>Then we <b>quiz</b> the filing system to prove it finds the right card.</li>
          </ol>
        </Box>
        <P>Every enterprise AI project hits this wall in week one. The model is easy; the data is a mess. This project is the toolkit for knocking down that wall: OCR for scans, a real COBOL copybook decoder for mainframe exports, a safe DB2 reader, and a pipeline that is incremental, measurable and auditable.</P>
        <Box kind="review" title="What this project proves to an employer">
          {`**${project.shows}** Demos run on clean PDFs. Customers have fax scans from 2016, EBCDIC files with packed decimals, and DB2 tables nobody is allowed to lock. An FDE who can turn that into a searchable store in days, with numbers proving quality, unblocks the whole engagement.`}
        </Box>
        <H3>What you&apos;ll build</H3>
        <Bullets items={[
          "A **PDF extractor** that decides per page between the text layer and **OCR**, with image clean-up, deskew, orientation detection, confidence scores and table extraction.",
          "A **mainframe connector**: a COBOL **copybook parser** and EBCDIC decoder (COMP-3, zoned, binary, REDEFINES, OCCURS DEPENDING ON), plus a read-only, incremental **DB2** reader.",
          "**Data quality**: cleaning, exact and near-duplicate removal (MinHash + LSH), and **PII pseudonymisation**.",
          "**Retrieval**: structure-aware chunking and **hybrid** dense + BM25 search in Qdrant.",
          "**Engineering**: incremental runs, extraction cache, transform versioning, dead-letter queue, reports and a human review queue.",
          "**Proof**: 25 tests, a benchmark script and a retrieval evaluation.",
        ]} />
      </Section>

      <Section id="concepts" title="Concepts, explained simply">
        <P>Each idea comes in three layers: 🧸 the kid version, 🎓 the grown-up version, and 🎯 why it matters here.</P>
        <div className="grid gap-4 md:grid-cols-2">
          {concepts.map((c) => <Concept key={c.term} c={c} />)}
        </div>
      </Section>

      <Section id="architecture" title="How it all fits">
        <CodeBlock lang="text" filename="the pipeline" code={` data/raw/pdfs/**         ─► text layer usable? ─yes─► text + tables (Markdown)
   digital, scanned, fax,        │ no
   sideways, mixed, copies       └─► render 300 DPI ─► clean image ─► deskew ─► Tesseract
                                                       (+ confidence; OSD if low)
 data/raw/mainframe/*.DAT ─► copybook ─► EBCDIC / COMP-3 / zoned / binary ─► entity cards
 data/raw/db2 (table)     ─► keyset pages + watermark ─────────────────────► note cards
                                  │
     clean ─► dedup (SHA-256 + MinHash/LSH) ─► PII pseudonyms ─► chunk (sections, tables,
                                                                   overlap, headers)
                                  │
     embed: dense (bge-small) + sparse (BM25) ─► Qdrant (deterministic IDs) ─► hybrid RRF
                                  │
     report.json · review_queue.csv · state.sqlite · extract_cache/ · eval scores`} />
        <Box kind="why">Every stage turns its source into the same <code className="inline-code">Unit</code> shape (title, text, metadata). That&apos;s why one cleaning, chunking and embedding path serves PDFs, mainframe records and database rows alike. Adding a new source (email archives, SharePoint) means writing one extractor, nothing else.</Box>
      </Section>

      <Section id="techniques" title="Techniques catalogue: naive vs optimized">
        <P>{`Every technique in this project, side by side with the naive approach most first attempts use. ${techniques.length} techniques, grouped by area. Numbers in brackets were measured on this project's sample archive.`}</P>
        {areas.map((area) => (
          <div key={area} className="mt-6">
            <h3 className="mb-2 text-lg font-semibold">{area}</h3>
            <div className="overflow-x-auto">
              <table className="data">
                <thead><tr><th className="w-1/5">Problem</th><th className="w-1/5">Naive</th><th>Optimized</th><th className="w-1/6">Where</th></tr></thead>
                <tbody>
                  {techniques.filter((t) => t[0] === area).map(([, problem, naive, better, where]) => (
                    <tr key={problem}><td className="font-medium">{problem}</td><td className="text-[var(--muted)]"><Md>{naive}</Md></td><td><Md>{better}</Md></td><td><code className="inline-code">{where}</code></td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </Section>

      <Section id="environment" title="Environment setup (before we start)">
        <Box kind="eli5">You need a <b>reader</b> for pictures of letters (<b>Tesseract</b>) and a <b>helper</b> that sets up Python with exactly the right parts (<b>uv</b>). Docker is the backup plan if Python fights you.</Box>
        <H3>1. Install uv and Tesseract</H3>
        <p className="mt-3 text-sm font-semibold">macOS</p>
        <CodeBlock code={`brew install uv tesseract`} />
        <p className="mt-3 text-sm font-semibold">Ubuntu / Debian / WSL 2</p>
        <CodeBlock code={`sudo apt-get update && sudo apt-get install -y tesseract-ocr
curl -LsSf https://astral.sh/uv/install.sh | sh`} />
        <p className="mt-3 text-sm font-semibold">Windows (native)</p>
        <P>Install Tesseract from the [UB Mannheim builds](https://github.com/UB-Mannheim/tesseract/wiki) and add it to PATH, then install uv with `winget install astral-sh.uv`. WSL 2 is the smoother path.</P>
        <H3>2. Check</H3>
        <CodeBlock code={`tesseract --version     # 5.x
tesseract --list-langs  # should include: eng, osd
uv --version`} />
        <Box kind="why"><b>uv</b> downloads the right Python (3.12) by itself and installs dependencies 10–100× faster than pip, from a lockfile. No more &quot;works on my machine&quot;. <b>osd</b> is the orientation model that fixes sideways scans; make sure it&apos;s listed.</Box>
        <Box kind="tip">No Tesseract or Python? Install Docker and use <code className="inline-code">make docker-build docker-run</code>: everything runs inside the container.</Box>
      </Section>

      <Section id="project-setup" title="Folder & project setup">
        <H3>1. Create the project with uv</H3>
        <CodeBlock code={`uv init --app --name legacy-ingestor --python 3.12 03-legacy-ingestor
cd 03-legacy-ingestor
mkdir -p src/legacy_ingestor/sources samples/copybooks scripts tests`} />
        <H3>2. Add the dependencies</H3>
        <CodeBlock code={`uv add pymupdf pytesseract opencv-python-headless numpy pillow fastembed qdrant-client
uv add --dev pytest reportlab`} />
        <Box kind="eli5"><code className="inline-code">uv add</code> writes the ingredient into <code className="inline-code">pyproject.toml</code> <i>and</i> records the exact version in <code className="inline-code">uv.lock</code>, so everyone who runs <code className="inline-code">uv sync</code> gets the identical kitchen.</Box>
        <H3>3. The finished layout</H3>
        <CodeBlock code={tree} lang="text" filename="project tree" />
      </Section>

      <Section id="walkthrough" title="File-by-file walkthrough">
        <P>Every code block below is the **real file** from the repo, read straight from disk when this site is built. Follow the phases in order: each builds on the one before.</P>
        {phases.map((phase, pi) => (
          <div key={phase.id} id={phase.id} className="scroll-mt-24">
            <h3 className="mt-10 mb-2 font-mono text-[19px] font-bold">{phase.title}</h3>
            <P>{phase.intro}</P>
            <div className="divide-y divide-[var(--line)]">
              {phase.files.map((f, fi) => <FileWalk key={f.path} dir={projectDir} f={f} index={phaseStart[pi] + fi + 1} />)}
            </div>
          </div>
        ))}
      </Section>

      <Section id="run" title="Run it">
        <CodeBlock code={`make setup && make samples && make ingest`} />
        <CodeBlock lang="text" filename="make ingest (real output, trimmed)" code={`PDFs: 15 to extract with 13 workers, 0 from the extraction cache
  pdf:2016/scans/wire_cutoff_policy.pdf: 1 pages (1 OCR), quality 94
  pdf:2020/payment_deferral_program.pdf: 1 pages (1 OCR), quality 94      ← was sideways
  pdf:2021/incident_atm_outage_riverside.pdf: 2 pages (1 OCR), quality 98 ← mixed
  …
Mainframe: 60 customers, 271 transactions, 1 records with bad fields
DB2: 40 new/changed notes since watermark (first run)

=== Ingestion report ===
  chunks                       170
  indexed_note                 40
  indexed_pdf                  11
  indexed_record               60
  pdf_duplicates               2      ← exact copy + re-scan
  pdf_empty                    1      ← blank back-of-page scan
  pii_card 1 · pii_email 1 · pii_ssn 2 · pii_acct 1
  seconds                      7.4
  failed sources               1      ← truncated PDF, dead-lettered
  pages for human review       1
  records with bad fields      1      ← corrupted COMP-3 balance`} />
        <H3>Search it</H3>
        <CodeBlock code={`make search Q="What happens to a wire request submitted late in the afternoon?"`} />
        <CodeBlock lang="text" filename="real output" code={`#1  score=1.000  pdf:2016/scans/wire_cutoff_policy.pdf  [pdf, 2016-03-03]
    section: 3. POLICY
    Domestic wire transfer requests received after the 4:30 PM Eastem cutoff are
    processed on the next business day. …`} />
        <P>A paraphrase with no shared keywords found the right **scanned** memo, even with the OCR typo &quot;Eastem&quot;. Now combine a mainframe record with a DB2 note:</P>
        <CodeBlock code={`uv run legacy-ingestor search "Why was the bakery's overdraft limit increase declined?" --k 2`} />
        <CodeBlock lang="text" filename="real output" code={`#1  db2:loan_notes:1027  [note, 2023-05-17]
    Agent DPW on 2023-05-17 about customer 00010042: Customer requested overdraft limit
    increase to 5000 - declined due to non-sufficient funds history. …
    (original: CUST REQ OD LIMIT INCREASE TO 5000 - DECL DUE TO NSF HISTORY. …)
#2  custmast:00010042  [record, 2011-06-18]
    Customer 00010042: Riverside Bakery Llc, a business customer. … status delinquent. …`} />
        <P>{"Filters work too: `--kind pdf|record|note` and `--year 2018`. Personal data appears only as pseudonyms like `[SSN#ffa314c7]`."}</P>
        <H3>Inspect a mainframe file like a pro</H3>
        <CodeBlock code={`uv run legacy-ingestor layout data/raw/mainframe/CUSTMAST.cpy
uv run legacy-ingestor decode data/raw/mainframe/TXNHIST.DAT --copybook data/raw/mainframe/TXNHIST.cpy --recfm VB --limit 1`} />
        <CodeBlock lang="text" filename="layout (excerpt)" code={`LVL  NAME                          START  LEN  TYPE            OCCURS
05   CUST-ADDRESS                     41   57  group
05   CUST-ADDRESS-FOREIGN             41   57  group             REDEFINES CUST-ADDRESS
05   BALANCE                         106    6  packed(S) .2
05   RISK-SCORE                      117    2  binary(S)
05   LAST-TXN-AMT                    119    7  zoned(S) .2
05   PHONE-NUMBERS                   127   12  group           3
Record length (LRECL): 173 bytes`} />
        <H3>Prove it</H3>
        <CodeBlock code={`make test    # 25 passed in ~8 s
make eval    # retrieval quality per mode
make bench   # OCR measurements`} />
      </Section>

      <Section id="measurements" title="Measured results">
        <H3>Image preprocessing (make bench)</H3>
        <CodeBlock lang="text" filename="raw OCR vs cleaned OCR" code={`file                                             raw conf  fact   clean conf  fact
2016/scans/wire_cutoff_policy.pdf                    65.6    NO         93.7   yes
2017/escrow_procedure_scan.pdf                       69.9    NO         94.3   yes
2018/records/data_retention_standard_FAX.pdf         71.8    NO         93.2   yes
2020/payment_deferral_program.pdf                    28.6    NO         94.1   yes   ← sideways
2023/fraud_alert_check_kiting.pdf                    68.3    NO         93.8   yes`} />
        <H3>Speed</H3>
        <CodeBlock lang="text" filename="one page, warm; then 15 scans in parallel" code={`text layer only            1.8 ms
text layer + tables       49.3 ms
OCR (300 DPI + clean)    715.0 ms   -> ~400x the plain text layer
 1 worker(s): 14.8s
14 worker(s):  3.6s
full ingest ~7 s (models cached) · re-run with no changes 0.9 s · reprocess from extraction cache 4.5 s`} />
        <H3>Retrieval quality (make eval, 25 questions)</H3>
        <CodeBlock lang="text" filename="real output (excerpt)" code={`question                                                       sparse  dense hybrid
customer 00010017                                                   2      -      3
Why did the cash machines stop working in 2021?                     -      1      1
What happens if the escrow account has extra money?                 5      1      2
NSF CHG RETURNED CHK 1043                                           1      -      3
Riverside Bakery overdraft limit 5000                               2      -      4

mode      hit@1  recall@5    mrr
sparse     0.84      0.96   0.89
dense      0.88      0.88   0.88
hybrid     0.84      1.00   0.90`} />
        <Box kind="review" title="How to read this honestly">Hybrid is the only mode that finds <b>every</b> answer in the top 5, and it has the best MRR. Keyword search misses paraphrases (&quot;cash machines&quot; vs &quot;ATM&quot;); meaning search misses exact codes and IDs. Dense alone has a slightly higher hit@1 on this small set, so don&apos;t oversell. Small evaluation sets are noisy, and results shift slightly between Tesseract builds (the Docker image scored hit@1 0.84 / 0.88 / 0.84). Build a bigger golden set with the customer.</Box>
      </Section>

      <Section id="lessons" title="What broke when we ran it">
        <P>{`These ${lessons.length} problems were found by actually running this project. Each is a classic in real legacy-data work.`}</P>
        <div className="space-y-4">
          {lessons.map(([title, what, fix], i) => (
            <div key={title} className="rounded-xl border border-[var(--line)] bg-[var(--sheet)] p-4">
              <h4 className="font-semibold"><span className="mr-2 font-mono text-sm text-[var(--accent)]">#{i + 1}</span><Md>{title}</Md></h4>
              <p className="mt-2 text-[15px] leading-6"><b>What happened:</b> <Md>{what}</Md></p>
              <p className="mt-1 text-[15px] leading-6"><b>Fix:</b> <Md>{fix}</Md></p>
            </div>
          ))}
        </div>
      </Section>

      <Section id="break-it" title="Break it on purpose">
        <H3>Experiment 1: turn off image clean-up</H3>
        <P>{"In `sources/ocr.py`, change the first line of `ocr_page` to `image, angle = gray, 0.0` (skipping `preprocess`). Run `make reset samples ingest`, then compare `ocr_mean_confidence` in `data/out/report.json` and the review queue with a normal run, and run `make eval` to see what it does to retrieval. Then put it back."}</P>
        <H3>Experiment 2: decode with the wrong code page</H3>
        <CodeBlock code={`CODEPAGE=latin-1 uv run legacy-ingestor decode data/raw/mainframe/CUSTMAST.DAT --copybook data/raw/mainframe/CUSTMAST.cpy --limit 1`} />
        <P>{"Reading EBCDIC as an ASCII-family code page turns every name into junk, while the numbers still decode (zoned and packed digits live in nibbles, not characters). The sneakier mistake is cp500 instead of cp037: those two differ in only 7 symbols (`! [ ] | ^ ¢ ¬`), so a wrong choice can go unnoticed for months. Always get the CCSID from the mainframe team."}</P>
        <H3>Experiment 3: break a packed decimal</H3>
        <P>{"Record 23 already has a corrupted BALANCE. Find it in `data/out/report.json` under `data_quality`: the record is kept, the field is `null`, and the exact bad bytes are listed."}</P>
        <H3>Experiment 4: incremental runs</H3>
        <CodeBlock code={`make ingest                      # ~1 s: nothing changed
touch data/raw/pdfs/2024/complaint_handling_sla.pdf   # new timestamp, same bytes
uv run legacy-ingestor samples && make ingest         # regenerated, byte-identical`} />
        <P>Both runs report `pdf_unchanged_skipped 14` and `records_unchanged_skipped 60` in under a second. Fingerprints are content hashes, not file timestamps, and the sample generator is reproducible (see lesson #12). Only the corrupted PDF is retried, because failed sources always are.</P>
        <H3>Experiment 5: dense only vs hybrid</H3>
        <CodeBlock code={`uv run legacy-ingestor search "NSF CHG RETURNED CHK 1043" --mode dense
uv run legacy-ingestor search "NSF CHG RETURNED CHK 1043" --mode hybrid`} />
      </Section>

      <Section id="production" title="Scaling to production">
        <Bullets items={[
          "**Throughput:** each file is independent, so put paths on a queue (SQS, Kafka, Pub/Sub) and run N workers (Kubernetes Jobs, Ray, AWS Batch). The `state.sqlite` manifest becomes a Postgres table.",
          "**Better OCR:** for handwriting or complex layouts, swap `sources/ocr.py` for docTR, PaddleOCR or a vision LLM. Keep the confidence → review-queue contract.",
          "**Managed OCR where allowed:** AWS Textract or Azure Document Intelligence handle forms and tables well. They're not an option in air-gapped deployments (see Project 2).",
          "**More mainframe formats:** add VSAM KSDS exports, `SIGN TRAILING SEPARATE`, DBCS (Japanese/Chinese) code pages, or let Java's JRecord/Cobrix do the decoding on Spark for terabytes.",
          "**Live DB2:** `pip install ibm-db`, `ibm_db_dbi.connect(...)`, and `dialect=\"db2\"`. Agree the read window with the DBAs, and use a read replica if one exists.",
          "**PII:** add NER for names and addresses (Microsoft Presidio), and sample-review redactions with the customer's privacy team.",
          "**Quality loop:** grow the golden set with real user questions, track recall@5 in CI, and alert when it drops.",
        ]} />
      </Section>

      <Section id="security-review" title="Customer questions cheat sheet">
        <div className="overflow-x-auto">
          <table className="data">
            <thead><tr><th className="w-2/5">The customer asks</th><th>Your answer</th></tr></thead>
            <tbody>
              {reviewQA.map(([q, a]) => <tr key={q}><td className="font-medium">{q}</td><td><Md>{a}</Md></td></tr>)}
            </tbody>
          </table>
        </div>
      </Section>

      <Section id="interview" title="Interview talking points">
        <Box kind="review" title="Say it in 30 seconds">
          &quot;I built an ingestion pipeline for the messy reality of enterprise data: scanned and faxed PDFs, COBOL EBCDIC exports with packed decimals, and DB2 tables. It picks text layer or OCR per page, cleans images before OCR (confidence went from about 66 to 94), decodes mainframe records from the copybook, removes near-duplicates with MinHash, pseudonymises PII before embedding, and stores hybrid dense + BM25 vectors. It&apos;s incremental and idempotent, and I measured that hybrid search is the only mode that finds every answer in the top 5.&quot;
        </Box>
        <Bullets items={[
          "**Why not just send PDFs to an LLM?** Cost and scale (millions of pages), privacy, and you still need OCR quality signals and deduplication. LLMs are a great *post-correction* or *extraction* layer on top.",
          "**Hardest part?** Mainframe semantics, not bytes: REDEFINES rules, code tables and date conventions live in people's heads. Ask early, and write the answers down as code (`redefines_rules`, `ABBREVIATIONS`).",
          "**How do you know it works?** A golden set, per-mode metrics, a confidence-based review queue, and a quarantine report for bad fields.",
          "**What surprised you?** Expanding abbreviations hurt exact-code search until we indexed both forms, and code changes didn't reach already-ingested rows until we versioned the transforms.",
        ]} />
      </Section>

      <Section id="get-code" title="Get the code">
        <P>The download includes the code, copybooks and tests. `make samples` generates the messy archive, and the embedding models download on first use (about 70 MB).</P>
        <div className="my-4 flex flex-wrap gap-3">
          <a href={zip} download className="rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white hover:opacity-90">⬇ Download ZIP</a>
          {gh ? <a href={gh} className="rounded-lg border border-[var(--line)] px-4 py-2 text-sm font-medium hover:border-[var(--accent)]" target="_blank" rel="noreferrer">View on GitHub ↗</a> : null}
        </div>
        {gh ? (
          <CodeBlock code={`git clone ${cloneUrl}
cd ${siteConfig.projectsRepo}/${project.repo}
make setup samples ingest eval`} />
        ) : (
          <CodeBlock code={`unzip ${project.dir}.zip
cd ${project.dir}
make setup samples ingest eval`} />
        )}
        <Box kind="tip">If <code className="inline-code">pytesseract</code> says Tesseract isn&apos;t found, the binary isn&apos;t on PATH (<code className="inline-code">which tesseract</code>). If sideways pages aren&apos;t fixed, the <code className="inline-code">osd</code> language data is missing (<code className="inline-code">tesseract --list-langs</code>). Everything else: <code className="inline-code">make test</code> tells you which stage is unhappy.</Box>
      </Section>
    </>
  );
}
