(() => {
  "use strict";
  const EMAIL = "lakshmitanuja2002@gmail.com";
  const GH = "https://github.com/TanujaGuduru";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(pointer: fine)").matches;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  /* ---------- Theme ---------- */
  const root = document.documentElement;
  if (!root.dataset.theme) root.dataset.theme = matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
  function toggleTheme() {
    root.dataset.theme = root.dataset.theme === "light" ? "dark" : "light";
    localStorage.setItem("theme", root.dataset.theme);
    toast(root.dataset.theme === "light" ? "☀️ Light mode" : "🌙 Dark mode");
  }
  $("#themeBtn").addEventListener("click", toggleTheme);
  $("#yr").textContent = new Date().getFullYear();

  /* ---------- Toast ---------- */
  let toastTimer;
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 2200);
  }

  /* ---------- Scroll progress + active nav ---------- */
  const progress = $("#progress");
  const navLinks = $$(".nav nav a");
  function onScroll() {
    const h = document.documentElement;
    progress.style.transform = `scaleX(${h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight)})`;
    let current = "";
    for (const a of navLinks) {
      const sec = $(a.getAttribute("href"));
      if (sec && sec.getBoundingClientRect().top < 140) current = a.getAttribute("href");
    }
    navLinks.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === current));
  }
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Typewriter headline ---------- */
  const phrases = ["voice AI agents", "RAG with citations", "multi-agent LangGraph systems", "LLM evals & guardrails", "full-stack AI products"];
  const typed = $("#typed");
  if (!reduceMotion) {
    (async () => {
      let i = 0;
      await sleep(2200);
      for (;;) {
        const word = phrases[i++ % phrases.length], next = phrases[i % phrases.length];
        for (let n = word.length; n >= 0; n--) { typed.textContent = word.slice(0, n); await sleep(28); }
        await sleep(250);
        for (let n = 1; n <= next.length; n++) { typed.textContent = next.slice(0, n); await sleep(55); }
        await sleep(2200);
      }
    })();
  }

  /* ---------- Count-up stats ---------- */
  const counters = $$("[data-count]");
  function countUp(el) {
    const end = +el.dataset.count, suffix = el.dataset.suffix || "";
    if (reduceMotion) { el.textContent = end + suffix; return; }
    const t0 = performance.now();
    const step = (t) => {
      const p = Math.min(1, (t - t0) / 1100);
      el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))) + suffix;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    setTimeout(() => { el.textContent = end + suffix; }, 1300);
  }
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { countUp(e.target); io.unobserve(e.target); } }), { threshold: 0.6 });
    counters.forEach((c) => { c.textContent = "0" + (c.dataset.suffix || ""); io.observe(c); });
  }

  /* ---------- Card spotlight + tilt ---------- */
  if (finePointer && !reduceMotion) {
    document.addEventListener("pointermove", (e) => {
      const card = e.target.closest(".card");
      if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${e.clientX - r.left}px`);
      card.style.setProperty("--my", `${e.clientY - r.top}px`);
      if (card.classList.contains("proj")) {
        const rx = ((e.clientY - r.top) / r.height - 0.5) * -4, ry = ((e.clientX - r.left) / r.width - 0.5) * 4;
        card.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-3px)`;
      }
    });
    $$(".proj").forEach((c) => c.addEventListener("pointerleave", () => { c.style.transform = ""; }));
  }

  /* ---------- Hero agent trace ---------- */
  const scenarios = [
    {
      q: "“Why is my bill higher this month?”",
      steps: ["intent = billing_question", "4 chunks · billing_policy.md", "relevance 0.82 ≥ 0.55 ✓", "answer + 2 citations", "ElevenLabs text-to-speech"],
      states: ["ok", "ok", "ok", "ok", "ok"],
      a: "“Your promotional discount ended on the 1st, so the regular plan rate now applies [billing_policy §3].”",
    },
    {
      q: "“Can you waive my late fee as a one-time exception?”",
      steps: ["intent = billing_exception", "3 chunks · late_fee_policy.md", "relevance 0.41 < 0.55 ✗ → rewrite query", "still low confidence → human handoff", "ElevenLabs text-to-speech"],
      states: ["ok", "ok", "warn", "warn", "ok"],
      a: "“That needs a person to approve. I'm transferring you to a billing specialist now, with a summary of our call.”",
    },
    {
      q: "“Who will win the cricket match tonight?”",
      steps: ["intent = off_topic", "skipped: nothing to look up", "skipped", "polite redirect (no guessing)", "ElevenLabs text-to-speech"],
      states: ["warn", "skip", "skip", "ok", "ok"],
      a: "“I can only help with your Nimbus Fiber account, billing and connection. Is there anything about your service I can check?”",
    },
  ];
  const stepEls = $$("#traceSteps li");
  const qEl = $("#traceQ"), aEl = $("#traceA"), aBox = aEl.parentElement;
  const pickBtns = $$(".trace-pick .chip");
  let traceIdx = 0, traceRun = 0, paused = false;
  async function playTrace(idx) {
    const run = ++traceRun;
    traceIdx = idx;
    const s = scenarios[idx];
    pickBtns.forEach((b) => b.classList.toggle("active", +b.dataset.s === idx));
    qEl.textContent = s.q;
    aEl.textContent = "";
    aBox.classList.remove("show");
    stepEls.forEach((li, i) => { li.className = ""; $(".info", li).textContent = s.steps[i]; });
    if (reduceMotion) { stepEls.forEach((li, i) => li.classList.add("on", s.states[i])); aEl.textContent = s.a; aBox.classList.add("show"); return; }
    await sleep(400);
    for (let i = 0; i < stepEls.length; i++) {
      if (run !== traceRun) return;
      stepEls[i].classList.add("on", "active", s.states[i]);
      await sleep(620);
      stepEls[i].classList.remove("active");
    }
    aBox.classList.add("show");
    for (let n = 1; n <= s.a.length; n++) {
      if (run !== traceRun) return;
      aEl.textContent = s.a.slice(0, n);
      await sleep(16);
    }
    await sleep(4200);
    while (paused && run === traceRun) await sleep(300);
    if (run === traceRun) playTrace((idx + 1) % scenarios.length);
  }
  pickBtns.forEach((b) => b.addEventListener("click", () => playTrace(+b.dataset.s)));
  $("#tracePause").addEventListener("click", (e) => {
    paused = !paused;
    e.currentTarget.textContent = paused ? "▶" : "❚❚";
    e.currentTarget.setAttribute("aria-label", paused ? "Resume animation" : "Pause animation");
  });
  playTrace(0);

  /* ---------- Project filters ---------- */
  function setFilter(f) {
    $$(".filters .chip").forEach((c) => { const on = c.dataset.f === f; c.classList.toggle("active", on); c.setAttribute("aria-pressed", on); });
    $$(".proj").forEach((p) => p.classList.toggle("hide", f !== "all" && !p.dataset.tags.split(" ").includes(f)));
  }
  $$(".filters .chip").forEach((chip) => chip.addEventListener("click", () => setFilter(chip.dataset.f)));
  $$(".skill-go").forEach((b) => b.addEventListener("click", () => {
    setFilter(b.dataset.go);
    $("#projects").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
  }));

  /* ---------- Reveal on scroll ---------- */
  if (!reduceMotion && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }), { threshold: 0.12 });
    $$(".section .card, .section h2").forEach((el) => { el.classList.add("reveal"); io.observe(el); });
  }

  /* ---------- Project pipeline explorer ---------- */
  const PIPES = {
    "voice-rag-support-agent": {
      eyebrow: "🎙️ Voice RAG Support Agent", title: "Answer a caller from company documents",
      q: "Caller: “My internet keeps dropping every evening. What should I do?”",
      nodes: [
        ["understand", "intent = troubleshooting · rewrite → “intermittent evening disconnects”", "An LLM classifies intent and rewrites the spoken question into a clean search query. Speech is messy; retrieval works better on a normalised query."],
        ["retrieve", "top-4 chunks from troubleshooting.md + network_faq.md", "Vector search (ChromaDB + bge-small embeddings) over the knowledge base. Each chunk keeps its source and section so the answer can cite it."],
        ["grade", "relevance 0.78 ≥ threshold 0.55 ✓", "An LLM grader scores whether the chunks actually answer the question. Below the threshold, the graph loops back to rewrite the query, at most twice."],
        ["generate", "3-step fix + citation [troubleshooting.md §2]", "The answer is generated only from the graded chunks, short enough to speak, with citations shown on the dashboard."],
        ["handoff?", "confidence high → no handoff", "If confidence stays low after retries, or the caller asks for a person, a conditional edge routes to a human with a call summary."],
        ["speak", "ElevenLabs TTS → audio stream", "Text-to-speech with ElevenLabs, falling back to the browser's speech engine so the demo works without a key."],
      ],
    },
    "bfsi-document-assistant": {
      eyebrow: "🏦 Loan & Policy Document Assistant", title: "Answer with the exact clause, or refuse",
      q: "User: “What is the prepayment penalty on my home loan?”",
      nodes: [
        ["guard", "no prompt injection · in scope ✓", "A regex + LLM guard blocks prompt-injection attempts, requests for financial advice and off-topic questions before any retrieval happens."],
        ["retrieve", "BM25 + vector → fused with RRF → clause 7.2", "Hybrid search: BM25 catches exact legal terms (“prepayment”), vectors catch paraphrases, and Reciprocal Rank Fusion merges both rankings."],
        ["grade", "clause 7.2 relevant ✓", "Retrieved clauses are graded for relevance; if nothing relevant survives, the assistant refuses with reason not_in_documents."],
        ["generate", "“2% of the prepaid amount if within 3 years…” + quote", "The model must return the answer plus a verbatim quote and clause ID, as structured JSON."],
        ["verify", "quote found in clause 7.2 ✓ · grounded ✓", "Code checks that the quote really appears in the cited clause, then an LLM groundedness check. Either failing → refuse (could_not_verify)."],
        ["answer", "answer + clause card · PII masked · audit logged", "PAN, Aadhaar, card and account numbers are masked, and every question, answer and refusal is written to an audit log."],
      ],
    },
    "job-application-agents": {
      eyebrow: "✦ Job Application Agents", title: "Tailor a resume to a job description",
      q: "Input: a Senior GenAI Engineer job description + my resume",
      nodes: [
        ["analyst", "7 requirements extracted (5 must-have, 2 nice-to-have)", "An analyst agent turns the job description into structured requirements with priorities."],
        ["matcher × 7", "7 parallel matchers via Send", "LangGraph's Send API fans out one matcher per requirement in parallel; each retrieves evidence from the resume with RAG."],
        ["aggregate", "fit score 0.81 · 2 gaps flagged", "Results are reduced into a weighted fit score (must-have 1.0, nice-to-have 0.3) and a list of gaps."],
        ["writer", "6 tailored bullets + cover note draft", "A writer agent drafts bullets and an 80–220 word cover note using only retrieved evidence."],
        ["critic", "1 bullet rejected: “40%” not in resume → revise", "The critic, plus a deterministic check for invented numbers, sends work back. A revision budget stops endless loops."],
        ["done", "approved after 1 revision", "Final output is saved to a tracker and can be exported as Markdown."],
      ],
    },
    "feedback-insights-rag": {
      eyebrow: "📊 Customer Feedback Insights", title: "Explain why customers are unhappy",
      q: "Manager: “Why are customers in Vijayawada unhappy this month?”",
      nodes: [
        ["parse", "city = Vijayawada · period = last 30 days · type = diagnose", "The question is parsed into structured filters (city, period, product, sentiment) and a question type."],
        ["SQL stats", "negative share 46% (prev. 18%) · n = 61", "All numbers come from SQL with the same filters, plus a comparison with the previous period. The LLM never computes numbers."],
        ["retrieve", "12 negative comments, most similar first", "For “why” questions, retrieval focuses on negative feedback within the same filters."],
        ["analyze", "theme #1: late deliveries from one hub", "The LLM groups comments into themes and quotes representative feedback with IDs."],
        ["validate", "all numbers in answer match SQL ✓", "A validator checks every number in the answer against the SQL stats; unverified numbers are removed."],
      ],
    },
  };
  const modal = $("#pipeModal");
  let pipeRun = 0, pipeData = null;
  function showNode(i) {
    $$("#pipeNodes .pnode").forEach((n, j) => n.classList.toggle("sel", j === i));
    const [name, out, why] = pipeData.nodes[i];
    $("#pipeDetail").innerHTML = `<p class="mono small accent">step ${i + 1} · ${esc(name)}</p><p><b>Output:</b> ${esc(out)}</p><p class="muted">${esc(why)}</p>`;
  }
  async function runPipe() {
    const run = ++pipeRun;
    const nodes = $$("#pipeNodes .pnode");
    nodes.forEach((n) => n.classList.remove("done", "active", "sel"));
    for (let i = 0; i < nodes.length; i++) {
      if (run !== pipeRun) return;
      nodes[i].classList.add("active");
      showNode(i);
      await sleep(reduceMotion ? 0 : 900);
      nodes[i].classList.remove("active");
      nodes[i].classList.add("done");
    }
  }
  function openPipe(key) {
    pipeData = PIPES[key];
    $("#pipeEyebrow").textContent = pipeData.eyebrow;
    $("#pipeTitle").textContent = pipeData.title;
    $("#pipeQ").textContent = "Illustrative example run · " + pipeData.q;
    $("#pipeCode").href = `${GH}/${key}`;
    $("#pipeNodes").innerHTML = pipeData.nodes.map(([n], i) =>
      `${i ? '<span class="parrow" aria-hidden="true">→</span>' : ""}<button class="pnode mono" type="button" data-i="${i}">${esc(n)}</button>`).join("");
    $$("#pipeNodes .pnode").forEach((b) => b.addEventListener("click", () => { pipeRun++; showNode(+b.dataset.i); }));
    modal.showModal();
    runPipe();
  }
  $$(".explore").forEach((b) => b.addEventListener("click", () => openPipe(b.dataset.p)));
  $("#pipeRun").addEventListener("click", runPipe);
  $("#pipeClose").addEventListener("click", () => { pipeRun++; modal.close(); });
  modal.addEventListener("click", (e) => { if (e.target === modal) { pipeRun++; modal.close(); } });

  /* ---------- Ask my profile: BM25 retrieval ---------- */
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
  const SYN = { bank: "bfsi", banking: "bfsi", finance: "bfsi", fintech: "bfsi", loans: "loan", hire: "available", hiring: "available", availability: "available", job: "roles", calls: "calling", call: "calling", gcp: "google", llms: "llm", agentic: "agents", agent: "agents", evals: "evaluation", eval: "evaluation", tests: "test", testing: "test" };
  const tok = (s) => s.toLowerCase().replace(/[^a-z0-9+ ]/g, " ").split(/\s+/)
    .filter((w) => w && !STOP.has(w)).map((w) => SYN[w] || w.replace(/(ing|es|s)$/, (m) => (w.length - m.length > 3 ? "" : m)));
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
  function highlight(text, q) {
    const qt = new Set(tok(q));
    return esc(text).replace(/[A-Za-z0-9+]+/g, (w) => (qt.has(tok(w)[0]) ? `<mark>${w}</mark>` : w));
  }
  async function ask(q) {
    const out = $("#askOut");
    if (!q.trim()) return;
    out.innerHTML = `<div class="thinking"><span></span><span></span><span></span> retrieving…</div>`;
    await sleep(reduceMotion ? 0 : 450);
    const hits = bm25(q);
    if (!hits.length) {
      out.innerHTML = `<p class="muted">Nothing in my profile matches “${esc(q)}”. That's the refusal path a good RAG system should take. Try one of the suggestions, or <a href="#contact">ask me directly</a>.</p>`;
      return;
    }
    const top = hits[0].s;
    out.innerHTML = hits.map((h, k) => `<div class="hit pop" style="animation-delay:${k * 120}ms"><p>${highlight(DOCS[h.i].text, q)}</p>
      <div class="src"><span>source: ${esc(DOCS[h.i].src)}</span><span>BM25 ${h.s.toFixed(2)}</span></div>
      <div class="bar"><i style="width:${Math.max(8, (h.s / top) * 100)}%"></i></div></div>`).join("");
  }
  $("#askForm").addEventListener("submit", (e) => { e.preventDefault(); ask($("#askInput").value); });
  $$("#suggest .chip").forEach((c) => c.addEventListener("click", () => { $("#askInput").value = c.textContent; ask(c.textContent); }));

  /* ---------- Job description match ---------- */
  // [label, regex, evidence]
  const MINE = [
    ["Python", /\bpython\b/, "Main language at Pilloo AI and in all 4 AI projects"],
    ["LLMs / GenAI", /\b(llms?|large language models?|gen ?ai|generative ai)\b/, "LLM integration in production voice agents; 4 open-source LLM apps"],
    ["RAG", /\b(rag|retrieval[- ]augmented|retrieval)\b/, "Voice RAG agent, BFSI clause-cited RAG, feedback RAG"],
    ["LangGraph", /\blanggraph\b/, "All 4 projects are LangGraph state graphs"],
    ["LangChain", /\blangchain\b/, "Provider-agnostic LLM layer built on LangChain"],
    ["AI agents / agentic", /\b(agents?|agentic|multi-agent|autonomous)\b/, "Production voice agents; multi-agent LangGraph project"],
    ["Voice AI", /\b(voice|speech|telephony|ivr|asr|tts|stt|calling)\b/, "Inbound/outbound AI calling at Pilloo AI; ElevenLabs + Whisper project"],
    ["Prompt engineering", /\bprompt(s| engineering| design)?\b/, "Conversational-flow and prompt optimisation at Pilloo AI"],
    ["Evaluation", /\b(evals?|evaluation|llm[- ]as[- ]a?[- ]?judge|benchmark)\b/, "Evaluation sets with LLM-as-judge in every project"],
    ["Guardrails / safety", /\b(guardrails?|safety|hallucinat\w*|grounded\w*|responsible ai)\b/, "Refusals, groundedness checks, injection guard, PII masking"],
    ["Vector databases", /\b(vector (db|database|store|search)s?|pgvector|chroma\w*|pinecone|weaviate|qdrant|faiss|milvus|embeddings?|semantic search)\b/, "ChromaDB and pgvector; hybrid BM25 + vector search"],
    ["OpenAI / Claude / open models", /\b(openai|gpt-?\d*|anthropic|claude|llama|ollama|groq|mistral|hugging ?face)\b/, "Pluggable provider layer: Groq, OpenAI, Claude, Ollama"],
    ["FastAPI", /\bfast ?api\b/, "Backend for Pilloo AI products and all projects"],
    ["Django / Flask", /\b(django|flask)\b/, "Resume skills; candidate management system in Flask"],
    ["REST APIs", /\b(rest(ful)?|apis?|microservices?)\b/, "REST APIs at both jobs"],
    ["React / TypeScript", /\b(react(\.js)?|typescript|frontend|front-end)\b/, "React + TS dashboards at Pilloo AI and in every project"],
    ["JavaScript / Node.js", /\b(javascript|node(\.js)?|js)\b/, "Gold loans portal in Node.js"],
    ["Java / Spring Boot", /\b(java|spring( boot)?)\b/, "Loan management system in Spring Boot"],
    ["SQL databases", /\b(sql|postgres(ql)?|mysql|database)\b/, "PostgreSQL, MySQL, SQLite in production"],
    ["MongoDB / NoSQL", /\b(mongo(db)?|nosql)\b/, "Gold loans portal on MongoDB"],
    ["Docker", /\bdocker\b/, "Every project ships with a Dockerfile"],
    ["Kubernetes", /\b(kubernetes|k8s)\b/, "Gold loans portal on Kubernetes"],
    ["AWS", /\b(aws|amazon web services|ec2|s3|rds|lambda)\b/, "AWS EC2/S3/RDS deployments; AWS Academy"],
    ["Azure", /\bazure\b/, "Azure deployment; Azure Data Fundamentals certified"],
    ["Google Cloud", /\b(gcp|google cloud)\b/, "Google Professional Cloud Developer"],
    ["CI/CD", /\b(ci\/cd|ci|cd|github actions|jenkins|devops|pipelines?)\b/, "GitHub Actions in all projects; Jenkins at previous job"],
    ["Testing", /\b(test(ing|s)?|pytest|jest|selenium|qa)\b/, "Offline pytest suites; end-to-end testing of AI workflows"],
    ["Sentiment / NLP", /\b(nlp|sentiment|transcription|summari[sz]ation|text classification)\b/, "Sentiment analysis, transcription and summaries at Pilloo AI"],
    ["BFSI / fintech", /\b(bfsi|banking|fintech|financial services|lending|loans?|insurance|credit)\b/, "4 years at a co-operative bank; BFSI RAG project"],
    ["Customer-facing / FDE", /\b(forward deployed|customer[- ]facing|solutions? engineer|client)\b/, "Built customer-facing voice products end to end"],
    ["Agile", /\b(agile|scrum|kanban|jira)\b/, "Agile/Scrum teams at both jobs"],
  ];
  const NOT_MINE = [
    ["PyTorch / TensorFlow", /\b(pytorch|tensorflow|keras|jax)\b/],
    ["Fine-tuning / training", /\b(fine[- ]?tun\w*|lora|rlhf|model training|pre-?training)\b/],
    ["Computer vision", /\b(computer vision|opencv|image (classification|segmentation)|yolo)\b/],
    ["Spark / big data", /\b(spark|hadoop|databricks|snowflake|bigquery)\b/],
    ["Kafka / streaming", /\b(kafka|kinesis|flink)\b/],
    ["Airflow", /\bairflow\b/],
    ["Go / Rust / Scala", /\b(golang|rust|scala)\b/],
    ["SageMaker / Vertex AI", /\b(sagemaker|vertex ai)\b/],
    ["MLOps tooling", /\b(mlflow|kubeflow|weights & biases|wandb)\b/],
  ];
  const SAMPLE_JD = `Senior GenAI Engineer (Hyderabad / Remote)

We're looking for an engineer to build LLM-powered products for our banking and insurance customers.

What you'll do
- Design and ship RAG pipelines and AI agents using LangChain / LangGraph
- Build voice and chat assistants with OpenAI or open-source LLMs
- Own evaluation: build test sets, measure hallucinations, add guardrails
- Build Python FastAPI services and React dashboards
- Deploy with Docker and Kubernetes on AWS, with CI/CD

Nice to have
- Experience with vector databases (pgvector, Pinecone)
- Fine-tuning experience with PyTorch
- Kafka or streaming experience`;

  const jdIn = $("#jdInput"), jdOut = $("#jdOut");
  function runMatch() {
    const jd = jdIn.value.toLowerCase();
    if (jd.trim().length < 30) { toast("Paste a job description first (or use the sample)"); jdIn.focus(); return; }
    const have = MINE.filter(([, re]) => re.test(jd));
    const gaps = NOT_MINE.filter(([, re]) => re.test(jd));
    const total = have.length + gaps.length;
    const pct = total ? Math.round((have.length / total) * 100) : 0;
    const title = (jdIn.value.split("\n").find((l) => l.trim()) || "this role").trim().slice(0, 80);
    jdOut.innerHTML = `
      <div class="match-top">
        <div class="ring-wrap"><svg viewBox="0 0 120 120" class="ring"><circle cx="60" cy="60" r="52" class="ring-bg"/><circle cx="60" cy="60" r="52" class="ring-fg" id="ringFg"/></svg>
          <div class="ring-num"><b id="ringNum">0%</b><span>skill match</span></div></div>
        <div><h3>${have.length} of ${total || 0} skills found in the JD are on my profile</h3>
          <p class="muted small">Keyword match against my resume and projects. A starting point for a conversation, not a verdict.</p>
          <button class="btn btn-primary btn-sm" id="jdContact" type="button">💬 Message me about this role</button></div>
      </div>
      ${have.length ? `<p class="mlabel">✓ Matched, with evidence</p><ul class="mlist">${have.map(([l, , ev], k) => `<li class="pop" style="animation-delay:${k * 50}ms"><b>${esc(l)}</b><span>${esc(ev)}</span></li>`).join("")}</ul>` : ""}
      ${gaps.length ? `<p class="mlabel gap">○ Not on my resume yet (quick to pick up)</p><ul class="tags">${gaps.map(([l]) => `<li>${esc(l)}</li>`).join("")}</ul>` : ""}
      ${!total ? `<p class="muted">I couldn't find specific technical skills in that text. Try pasting the full job description.</p>` : ""}`;
    const fg = $("#ringFg"), C = 2 * Math.PI * 52;
    fg.style.strokeDasharray = C;
    fg.style.strokeDashoffset = C;
    requestAnimationFrame(() => requestAnimationFrame(() => { fg.style.strokeDashoffset = C * (1 - pct / 100); }));
    const numEl = $("#ringNum"), t0 = performance.now();
    const tick = (t) => { const p = reduceMotion ? 1 : Math.min(1, (t - t0) / 1000); numEl.textContent = Math.round(pct * p) + "%"; if (p < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
    setTimeout(() => { numEl.textContent = pct + "%"; fg.style.strokeDashoffset = C * (1 - pct / 100); }, 1200);
    $("#jdContact").addEventListener("click", () => {
      const f = $("#contactForm");
      f.message.value = `Hi Tanuja, I'm hiring for "${title}". Your profile matched ${have.length}/${total} of the skills (${have.slice(0, 6).map((h) => h[0]).join(", ")}). Would you be open to a conversation?`;
      $("#contact").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
      setTimeout(() => f.name.focus(), 600);
      toast("Message drafted. Add your name and email");
    });
  }
  $("#jdRun").addEventListener("click", runMatch);
  $("#jdSample").addEventListener("click", () => { jdIn.value = SAMPLE_JD; runMatch(); });
  $("#jdClear").addEventListener("click", () => { jdIn.value = ""; jdIn.focus(); });

  /* ---------- Copy email ---------- */
  async function copyEmail() {
    try { await navigator.clipboard.writeText(EMAIL); toast("📋 Email copied: " + EMAIL); }
    catch { toast(EMAIL); }
  }
  $$(".copy").forEach((b) => b.addEventListener("click", copyEmail));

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
      toast("✅ Message sent");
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

  /* ---------- Command palette (Ctrl/⌘ + K) ---------- */
  const go = (sel) => () => $(sel).scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
  const ACTIONS = [
    ["💬 Hire me / contact", go("#contact")],
    ["🧩 Check my fit for your job description", go("#match")],
    ["🚀 See AI projects", go("#projects")],
    ["▶ Run the voice agent pipeline", () => openPipe("voice-rag-support-agent")],
    ["▶ Run the BFSI document assistant pipeline", () => openPipe("bfsi-document-assistant")],
    ["▶ Run the job application agents pipeline", () => openPipe("job-application-agents")],
    ["▶ Run the feedback insights pipeline", () => openPipe("feedback-insights-rag")],
    ["📄 Download resume", () => { const a = document.createElement("a"); a.href = "assets/Guduru_Lakshmi_Tanuja_Resume.pdf"; a.download = ""; a.click(); }],
    ["📋 Copy email address", copyEmail],
    ["🐙 Open GitHub profile", () => open(GH, "_blank", "noopener")],
    ["🔎 Ask my profile a question", () => { go("#ask")(); setTimeout(() => $("#askInput").focus(), 500); }],
    ["🌓 Toggle light / dark theme", toggleTheme],
  ];
  const pal = $("#palette"), palIn = $("#palInput"), palList = $("#palList");
  let palSel = 0, palItems = ACTIONS;
  function renderPal() {
    const q = palIn.value.toLowerCase().trim();
    palItems = ACTIONS.filter(([l]) => q.split(/\s+/).every((w) => l.toLowerCase().includes(w)));
    palSel = Math.min(palSel, Math.max(0, palItems.length - 1));
    palList.innerHTML = palItems.length
      ? palItems.map(([l], i) => `<li role="option" aria-selected="${i === palSel}" data-i="${i}">${esc(l)}</li>`).join("")
      : `<li class="muted">No matching action</li>`;
  }
  function runPal(i) { const a = palItems[i]; if (!a) return; pal.close(); a[1](); }
  function openPal() { palIn.value = ""; palSel = 0; renderPal(); pal.showModal(); palIn.focus(); }
  palIn.addEventListener("input", () => { palSel = 0; renderPal(); });
  palIn.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") { palSel = (palSel + 1) % Math.max(1, palItems.length); renderPal(); e.preventDefault(); }
    if (e.key === "ArrowUp") { palSel = (palSel - 1 + palItems.length) % Math.max(1, palItems.length); renderPal(); e.preventDefault(); }
    if (e.key === "Enter") { runPal(palSel); e.preventDefault(); }
  });
  palList.addEventListener("click", (e) => { const li = e.target.closest("li[data-i]"); if (li) runPal(+li.dataset.i); });
  pal.addEventListener("click", (e) => { if (e.target === pal) pal.close(); });
  $("#palBtn").addEventListener("click", openPal);
  addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); pal.open ? pal.close() : openPal(); }
  });
})();
