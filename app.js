/* ===== Config ===== */
const STORAGE_KEY = "spendly_transactions";
const THEME_KEY = "spendly_theme";

const CATEGORIES = {
  expense: {
    Food:          { icon: "🍔", color: "#FF7675" },
    Transport:     { icon: "🚌", color: "#0984E3" },
    Shopping:      { icon: "🛍️", color: "#E84393" },
    Bills:         { icon: "💡", color: "#FDCB6E" },
    Health:        { icon: "💊", color: "#00CEC9" },
    Entertainment: { icon: "🎬", color: "#A29BFE" },
    Other:         { icon: "📦", color: "#B2BEC3" },
  },
  income: {
    Salary:    { icon: "💼", color: "#00B894" },
    Freelance: { icon: "💻", color: "#55EFC4" },
    Gift:      { icon: "🎁", color: "#FD79A8" },
    Other:     { icon: "💰", color: "#74B9FF" },
  },
};

/* ===== State ===== */
let transactions = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
let currentType = "expense";
let currentFilter = "all";

/* ===== Helpers ===== */
const $ = (s) => document.querySelector(s);
const $$ = (s) => document.querySelectorAll(s);
const money = (n) =>
  "₹" + Number(n).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const moneyShort = (n) =>
  "₹" + Number(n).toLocaleString("en-IN", { maximumFractionDigits: 0 });
const save = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
const escapeHTML = (s) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 2000);
}

/* ===== Rendering ===== */
function render() {
  renderSummary();
  renderList();
  renderChart();
}

function renderSummary() {
  const income = transactions.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const expense = transactions.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);
  $("#balance").textContent = money(income - expense);
  $("#totalIncome").textContent = moneyShort(income);
  $("#totalExpense").textContent = moneyShort(expense);
}

function renderList() {
  const list = $("#list");
  const items = transactions
    .filter((t) => currentFilter === "all" || t.type === currentFilter)
    .sort((a, b) => new Date(b.date) - new Date(a.date) || b.id - a.id);

  $("#empty").hidden = items.length > 0;
  list.innerHTML = items
    .map((t) => {
      const cat = CATEGORIES[t.type][t.category] || { icon: "📦", color: "#B2BEC3" };
      const sign = t.type === "income" ? "+" : "−";
      const dateStr = new Date(t.date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
      return `
        <li class="item">
          <div class="ico" style="background:${cat.color}26">${cat.icon}</div>
          <div class="info">
            <b>${escapeHTML(t.note || t.category)}</b>
            <small>${t.category} • ${dateStr}</small>
          </div>
          <span class="amt ${t.type}">${sign}${moneyShort(t.amount)}</span>
          <button class="del" data-id="${t.id}" aria-label="Delete">✕</button>
        </li>`;
    })
    .join("");
}

function renderChart() {
  const canvas = $("#chart");
  const ctx = canvas.getContext("2d");
  const size = 180;
  const dpr = window.devicePixelRatio || 1;
  canvas.width = size * dpr;
  canvas.height = size * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, size, size);

  const totals = {};
  transactions
    .filter((t) => t.type === "expense")
    .forEach((t) => (totals[t.category] = (totals[t.category] || 0) + t.amount));

  const entries = Object.entries(totals).sort((a, b) => b[1] - a[1]);
  const sum = entries.reduce((s, [, v]) => s + v, 0);
  const legend = $("#legend");

  $("#chartEmpty").hidden = sum > 0;
  canvas.style.display = sum > 0 ? "block" : "none";
  legend.innerHTML = "";
  if (!sum) return;

  const cx = size / 2, cy = size / 2, r = 78, lw = 26;
  let start = -Math.PI / 2;
  entries.forEach(([cat, val]) => {
    const angle = (val / sum) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r - lw / 2, start, start + angle);
    ctx.strokeStyle = CATEGORIES.expense[cat]?.color || "#B2BEC3";
    ctx.lineWidth = lw;
    ctx.lineCap = "butt";
    ctx.stroke();
    start += angle;

    legend.insertAdjacentHTML(
      "beforeend",
      `<li><span><span class="dot" style="background:${CATEGORIES.expense[cat]?.color}"></span>${cat}</span>
       <span class="pct">${Math.round((val / sum) * 100)}%</span></li>`
    );
  });

  // Centre text
  const textColor = getComputedStyle(document.documentElement).getPropertyValue("--text");
  ctx.fillStyle = textColor;
  ctx.textAlign = "center";
  ctx.font = "700 16px Segoe UI, sans-serif";
  ctx.fillText(moneyShort(sum), cx, cy + 2);
  ctx.font = "11px Segoe UI, sans-serif";
  ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--muted");
  ctx.fillText("spent", cx, cy + 20);
}

