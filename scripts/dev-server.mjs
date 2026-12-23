import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { GET as mentorGET, POST as mentorPOST } from "../api/mentor.js";
import { GET as voiceGET, POST as voicePOST } from "../api/voice-access.js";
import { POST as ttsPOST } from "../api/tts.js";

const ROOT = path.resolve(import.meta.dirname, "..");
const PUB = path.join(ROOT, "public");
const PORT = Number(process.env.PORT || 8413);

// Load .env.local safely into server process.env (never exposed to static public/)
const envLocalPath = path.join(ROOT, ".env.local");
if (fs.existsSync(envLocalPath)) {
  for (const line of fs.readFileSync(envLocalPath, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.+?)\s*$/);
    if (match && !process.env[match[1]]) {
      process.env[match[1]] = match[2];
    }
  }
}

const MIME = {
  ".html": "text/html;charset=utf-8",
  ".css": "text/css;charset=utf-8",
  ".js": "application/javascript;charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".woff2": "font/woff2",
  ".json": "application/json;charset=utf-8",
  ".svg": "image/svg+xml"
};

const server = http.createServer(async (req, res) => {
  try {
    const urlObj = new URL(req.url || "/", `http://${req.headers.host || `localhost:${PORT}`}`);

    if (urlObj.pathname === "/api/mentor" || urlObj.pathname === "/api/voice-access" || urlObj.pathname === "/api/tts") {
      const headers = new Headers();
      for (const [k, v] of Object.entries(req.headers)) {
        if (Array.isArray(v)) headers.set(k, v.join(", "));
        else if (typeof v === "string") headers.set(k, v);
      }

      let bodyBuf = undefined;
      if (req.method !== "GET" && req.method !== "HEAD") {
        const chunks = [];
        for await (const chunk of req) chunks.push(chunk);
        bodyBuf = Buffer.concat(chunks);
      }

      const webReq = new Request(urlObj.toString(), {
        method: req.method,
        headers,
        body: bodyBuf
      });

      let webResp;
      if (urlObj.pathname === "/api/mentor") {
        webResp =
          req.method === "GET"
            ? await mentorGET(webReq)
            : req.method === "POST"
            ? await mentorPOST(webReq)
            : new Response(JSON.stringify({ error: "Method Not Allowed" }), { status: 405 });
      } else if (urlObj.pathname === "/api/voice-access") {
        webResp =
          req.method === "GET"
            ? await voiceGET(webReq)
            : req.method === "POST"
            ? await voicePOST(webReq)
            : new Response(JSON.stringify({ error: "Method Not Allowed" }), { status: 405 });
      } else {
        webResp =
          req.method === "POST"
            ? await ttsPOST(webReq)
            : new Response(JSON.stringify({ error: "Method Not Allowed" }), { status: 405 });
      }

      const outHeaders = {};
      webResp.headers.forEach((val, key) => {
        outHeaders[key] = val;
      });
      res.writeHead(webResp.status, outHeaders);
      const buf = Buffer.from(await webResp.arrayBuffer());
      res.end(buf);
      return;
    }

    let pathname = decodeURIComponent(urlObj.pathname);
    if (pathname === "/") pathname = "/index.html";
    const fp = path.resolve(PUB, "." + pathname);
    if (!fp.startsWith(path.resolve(PUB)) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) {
      res.writeHead(404, { "Content-Type": "text/plain;charset=utf-8" });
      res.end("Not found");
      return;
    }

    res.writeHead(200, {
      "Content-Type": MIME[path.extname(fp)] || "application/octet-stream"
    });
    fs.createReadStream(fp).pipe(res);
  } catch (err) {
    res.writeHead(500, { "Content-Type": "application/json;charset=utf-8" });
    res.end(JSON.stringify({ error: "Internal Server Error" }));
  }
});

server.listen(PORT, () => {
  console.log(`Antigravity Academy FR dev server (Static + /api/mentor) ready on http://localhost:${PORT}`);
});
