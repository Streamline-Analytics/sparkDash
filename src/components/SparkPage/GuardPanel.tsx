import type { GuardMetrics } from "../../api/types";
import { Panel } from "../ui/Panel";
import { Tag } from "../ui/Tag";
import { MemoryIcon } from "../ui/icons";

interface GuardPanelProps {
  guard: GuardMetrics | null;
  dashboardUrl: string | null;
  className?: string;
}

function fmtGb(mb: number | null | undefined): string {
  if (mb == null || !Number.isFinite(mb)) return "—";
  return `${(mb / 1024).toFixed(1)} GB`;
}

function fmtUptime(secs: number | null | undefined): string {
  if (secs == null || !Number.isFinite(secs)) return "—";
  const d = Math.floor(secs / 86400);
  const h = Math.floor((secs % 86400) / 3600);
  const m = Math.floor((secs % 3600) / 60);
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

export function GuardPanel({ guard, dashboardUrl, className }: GuardPanelProps) {
  const online = Boolean(guard?.available);
  const totalVram =
    guard?.vramWeightsMB != null && guard?.vramScratchMB != null
      ? guard.vramWeightsMB + guard.vramScratchMB
      : null;

  return (
    <Panel
      title="Streamline Guard (Nemotron)"
      hint={guard?.model ?? "nemotron-3.5-decision-8b-nvfp4"}
      icon={<MemoryIcon />}
      className={className}
      bodyClassName="sp-stack"
      actions={
        <div className="flex items-center gap-2">
          <Tag tone={online ? "good" : "bad"}>{online ? "Online" : "Offline"}</Tag>
          {online && dashboardUrl ? (
            <a
              href={dashboardUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn--sm"
              style={{ textDecoration: "none" }}
            >
              Dashboard ↗
            </a>
          ) : null}
        </div>
      }
    >
      {!online && guard?.error ? (
        <p className="sp-callout sp-callout--bad">{guard.error}</p>
      ) : null}

      <div className="sp-list">
        <Row label="Model" value={guard?.model ?? "—"} tabular />
        <Row
          label="VRAM"
          value={
            totalVram != null
              ? `${fmtGb(totalVram)} (${fmtGb(guard?.vramWeightsMB)} weights · ${fmtGb(guard?.vramScratchMB)} scratch)`
              : "—"
          }
          tabular
        />
        <Row label="Scans (session)" value={online ? String(guard?.requestsTotal ?? 0) : "—"} tabular />
        <Row
          label="Blocked"
          value={online ? String(guard?.scanBlock ?? 0) : "—"}
          tabular
          danger={Boolean(online && (guard?.scanBlock ?? 0) > 0)}
        />
        <Row label="Flagged" value={online ? String(guard?.scanFlag ?? 0) : "—"} tabular />
        <Row label="Safe" value={online ? String(guard?.scanSafe ?? 0) : "—"} tabular />
        <Row
          label="Avg latency"
          value={
            online && guard?.avgLatencyMs != null && guard.avgLatencyMs > 0
              ? `${guard.avgLatencyMs.toFixed(1)} ms`
              : "—"
          }
          tabular
        />
        <Row label="Uptime" value={online ? fmtUptime(guard?.uptimeSecs) : "—"} tabular />
      </div>
    </Panel>
  );
}

function Row({
  label,
  value,
  tabular,
  danger,
}: {
  label: string;
  value: string;
  tabular?: boolean;
  danger?: boolean;
}) {
  return (
    <div className="sp-list-row">
      <span className="sp-muted">{label}</span>
      <span className={`sp-clip ${tabular ? "mono" : ""} ${danger ? "text-danger" : "text-text"}`}>
        {value}
      </span>
    </div>
  );
}
