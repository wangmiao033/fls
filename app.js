const STORAGE_KEY = "fulishe.local.benefits";
const SAVED_KEY = "fulishe.saved.ids";

const state = {
  category: "全部",
  status: "全部",
  query: "",
  benefits: [],
  savedIds: new Set()
};

const els = {
  grid: document.querySelector("#benefitGrid"),
  search: document.querySelector("#searchInput"),
  categoryButtons: document.querySelectorAll("[data-category]"),
  statusButtons: document.querySelectorAll("[data-status]"),
  drawer: document.querySelector("#detailDrawer"),
  drawerBackdrop: document.querySelector("#drawerBackdrop"),
  detailContent: document.querySelector("#detailContent"),
  closeDrawerBtn: document.querySelector("#closeDrawerBtn"),
  adminDialog: document.querySelector("#adminDialog"),
  adminForm: document.querySelector("#adminForm"),
  openAdminBtn: document.querySelector("#openAdminBtn"),
  closeAdminBtn: document.querySelector("#closeAdminBtn"),
  clearLocalBtn: document.querySelector("#clearLocalBtn"),
  exportBtn: document.querySelector("#exportBtn"),
  toast: document.querySelector("#toast"),
  metricCount: document.querySelector("#metricCount"),
  metricSaved: document.querySelector("#metricSaved"),
  activeCount: document.querySelector("#activeCount")
};

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function init() {
  const localBenefits = readJson(STORAGE_KEY, []);
  state.benefits = [...window.DEFAULT_BENEFITS, ...localBenefits];
  state.savedIds = new Set(readJson(SAVED_KEY, []));

  bindEvents();
  render();
}

function bindEvents() {
  els.search.addEventListener("input", (event) => {
    state.query = event.target.value.trim().toLowerCase();
    render();
  });

  els.categoryButtons.forEach((button) => {
    button.addEventListener("click", () => {
      state.category = button.dataset.category;
      setActive(els.categoryButtons, button);
      render();
    });
  });

  els.statusButtons.forEach((button) => {
    button.addEventListener("click", () => {
      state.status = button.dataset.status;
      setActive(els.statusButtons, button);
      render();
    });
  });

  els.grid.addEventListener("click", handleGridClick);
  els.closeDrawerBtn.addEventListener("click", closeDrawer);
  els.drawerBackdrop.addEventListener("click", closeDrawer);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeDrawer();
  });

  els.openAdminBtn.addEventListener("click", () => els.adminDialog.showModal());
  els.closeAdminBtn.addEventListener("click", () => els.adminDialog.close());
  els.adminForm.addEventListener("submit", handleAdminSubmit);
  els.clearLocalBtn.addEventListener("click", clearLocalBenefits);
  els.exportBtn.addEventListener("click", exportBenefits);
}

function setActive(buttons, activeButton) {
  buttons.forEach((button) => button.classList.toggle("is-active", button === activeButton));
}

function getFilteredBenefits() {
  return state.benefits.filter((benefit) => {
    const categoryMatched = state.category === "全部" || benefit.category === state.category;
    const statusMatched = state.status === "全部" || benefit.status === state.status;
    const haystack = [
      benefit.title,
      benefit.category,
      benefit.summary,
      benefit.value,
      benefit.deadline,
      benefit.code,
      ...(benefit.tags || [])
    ]
      .join(" ")
      .toLowerCase();
    const queryMatched = !state.query || haystack.includes(state.query);
    return categoryMatched && statusMatched && queryMatched;
  });
}

function render() {
  const benefits = getFilteredBenefits();
  els.grid.innerHTML = benefits.length
    ? benefits.map(renderCard).join("")
    : '<div class="empty">没有匹配的福利</div>';

  els.metricCount.textContent = String(state.benefits.length);
  els.metricSaved.textContent = String(state.savedIds.size);
  els.activeCount.textContent = String(
    state.benefits.filter((benefit) => benefit.status !== "已过期").length
  );
}

