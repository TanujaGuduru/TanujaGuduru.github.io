(() => {
  "use strict";
  const EMAIL = "lakshmitanuja2002@gmail.com";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Theme ---------- */
  const root = document.documentElement;
  const saved = localStorage.getItem("theme");
  const initial = saved || (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark");
  root.dataset.theme = initial;
  $("#themeBtn").addEventListener("click", () => {
    root.dataset.theme = root.dataset.theme === "light" ? "dark" : "light";
    localStorage.setItem("theme", root.dataset.theme);
  });

  $("#yr").textContent = new Date().getFullYear();

  /* ---------- Hero agent trace animation ---------- */
  const scenarios = [
    {
      q: "“Why is my bill higher this month?”",
      steps: ["intent = billing_question", "4 chunks · billing_policy.md", "relevance 0.82 ≥ 0.55 ✓", "answer + 2 citations", "ElevenLabs text-to-speech"],
      a: "“Your promotional discount ended on the 1st, so the regular plan rate now applies [billing_policy §3].”",
    },
    {
      q: "“Can you waive my late fee as a one-time exception?”",
      steps: ["intent = billing_exception", "3 chunks · late_fee_policy.md", "relevance 0.41 < 0.55 ✗ → rewrite", "low confidence → human handoff", "ElevenLabs text-to-speech"],
      a: "“That needs a person to approve. I'm transferring you to a billing specialist now, with a summary of our call.”",
    },
  ];
  const stepEls = $$("#traceSteps li");
  const qEl = $("#traceQ"), aEl = $("#traceA"), aBox = aEl.parentElement;
  let sc = 0;
  function playTrace() {
    const s = scenarios[sc++ % scenarios.length];
    qEl.textContent = s.q;
    aEl.textContent = s.a;
    aBox.classList.remove("show");
    stepEls.forEach((li, i) => { li.classList.remove("on"); $(".info", li).textContent = s.steps[i]; });
    if (reduceMotion) { stepEls.forEach((li) => li.classList.add("on")); aBox.classList.add("show"); return; }
    stepEls.forEach((li, i) => setTimeout(() => li.classList.add("on"), 500 + i * 650));
    setTimeout(() => aBox.classList.add("show"), 500 + stepEls.length * 650);
    setTimeout(playTrace, 500 + stepEls.length * 650 + 4200);
  }
  playTrace();

  /* ---------- Project filters ---------- */
  $$(".filters .chip").forEach((chip) => chip.addEventListener("click", () => {
    $$(".filters .chip").forEach((c) => { c.classList.remove("active"); c.setAttribute("aria-pressed", "false"); });
    chip.classList.add("active"); chip.setAttribute("aria-pressed", "true");
    const f = chip.dataset.f;
    $$(".proj").forEach((p) => p.classList.toggle("hide", f !== "all" && !p.dataset.tags.split(" ").includes(f)));
  }));

  /* ---------- Reveal on scroll ---------- */
  if (!reduceMotion && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }), { threshold: 0.12 });
    $$(".section .card, .section h2").forEach((el) => { el.classList.add("reveal"); io.observe(el); });
  }

  /* ---------- Ask my profile: BM25 retrieval over profile facts ---------- */
  const DOCS = [
    ["Experience · Pilloo AI", "Builds production AI voice agents at Pilloo AI (Mar 2026 – present): inbound and outbound calling, campaign management, call scheduling, call history, outcomes and analytics."],
    ["Experience · Pilloo AI", "Built a voice billing assistant: customer identification, billing assistance, credit-limit verification and eWay bill applicability over phone calls with LLMs."],
    ["Experience · Pilloo AI", "Built AI feedback management: automated calling, feedback collection, speech transcription, sentiment analysis, AI summaries and escalation workflows."],
    ["Experience · Pilloo AI", "Prompt engineering and conversational flow optimisation to improve AI agent responses; API, regression and end-to-end testing of AI workflows."],
    ["Experience · Pilloo AI", "Frontend dashboards in React, TypeScript, Vite and Tailwind CSS; backend REST APIs in Python FastAPI with MySQL."],
    ["Experience · Godavari Krishna Co-operative Society", "Full stack web developer, Mar 2022 – Feb 2026, in a banking / BFSI co-operative: loan management system with loan tracking, credit assessment, repayment (EMI) management and external credit-check API integration."],
    ["Experience · Godavari Krishna Co-operative Society", "Gold loans portal with React, Node.js and MongoDB, deployed with Docker and Kubernetes on Azure; exam and candidate management systems; Jenkins CI/CD; AWS deployments."],
    ["Project · Voice RAG Support Agent", "Voice support agent that answers callers from company documents using RAG and LangGraph: understand, retrieve, grade, rewrite, answer, and human handoff when confidence is low. ElevenLabs TTS, Whisper STT, Twilio, React dashboard."],
    ["Project · Loan & Policy Document Assistant", "BFSI RAG assistant for loan agreements and insurance policies with clause-level citations, hybrid BM25 + vector search with RRF, groundedness verification, refusal guardrails, prompt-injection guard, PII masking, audit log, pgvector."],
    ["Project · Job Application Agents", "Multi-agent LangGraph system: analyst, parallel matchers with Send map-reduce, RAG over a resume, writer and critic reflection loop, guard against invented metrics."],
    ["Project · Customer Feedback Insights", "Natural-language questions over customer feedback: SQL statistics plus RAG themes with cited sources; numbers come from SQL and are validated, never invented by the LLM."],
    ["All projects", "Every project includes an evaluation set with LLM-as-judge accuracy scoring, Docker, GitHub Actions CI, offline tests, and a pluggable LLM layer for Groq, OpenAI, Anthropic Claude and Ollama."],
    ["Skills · Cloud", "Cloud and DevOps: AWS EC2, S3 and RDS, Microsoft Azure, Google Cloud, Docker, Kubernetes, Jenkins, GitHub Actions, Azure DevOps."],
    ["Skills · Languages", "Programming languages: Python, Java, JavaScript, TypeScript and SQL. Frameworks: FastAPI, Django, Flask, Spring Boot, Node.js, React, Angular, Redux."],
    ["Skills · Data", "Databases and vector stores: PostgreSQL, pgvector, MySQL, MongoDB, SQLite, ChromaDB; embeddings and semantic search."],
    ["Certifications", "Certified: Google Professional Cloud Developer, Microsoft Azure Data Fundamentals, Google Cloud Data ML and AI foundations, AWS Academy Cloud Foundations, Spring Framework."],
    ["Awards", "Awarded Best IT Developer of the Year three times: 2023, 2024 and 2025."],
    ["Education", "Bachelor of Technology in Computer Science from DVR & Dr. HS MIC College of Technology, 2023."],
    ["Availability", "Open to AI Engineer, GenAI, LLM and Forward Deployed Engineer roles: full-time, contract or freelance. Available to hire; contact via the form or email."],
    ["Summary", "AI Engineer and full stack developer with 4+ years of experience; strengths in conversational AI, voice agents, LLM integration, RAG, agents and evaluation."],
  ].map(([src, text]) => ({ src, text }));

  const STOP = new Set("a an and are as at be by can do does for from has have her his how i in is it its of on or she he the their they this to was what when which who with you your about any experience".split(" "));
  const SYN = { bank: "bfsi", banking: "bfsi", finance: "bfsi", fintech: "bfsi", loan: "loan", loans: "loan", hire: "available", hiring: "available", availability: "available", job: "roles", voice: "voice", calls: "calling", call: "calling", aws: "aws", gcp: "google", azure: "azure", llm: "llm", llms: "llm", agentic: "agents", agent: "agents", evaluation: "evaluation", evals: "evaluation", eval: "evaluation", tests: "test", testing: "test" };
  const tok = (s) => s.toLowerCase().replace(/[^a-z0-9+ ]/g, " ").split(/\s+/)
    .filter((w) => w && !STOP.has(w)).map((w) => SYN[w] || w.replace(/(ing|es|s)$/, (m, _g, i) => (w.length - m.length > 3 ? "" : m)));
  const docToks = DOCS.map((d) => tok(d.src + " " + d.text));
  const N = DOCS.length, avgdl = docToks.reduce((a, t) => a + t.length, 0) / N;
  const df = {};
  docToks.forEach((t) => new Set(t).forEach((w) => { df[w] = (df[w] || 0) + 1; }));
  function bm25(q) {
    const qt = [...new Set(tok(q))];
    return docToks.map((t, i) => {
      let s = 0;
      for (const w of qt) {
        const f = t.filter((x) => x === w).length;
        if (!f) continue;
        const idf = Math.log(1 + (N - df[w] + 0.5) / (df[w] + 0.5));
        s += idf * (f * 2.2) / (f + 1.2 * (0.25 + 0.75 * t.length / avgdl));
      }
      return { i, s };
    }).filter((r) => r.s > 0).sort((a, b) => b.s - a.s).slice(0, 3);
  }
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  function highlight(text, q) {
    const qt = new Set(tok(q));
    return esc(text).replace(/[A-Za-z0-9+]+/g, (w) => (qt.has(tok(w)[0]) ? `<mark>${w}</mark>` : w));
  }
  function ask(q) {
    const out = $("#askOut");
    if (!q.trim()) return;
    const hits = bm25(q);
    if (!hits.length) {
      out.innerHTML = `<p class="muted">Nothing in my profile matches “${esc(q)}”. That's the refusal path a good RAG system should take. Try one of the suggestions, or <a href="#contact">ask me directly</a>.</p>`;
      return;
    }
    const top = hits[0].s;
    out.innerHTML = hits.map((h) => `<div class="hit"><p>${highlight(DOCS[h.i].text, q)}</p>
      <div class="src"><span>source: ${esc(DOCS[h.i].src)}</span><span>BM25 ${h.s.toFixed(2)}</span></div>
      <div class="bar"><i style="width:${Math.max(8, (h.s / top) * 100)}%"></i></div></div>`).join("");
  }
  $("#askForm").addEventListener("submit", (e) => { e.preventDefault(); ask($("#askInput").value); });
  $$("#suggest .chip").forEach((c) => c.addEventListener("click", () => { $("#askInput").value = c.textContent; ask(c.textContent); }));

  /* ---------- Copy email ---------- */
  $$(".copy").forEach((b) => b.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = "Copied ✓"; }
    catch { b.textContent = "Select & copy"; }
    setTimeout(() => (b.textContent = "Copy"), 2000);
  }));

  /* ---------- Contact form (FormSubmit, falls back to the visitor's email app) ---------- */
  const form = $("#contactForm"), status = $("#formStatus");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    if (data._honey) return;
    if (!data.name.trim() || !/^\S+@\S+\.\S+$/.test(data.email) || !data.message.trim()) {
      status.className = "form-status err";
      status.textContent = "Please add your name, a valid email and a message.";
      return;
    }
    const btn = $("button[type=submit]", form);
    btn.disabled = true; status.className = "form-status"; status.textContent = "Sending…";
    const subject = `[Portfolio] ${data.type} · ${data.company || data.name}`;
    try {
      const res = await fetch(`https://formsubmit.co/ajax/${EMAIL}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ ...data, _subject: subject, _template: "table", _captcha: "false" }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.success === "false" || json.success === false) throw new Error(json.message || "send failed");
      status.className = "form-status ok";
      status.textContent = "Thanks! Your message was sent. I'll get back to you soon.";
      form.reset();
    } catch {
      const body = `Hi Tanuja,\n\n${data.message}\n\n${data.name}${data.company ? " · " + data.company : ""}\n${data.email}`;
      location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      status.className = "form-status";
      status.textContent = `Opening your email app… If nothing opens, write to ${EMAIL}.`;
    } finally {
      btn.disabled = false;
    }
  });
})();
