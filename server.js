const http = require("http");
const fs = require("fs/promises");
const path = require("path");

const PORT = process.env.PORT || 3000;
const DB_DIR = path.join(__dirname, "database");
const DB_FILE = path.join(DB_DIR, "data.jsonl");

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { "Content-Type": "application/json" });
  res.end(JSON.stringify(payload));
}

function parseJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";

    req.on("data", (chunk) => {
      body += chunk;

      if (body.length > 1_000_000) {
        reject(new Error("Request body is too large."));
        req.destroy();
      }
    });

    req.on("end", () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch {
        reject(new Error("Request body must be valid JSON."));
      }
    });

    req.on("error", reject);
  });
}

function validatePayload(payload) {
  const keys = Object.keys(payload);
  const allowedKeys = ["img", "source"];
  const extraKeys = keys.filter((key) => !allowedKeys.includes(key));

  if (extraKeys.length > 0) {
    return `Only ${allowedKeys.join(" and ")} fields are allowed.`;
  }
 
  if (typeof payload.img !== "string" || typeof payload.source !== "string") {
    return "img and source are required string fields.";
  }

  return null;
}

async function saveRecord(payload) {
  const record = {
    img: payload.img,
    source: payload.source,
    createdAt: new Date().toISOString()
  };

  await fs.mkdir(DB_DIR, { recursive: true });
  await fs.appendFile(DB_FILE, `${JSON.stringify(record)}\n`, "utf8");

  return record;
}

async function getLatestRecords(limit = 10) {
  try {
    const fileContent = await fs.readFile(DB_FILE, "utf8");

    return fileContent
      .trim()
      .split("\n")
      .filter(Boolean)
      .slice(-limit)
      .reverse()
      .map((line) => JSON.parse(line));
  } catch (error) {
    if (error.code === "ENOENT") {
      return [];
    }

    throw error;
  }
}

const server = http.createServer(async (req, res) => {
  if (req.method === "GET" && req.url === "/health") {
    return sendJson(res, 200, { status: "ok" });
  }

  if (req.method === "GET" && req.url === "/api") {
    try {
      const data = await getLatestRecords();

      return sendJson(res, 200, {
        count: data.length,
        data
      });
    } catch {
      return sendJson(res, 500, { error: "Failed to read saved data." });
    }
  }

  if (req.method !== "POST" || req.url !== "/api") {
    return sendJson(res, 404, { error: "Route not found." });
  }

  try {
    const payload = await parseJsonBody(req);
    const validationError = validatePayload(payload);

    if (validationError) {
      return sendJson(res, 400, { error: validationError });
    }

    const record = await saveRecord(payload);

    return sendJson(res, 201, {
      message: "Data saved successfully.",
      data: record
    });
  } catch (error) {
    return sendJson(res, 400, { error: error.message });
  }
});

server.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
