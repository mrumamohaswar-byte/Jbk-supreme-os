const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const DB_FILE = path.join(__dirname, "db.json");
const SYNC_TOKEN = process.env.SYNC_TOKEN || "CHANGE_THIS_SECRET_TOKEN";

app.use(cors());
app.use(express.json({ limit: "25mb" }));

function readDB() {
  if (!fs.existsSync(DB_FILE)) {
    const initial = { users: null, resetRequests: [], sites: {} };
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2));
    return initial;
  }
  return JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
}

function writeDB(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

app.get("/api/health", (req, res) => {
  res.json({ ok: true, time: new Date().toISOString() });
});

app.get("/api/sync", (req, res) => {
  if (req.headers["x-sync-token"] !== SYNC_TOKEN) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  res.json(readDB());
});

app.post("/api/sync", (req, res) => {
  if (req.headers["x-sync-token"] !== SYNC_TOKEN) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  const current = readDB();
  const incoming = req.body || {};

  if (incoming.users) current.users = incoming.users;
  if (Array.isArray(incoming.resetRequests)) {
    current.resetRequests = incoming.resetRequests;
  }
  if (incoming.sites && typeof incoming.sites === "object") {
    current.sites = { ...current.sites, ...incoming.sites };
  }

  writeDB(current);
  res.json({ ok: true, syncedAt: new Date().toISOString() });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`SiteManager Server live on port ${PORT}`);
});
