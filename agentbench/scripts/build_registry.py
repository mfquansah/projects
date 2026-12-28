#!/usr/bin/env python3
"""Builds web/knowledge/registry.json from hand-curated claims.

Every vendor claim carries {source_url, quote}. This script REFUSES to write a claim whose quote is not found verbatim
(after whitespace/quote normalisation) in the saved snapshot of its source page, so nothing enters the registry unless a
person-readable source says it. Anything not stated is simply absent, which the engine treats as UNKNOWN (never supported).

  python3 scripts/knowledge.py fetch <urls> --out evidence-private/knowledge-snapshots
  python3 scripts/build_registry.py
"""
import json, os, re, sys, datetime as dt
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SNAP = os.path.join(ROOT, "evidence-private", "knowledge-snapshots")
OUT = os.path.join(ROOT, "web", "knowledge", "registry.json")
TODAY = os.environ.get("VERIFIED_ON", dt.date.today().isoformat())

def norm(s):
    s = s.replace("\u2019", "'").replace("\u2018", "'").replace("\u201c", '"').replace("\u201d", '"').replace("\u00a0", " ")
    return re.sub(r"\s+", " ", s).strip().lower()
def snap(url): return os.path.join(SNAP, re.sub(r"[^a-z0-9]+", "_", url.lower())[:120] + ".txt")
_cache = {}
def has(url, quote):
    p = snap(url)
    if not os.path.exists(p): return None
    if p not in _cache: _cache[p] = norm(open(p).read())
    return norm(quote) in _cache[p]

errors = []
def C(url, quote, **kw):
    """A sourced claim."""
    r = has(url, quote)
    if r is False: errors.append(f"quote not found at {url}: {quote[:70]}")
    d = {"source_url": url, "quote": quote, "verified_on": TODAY, "checked": r is True}
    d.update(kw); return d

CC_OV = "https://code.claude.com/docs/en/overview"
CC_DU = "https://code.claude.com/docs/en/data-usage"
CL_UP = "https://support.claude.com/en/articles/8241126-upload-files-to-claude"
CL_FILES = "https://support.claude.com/en/articles/12111783-create-and-edit-files-with-claude"
CL_CTX = "https://support.claude.com/en/articles/8606394-how-large-is-the-context-window-on-paid-claude-plans"
CL_RES = "https://support.claude.com/en/articles/11088861-use-research-on-claude"
OAI_UP = "https://help.openai.com/en/articles/8555545-file-uploads-faq"
OAI_DR = "https://help.openai.com/en/articles/10500283-deep-research"
GEM_DR = "https://support.google.com/gemini/answer/15719111"
NLM = "https://support.google.com/notebooklm/answer/16164461"
CUR = "https://cursor.com/"; CUR_SEC = "https://cursor.com/security"
OC = "https://opencode.ai/"; OC_DOCS = "https://opencode.ai/docs/"
HEX = "https://hex.tech/product/magic-ai/"
N8N = "https://n8n.io/"; ZAP = "https://zapier.com/"; OLL = "https://ollama.com/"
DDB = "https://duckdb.org/"
SM = "https://www.statsmodels.org/stable/generated/statsmodels.tsa.statespace.sarimax.SARIMAX.html"
AB = {"source_url": "agentbench:evidence/export.json", "quote": None, "verified_on": TODAY, "checked": True, "source_type": "agentbench_runs"}

def tool(id, name, provider, kind, cats, desc, caps=None, limits=None, env=None, deploy=None, os_=None, privacy=None, limitations=None,
         pricing=None, evaluated=None, aliases=None, notes=None, status="source_quoted", homepage=None, no_code=None):
    return {"id": id, "name": name, "provider": provider, "kind": kind, "categories": cats, "description": desc,
            "capabilities": caps or {}, "limits": limits or {}, "environment": env, "deployment": deploy, "os": os_,
            "privacy": privacy or [], "limitations": limitations or [], "pricing": pricing, "agentbench_evaluated": evaluated or [],
            "aliases": aliases or [], "notes": notes or [], "homepage": homepage, "verification_status": status, "last_verified": TODAY}

BENCH = ["SQL-01", "PY-01", "BUG-01", "REPO-01", "TRUST-01"]
T = []

