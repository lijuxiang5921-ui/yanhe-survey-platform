/**
 * 言和组织调研 — 服务端
 * 存储：JSON 文件（无需编译原生模块，Render / 本地均可）
 */
const express = require("express");
const path = require("path");
const fs = require("fs");
const session = require("express-session");
const cors = require("cors");
const XLSX = require("xlsx");

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.join(__dirname, "data");
const DATA_FILE = path.join(DATA_DIR, "records.json");

const ADMIN_USER = process.env.ADMIN_USERNAME || "admin";
const ADMIN_PASS = process.env.ADMIN_PASSWORD || "Admin@123456";
const SESSION_SECRET = process.env.SESSION_SECRET || "yanhe-survey-dev-secret-change-in-prod";

function ensureDataFile() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, "[]", "utf8");
}

function readRecords() {
  ensureDataFile();
  try {
    const raw = fs.readFileSync(DATA_FILE, "utf8");
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function writeRecords(records) {
  ensureDataFile();
  fs.writeFileSync(DATA_FILE, JSON.stringify(records, null, 2), "utf8");
}

const app = express();
app.set("trust proxy", 1);
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: "2mb" }));
app.use(
  session({
    secret: SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, maxAge: 8 * 60 * 60 * 1000 },
  })
);

app.use(express.static(path.join(__dirname, "public")));

// 兜底首页
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.get("/admin", (_req, res) => {
  res.redirect("/admin.html");
});

// 前台提交（免登录）
app.post("/api/submit/:type", (req, res) => {
  const type = req.params.type;
  const allowed = ["master", "position", "work", "flow", "system", "department"];
  if (!allowed.includes(type)) {
    return res.status(400).json({ ok: false, error: "invalid type" });
  }
  const body = req.body || {};
  if (typeof body !== "object") {
    return res.status(400).json({ ok: false, error: "invalid body" });
  }

  const record = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`,
    type,
    createdAt: new Date().toISOString(),
    payload: body,
    ip: req.headers["x-forwarded-for"]?.split(",")[0]?.trim() || req.socket.remoteAddress || "",
  };

  const records = readRecords();
  records.push(record);
  writeRecords(records);

  res.json({ ok: true, id: record.id });
});

// --- 后台校验 ---
function requireAdmin(req, res, next) {
  if (req.session && req.session.isAdmin) return next();
  return res.status(401).json({ ok: false, error: "未登录" });
}

app.post("/api/admin/login", (req, res) => {
  const { username, password } = req.body || {};
  if (username === ADMIN_USER && password === ADMIN_PASS) {
    req.session.isAdmin = true;
    return res.json({ ok: true });
  }
  res.status(401).json({ ok: false, error: "账号或密码错误" });
});

app.post("/api/admin/logout", requireAdmin, (req, res) => {
  req.session.destroy(() => {});
  res.json({ ok: true });
});

app.get("/api/admin/me", (req, res) => {
  res.json({ ok: true, loggedIn: !!(req.session && req.session.isAdmin) });
});

app.get("/api/admin/records", requireAdmin, (req, res) => {
  const { type, from, to, q } = req.query;
  let list = readRecords();
  if (type) list = list.filter((r) => r.type === type);
  if (from) list = list.filter((r) => r.createdAt >= from);
  if (to) list = list.filter((r) => r.createdAt <= to + "T23:59:59.999Z");
  if (q) {
    const s = String(q).toLowerCase();
    list = list.filter((r) => JSON.stringify(r.payload).toLowerCase().includes(s));
  }
  list.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  res.json({ ok: true, records: list, total: list.length });
});

app.delete("/api/admin/records/:id", requireAdmin, (req, res) => {
  const records = readRecords().filter((r) => r.id !== req.params.id);
  writeRecords(records);
  res.json({ ok: true });
});

/** Excel：多 Sheet 导出 */
const TYPE_LABELS = {
  master: "调研一页总表",
  position: "岗位调研总表",
  work: "工作拆解表",
  flow: "流程问题表",
  system: "系统替代表",
  department: "部门对比表",
};

function flattenPayload(record) {
  const base = {
    ID: record.id,
    类型: TYPE_LABELS[record.type] || record.type,
    提交时间: record.createdAt,
    IP: record.ip || "",
  };
  const p = record.payload || {};
  return { ...base, ...p };
}

app.get("/api/admin/export.xlsx", requireAdmin, (req, res) => {
  const records = readRecords();

  function rowsFor(type) {
    return records.filter((r) => r.type === type).map(flattenPayload);
  }

  const wb = XLSX.utils.book_new();
  for (const t of ["master", "position", "work", "flow", "system", "department"]) {
    const rows = rowsFor(t);
    const sheetName = TYPE_LABELS[t].slice(0, 31);
    if (rows.length === 0) {
      XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([["暂无数据"]]), sheetName);
    } else {
      const ws = XLSX.utils.json_to_sheet(rows);
      XLSX.utils.book_append_sheet(wb, ws, sheetName);
    }
  }

  const buf = XLSX.write(wb, { bookType: "xlsx", type: "buffer" });
  const filename = `调研导出_${new Date().toISOString().slice(0, 10)}.xlsx`;
  res.setHeader("Content-Disposition", `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`);
  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  res.send(buf);
});

app.listen(PORT, () => {
  ensureDataFile();
  console.log(`言和调研系统已启动: http://localhost:${PORT}`);
  console.log(`后台: http://localhost:${PORT}/admin.html`);
});
