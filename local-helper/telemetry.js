/**
 * MirrorCanvas Real-Time Application Observability Engine
 * Tracks 100% real HTTP requests, errors, latency (Avg & P95), and active clients/devices.
 * Zero hardcoded or simulated metrics.
 */

const WINDOW_1M_MS = 60 * 1000;
const WINDOW_ACTIVE_MS = 2 * 60 * 1000;
const MAX_EVENTS_HISTORY = 2000;
const MAX_RECENT_LOG = 60;
const MAX_RECENT_ERRORS = 25;

class ObservabilityStore {
  constructor() {
    this.startedAt = Date.now();
    this.events = []; // { ts, kind, route, method, status, durationMs, isError, clientId, detail }
    this.recentLog = [];
    this.recentErrors = [];
    this.activeClients = new Map(); // clientId -> { clientId, userAgent, lastSeenAt, lastAction, requestCount }
    this.sseClients = new Set();
    this._broadcastTimer = null;

    // Periodic tick so sliding 1-min RPM and active-device windows decay naturally in real time
    setInterval(() => {
      this._pruneOldEvents();
      if (this.sseClients.size > 0) {
        this.broadcastNow();
      }
    }, 2000).unref();
  }

  _pruneOldEvents() {
    const cutoff = Date.now() - 12 * 60 * 1000; // keep 12 minutes for 10-min chart
    while (this.events.length > 0 && (this.events[0].ts < cutoff || this.events.length > MAX_EVENTS_HISTORY)) {
      this.events.shift();
    }
    const activeCutoff = Date.now() - WINDOW_ACTIVE_MS;
    for (const [id, info] of this.activeClients.entries()) {
      if (info.lastSeenAt < activeCutoff) {
        this.activeClients.delete(id);
      }
    }
  }

  touchClient(clientId, { userAgent = "", action = "heartbeat" } = {}) {
    const cleanId = String(clientId || "anonymous-client").slice(0, 64);
    const prev = this.activeClients.get(cleanId);
    this.activeClients.set(cleanId, {
      clientId: cleanId,
      userAgent: userAgent ? String(userAgent).slice(0, 120) : prev?.userAgent || "MirrorCanvas Client",
      lastSeenAt: Date.now(),
      lastAction: String(action || prev?.lastAction || "active").slice(0, 80),
      requestCount: (prev?.requestCount || 0) + (action === "heartbeat" ? 0 : 1)
    });
  }

  record({
    kind = "http",
    route = "/",
    method = "GET",
    status = 200,
    durationMs = 0,
    isError = false,
    clientId = "local-client",
    userAgent = "",
    detail = ""
  }) {
    const ts = Date.now();
    const dur = Number.isFinite(Number(durationMs)) ? Math.max(0, Number(Number(durationMs).toFixed(2))) : 0;
    const errFlag = Boolean(isError || Number(status) >= 400);

    const entry = {
      id: `${ts}-${Math.random().toString(36).slice(2, 7)}`,
      ts,
      timestamp: new Date(ts).toISOString(),
      kind,
      route: String(route || "/").slice(0, 120),
      method: String(method || "GET").slice(0, 12),
      status: Number(status) || (errFlag ? 500 : 200),
      durationMs: dur,
      isError: errFlag,
      clientId: String(clientId || "local-client").slice(0, 64),
      detail: String(detail || "").slice(0, 220)
    };

    this.events.push(entry);
    this.recentLog.unshift(entry);
    if (this.recentLog.length > MAX_RECENT_LOG) this.recentLog.length = MAX_RECENT_LOG;

    if (errFlag) {
      this.recentErrors.unshift(entry);
      if (this.recentErrors.length > MAX_RECENT_ERRORS) this.recentErrors.length = MAX_RECENT_ERRORS;
    }

    this.touchClient(entry.clientId, {
      userAgent,
      action: `${entry.method} ${entry.route}`
    });

    this._pruneOldEvents();
    this.scheduleBroadcast();
    return entry;
  }