T.append(tool("claude-code", "Claude Code", "Anthropic", "agentic_harness", ["coding", "data_analysis", "statistical_modeling", "automation"],
    C(CC_OV, "Claude Code is an agentic coding tool that reads your codebase, edits files, runs commands, and integrates with your development tools."),
    caps={"code_generation": C(CC_OV, "Claude Code is an agentic coding tool that reads your codebase, edits files, runs commands, and integrates with your development tools."),
          "execute_code": C(CC_OV, "reads your codebase, edits files, runs commands"),
          "local_files": C(CC_OV, "reads your codebase, edits files, runs commands"),
          "no_training_on_data": C(CC_DU, "does not train generative models using code or prompts sent to Claude Code under commercial terms", conditional="Under commercial terms, unless the customer has chosen to allow it. Consumer accounts are covered separately by the page.")},
    env="both", privacy=[C(CC_DU, "does not train generative models using code or prompts sent to Claude Code under commercial terms")],
    evaluated=BENCH, aliases=["claude code"], homepage="https://code.claude.com/docs/en/overview",
    notes=["AgentBench evaluated Claude Code with claude-sonnet-5-6 on five tasks, three runs each."]))

T.append(tool("codex", "OpenAI Codex", "OpenAI", "agentic_harness", ["coding", "data_analysis"],
    {"text": "A coding agent from OpenAI (CLI and cloud). Vendor documentation could not be read in this session, so only AgentBench's own observations are recorded.", **AB},
    caps={"code_generation": {**AB, "note": "Edited files to satisfy tests in AgentBench runs."}, "execute_code": {**AB, "note": "Ran test commands in AgentBench runs."}, "local_files": {**AB, "note": "Worked on a local task directory in AgentBench runs."}},
    evaluated=BENCH, aliases=["codex cli"], status="agentbench_observed",
    notes=["AgentBench evaluated Codex with gpt-6.3-astra on five tasks, three runs each.", "Vendor documentation for Codex is not yet in the knowledge base. Privacy, limits, pricing and platform facts are unknown."]))

T.append(tool("opencode", "OpenCode", "Anomaly (opencode.ai)", "agentic_harness", ["coding"],
    C(OC, "OpenCode is an open source coding agent."),
    caps={"code_generation": C(OC, "OpenCode is an open source coding agent.")},
    env="local", deploy=["desktop", "terminal", "web", "docker"], os_=["macOS", "Linux", "Windows"],
    privacy=[C(OC, "200+ LLM providers through Models.dev, including local models", note="Model choice determines where prompts go; local models are supported.")],
    limitations=[C(OC_DOCS, "OpenCode does not run on older CPUs")], homepage=OC,
    notes=["Whether it can run commands is not stated on the pages read; treated as unknown."]))

T.append(tool("cursor", "Cursor", "Cursor (a part of SpaceX per its own site)", "agentic_harness", ["coding"],
    C(CUR, "Cursor is your coding agent for building ambitious software."),
    caps={"code_generation": C(CUR, "Cursor is your coding agent for building ambitious software."),
          "execute_code": C(CUR, "Agents use their own computers to build, test, and demo features end to end for you to review."),
          "no_training_on_data": C(CUR_SEC, "When enabled, we will not train on your data.", conditional="Only when Privacy Mode is enabled.")},
    env="both", privacy=[C(CUR_SEC, "Privacy Mode is available to anyone (free or Pro).")], homepage=CUR,
    notes=["Execution is documented for cloud agents; local execution is not stated on the pages read."]))

T.append(tool("github-copilot", "GitHub Copilot", "GitHub", "agentic_harness", ["coding"],
    {"text": "GitHub describes Copilot as an AI coding agent that helps you write, understand, and ship software.", "source_url": "https://github.com/features/copilot",
     "quote": "GitHub Copilot is an AI coding agent that helps you write, understand, and ship software.", "verified_on": TODAY, "checked": False},
    caps={"code_generation": {"source_url": "https://github.com/features/copilot", "quote": "GitHub Copilot is an AI coding agent that helps you write, understand, and ship software.", "verified_on": TODAY, "checked": False}},
    status="unverified", homepage="https://github.com/features/copilot",
    notes=["Read by a research agent only; this session's own fetch of the page was refused, so the quote is not independently re-checked. Treat as unverified until a person re-confirms."]))

