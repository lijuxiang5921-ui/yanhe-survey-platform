const TYPE_LABELS = {
  master: "一页总表",
  position: "岗位调研",
  work: "工作拆解",
  flow: "流程问题",
  system: "系统替代",
  department: "部门对比",
};

let page = 0;
const PAGE_SIZE = 15;
let allRecords = [];

function summarize(r) {
  const p = r.payload || {};
  const dept = p["所属部门"] || p["部门"] || p["部门名称"];
  const parts = [
    p["填报人姓名"],
    dept,
    p["岗位名称"],
    p["工作项"],
    p["流程名称"],
    p["痛点_流程名称"],
  ].filter(Boolean);
  return parts.slice(0, 5).join(" · ") || JSON.stringify(p).slice(0, 80) + "…";
}

async function api(path, opt = {}) {
  const method = opt.method || "GET";
  const headers = {};
  let body = opt.rawBody;
  if (opt.json && opt.body != null) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(opt.body);
  }
  const r = await fetch(path, {
    method,
    credentials: "include",
    headers,
    body,
  });
  const text = await r.text();
  let data = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    /* xlsx binary */
  }
  if (!r.ok && path.endsWith(".xlsx") === false) {
    throw new Error(data.error || r.statusText);
  }
  return { r, data, text };
}

async function refresh() {
  const type = document.getElementById("f-type").value;
  const from = document.getElementById("f-from").value;
  const to = document.getElementById("f-to").value;
  const q = document.getElementById("f-q").value;
  const qs = new URLSearchParams();
  if (type) qs.set("type", type);
  if (from) qs.set("from", from);
  if (to) qs.set("to", to);
  if (q) qs.set("q", q);
  const { data } = await api(`/api/admin/records?${qs.toString()}`);
  allRecords = data.records || [];
  page = 0;
  renderPage();
}

function renderPage() {
  const tbody = document.getElementById("tbody");
  const start = page * PAGE_SIZE;
  const slice = allRecords.slice(start, start + PAGE_SIZE);
  tbody.innerHTML = slice
    .map(
      (r) =>
        `<tr>
      <td>${r.createdAt?.replace("T", " ").slice(0, 19)}</td>
      <td>${TYPE_LABELS[r.type] || r.type}</td>
      <td>${summarize(r)}</td>
      <td>
        <button type="button" class="btn secondary" style="padding:6px 12px;font-size:12px" data-id="${r.id}">详情</button>
        <button type="button" class="btn secondary" style="padding:6px 12px;font-size:12px;color:var(--danger);border:none;background:#ffe8ea" data-del="${r.id}">删</button>
      </td>
    </tr>`
    )
    .join("");

  document.getElementById("stats").textContent = `共 ${allRecords.length} 条`;
  document.getElementById("page-info").textContent = `第 ${page + 1} / ${Math.max(1, Math.ceil(allRecords.length / PAGE_SIZE))} 页`;

  tbody.querySelectorAll("button[data-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-id");
      const rec = allRecords.find((x) => x.id === id);
      if (!rec) return;
      document.getElementById("detail").style.display = "block";
      document.getElementById("detail-pre").textContent = JSON.stringify(rec, null, 2);
    });
  });
  tbody.querySelectorAll("button[data-del]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.getAttribute("data-del");
      if (!confirm("确定删除该条？")) return;
      await api(`/api/admin/records/${id}`, { method: "DELETE" });
      await refresh();
    });
  });
}

document.getElementById("btn-prev").addEventListener("click", () => {
  if (page > 0) {
    page--;
    renderPage();
  }
});

document.getElementById("btn-next").addEventListener("click", () => {
  if ((page + 1) * PAGE_SIZE < allRecords.length) {
    page++;
    renderPage();
  }
});

document.getElementById("btn-filter").addEventListener("click", refresh);

document.getElementById("login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const msg = document.getElementById("login-msg");
  msg.style.display = "none";
  try {
    await api("/api/admin/login", {
      method: "POST",
      json: true,
      body: Object.fromEntries(fd),
    });
    document.getElementById("login-box").style.display = "none";
    document.getElementById("dash").style.display = "block";
    await refresh();
  } catch (err) {
    msg.textContent = err.message;
    msg.style.display = "block";
  }
});

document.getElementById("btn-logout").addEventListener("click", async () => {
  await api("/api/admin/logout", { method: "POST" });
  location.reload();
});

document.getElementById("btn-export").addEventListener("click", async () => {
  const r = await fetch("/api/admin/export.xlsx", { credentials: "include" });
  if (!r.ok) {
    alert("导出失败，请重新登录");
    return;
  }
  const blob = await r.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `调研导出_${new Date().toISOString().slice(0, 10)}.xlsx`;
  a.click();
  URL.revokeObjectURL(url);
});

(async () => {
  try {
    const { data } = await api("/api/admin/me");
    if (data.loggedIn) {
      document.getElementById("login-box").style.display = "none";
      document.getElementById("dash").style.display = "block";
      await refresh();
    }
  } catch {
    /* ignore */
  }
})();
