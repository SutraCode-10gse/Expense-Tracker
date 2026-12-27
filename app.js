(function () {
  "use strict";

  const STORAGE_KEYS = {
    expenses: "rupee_tracker_expenses_v1",
    scriptUrl: "rupee_tracker_script_url_v1",
    pendingDeletes: "rupee_tracker_pending_deletes_v1"
  };

  const BASE_CATEGORIES = ["Grocery", "Fuel", "Food & Beverages", "Travel", "Bills", "Shopping", "Services"];
  const OTHER_VALUE = "__OTHER__";
  const CUSTOM_VALUE = "__CUSTOM__";
  const BAR_COLORS = [
    "var(--bar-1)",
    "var(--bar-2)",
    "var(--bar-3)",
    "var(--bar-4)",
    "var(--bar-5)",
    "var(--bar-6)"
  ];

  const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  const $ = id => document.getElementById(id);

  function pad(n) {
    return String(n).padStart(2, "0");
  }

  function todayISO() {
    const d = new Date();
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }

  function isoDaysAgo(days) {
    const d = new Date();
    d.setDate(d.getDate() - days);
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }

  function prevMonthDate(monthsBack, day) {
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() - monthsBack);
    const safeDay = Math.min(day, 28);
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(safeDay);
  }

  function monthKey(iso) {
    return String(iso || "").slice(0, 7);
  }

  function fmtMonthLabel(mk) {
    if (!mk || mk.length < 7) return mk;
    const [y, m] = mk.split("-");
    return (MONTHS_SHORT[Number(m) - 1] || m) + " " + y;
  }

  function fmtShortDate(iso) {
    if (iso === todayISO()) return "Today";
    if (iso === isoDaysAgo(1)) return "Yesterday";
    const parts = String(iso).split("-");
    if (parts.length !== 3) return iso;
    return Number(parts[2]) + " " + (MONTHS_SHORT[Number(parts[1]) - 1] || parts[1]);
  }

  function fmtINR(num) {
    const n = Number(num) || 0;
    const hasFraction = Math.abs(n - Math.round(n)) > 0.001;
    return n.toLocaleString("en-IN", {
      minimumFractionDigits: hasFraction ? 2 : 0,
      maximumFractionDigits: hasFraction ? 2 : 0
    });
  }

  function makeId() {
    return "exp_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str).replace(/[&<>"']/g, m => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[m]));
  }

  function catColor(catName) {
    const idx = BASE_CATEGORIES.indexOf(catName);
    if (idx >= 0) return BAR_COLORS[idx % BAR_COLORS.length];
    return "var(--bar-6)";
  }

  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJson(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch {
      showToast("Storage is full — please export CSV");
    }
  }

  function sampleExpenses() {
    const list = [
      { date: isoDaysAgo(0), time: "08:40", category: "Food & Beverages", details: "Morning chai",          amount: 40 },
      { date: isoDaysAgo(0), time: "11:15", category: "Fuel",             details: "HP pump — bike",        amount: 350 },
      { date: isoDaysAgo(0), time: "13:20", category: "Food & Beverages", details: "Lunch thali",           amount: 180 },
      { date: isoDaysAgo(1), time: "19:30", category: "Grocery",          details: "Milk, eggs, vegetables", amount: 490 },
      { date: isoDaysAgo(1), time: "16:10", category: "Food & Beverages", details: "Cold coffee",           amount: 120 },
      { date: isoDaysAgo(2), time: "14:05", category: "Food & Beverages", details: "Biryani lunch",         amount: 380 },
      { date: isoDaysAgo(3), time: "09:20", category: "Fuel",             details: "IndianOil full tank",   amount: 550 },
      { date: isoDaysAgo(3), time: "18:45", category: "Travel",           details: "Auto to station",       amount: 140 },
      { date: isoDaysAgo(4), time: "20:00", category: "Grocery",          details: "DMart monthly staples", amount: 1280 },
      { date: isoDaysAgo(5), time: "12:30", category: "Food & Beverages", details: "Sugarcane juice x2",    amount: 80 },
      { date: isoDaysAgo(6), time: "15:10", category: "Bills",            details: "Mobile recharge",       amount: 299 },
      { date: isoDaysAgo(7), time: "21:00", category: "Food & Beverages", details: "Masala dosa dinner",    amount: 240 },
      { date: isoDaysAgo(8), time: "10:15", category: "Shopping",         details: "Phone cable",           amount: 450 },
      { date: isoDaysAgo(9), time: "17:40", category: "Fuel",             details: "Fuel top-up",           amount: 400 },
      { date: prevMonthDate(1, 5),  time: "18:00", category: "Grocery",          details: "Monthly ration",   amount: 3400 },
      { date: prevMonthDate(1, 11), time: "09:30", category: "Fuel",             details: "Commute fuel",     amount: 1650 },
      { date: prevMonthDate(1, 14), time: "13:20", category: "Food & Beverages", details: "Eating out",       amount: 2100 },
      { date: prevMonthDate(1, 19), time: "16:15", category: "Food & Beverages", details: "Tea and coffee",   amount: 720 },
      { date: prevMonthDate(1, 22), time: "11:00", category: "Bills",            details: "WiFi + recharge",  amount: 1099 },
      { date: prevMonthDate(2, 6),  time: "19:00", category: "Grocery",          details: "Monthly groceries", amount: 3150 },
      { date: prevMonthDate(2, 12), time: "10:00", category: "Fuel",             details: "Bike fuel",         amount: 1450 },
      { date: prevMonthDate(2, 16), time: "20:00", category: "Food & Beverages", details: "Restaurants",       amount: 1850 },
      { date: prevMonthDate(2, 20), time: "15:40", category: "Food & Beverages", details: "Chai and snacks",   amount: 640 },
      { date: prevMonthDate(2, 25), time: "12:00", category: "Travel",           details: "Cab and metro",     amount: 880 }
    ];
    const modes = ["UPI", "Cash", "Card", "Bank"];
    return list.map((item, i) => {
      const payment = modes[i % modes.length];
      return {
        id: "sample_" + i + "_" + item.date,
        date: item.date,
        time: item.time,
        category: item.category,
        details: item.details,
        amount: item.amount,
        payment,
        txnId: payment === "UPI" ? "4356" + String(10000000 + i * 31337) : "",
        pending: false
      };
    });
  }

  const state = {
    expenses: loadJson(STORAGE_KEYS.expenses, []),
    scriptUrl: (localStorage.getItem(STORAGE_KEYS.scriptUrl) || "").trim(),
    pendingDeletes: loadJson(STORAGE_KEYS.pendingDeletes, []),
    mobileTab: "add",
    mobileSumMode: "month",
    desktopTab: "analytics",
    dateMode: "today",
    desktopDateMode: "today",
    analyticsMonth: monthKey(todayISO()),
    syncing: false,
    lastSyncError: ""
  };

  let toastTimer = null;
  function showToast(msg) {
    const el = $("toast");
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add("hidden"), 2600);
  }

  function persist() {
    saveJson(STORAGE_KEYS.expenses, state.expenses);
    saveJson(STORAGE_KEYS.pendingDeletes, state.pendingDeletes);
  }

  function sortDesc(rows) {
    return [...rows].sort((a, b) => ((b.date || "") + (b.time || "") + (b.id || ""))
      .localeCompare((a.date || "") + (a.time || "") + (a.id || "")));
  }

  // ---------- Category Dropdown with seamless in-place "Other..." ----------
  function populateCategorySelect(selectEl) {
    selectEl.innerHTML = BASE_CATEGORIES
      .map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`)
      .join("") + `<option value="${OTHER_VALUE}">Other...</option>`;
  }

  function wireCustomDropdown(prefix) {
    const selectEl = $(prefix + "Category");
    const wrapEl = $(prefix + "OtherWrap");
    const inputEl = $(prefix + "OtherInput");
    const cancelBtn = $(prefix + "OtherCancel");

    populateCategorySelect(selectEl);
    selectEl.value = "Grocery";
    let lastStandard = "Grocery";

    function showCustomInput() {
      selectEl.classList.add("hidden");
      wrapEl.classList.remove("hidden");
      inputEl.value = "";
      inputEl.focus();
    }

    function showDropdown(restoreValue) {
      wrapEl.classList.add("hidden");
      selectEl.classList.remove("hidden");
      selectEl.value = BASE_CATEGORIES.includes(restoreValue) ? restoreValue : lastStandard;
    }

    selectEl.addEventListener("change", () => {
      if (selectEl.value === OTHER_VALUE) {
        showCustomInput();
      } else {
        lastStandard = selectEl.value;
      }
    });

    cancelBtn.addEventListener("click", () => {
      showDropdown(lastStandard);
      selectEl.focus();
    });

    inputEl.addEventListener("keydown", e => {
      if (e.key === "Escape") {
        e.preventDefault();
        showDropdown(lastStandard);
        selectEl.focus();
      }
    });

    return {
      getCategory() {
        if (!wrapEl.classList.contains("hidden")) {
          return inputEl.value.trim() || "Other";
        }
        return selectEl.value === OTHER_VALUE ? "Other" : selectEl.value;
      },
      resetAfterSave() {
        const keep = wrapEl.classList.contains("hidden") ? selectEl.value : lastStandard;
        inputEl.value = "";
        showDropdown(keep);
      }
    };
  }

  const mobileCatCtrl = wireCustomDropdown("m");
  const desktopCatCtrl = wireCustomDropdown("d");

  // ---------- Google Sheets Sync ----------
  function hasSheet() {
    return /^https:\/\/script\.google\.com\//i.test(state.scriptUrl);
  }

  function pendingCount() {
    return state.expenses.filter(e => e.pending).length + state.pendingDeletes.length;
  }

  function renderSyncStatus() {
    const pCount = pendingCount();
    let label = "Local only";
    let dotClass = "";
    if (!hasSheet()) {
      label = "Local only";
      dotClass = "";
    } else if (state.syncing) {
      label = "Syncing...";
      dotClass = "pending";
    } else if (state.lastSyncError) {
      label = pCount ? pCount + " pending" : "Sync error";
      dotClass = "error";
    } else if (pCount > 0) {
      label = pCount + " pending";
      dotClass = "pending";
    } else {
      label = "Sheet synced";
      dotClass = "ok";
    }

    $("sideSyncText").textContent = label;
    $("sideSyncDot").className = "sync-dot " + dotClass;
    $("mobSyncText").textContent = label;
    $("mobSyncDot").className = "sync-dot " + dotClass;

    const msg = state.lastSyncError
      ? "Sync issue: " + state.lastSyncError
      : hasSheet()
        ? (pCount ? pCount + " change(s) waiting to sync." : "Connected to Google Sheet.")
        : "Not connected yet. All entries are saved on this device until you connect a Sheet.";
    $("dSyncMsg").textContent = msg;
    $("mSyncMsg").textContent = msg;
  }

  async function postToSheet(payload) {
    const res = await fetch(state.scriptUrl, {
      method: "POST",
      // text/plain avoids CORS preflight issues with Google Apps Script
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error("HTTP " + res.status);
    const data = await res.json();
    if (!data || data.ok === false) throw new Error((data && data.error) || "Sheet returned an error");
    return data;
  }

  async function pullFromSheet(silent) {
    if (!hasSheet()) {
      if (!silent) showToast("Paste your Google Apps Script URL first");
      return;
    }
    state.syncing = true;
    state.lastSyncError = "";
    renderSyncStatus();
    try {
      const sep = state.scriptUrl.includes("?") ? "&" : "?";
      const res = await fetch(state.scriptUrl + sep + "action=list&t=" + Date.now());
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      if (!data || data.ok === false) throw new Error((data && data.error) || "Could not read Sheet");

      const remoteRows = (data.rows || []).map(r => ({
        id: String(r.id || makeId()),
        date: String(r.date || todayISO()),
        time: String(r.time || "00:00"),
        category: String(r.category || "Other"),
        details: String(r.details || ""),
        amount: Number(r.amount) || 0,
        payment: String(r.payment || ""),
        txnId: String(r.txnId || ""),
        pending: false
      }));

      // Keep any local unsynced entries so they aren't lost on pull
      const localPending = state.expenses.filter(e => e.pending);
      const deletedSet = new Set(state.pendingDeletes);
      const filteredRemote = remoteRows.filter(r => !deletedSet.has(r.id));
      const remoteIds = new Set(filteredRemote.map(r => r.id));
      const merged = [...localPending.filter(e => !remoteIds.has(e.id)), ...filteredRemote];

      state.expenses = merged;
      persist();
      if (!silent) showToast("Pulled " + filteredRemote.length + " rows from Sheet");
    } catch (err) {
      state.lastSyncError = err.message || "Network error";
      if (!silent) showToast("Could not sync with Sheet");
    } finally {
      state.syncing = false;
      renderAll();
    }
  }

  async function syncPending(silent) {
    if (!hasSheet() || state.syncing) return;
    const toAdd = state.expenses.filter(e => e.pending);
    const toDel = [...state.pendingDeletes];
    if (!toAdd.length && !toDel.length) return;

    state.syncing = true;
    state.lastSyncError = "";
    renderSyncStatus();
    try {
      for (const row of toAdd) {
        await postToSheet({
          action: "add",
          row: {
            id: row.id,
            date: row.date,
            time: row.time,
            category: row.category,
            details: row.details,
            amount: row.amount,
            payment: row.payment || "",
            txnId: row.txnId || ""
          }
        });
        row.pending = false;
      }
      for (const id of toDel) {
        await postToSheet({ action: "delete", id });
        state.pendingDeletes = state.pendingDeletes.filter(x => x !== id);
      }
      persist();
      if (!silent) showToast("Synced with Google Sheet");
    } catch (err) {
      state.lastSyncError = err.message || "Offline";
      if (!silent) showToast("Saved locally — will sync later");
    } finally {
      state.syncing = false;
      renderAll();
    }
  }

  async function pushAllLocal() {
    if (!hasSheet()) {
      showToast("Paste your Google Apps Script URL first");
      return;
    }
    if (!state.expenses.length) {
      showToast("No local rows to push");
      return;
    }
    state.syncing = true;
    state.lastSyncError = "";
    renderSyncStatus();
    try {
      const payloadRows = state.expenses.map(r => ({
        id: r.id,
        date: r.date,
        time: r.time,
        category: r.category,
        details: r.details,
        amount: r.amount,
        payment: r.payment || "",
        txnId: r.txnId || ""
      }));
      const data = await postToSheet({ action: "syncAll", rows: payloadRows });
      state.expenses.forEach(r => { r.pending = false; });
      persist();
      showToast("Pushed " + (data.added != null ? data.added : payloadRows.length) + " row(s) to Sheet");
    } catch (err) {
      state.lastSyncError = err.message || "Upload failed";
      showToast("Push failed — check Web App URL");
    } finally {
      state.syncing = false;
      renderAll();
    }
  }

  function saveScriptUrl(rawUrl) {
    const cleaned = String(rawUrl || "").trim();
    if (cleaned && !/^https:\/\/script\.google\.com\//i.test(cleaned)) {
      showToast("URL should start with https://script.google.com/");
      return;
    }
    state.scriptUrl = cleaned;
    localStorage.setItem(STORAGE_KEYS.scriptUrl, cleaned);
    $("dScriptUrl").value = cleaned;
    $("mScriptUrl").value = cleaned;
    state.lastSyncError = "";
    renderSyncStatus();
    if (cleaned) {
      showToast("Connected — syncing...");
      syncPending(true).then(() => pullFromSheet(false));
    } else {
      showToast("Disconnected — using local storage");
    }
  }

  // ---------- Add / Delete / Export ----------
  function addExpense({ category, amount, details, date, payment, txnId }) {
    const amt = Number(amount);
    if (!amt || amt <= 0) return;
    const now = new Date();
    const payMode = (payment || "Cash").trim();
    const row = {
      id: makeId(),
      date: date || todayISO(),
      time: pad(now.getHours()) + ":" + pad(now.getMinutes()),
      category: (category || "Other").trim(),
      details: (details || "").trim(),
      amount: amt,
      payment: payMode,
      txnId: payMode === "UPI" ? (txnId || "").trim() : "",
      pending: hasSheet()
    };
    state.expenses.unshift(row);
    state.analyticsMonth = monthKey(row.date);
    persist();
    renderAll();

    if (hasSheet()) {
      showToast("Saved " + fmtINR(amt) + " — syncing...");
      syncPending(true);
    } else {
      showToast("Saved " + fmtINR(amt) + " (" + row.category + ")");
    }
  }

  function deleteExpense(id) {
    const target = state.expenses.find(e => e.id === id);
    if (!target) return;
    state.expenses = state.expenses.filter(e => e.id !== id);
    if (hasSheet() && !target.pending) {
      state.pendingDeletes.push(id);
    }
    persist();
    renderAll();
    if (hasSheet()) {
      syncPending(true);
    }
    showToast("Deleted entry");
  }

  function exportCsv() {
    if (!state.expenses.length) {
      showToast("Nothing to export yet");
      return;
    }
    const sorted = sortDesc(state.expenses);
    const lines = ["Date,Time,Category,Details,Amount,Payment,Txn_ID"];
    sorted.forEach(r => {
      const cat = '"' + String(r.category).replace(/"/g, '""') + '"';
      const det = '"' + String(r.details || "").replace(/"/g, '""') + '"';
      const pay = '"' + String(r.payment || "").replace(/"/g, '""') + '"';
      const txn = '"' + String(r.txnId || "").replace(/"/g, '""') + '"';
      lines.push([r.date, r.time, cat, det, r.amount, pay, txn].join(","));
    });
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "daily-rupee-expenses-" + todayISO() + ".csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast("Exported CSV");
  }

  // ---------- Rendering ----------
  function computeStatsForMonth(targetMonth) {
    const today = todayISO();
    const todayRows = state.expenses.filter(e => e.date === today);
    const monthRows = state.expenses.filter(e => monthKey(e.date) === targetMonth);
    const todayTotal = todayRows.reduce((s, r) => s + r.amount, 0);
    const monthTotal = monthRows.reduce((s, r) => s + r.amount, 0);
    const activeDays = new Set(monthRows.map(r => r.date)).size || 0;
    const dailyAvg = activeDays ? monthTotal / activeDays : 0;

    const byCat = {};
    monthRows.forEach(r => {
      byCat[r.category] = (byCat[r.category] || 0) + r.amount;
    });
    const catEntries = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
    const topCat = catEntries[0] || ["—", 0];

    return { today, targetMonth, todayRows, monthRows, todayTotal, monthTotal, dailyAvg, catEntries, topCat };
  }

  function updateFilterDropdowns() {
    const months = [...new Set([monthKey(todayISO()), ...state.expenses.map(e => monthKey(e.date))])].sort().reverse();

    // Desktop analytics month selector
    const dMonth = $("dMonthSelect");
    if (!months.includes(state.analyticsMonth)) {
      state.analyticsMonth = months[0];
    }
    dMonth.innerHTML = months.map(m => `<option value="${m}">${fmtMonthLabel(m)}</option>`).join("");
    dMonth.value = state.analyticsMonth;

    // Sheet category filter
    const sCat = $("sCatFilter");
    const prevCat = sCat.value || "ALL";
    const cats = [...new Set([...BASE_CATEGORIES, ...state.expenses.map(e => e.category)])];
    sCat.innerHTML = `<option value="ALL">All categories</option>` +
      cats.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("");
    sCat.value = cats.includes(prevCat) ? prevCat : "ALL";

    // Sheet month filter
    const sMonth = $("sMonthFilter");
    const prevMonth = sMonth.value || "ALL";
    sMonth.innerHTML = `<option value="ALL">All months</option>` +
      months.map(m => `<option value="${m}">${fmtMonthLabel(m)}</option>`).join("");
    sMonth.value = (prevMonth === "ALL" || months.includes(prevMonth)) ? prevMonth : "ALL";
  }

  function renderMobile() {
    const curMonth = monthKey(todayISO());
    const stats = computeStatsForMonth(curMonth);

    $("mHeaderToday").textContent = fmtINR(stats.todayTotal);
    $("mSumAvg").textContent = fmtINR(stats.dailyAvg);
    $("mSumMonth").textContent = fmtINR(stats.monthTotal);
    $("mEmptyHint").classList.toggle("hidden", state.expenses.length > 0);

    // Tabs
    const tabMap = { add: "mTabAdd", summary: "mTabSummary", history: "mTabHistory", settings: "mTabSettings" };
    Object.entries(tabMap).forEach(([key, elId]) => {
      $(elId).classList.toggle("hidden", state.mobileTab !== key);
    });
    document.querySelectorAll(".mtab-btn").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.mtab === state.mobileTab);
    });

    // Date segmented control
    document.querySelectorAll(".date-chip").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.dateMode === state.dateMode);
    });
    $("mCustomDate").classList.toggle("hidden", state.dateMode !== "custom");

    // Summary toggle
    document.querySelectorAll(".msum-toggle").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.msum === state.mobileSumMode);
    });

    if (state.mobileSumMode === "month") {
      $("mSumChartTitle").textContent = "By Category (" + fmtMonthLabel(curMonth) + ")";
      const max = stats.catEntries[0] ? stats.catEntries[0][1] : 1;
      $("mSumChart").innerHTML = stats.catEntries.length
        ? stats.catEntries.map(([cat, amt]) => {
            const pct = Math.max(3, Math.round((amt / max) * 100));
            return `<div class="bar-row">
              <div class="bar-meta">
                <span>${escapeHtml(cat)}</span>
                <span class="tabular" style="font-weight:600;">${fmtINR(amt)}</span>
              </div>
              <div class="bar-track"><div class="bar-fill" style="width:${pct}%;background:${catColor(cat)};"></div></div>
            </div>`;
          }).join("")
        : `<div class="empty-state" style="padding:12px;">No entries this month.</div>`;
    } else {
      $("mSumChartTitle").textContent = "Last 7 Days";
      const days = [];
      for (let i = 6; i >= 0; i--) {
        const iso = isoDaysAgo(i);
        days.push({
          label: i === 0 ? "Today" : fmtShortDate(iso),
          sum: state.expenses.filter(e => e.date === iso).reduce((s, r) => s + r.amount, 0)
        });
      }
      const max = Math.max(1, ...days.map(d => d.sum));
      $("mSumChart").innerHTML = days.map(d => {
        const pct = d.sum ? Math.max(3, Math.round((d.sum / max) * 100)) : 0;
        return `<div class="day-bar-row">
          <span class="day-bar-label">${d.label}</span>
          <div class="bar-track" style="flex:1;"><div class="bar-fill" style="width:${pct}%;background:var(--primary);"></div></div>
          <span class="day-bar-val tabular">${fmtINR(d.sum)}</span>
        </div>`;
      }).join("");
    }

    const sorted = sortDesc(state.expenses);
    $("mRecentList").innerHTML = sorted.slice(0, 5).map(r => `
      <div class="entry-row">
        <div class="entry-main">
          <div class="entry-title">${escapeHtml(r.category)}${r.pending ? '<span class="badge-pending">pending</span>' : ""}</div>
          <div class="entry-sub">${fmtShortDate(r.date)}${r.payment ? " • " + escapeHtml(r.payment) : ""}${r.details ? " • " + escapeHtml(r.details) : ""}</div>
        </div>
        <div class="entry-right">
          <span class="entry-amt tabular">${fmtINR(r.amount)}</span>
        </div>
      </div>
    `).join("") || `<div class="empty-state" style="padding:12px;">No entries yet.</div>`;

    const q = $("mSearch").value.trim().toLowerCase();
    const filtered = sorted.filter(r =>
      !q ||
      r.category.toLowerCase().includes(q) ||
      (r.details || "").toLowerCase().includes(q) ||
      (r.payment || "").toLowerCase().includes(q) ||
      (r.txnId || "").toLowerCase().includes(q) ||
      r.date.includes(q)
    );
    $("mHistoryCount").textContent = filtered.length + (filtered.length === 1 ? " item" : " items");
    $("mHistoryList").innerHTML = filtered.map(r => `
      <div class="entry-row">
        <div class="entry-main">
          <div class="entry-title">${escapeHtml(r.category)}${r.details ? " — " + escapeHtml(r.details) : ""}${r.pending ? '<span class="badge-pending">pending</span>' : ""}</div>
          <div class="entry-sub">${fmtShortDate(r.date)} • ${escapeHtml(r.time)}${r.payment ? " • " + escapeHtml(r.payment) : ""}${r.txnId ? " • " + escapeHtml(r.txnId) : ""}</div>
        </div>
        <div class="entry-right">
          <span class="entry-amt tabular">${fmtINR(r.amount)}</span>
          <button type="button" data-del="${escapeHtml(r.id)}" class="btn-danger-ghost del-btn">Del</button>
        </div>
      </div>
    `).join("") || `<div class="empty-state">No matching entries.</div>`;
  }

  function renderDesktop() {
    const tabMap = {
      analytics: "dTabAnalytics",
      sheet: "dTabSheet",
      monthly: "dTabMonthly",
      settings: "dTabSettings"
    };
    Object.entries(tabMap).forEach(([key, elId]) => {
      $(elId).classList.toggle("hidden", state.desktopTab !== key);
    });
    document.querySelectorAll(".dtab-btn").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.dtab === state.desktopTab);
    });

    $("dSyncNowBtn").classList.toggle("hidden", !hasSheet());
    $("dLoadSampleLink").classList.toggle("hidden", state.expenses.length > 0);

    // Desktop date segmented control (in-place swap when Pick is active)
    document.querySelectorAll(".ddate-chip").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.ddateMode === state.desktopDateMode);
    });
    const isCustomDate = state.desktopDateMode === "custom";
    $("dDateSeg").classList.toggle("hidden", isCustomDate);
    $("dDatePickerWrap").classList.toggle("hidden", !isCustomDate);

    const stats = computeStatsForMonth(state.analyticsMonth);
    $("dKpiToday").textContent = fmtINR(stats.todayTotal);
    $("dKpiTodaySub").textContent = stats.todayRows.length + (stats.todayRows.length === 1 ? " entry" : " entries");
    $("dKpiMonthLabel").textContent = stats.targetMonth === monthKey(todayISO())
      ? "This Month"
      : fmtMonthLabel(stats.targetMonth);
    $("dKpiMonth").textContent = fmtINR(stats.monthTotal);
    $("dKpiMonthSub").textContent = stats.monthRows.length + (stats.monthRows.length === 1 ? " entry" : " entries");
    $("dKpiAvg").textContent = fmtINR(stats.dailyAvg);
    $("dKpiTop").textContent = stats.topCat[0];
    $("dKpiTopSub").textContent = fmtINR(stats.topCat[1]);
    $("dCatSub").textContent = fmtMonthLabel(stats.targetMonth) + " breakdown";

    // Daily bar chart (Last 14 days)
    const days = [];
    for (let i = 13; i >= 0; i--) {
      const iso = isoDaysAgo(i);
      const sum = state.expenses.filter(e => e.date === iso).reduce((s, r) => s + r.amount, 0);
      days.push({ iso, label: i === 0 ? "Now" : iso.slice(8), sum });
    }
    const maxVal = Math.max(500, ...days.map(d => d.sum));
    const W = 580, H = 205, padL = 56, padR = 12, padT = 16, padB = 30;
    const chartW = W - padL - padR, chartH = H - padT - padB;
    const step = chartW / days.length, barW = Math.min(24, step * 0.62);
    const yTicks = [0, 0.5, 1].map(f => Math.round((maxVal * f) / 100) * 100);

    const gridSvg = yTicks.map(t => {
      const y = padT + chartH - (t / maxVal) * chartH;
      return `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#e2e8f0" stroke-dasharray="3 3" />
              <text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-size="12" fill="#64748b">${t.toLocaleString("en-IN")}</text>`;
    }).join("");

    const barsSvg = days.map((d, idx) => {
      const h = (d.sum / maxVal) * chartH;
      const x = padL + idx * step + (step - barW) / 2;
      const y = padT + chartH - h;
      const isToday = idx === days.length - 1;
      const fill = isToday ? "#0f172a" : "#2563eb";
      return `<g>
        <title>${fmtShortDate(d.iso)}: ${fmtINR(d.sum)}</title>
        <rect x="${x}" y="${y}" width="${barW}" height="${Math.max(2, h)}" rx="3" fill="${fill}" opacity="${d.sum ? 1 : 0.16}" />
        <text x="${x + barW / 2}" y="${H - 10}" text-anchor="middle" font-size="12" fill="${isToday ? "#0f172a" : "#64748b"}" font-weight="${isToday ? 600 : 400}">${d.label}</text>
      </g>`;
    }).join("");

    $("dDailyChart").innerHTML = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;min-width:420px;height:auto;display:block;" role="img" aria-label="Daily spend bar chart">${gridSvg}${barsSvg}</svg>`;

    // Category bars
    const total = stats.monthTotal || 1;
    $("dCatChart").innerHTML = stats.catEntries.length
      ? stats.catEntries.map(([cat, amt]) => {
          const pct = Math.round((amt / total) * 100);
          return `<div class="bar-row">
            <div class="bar-meta">
              <span style="font-weight:500;">${escapeHtml(cat)}</span>
              <span class="tabular"><strong>${fmtINR(amt)}</strong> <span class="muted">(${pct}%)</span></span>
            </div>
            <div class="bar-track"><div class="bar-fill" style="width:${Math.max(3, pct)}%;background:${catColor(cat)};"></div></div>
          </div>`;
        }).join("")
      : `<div class="empty-state">No entries for ${fmtMonthLabel(stats.targetMonth)}.</div>`;

    // Preview table
    const sortedDesc = sortDesc(state.expenses);
    $("dPreviewBody").innerHTML = sortedDesc.length
      ? sortedDesc.slice(0, 6).map(r => `
          <tr>
            <td class="muted">${fmtShortDate(r.date)}</td>
            <td class="muted mono">${escapeHtml(r.time)}</td>
            <td style="font-weight:500;">${escapeHtml(r.category)}${r.pending ? '<span class="badge-pending">pending</span>' : ""}</td>
            <td>${escapeHtml(r.payment || "—")}${r.txnId ? ` <span class="muted mono" style="font-size:12px;">(${escapeHtml(r.txnId)})</span>` : ""}</td>
            <td class="wrap">${escapeHtml(r.details || "—")}</td>
            <td class="num tabular" style="font-weight:600;">${fmtINR(r.amount)}</td>
          </tr>
        `).join("")
      : `<tr><td colspan="6" class="empty-state">No entries yet. Use the Add Expense form above to record your first expense.</td></tr>`;

    // Full Sheet View
    const q = $("sSearch").value.trim().toLowerCase();
    const catFilter = $("sCatFilter").value;
    const payFilter = $("sPayFilter").value;
    const monthFilter = $("sMonthFilter").value;
    const filtered = sortedDesc.filter(r =>
      (catFilter === "ALL" || r.category === catFilter) &&
      (payFilter === "ALL" || (r.payment || "") === payFilter) &&
      (monthFilter === "ALL" || monthKey(r.date) === monthFilter) &&
      (!q ||
        r.category.toLowerCase().includes(q) ||
        (r.details || "").toLowerCase().includes(q) ||
        (r.payment || "").toLowerCase().includes(q) ||
        (r.txnId || "").toLowerCase().includes(q) ||
        r.date.includes(q))
    );

    const asc = [...filtered].reverse();
    const runMap = {};
    let running = 0;
    asc.forEach(r => {
      running += r.amount;
      runMap[r.id] = running;
    });

    $("sTableBody").innerHTML = filtered.length
      ? filtered.map((r, i) => `
          <tr>
            <td class="center mono muted">${i + 1}</td>
            <td class="mono">${escapeHtml(r.date)}</td>
            <td class="mono muted">${escapeHtml(r.time)}</td>
            <td style="font-weight:500;">${escapeHtml(r.category)}${r.pending ? '<span class="badge-pending">pending</span>' : ""}</td>
            <td>${escapeHtml(r.payment || "—")}</td>
            <td class="mono muted">${escapeHtml(r.txnId || "—")}</td>
            <td class="wrap">${escapeHtml(r.details || "—")}</td>
            <td class="num tabular" style="font-weight:600;">${fmtINR(r.amount)}</td>
            <td class="num tabular muted">${fmtINR(runMap[r.id])}</td>
            <td class="center"><button type="button" data-del="${escapeHtml(r.id)}" class="btn-danger-ghost del-btn">Del</button></td>
          </tr>
        `).join("")
      : `<tr><td colspan="10" class="empty-state">No matching rows.</td></tr>`;

    const sheetTotal = filtered.reduce((s, r) => s + r.amount, 0);
    $("sFooterCount").textContent = filtered.length + (filtered.length === 1 ? " row" : " rows");
    $("sFooterTotal").textContent = "Total: " + fmtINR(sheetTotal);

    // Monthly Pivot Table
    const months = [...new Set(state.expenses.map(r => monthKey(r.date)))].sort();
    const usedCats = [...new Set(state.expenses.map(r => r.category))].sort();
    if (!months.length) {
      $("pivotTable").innerHTML = `<tbody><tr><td class="empty-state">Add expenses to see your monthly breakdown.</td></tr></tbody>`;
      return;
    }

    const headRow = `<tr>
      <th>Category</th>
      ${months.map(m => `<th class="num">${fmtMonthLabel(m)}</th>`).join("")}
      <th class="num">Total</th>
    </tr>`;

    const bodyRows = usedCats.map(cat => {
      let rowSum = 0;
      const cells = months.map(m => {
        const val = state.expenses
          .filter(r => r.category === cat && monthKey(r.date) === m)
          .reduce((s, r) => s + r.amount, 0);
        rowSum += val;
        return `<td class="num tabular ${val ? "" : "muted"}">${val ? fmtINR(val) : "—"}</td>`;
      }).join("");
      return `<tr>
        <td style="font-weight:500;">${escapeHtml(cat)}</td>
        ${cells}
        <td class="num tabular" style="font-weight:600;">${fmtINR(rowSum)}</td>
      </tr>`;
    }).join("");

    let grandTotal = 0;
    const footCells = months.map(m => {
      const val = state.expenses.filter(r => monthKey(r.date) === m).reduce((s, r) => s + r.amount, 0);
      grandTotal += val;
      return `<td class="num tabular">${fmtINR(val)}</td>`;
    }).join("");

    $("pivotTable").innerHTML = `<thead>${headRow}</thead><tbody>${bodyRows}</tbody><tfoot><tr>
      <td>Monthly Total</td>
      ${footCells}
      <td class="num tabular">${fmtINR(grandTotal)}</td>
    </tr></tfoot>`;
  }

  function bindDeleteButtons() {
    document.querySelectorAll(".del-btn").forEach(btn => {
      btn.addEventListener("click", () => deleteExpense(btn.dataset.del));
    });
  }

  function renderAll() {
    updateFilterDropdowns();
    renderSyncStatus();
    renderMobile();
    renderDesktop();
    bindDeleteButtons();
  }

  // ---------- Event Wiring ----------
  $("mCustomDate").value = todayISO();
  $("dCustomDate").value = todayISO();
  $("dScriptUrl").value = state.scriptUrl;
  $("mScriptUrl").value = state.scriptUrl;

  function wirePaymentToggle(prefix) {
    const payEl = $(prefix + "Payment");
    const txnWrap = $(prefix + "TxnWrap");
    const txnInput = $(prefix + "TxnId");
    function sync() {
      const isUpi = payEl.value === "UPI";
      txnWrap.classList.toggle("hidden", !isUpi);
      if (!isUpi) txnInput.value = "";
    }
    payEl.addEventListener("change", sync);
    sync();
  }

  wirePaymentToggle("m");
  wirePaymentToggle("d");

  $("mobileForm").addEventListener("submit", e => {
    e.preventDefault();
    let date = todayISO();
    if (state.dateMode === "yesterday") date = isoDaysAgo(1);
    else if (state.dateMode === "custom") date = $("mCustomDate").value || todayISO();

    const payment = $("mPayment").value;
    addExpense({
      category: mobileCatCtrl.getCategory(),
      amount: $("mAmount").value,
      details: $("mDetails").value,
      date,
      payment,
      txnId: payment === "UPI" ? $("mTxnId").value : ""
    });
    $("mAmount").value = "";
    $("mDetails").value = "";
    $("mTxnId").value = "";
    mobileCatCtrl.resetAfterSave();
  });

  $("desktopForm").addEventListener("submit", e => {
    e.preventDefault();
    let date = todayISO();
    if (state.desktopDateMode === "yesterday") date = isoDaysAgo(1);
    else if (state.desktopDateMode === "custom") date = $("dCustomDate").value || todayISO();

    const payment = $("dPayment").value;
    addExpense({
      category: desktopCatCtrl.getCategory(),
      amount: $("dAmount").value,
      details: $("dDetails").value,
      date,
      payment,
      txnId: payment === "UPI" ? $("dTxnId").value : ""
    });
    $("dAmount").value = "";
    $("dDetails").value = "";
    $("dTxnId").value = "";
    desktopCatCtrl.resetAfterSave();
  });

  document.querySelectorAll(".mtab-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      state.mobileTab = btn.dataset.mtab;
      renderMobile();
      bindDeleteButtons();
    });
  });

  document.querySelectorAll(".dtab-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      state.desktopTab = btn.dataset.dtab;
      renderDesktop();
      bindDeleteButtons();
    });
  });

  document.querySelectorAll(".date-chip").forEach(btn => {
    btn.addEventListener("click", () => {
      state.dateMode = btn.dataset.dateMode;
      renderMobile();
    });
  });

  document.querySelectorAll(".ddate-chip").forEach(btn => {
    btn.addEventListener("click", () => {
      state.desktopDateMode = btn.dataset.ddateMode;
      renderDesktop();
      if (state.desktopDateMode === "custom") {
        $("dCustomDate").focus();
      }
    });
  });

  $("dDateCancel").addEventListener("click", () => {
    state.desktopDateMode = "today";
    renderDesktop();
  });

  document.querySelectorAll(".msum-toggle").forEach(btn => {
    btn.addEventListener("click", () => {
      state.mobileSumMode = btn.dataset.msum;
      renderMobile();
    });
  });

  $("mSeeAllBtn").addEventListener("click", () => { state.mobileTab = "history"; renderMobile(); bindDeleteButtons(); });
  $("sideSyncBtn").addEventListener("click", () => { state.desktopTab = "settings"; renderDesktop(); });
  $("mobSyncBtn").addEventListener("click", () => { state.mobileTab = "settings"; renderMobile(); });

  $("dMonthSelect").addEventListener("change", () => { state.analyticsMonth = $("dMonthSelect").value; renderDesktop(); });
  $("mSearch").addEventListener("input", () => { renderMobile(); bindDeleteButtons(); });
  $("sSearch").addEventListener("input", () => { renderDesktop(); bindDeleteButtons(); });
  $("sCatFilter").addEventListener("change", () => { renderDesktop(); bindDeleteButtons(); });
  $("sPayFilter").addEventListener("change", () => { renderDesktop(); bindDeleteButtons(); });
  $("sMonthFilter").addEventListener("change", () => { renderDesktop(); bindDeleteButtons(); });

  ["sideExportBtn", "sExportCsv", "pExportCsv", "dExportSettingsBtn", "mExportBtn"].forEach(id => {
    $(id).addEventListener("click", exportCsv);
  });

  function loadSamples() {
    if (state.expenses.length && !confirm("Add sample expenses to your list for testing?")) return;
    state.expenses = [...sampleExpenses(), ...state.expenses];
    persist();
    renderAll();
    showToast("Sample data loaded");
  }

  $("dLoadSampleBtn").addEventListener("click", loadSamples);
  $("dLoadSampleLink").addEventListener("click", loadSamples);
  $("mLoadSampleBtn").addEventListener("click", loadSamples);
  $("mSampleBtn2").addEventListener("click", loadSamples);

  function clearLocalData() {
    if (!confirm("Clear all local entries on this device? (Your Google Sheet rows are untouched.)")) return;
    state.expenses = [];
    state.pendingDeletes = [];
    persist();
    renderAll();
    showToast("Local data cleared");
  }

  $("dClearLocalBtn").addEventListener("click", clearLocalData);
  $("mClearBtn").addEventListener("click", clearLocalData);

  $("dSaveUrlBtn").addEventListener("click", () => saveScriptUrl($("dScriptUrl").value));
  $("mSaveUrlBtn").addEventListener("click", () => saveScriptUrl($("mScriptUrl").value));
  $("dDisconnectBtn").addEventListener("click", () => saveScriptUrl(""));
  $("dPullBtn").addEventListener("click", () => pullFromSheet(false));
  $("mPullBtn").addEventListener("click", () => pullFromSheet(false));
  $("dPushBtn").addEventListener("click", pushAllLocal);
  $("mPushBtn").addEventListener("click", pushAllLocal);
  $("dSyncNowBtn").addEventListener("click", async () => {
    await syncPending(false);
    await pullFromSheet(false);
  });

  window.addEventListener("online", () => {
    if (hasSheet()) {
      syncPending(true).then(() => pullFromSheet(true));
    }
  });

  // Register Service Worker for offline PWA support (only on http/https)
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }

  // Initial render + silent sync if connected
  renderAll();
  if (hasSheet() && navigator.onLine) {
    syncPending(true).then(() => pullFromSheet(true));
  }
})();
