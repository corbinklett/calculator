import http from "http";
import { createReadStream, existsSync } from "fs";
import { networkInterfaces } from "os";
import { extname, join } from "path";
import { fileURLToPath } from "url";

const __dirname = fileURLToPath(new URL(".", import.meta.url));
const DIST_DIR = join(__dirname, "client", "dist");

const PORT = Number(process.env.PORT) || 3000;
const HOST = "0.0.0.0";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

const OPERATIONS = {
  square: {
    label: "Square (n²)",
    fn: (n) => n * n,
  },
  double: {
    label: "Double (2×)",
    fn: (n) => n * 2,
  },
  celsiusToFahrenheit: {
    label: "Celsius → Fahrenheit",
    fn: (n) => (n * 9) / 5 + 32,
  },
  tip: {
    label: "20% tip on amount",
    fn: (n) => n * 1.2,
  },
};

function isTailscaleOrCgnat(ip) {
  const [a, b] = ip.split(".").map(Number);
  return a === 100 && b >= 64 && b <= 127;
}

function isPrivateLan(ip) {
  const [a, b] = ip.split(".").map(Number);
  if (a === 10) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  return false;
}

function getLocalIPv4Addresses() {
  try {
    const lan = [];
    const vpn = [];
    for (const iface of Object.values(networkInterfaces())) {
      if (!iface) continue;
      for (const net of iface) {
        if (net.family !== "IPv4" || net.internal) continue;
        const ip = net.address;
        if (isTailscaleOrCgnat(ip)) {
          vpn.push(ip);
        } else if (isPrivateLan(ip)) {
          lan.push(ip);
        }
      }
    }
    return {
      lan: [...new Set(lan)],
      vpn: [...new Set(vpn)],
    };
  } catch {
    return { lan: [], vpn: [] };
  }
}

function calculate(value, operation) {
  const op = OPERATIONS[operation];
  if (!op) {
    throw new Error(`Unknown operation: ${operation}`);
  }

  const n = Number(value);
  if (!Number.isFinite(n)) {
    throw new Error("Value must be a valid number");
  }

  const result = op.fn(n);
  return {
    input: n,
    operation,
    operationLabel: op.label,
    result,
  };
}

function sendJson(res, status, body) {
  res.writeHead(status, {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
  });
  res.end(JSON.stringify(body));
}

async function readJsonBody(req) {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString("utf8");
  if (!raw) return {};
  return JSON.parse(raw);
}

function resolveStaticPath(pathname) {
  const safe = pathname.replace(/\.\./g, "");
  const filePath = join(DIST_DIR, safe);

  if (!filePath.startsWith(DIST_DIR)) {
    return join(DIST_DIR, "index.html");
  }

  if (existsSync(filePath) && !filePath.endsWith("/")) {
    return filePath;
  }

  return join(DIST_DIR, "index.html");
}

function serveStatic(req, res, pathname) {
  if (!existsSync(join(DIST_DIR, "index.html"))) {
    sendJson(res, 503, {
      error: "React app not built. Run: npm run build",
    });
    return;
  }

  const filePath = resolveStaticPath(pathname === "/" ? "/index.html" : pathname);
  const ext = extname(filePath);
  const type = MIME[ext] || "application/octet-stream";

  res.writeHead(200, { "Content-Type": type });
  createReadStream(filePath).pipe(res);
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);

  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    });
    res.end();
    return;
  }

  if (req.method === "GET" && url.pathname === "/health") {
    sendJson(res, 200, { ok: true });
    return;
  }
 // change
  if (req.method === "GET" && url.pathname === "/api/operations") {
    sendJson(
      res,
      200,
      Object.entries(OPERATIONS).map(([id, { label }]) => ({ id, label }))
    );
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/calculate") {
    try {
      const body = await readJsonBody(req);
      const data = calculate(body.value, body.operation);
      console.log(
        `[calc] ${data.operation}: ${data.input} → ${data.result} (${req.socket.remoteAddress})`
      );
      sendJson(res, 200, data);
    } catch (err) {
      const status = err instanceof SyntaxError ? 400 : 400;
      sendJson(res, status, { error: err.message });
    }
    return;
  }

  if (req.method === "GET" && !url.pathname.startsWith("/api")) {
    serveStatic(req, res, url.pathname);
    return;
  }

  sendJson(res, 404, { error: "Not found" });
});

server.listen(PORT, HOST, () => {
  const { lan, vpn } = getLocalIPv4Addresses();
  const built = existsSync(join(DIST_DIR, "index.html"));

  console.log("\nCHAOS CALCULATOR server running.\n");
  if (!built) {
    console.log("  ⚠  Run `npm run build` first to compile the React app.\n");
  }
  console.log(`  Local:   http://localhost:${PORT}`);
  if (lan.length > 0) {
    for (const ip of lan) {
      console.log(`  Wi‑Fi:   http://${ip}:${PORT}  ← use this from other devices`);
    }
  } else {
    console.log("\n  Could not detect Wi‑Fi IP. Run: ipconfig getifaddr en0");
    console.log(`  Then use: http://<that-ip>:${PORT}`);
  }
  for (const ip of vpn) {
    console.log(`  VPN:     http://${ip}:${PORT}  (Tailscale only)`);
  }
  console.log(`\nAPI: POST http://<wifi-ip>:${PORT}/api/calculate\n`);
});