  scheduleBroadcast() {
    if (this.sseClients.size === 0 || this._broadcastTimer) return;
    this._broadcastTimer = setTimeout(() => {
      this._broadcastTimer = null;
      this.broadcastNow();
    }, 80);
  }

  broadcastNow() {
    if (this.sseClients.size === 0) return;
    const payload = `data: ${JSON.stringify(this.getMetricsSnapshot())}\n\n`;
    for (const res of this.sseClients) {
      try {
        res.write(payload);
      } catch (_) {
        this.sseClients.delete(res);
      }
    }
  }

  addSseClient(res) {
    this.sseClients.add(res);
    try {
      res.write(`data: ${JSON.stringify(this.getMetricsSnapshot())}\n\n`);
    } catch (_) {
      this.sseClients.delete(res);
    }
  }

  removeSseClient(res) {
    this.sseClients.delete(res);
  }

  getMetricsSnapshot() {
    const now = Date.now();
    this._pruneOldEvents();

    const totalRequests = this.events.length;
    const oneMinAgo = now - WINDOW_1M_MS;
    const recent1m = this.events.filter((e) => e.ts >= oneMinAgo);
    const requestsPerMinute = recent1m.length;

    const failedEvents = this.events.filter((e) => e.isError);
    const errorCount = failedEvents.length;
    const errorRatePct = totalRequests > 0 ? Number(((errorCount / totalRequests) * 100).toFixed(2)) : 0;

    // Compute Avg and P95 latency over recorded durations (preferring HTTP/timed events if present)
    const timed = this.events.filter((e) => e.durationMs > 0 || e.kind === "http");
    const durations = timed.map((e) => e.durationMs).sort((a, b) => a - b);
    const avgLatencyMs =
      durations.length > 0
        ? Number((durations.reduce((acc, v) => acc + v, 0) / durations.length).toFixed(1))
        : 0;
    const p95LatencyMs =
      durations.length > 0 ? durations[Math.min(durations.length - 1, Math.ceil(0.95 * durations.length) - 1)] : 0;

    // Last 10 1-minute buckets for real-time traffic & error chart
    const minuteBuckets = [];
    for (let i = 9; i >= 0; i--) {
      const bucketEnd = now - i * WINDOW_1M_MS;
      const bucketStart = bucketEnd - WINDOW_1M_MS;
      const slice = this.events.filter((e) => e.ts > bucketStart && e.ts <= bucketEnd);
      const errs = slice.filter((e) => e.isError).length;
      const durs = slice.filter((e) => e.durationMs > 0 || e.kind === "http").map((e) => e.durationMs);
      const avgLat = durs.length > 0 ? Number((durs.reduce((a, b) => a + b, 0) / durs.length).toFixed(1)) : 0;
      const labelDate = new Date(bucketEnd);
      const label = labelDate.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      minuteBuckets.push({
        label,
        count: slice.length,
        errors: errs,
        avgLatencyMs: avgLat
      });
    }

    const activeDevices = [...this.activeClients.values()]
      .sort((a, b) => b.lastSeenAt - a.lastSeenAt)
      .map((c) => ({
        clientId: c.clientId,
        userAgent: c.userAgent,
        lastAction: c.lastAction,
        requestCount: c.requestCount,
        lastSeenAgoSec: Math.max(0, Math.round((now - c.lastSeenAt) / 1000))
      }));

    return {
      uptimeSec: Math.max(0, Math.round((now - this.startedAt) / 1000)),
      generatedAt: new Date(now).toISOString(),
      traffic: {
        requestsPerMinute,
        totalRequestsWindow: totalRequests,
        minuteBuckets
      },
      errors: {
        errorCount,
        errorRatePct,
        recentErrors: this.recentErrors.slice(0, 12)
      },
      latency: {
        avgLatencyMs,
        p95LatencyMs,
        sampleCount: durations.length
      },
      activeUsers: {
        activeCount: activeDevices.length,
        devices: activeDevices
      },
      recentLogs: this.recentLog.slice(0, 40)
    };
  }
}

module.exports = { ObservabilityStore };
