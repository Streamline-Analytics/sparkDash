/**
 * GuardProbe — polls a streamline-guard (Nemotron 3.5 Decision 8B) HTTP sidecar.
 *
 * Endpoints:
 *   GET /health
 *   GET /metrics
 */
import { GUARD_PORT, GUARD_PROBE_TIMEOUT_MS } from "../config.js";
import { llmProbeHost } from "./llmHost.js";

function numOrNull(n) {
  const v = typeof n === "string" ? Number(n) : n;
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

export class GuardProbe {
  constructor(spark, port = GUARD_PORT) {
    this.spark = spark;
    this.port = Number(port) || GUARD_PORT;
  }

  setTarget(spark, port = GUARD_PORT) {
    this.spark = spark;
    this.port = Number(port) || GUARD_PORT;
  }

  dispose() {
    // Pure stateless HTTP fetch; nothing to tear down.
  }

  async _fetchJson(url) {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(GUARD_PROBE_TIMEOUT_MS),
      headers: { Accept: "application/json" },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }

  async probe() {
    const host = llmProbeHost(this.spark);
    const port = this.port;
    if (!host) {
      return { available: false, port, error: "no probe host" };
    }
    const base = `http://${host}:${port}`;
    try {
      const [health, metrics] = await Promise.all([
        this._fetchJson(`${base}/health`),
        this._fetchJson(`${base}/metrics`).catch(() => null),
      ]);
      if (!health || health.status !== "ok") {
        return {
          available: false,
          port,
          error: health?.error || "unhealthy",
        };
      }
      return {
        available: true,
        port,
        engine: typeof health.engine === "string" ? health.engine : "streamline-guard",
        model: typeof health.model === "string" ? health.model : "nemotron-3.5-decision-8b-nvfp4",
        maxSeqLen: numOrNull(health.max_seq_len),
        vramWeightsMB: numOrNull(health.vram_weights_mb),
        vramScratchMB: numOrNull(health.vram_scratch_mb),
        vramFreeMB: numOrNull(health.vram_free_mb),
        requestsTotal: numOrNull(metrics?.requests_total ?? health.requests_served) ?? 0,
        scanSafe: numOrNull(metrics?.scan_safe) ?? 0,
        scanFlag: numOrNull(metrics?.scan_flag) ?? 0,
        scanBlock: numOrNull(metrics?.scan_block) ?? 0,
        avgLatencyMs: numOrNull(metrics?.avg_latency_ms),
        uptimeSecs: numOrNull(metrics?.uptime_secs ?? health.uptime_secs),
        error: null,
      };
    } catch (err) {
      return {
        available: false,
        port,
        error: err?.message || "unreachable",
      };
    }
  }
}