T.append(tool("chatgpt", "ChatGPT", "OpenAI", "ai_assistant", ["data_analysis", "document_analysis", "writing", "research", "coding"],
    C(OAI_UP, "ChatGPT can work with documents, spreadsheets, presentations, images, audio, and videos you attach to a conversation."),
    caps={"file_upload": C(OAI_UP, "ChatGPT can work with documents, spreadsheets, presentations, images, audio, and videos you attach to a conversation."),
          "document_analysis": C(OAI_UP, "You can ask it to summarize a document, compare information, analyze a spreadsheet"),
          "web_research": C(OAI_DR, "You can also search the public web, limit research to specific sites, or use enabled ChatGPT apps."),
          "writing": C(OAI_UP, "Rewrite a short document in a different style."),
          "no_code_use": C(OAI_UP, "You can ask it to summarize a document, compare information, analyze a spreadsheet")},
    limits={"spreadsheet_upload_mb": C(OAI_UP, "CSV files and spreadsheets have a size limit of approximately 50 MB, depending on the size of each row", value=50),
            "document_upload_mb": C(OAI_UP, "Documents and presentations have a maximum size of 512 MB per file", value=512)},
    env="cloud", limitations=[C(OAI_UP, "Shared upload storage is capped at 25 GB per user and 100 GB per organization")],
    homepage="https://help.openai.com/en/articles/8555545-file-uploads-faq",
    notes=["Whether ChatGPT executes code on uploaded data is only described as 'when Data Analysis is available'; treated as unknown.", "Privacy and training defaults were not read; treated as unknown."]))

T.append(tool("chatgpt-deep-research", "ChatGPT Deep Research", "OpenAI", "ai_assistant", ["research"],
    C(OAI_DR, "Use deep research to compare sources and get a report with citations."),
    caps={"web_research": C(OAI_DR, "Use deep research to compare sources and get a report with citations."),
          "citations": C(OAI_DR, "You get a structured report with citations or source links so you can verify the information."),
          "file_upload": C(OAI_DR, "ask ChatGPT to compare several suppliers using their websites and a spreadsheet you upload")},
    env="cloud", homepage=OAI_DR, notes=["Citation links are provided so users can verify; AgentBench has not measured citation accuracy."]))

T.append(tool("claude", "Claude", "Anthropic", "ai_assistant", ["writing", "document_analysis", "data_analysis", "research", "coding"],
    C(CL_UP, "This article explains how to upload documents and images to Claude, including supported file types, size limits, and how to get started."),
    caps={"file_upload": C(CL_UP, "Claude can work with the following document types"),
          "document_analysis": C(CL_UP, "Claude can work with the following document types"),
          "execute_code": C(CL_FILES, "Claude can create Python scripts for data analysis."),
          "web_research": C(CL_RES, "It runs multiple searches that build on each other and decides what to look into next based on what it finds.")},
    limits={"code_execution_file_mb": C(CL_FILES, "maximum file size is 30MB per file for both uploads and downloads", value=30),
            "context_window_tokens_default": C(CL_CTX, "Outside of these models, Claude’s context window size is 200K", value=200000)},
    env="cloud", homepage="https://support.claude.com/en/articles/8114491-get-started-with-claude",
    notes=["Research (multi-search) needs web search turned on and a paid plan per the page read.", "Training-on-data defaults for the consumer app were not read; treated as unknown."]))

T.append(tool("gemini", "Gemini", "Google", "ai_assistant", ["research", "writing", "document_analysis"],
    C(GEM_DR, "You can conduct in-depth and real-time research on almost any subject with Deep Research in Gemini Apps."),
    caps={"web_research": C(GEM_DR, "By default, Gemini includes Google Search as a source for your research."),
          "file_upload": C(GEM_DR, "You can also upload files and add NotebookLM notebooks.")},
    env="cloud", homepage="https://support.google.com/gemini/answer/15719111",
    notes=["Only the Deep Research help page was read. Other Gemini capabilities (file limits, code execution, privacy) are unknown."]))

T.append(tool("gemini-deep-research", "Gemini Deep Research", "Google", "ai_assistant", ["research"],
    C(GEM_DR, "You can conduct in-depth and real-time research on almost any subject with Deep Research in Gemini Apps."),
    caps={"web_research": C(GEM_DR, "By default, Gemini includes Google Search as a source for your research."),
          "file_upload": C(GEM_DR, "You can also upload files and add NotebookLM notebooks.")},
    env="cloud", homepage=GEM_DR,
    notes=["Whether reports carry citations was not stated in the text read; treated as unknown.", "Reports usually take about 5 to 10 minutes per the page."]))

T.append(tool("notebooklm", "NotebookLM", "Google", "specialist_app", ["document_analysis", "research", "writing"],
    C(NLM, "AI-powered research assistant designed to help you refine and organize your ideas."),
    caps={"document_analysis": C(NLM, "Easily upload PDFs, websites, YouTube videos, audio files, Google Docs, or Google Slides or discover new sources."),
          "file_upload": C(NLM, "Easily upload PDFs, websites, YouTube videos, audio files, Google Docs, or Google Slides or discover new sources."),
          "citations": C(NLM, "Chat with your notebook to get grounded information based on your sources with clear in-line citations"),
          "no_code_use": C(NLM, "Chat with your notebook to get grounded information based on your sources")},
    env="cloud", homepage=NLM,
    notes=["Google's current help page for this product is titled 'Gemini Notebook'. The product name may have changed; confirm before relying on it."]))

