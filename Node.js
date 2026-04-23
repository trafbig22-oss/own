// api/relay.js
const AUTH_KEY = "Aezakmiaaa.1";  // همان کلید خودتان

const SKIP_HEADERS = {
  host: 1, connection: 1, "content-length": 1,
  "transfer-encoding": 1, "proxy-connection": 1, "proxy-authorization": 1,
};

export default async function handler(req, res) {
  try {
    if (req.method !== "POST") {
      return _json(res, { e: "method not allowed" }, 405);
    }
    const body = req.body;
    if (body.k !== AUTH_KEY) return _json(res, { e: "unauthorized" }, 403);

    if (Array.isArray(body.q)) {
      const results = await _doBatch(body.q);
      return _json(res, { q: results });
    } else {
      const result = await _doSingle(body);
      return _json(res, result);
    }
  } catch (err) {
    return _json(res, { e: String(err) }, 500);
  }
}

async function _doSingle(req) {
  if (!req.u || typeof req.u !== "string" || !req.u.match(/^https?:\/\//i)) {
    return { e: "bad url" };
  }
  const opts = _buildOpts(req);
  const resp = await fetch(req.u, opts);
  const buffer = await resp.arrayBuffer();
  const base64 = Buffer.from(buffer).toString("base64");
  const headers = {};
  resp.headers.forEach((v, k) => { headers[k] = v; });
  return {
    s: resp.status,
    h: headers,
    b: base64,
  };
}

async function _doBatch(items) {
  const results = [];
  for (const item of items) {
    if (!item.u || typeof item.u !== "string" || !item.u.match(/^https?:\/\//i)) {
      results.push({ e: "bad url" });
    } else {
      const opts = _buildOpts(item);
      try {
        const resp = await fetch(item.u, opts);
        const buffer = await resp.arrayBuffer();
        const base64 = Buffer.from(buffer).toString("base64");
        const headers = {};
        resp.headers.forEach((v, k) => { headers[k] = v; });
        results.push({ s: resp.status, h: headers, b: base64 });
      } catch (err) {
        results.push({ e: err.message });
      }
    }
  }
  return results;
}

function _buildOpts(req) {
  const headers = new Headers();
  if (req.h && typeof req.h === "object") {
    for (const [k, v] of Object.entries(req.h)) {
      if (!SKIP_HEADERS[k.toLowerCase()]) {
        headers.set(k, v);
      }
    }
  }
  const opts = {
    method: req.m || "GET",
    headers,
    redirect: req.r !== false ? "follow" : "manual",
  };
  if (req.b) {
    opts.body = Buffer.from(req.b, "base64");
    if (req.ct) headers.set("Content-Type", req.ct);
  }
  return opts;
}

function _json(res, data, status = 200) {
  return res.status(status).json(data);
}
