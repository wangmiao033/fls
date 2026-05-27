const copyDomainBtn = document.querySelector("#copyDomainBtn");
const robotWakeBtn = document.querySelector("#robotWakeBtn");
const pixelRobot = document.querySelector("#pixelRobot");
const botStatus = document.querySelector("#botStatus");
const botLine = document.querySelector("#botLine");
const toast = document.querySelector("#toast");
const domain = "https://www.playbox.dpdns.org";

const botModes = [
  ["ready", "点击机器人，切换开发模式。"],
  ["thinking", "正在把需求拆成页面、接口和 AI 工作流。"],
  ["building", "优先做能演示的版本，再补复杂功能。"],
  ["shipping", "可以部署临时官网，也可以后续拆小程序。"]
];

let botModeIndex = 0;
let awakeTimer;

copyDomainBtn?.addEventListener("click", async () => {
  await copyText(domain, "域名已复制");
});

robotWakeBtn?.addEventListener("click", () => {
  wakeRobot();
  nextBotMode();
});

pixelRobot?.addEventListener("click", () => {
  wakeRobot();
  nextBotMode();
});

document.querySelectorAll("[data-bot]").forEach((card) => {
  card.addEventListener("mouseenter", () => {
    wakeRobot();
    setBotMode("scan", card.dataset.bot);
  });
});

window.addEventListener("pointermove", (event) => {
  if (!pixelRobot) return;
  const rect = pixelRobot.getBoundingClientRect();
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;
  const x = clamp((event.clientX - centerX) / 30, -6, 6);
  const y = clamp((event.clientY - centerY) / 36, -5, 5);
  pixelRobot.style.setProperty("--eye-x", `${x}px`);
  pixelRobot.style.setProperty("--eye-y", `${y}px`);
});

async function copyText(text, message) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(message);
  } catch {
    const input = document.createElement("input");
    input.value = text;
    document.body.appendChild(input);
    input.select();
    document.execCommand("copy");
    input.remove();
    showToast(message);
  }
}

function nextBotMode() {
  botModeIndex = (botModeIndex + 1) % botModes.length;
  setBotMode(botModes[botModeIndex][0], botModes[botModeIndex][1]);
}

function setBotMode(status, line) {
  if (!botStatus || !botLine) return;
  botStatus.textContent = status;
  botLine.textContent = line;
}

function wakeRobot() {
  if (!pixelRobot) return;
  pixelRobot.classList.add("is-awake");
  window.clearTimeout(awakeTimer);
  awakeTimer = window.setTimeout(() => {
    pixelRobot.classList.remove("is-awake");
  }, 2600);
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => {
    toast.classList.remove("is-visible");
  }, 1800);
}