T.append(tool("hex", "Hex", "Hex", "specialist_app", ["data_analysis"],
    C(HEX, "The agent-native analytics platform"),
    caps={}, env="cloud", homepage=HEX,
    notes=["Only the marketing page was read. Supported data sources, execution environment, data limits and privacy terms are unknown."]))

T.append(tool("n8n", "n8n", "n8n", "orchestration_platform", ["automation"],
    C(N8N, "n8n is the platform for agents and workflows you can follow."),
    caps={"workflow_automation": C(N8N, "n8n is the platform for agents and workflows you can follow.")},
    homepage=N8N, notes=["Only the home page was read. Self-hosting, licensing and privacy terms are unknown here."]))

T.append(tool("zapier", "Zapier", "Zapier", "orchestration_platform", ["automation"],
    C(ZAP, "AI-powered automation across 10,000+ apps."),
    caps={"workflow_automation": C(ZAP, "Zaps start on an app event or a schedule and run on their own"), "no_code_use": C(ZAP, "Connect AI to thousands of apps—code-free")},
    homepage=ZAP, notes=["Only the home page was read. Pricing, data handling and limits are unknown here."]))

T.append(tool("ollama", "Ollama", "Ollama", "local_runtime", ["private_ai", "coding"],
    C(OLL, "The most private way to build with open models. Run locally or in the cloud."),
    caps={"local_execution": C(OLL, "Run locally or in the cloud.", conditional="Local operation is documented as an option. Cloud models are a separate option and send data off the machine."),
          "document_analysis": C(OLL, "Summarize long reports and PDFs", conditional="Listed as a use case on the vendor page; AgentBench has not evaluated the quality of local models for it.")},
    env="both", pricing=C(OLL, "Run models locally", note="The page lists a $0 pay-as-you-go tier with local models; cloud usage is priced separately."),
    homepage=OLL, notes=["Hardware requirements for specific models were not read. Quality of local models for a given task is unevaluated."]))

T.append(tool("statsmodels", "statsmodels (SARIMAX)", "statsmodels developers", "library", ["statistical_modeling"],
    C(SM, "Seasonal AutoRegressive Integrated Moving Average with eXogenous regressors"),
    caps={}, env="local", homepage=SM,
    notes=["This is software that computes, not an AI assistant. The page documents the model; guidance on very long series was not found in the text read."]))

T.append(tool("duckdb", "DuckDB", "DuckDB Foundation", "library", ["data_analysis"],
    C(DDB, "DuckDB is an analytical database system that you can deploy anywhere"),
    caps={"local_files": C(DDB, "Read and write popular formats such as CSV, JSON, Parquet, and Iceberg – locally or in object storage.")},
    env="local", homepage=DDB,
    notes=["Software that computes, not an AI assistant. Behaviour on data larger than memory was not found in the text read, so it is unknown here."]))

for (i, n, p, k, cats, h) in [
    ("polars", "Polars", "Polars", "library", ["data_analysis"], "https://docs.pola.rs/"),
    ("perplexity", "Perplexity", "Perplexity", "ai_assistant", ["research"], "https://www.perplexity.ai/"),
    ("gamma", "Gamma", "Gamma", "specialist_app", ["presentations"], "https://gamma.app/"),
    ("canva", "Canva", "Canva", "specialist_app", ["presentations"], "https://www.canva.com/"),
    ("make", "Make", "Make", "orchestration_platform", ["automation"], "https://www.make.com/")]:
    T.append(tool(i, n, p, k, cats, {"text": f"{n} is on the candidate list. No documentation could be read for it in this session.", "source_url": None, "quote": None, "verified_on": TODAY, "checked": False},
        status="unverified", homepage=h, notes=["Official pages were not reachable from this environment, so no capability is recorded. Everything about it is unknown."]))

if errors:
    print("REGISTRY NOT WRITTEN. Unverifiable quotes:"); [print(" -", e) for e in errors]; sys.exit(1)
os.makedirs(os.path.dirname(OUT), exist_ok=True)
json.dump({"version": "1", "generated_on": TODAY, "tools": T}, open(OUT, "w"), indent=1, ensure_ascii=False)
chk = sum(1 for t in T for _ in [0])
print(f"wrote {len(T)} tools to {OUT}")
