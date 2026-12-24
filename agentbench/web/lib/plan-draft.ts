export function unsupportedPlan(text: string) {
  return { title: text.trim().slice(0, 200), steps: [
    "Define what a correct result looks like for this task, and which mistakes would matter most.",
    "Build a small set of synthetic, representative inputs (no real or sensitive data) and independent checks the agent cannot see.",
    "Choose the candidate tools and configurations to compare, with the same instructions and limits for each.",
    "Run each tool at least 3 times per task in a fresh, isolated workspace, and record time, tool use and any cost the tool reports.",
    "Review the evidence and redact it before anything is published; report failures and excluded attempts too."],
    note: "This is a draft plan. Nothing has been run, and this site cannot run an evaluation. Running one is a separate, owner-approved step with a spend cap." };
}
