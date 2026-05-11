async function submitForm(type, formEl, msgEl) {
  const fd = new FormData(formEl);
  const obj = {};
  for (const [k, v] of fd.entries()) {
    obj[k] = typeof v === "string" ? v.trim() : v;
  }
  msgEl.className = "msg";
  msgEl.textContent = "提交中…";
  msgEl.style.display = "block";
  try {
    const r = await fetch(`/api/submit/${type}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify(obj),
    });
    const data = await r.json();
    if (!r.ok || !data.ok) throw new Error(data.error || "提交失败");
    msgEl.className = "msg ok";
    msgEl.textContent = "提交成功！感谢您的填写。若要帮同事代填或换岗位再填一条，可以继续编辑后再次提交。";
    formEl.reset();
    window.scrollTo({ top: 0, behavior: "smooth" });
  } catch (e) {
    msgEl.className = "msg err";
    msgEl.textContent = e.message || "网络错误，请稍后重试。";
  }
}

document.getElementById("form-master")?.addEventListener("submit", (e) => {
  e.preventDefault();
  submitForm("master", e.target, document.getElementById("msg-master"));
});
