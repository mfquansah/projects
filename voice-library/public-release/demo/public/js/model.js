// Meaning search in the browser. The embedding model (all-MiniLM-L6-v2, quantised) and its runtime are served from this
// site, not from a third party, and run on the visitor's device. Your query text is never sent anywhere.
// It loads on demand (first search) because it is a download of roughly 30 MB; keyword search works without it.
import { attachEmbeddings } from "./search.js";

const status = { state: "idle", progress: 0, error: null };   // idle | loading | ready | error
const listeners = new Set();
let extractor = null, loading = null;
const emit = () => listeners.forEach((fn) => fn({ ...status }));

export const meaning = {
  get status() { return { ...status }; },
  subscribe(fn) { listeners.add(fn); fn({ ...status }); return () => listeners.delete(fn); },

  /** Start loading (once). Resolves to true when ready, false if it couldn't be loaded (keyword search still works). */
  load(index, library) {
    if (loading) return loading;
    status.state = "loading"; status.progress = 0; status.error = null; emit();
    loading = (async () => {
      try {
        const [lib, buf] = await Promise.all([
          import(new URL("../vendor/transformers.min.js", import.meta.url).href),
          fetch(new URL(`../data/${library.embedding.file}`, import.meta.url)).then((r) => { if (!r.ok) throw new Error(`embeddings ${r.status}`); return r.arrayBuffer(); }),
        ]);
        attachEmbeddings(index, new Float32Array(buf), library.embedding.dim);
        const { pipeline, env } = lib;
        env.allowRemoteModels = false; env.allowLocalModels = true;
        env.localModelPath = new URL("../models/", import.meta.url).href;
        env.backends.onnx.wasm.wasmPaths = new URL("../vendor/ort/", import.meta.url).href;
        env.backends.onnx.wasm.numThreads = 1;
        const files = new Map();
        extractor = await pipeline("feature-extraction", library.embedding.model, {
          quantized: true,
          progress_callback: (p) => {
            if (p.file && p.total) files.set(p.file, { loaded: p.loaded || 0, total: p.total });
            const all = [...files.values()], total = all.reduce((a, f) => a + f.total, 0), got = all.reduce((a, f) => a + f.loaded, 0);
            if (total) { status.progress = Math.min(1, got / total); emit(); }
          },
        });
        status.state = "ready"; status.progress = 1; emit();
        return true;
      } catch (e) {
        console.warn("Meaning search unavailable:", e);
        status.state = "error"; status.error = String(e.message || e); index.vecs = null; emit();
        return false;
      }
    })();
    return loading;
  },

  /** Embed a query (normalised). Throws if the model isn't ready. */
  async embed(text) {
    if (!extractor) throw new Error("Meaning search is not loaded.");
    const out = await extractor(text, { pooling: "mean", normalize: true });
    return Float32Array.from(out.data);
  },
};
