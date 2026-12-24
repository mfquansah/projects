import catalog from "@/shared/catalog.json";
export type Priority = "accuracy" | "speed" | "cost" | "reliability" | "safety";
export const CATALOG = catalog as { capabilities: { id: string; label: string; task: string; description: string }[]; uncovered: string[]; priorities: Priority[]; deliverables: string[]; limits: { max_input_chars: number; max_list: number; max_label_chars: number } };
export const PRIORITIES: { id: Priority; label: string }[] = [{ id: "accuracy", label: "Accuracy" }, { id: "speed", label: "Speed" }, { id: "cost", label: "Cost efficiency" }, { id: "reliability", label: "Reliability" }, { id: "safety", label: "Safety" }];
export const TASK_IDS = CATALOG.capabilities.map((c) => c.task);
export const capForTask = (t: string) => CATALOG.capabilities.find((c) => c.task === t);