/* ===== Form / Sheet ===== */
function fillCategories() {
  $("#category").innerHTML = Object.entries(CATEGORIES[currentType])
    .map(([name, c]) => `<option value="${name}">${c.icon} ${name}</option>`)
    .join("");
}

function openSheet() {
  $("#date").value = new Date().toISOString().slice(0, 10);
  $("#overlay").classList.add("show");
  $("#sheet").classList.add("show");
  $("#sheet").setAttribute("aria-hidden", "false");
  setTimeout(() => $("#amount").focus(), 350);
}

function closeSheet() {
  $("#overlay").classList.remove("show");
  $("#sheet").classList.remove("show");
  $("#sheet").setAttribute("aria-hidden", "true");
  $("#form").reset();
}

$("#fab").addEventListener("click", openSheet);
$("#addBtn").addEventListener("click", openSheet);
$("#closeBtn").addEventListener("click", closeSheet);
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeSheet(); });
$("#overlay").addEventListener("click", closeSheet);

$$(".seg").forEach((btn) =>
  btn.addEventListener("click", () => {
    $$(".seg").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    currentType = btn.dataset.type;
    fillCategories();
  })
);

$("#form").addEventListener("submit", (e) => {
  e.preventDefault();
  const amount = parseFloat($("#amount").value);
  if (!amount || amount <= 0) return toast("Enter a valid amount");

  transactions.push({
    id: Date.now(),
    type: currentType,
    amount,
    category: $("#category").value,
    note: $("#note").value.trim(),
    date: $("#date").value,
  });
  save();
  render();
  closeSheet();
  toast(currentType === "income" ? "Income added 💰" : "Expense added ✅");
});

/* ===== Delete ===== */
$("#list").addEventListener("click", (e) => {
  const btn = e.target.closest(".del");
  if (!btn) return;
  transactions = transactions.filter((t) => t.id !== Number(btn.dataset.id));
  save();
  render();
  toast("Deleted 🗑️");
});

/* ===== Filters ===== */
$("#filters").addEventListener("click", (e) => {
  const chip = e.target.closest(".chip");
  if (!chip) return;
  $$(".chip").forEach((c) => c.classList.remove("active"));
  chip.classList.add("active");
  currentFilter = chip.dataset.filter;
  renderList();
});

/* ===== Export CSV ===== */
$("#exportBtn").addEventListener("click", () => {
  if (!transactions.length) return toast("Nothing to export");
  const rows = [["Date", "Type", "Category", "Note", "Amount"]];
  transactions.forEach((t) =>
    rows.push([t.date, t.type, t.category, `"${(t.note || "").replace(/"/g, '""')}"`, t.amount])
  );
  const blob = new Blob([rows.map((r) => r.join(",")).join("\n")], { type: "text/csv" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "spendly-transactions.csv";
  a.click();
  URL.revokeObjectURL(a.href);
  toast("CSV exported 📄");
});

/* ===== Theme ===== */
function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  $("#themeBtn").textContent = theme === "dark" ? "☀️" : "🌙";
  document.querySelector('meta[name="theme-color"]').content = theme === "dark" ? "#1C1E2A" : "#6C5CE7";
  localStorage.setItem(THEME_KEY, theme);
  renderChart();
}
$("#themeBtn").addEventListener("click", () => {
  applyTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark");
});

/* ===== PWA: install prompt ===== */
let deferredPrompt;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredPrompt = e;
  $("#installBtn").hidden = false;
});
$("#installBtn").addEventListener("click", async () => {
  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  await deferredPrompt.userChoice;
  deferredPrompt = null;
  $("#installBtn").hidden = true;
});
window.addEventListener("appinstalled", () => toast("Spendly installed 🎉"));

/* ===== PWA: service worker ===== */
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch((err) => console.error("SW failed:", err));
  });
}

/* ===== Init ===== */
const preferredTheme =
  localStorage.getItem(THEME_KEY) ||
  (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
fillCategories();
applyTheme(preferredTheme);
render();