function renderCard(benefit) {
  const saved = state.savedIds.has(benefit.id);
  return `
    <article class="benefit-card" data-id="${escapeAttr(benefit.id)}">
      ${renderVisual(benefit.visual)}
      <div class="card-body">
        <div class="card-head">
          <h2>${escapeHtml(benefit.title)}</h2>
          <button class="save-button ${saved ? "is-saved" : ""}" type="button" data-action="save" aria-label="${saved ? "取消收藏" : "收藏"}">${saved ? "★" : "☆"}</button>
        </div>
        <span class="status status-${escapeAttr(benefit.status)}">${escapeHtml(benefit.status)}</span>
        <p class="summary">${escapeHtml(benefit.summary)}</p>
        <div class="tags">${(benefit.tags || []).slice(0, 3).map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`).join("")}</div>
        <div class="meta-row">
          <span><strong>${escapeHtml(benefit.value || "待补充")}</strong>福利价值</span>
          <span><strong>${escapeHtml(benefit.deadline || "待补充")}</strong>有效期</span>
        </div>
        <div class="card-actions">
          <button class="primary-button" type="button" data-action="detail">查看领取方式</button>
          <button class="copy-button" type="button" data-action="copy">复制链接</button>
        </div>
      </div>
    </article>
  `;
}

function renderVisual(type = "tool") {
  const visualClass = `visual-${type}`;
  const badge = {
    domain: "FREEDOMAIN",
    cloud: "CLOUD CREDIT",
    tool: "PRO TRIAL",
    coupon: "COUPON"
  }[type] || "BENEFIT";

  return `
    <div class="visual ${visualClass}" aria-hidden="true">
      <div class="visual-inner">
        <div class="visual-browser">
          <div class="visual-bar"><i></i><i></i><i></i></div>
          <div class="visual-body">
            <span class="visual-badge">${badge}</span>
            <span class="visual-title"></span>
            <span class="visual-line"></span>
            <span class="visual-line short"></span>
          </div>
        </div>
      </div>
    </div>
  `;
}

function handleGridClick(event) {
  const button = event.target.closest("button");
  const card = event.target.closest(".benefit-card");
  if (!button || !card) return;

  const benefit = state.benefits.find((item) => item.id === card.dataset.id);
  if (!benefit) return;

  const action = button.dataset.action;
  if (action === "detail") openDrawer(benefit);
  if (action === "copy") copyText(benefit.link || benefit.code || benefit.title);
  if (action === "save") toggleSaved(benefit.id);
}

function openDrawer(benefit) {
  els.detailContent.innerHTML = `
    <div class="detail">
      ${renderVisual(benefit.visual)}
      <div>
        <p class="eyebrow">${escapeHtml(benefit.category)}</p>
        <h2>${escapeHtml(benefit.title)}</h2>
        <p class="summary">${escapeHtml(benefit.summary)}</p>
        <div class="tags">
          <span class="status status-${escapeAttr(benefit.status)}">${escapeHtml(benefit.status)}</span>
          ${(benefit.tags || []).map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`).join("")}
        </div>
      </div>

      <section class="detail-section">
        <h3>领取步骤</h3>
        <ol class="step-list">
          ${(benefit.steps || []).map((step, index) => `<li><span>${index + 1}</span>${escapeHtml(step)}</li>`).join("")}
        </ol>
      </section>

      <section class="detail-section">
        <h3>链接</h3>
        <div class="link-box">
          <code>${escapeHtml(benefit.link || "未填写")}</code>
          <button class="copy-button" type="button" data-copy="${escapeAttr(benefit.link || "")}">复制</button>
        </div>
      </section>

      ${
        benefit.code
          ? `<section class="detail-section">
              <h3>邀请码</h3>
              <div class="link-box">
                <code>${escapeHtml(benefit.code)}</code>
                <button class="copy-button" type="button" data-copy="${escapeAttr(benefit.code)}">复制</button>
              </div>
            </section>`
          : ""
      }

      <section class="detail-section">
        <h3>说明</h3>
        <p class="summary">${escapeHtml(benefit.note || "暂无补充说明。")}</p>
      </section>
    </div>
  `;

  els.detailContent.querySelectorAll("[data-copy]").forEach((button) => {
    button.addEventListener("click", () => copyText(button.dataset.copy));
  });

  els.drawerBackdrop.hidden = false;
  els.drawer.classList.add("is-open");
  els.drawer.setAttribute("aria-hidden", "false");
}

function closeDrawer() {
  els.drawer.classList.remove("is-open");
  els.drawer.setAttribute("aria-hidden", "true");
  els.drawerBackdrop.hidden = true;
}

function toggleSaved(id) {
  if (state.savedIds.has(id)) {
    state.savedIds.delete(id);
    showToast("已取消收藏");
  } else {
    state.savedIds.add(id);
    showToast("已收藏");
  }
  writeJson(SAVED_KEY, [...state.savedIds]);
  render();
}

function handleAdminSubmit(event) {
  event.preventDefault();
  const formData = new FormData(els.adminForm);
  const title = formData.get("title").toString().trim();
  const category = formData.get("category").toString();
  const steps = formData
    .get("steps")
    .toString()
    .split("\n")
    .map((step) => step.trim())
    .filter(Boolean);

  const benefit = {
    id: `local-${Date.now()}`,
    title,
    category,
    status: formData.get("status").toString(),
    summary: formData.get("summary").toString().trim(),
    value: formData.get("value").toString().trim() || "待补充",
    deadline: formData.get("deadline").toString().trim() || "长期有效",
    link: formData.get("link").toString().trim(),
    code: formData.get("code").toString().trim(),
    tags: [category, formData.get("value").toString().trim()].filter(Boolean),
    visual: pickVisual(category),
    steps: steps.length ? steps : ["打开链接。", "按页面提示完成领取。"],
    note: "本地新增内容，导出数据后可同步到正式站点。"
  };

  const localBenefits = readJson(STORAGE_KEY, []);
  localBenefits.unshift(benefit);
  writeJson(STORAGE_KEY, localBenefits);

  state.benefits = [...window.DEFAULT_BENEFITS, ...localBenefits];
  els.adminForm.reset();
  els.adminDialog.close();
  showToast("已保存到本地");
  render();
}

function clearLocalBenefits() {
  localStorage.removeItem(STORAGE_KEY);
  state.benefits = [...window.DEFAULT_BENEFITS];
  els.adminDialog.close();
  showToast("已清空本地新增");
  render();
}

function exportBenefits() {
  const payload = JSON.stringify(state.benefits, null, 2);
  copyText(payload, "数据已复制");
}

function pickVisual(category) {
  const map = {
    邀请奖励: "domain",
    云服务: "cloud",
    软件工具: "tool",
    优惠券: "coupon",
    免费资源: "domain"
  };
  return map[category] || "tool";
}

async function copyText(text, message = "已复制") {
  if (!text) {
    showToast("暂无可复制内容");
    return;
  }

  try {
    await navigator.clipboard.writeText(text);
    showToast(message);
  } catch {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand("copy");
    textarea.remove();
    showToast(message);
  }
}

function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.add("is-visible");
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => {
    els.toast.classList.remove("is-visible");
  }, 1800);
}

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function escapeAttr(value = "") {
  return escapeHtml(value);
}

init();
