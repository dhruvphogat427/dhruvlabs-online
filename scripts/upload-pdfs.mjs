// Uploads the 27 PDFs to the private Supabase bucket under the names api/_products.js expects.
// Usage (from the repo root, Node 18+):
//   SUPABASE_URL=https://xxxx.supabase.co SUPABASE_SERVICE_ROLE_KEY=... node scripts/upload-pdfs.mjs "/path/to/pdfs"
// The folder is the one with files like "01 STAR How I made $64 in 28 days from my apps.pdf".
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";

const url = (process.env.SUPABASE_URL || "").replace(/\/+$/, "");
const key = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const bucket = process.env.PDF_BUCKET || "pdfs";
const dir = process.argv[2];
if (!url || !key || !dir) {
  console.error("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY, and pass the PDF folder.");
  process.exit(1);
}

// Number at the start of each local file name -> object name in the bucket.
const byNumber = {
  "01": "01-star-earnings.pdf", "02": "02-star-30-ideas.pdf", "03": "03-first-app-1-day.pdf",
  "04": "04-publish-play-store-india.pdf", "05": "05-publish-app-store-india.pdf",
  "06": "06-claude-code-setup.pdf", "07": "07-claude-code-prompts.pdf",
  "08": "08-claude-code-skills-agents.pdf", "09": "09-supabase.pdf", "10": "10-add-ai.pdf",
  "11": "11-fix-build-errors.pdf", "12": "12-save-money-claude.pdf", "13": "13-play-store-listing.pdf",
  "14": "14-app-store-listing.pdf", "15": "15-apple-rejections.pdf", "16": "16-play-policy.pdf",
  "17": "17-first-1000-downloads.pdf", "18": "18-report-clone-app.pdf", "19": "19-app-ideas-money.pdf",
  "20": "20-paywall-setup.pdf", "21": "21-take-payments-india.pdf", "22": "22-price-us-europe-india.pdf",
  "23": "23-track-with-mixpanel.pdf", "24": "24-freelancing.pdf", "25": "25-chrome-extensions.pdf",
  "26": "26-build-in-public.pdf", "27": "27-30-day-plan.pdf",
};

const headers = { apikey: key, "Content-Type": "application/pdf", "x-upsert": "true" };
if (key.startsWith("eyJ")) headers.Authorization = "Bearer " + key;

const files = (await readdir(dir)).filter((f) => f.toLowerCase().endsWith(".pdf"));
let done = 0;
for (const f of files) {
  const target = byNumber[f.slice(0, 2)];
  if (!target) { console.log("skip  " + f); continue; }
  const res = await fetch(`${url}/storage/v1/object/${bucket}/${target}`, {
    method: "POST", headers, body: await readFile(path.join(dir, f)),
  });
  console.log((res.ok ? "ok    " : "FAIL  ") + target + (res.ok ? "" : "  " + (await res.text())));
  if (res.ok) done++;
}
console.log(`${done} of ${Object.keys(byNumber).length} uploaded.`);
