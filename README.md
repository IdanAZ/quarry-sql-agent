# Quarry · Governed SQL Agent

Portfolio prototype by Idan Azarya. Corvane Industries is fictional; all data is synthetic.

Plain-English questions → reviewed SQL → governed by the asker's role → executed for real in the browser (DuckDB-WASM) → audited.

## What's in it
- **Ask**: question box (or SQL editor), template match + confidence, generated SQL, explain-the-SQL, 8 guardrails, EXPLAIN-based plan + cost preview, results as chart/table, CSV, save to library.
- **Governance**: 4 roles (Data Analyst, HR Business Partner, IAM Engineer, Internal Auditor). Row/column security is enforced by per-role DuckDB views (`p_analyst`, `p_hr`, `p_iam`, `p_audit`) over `raw.*`: pseudonymized names, partial emails, redacted / last-4 IDs, year-only DOB, salary rounded or denied, HR scoped to 3 departments, HR has no access_events.
- **Guardrails**: G1 read-only, G2 single statement, G3 governed objects only (no raw schema, file readers, `query()`, catalogs), G4 table grants, G5 denied columns, G6 bounded scan, G7 sensitive join (pay/ID × activity), G8 cost budget.
- **Guided scenario** (split screen, 10 steps, auto-play) ending on an **outcome screen**: count-up KPIs, what each person received, without vs with, clickable recap, 4 audit links, CTAs.
- Saved queries, query audit log (+ detail, CSV), schema & lineage browser, access policies (matrix + policy as code), "For managers".
- Simulated agent: deterministic matcher over 32 templates (26 curated + 6 guardrail tests). No AI model, no network calls.

## Build / run
```
node gen/data.mjs            # synthetic CSVs -> site/data
node gen/dump.mjs && .venv/bin/python gen/seed.py   # audit history seed (needs python duckdb in .venv)
./build.sh                   # src/*.js -> site/app.js
cd site && python3 -m http.server 8630
node verify.mjs http://localhost:8630/
```
DuckDB-WASM 1.29.0 (MIT) is loaded from the jsDelivr CDN (version-pinned) when the page opens, so the 35 MB engine is not part of the site (Cloudflare Pages limits files to 25 MiB). The warehouse CSVs, fonts and app are self-hosted; no AI model or other service is called.
