const cpuCtx = document.getElementById("cpuChart");
const memoryCtx = document.getElementById("memoryChart");
const combinedCtx = document.getElementById("combinedChart");

const commonOptions = {
  responsive: true,
  maintainAspectRatio: false,
  animation: false,
  plugins: {
    legend: {
      labels: {
        color: "#cbd5e1"
      }
    }
  },
  scales: {
    x: {
      ticks: { color: "#94a3b8" },
      grid: { color: "rgba(148, 163, 184, 0.08)" }
    },
    y: {
      min: 0,
      max: 100,
      ticks: { color: "#94a3b8" },
      grid: { color: "rgba(148, 163, 184, 0.08)" }
    }
  }
};

const cpuChart = new Chart(cpuCtx, {
  type: "line",
  data: {
    labels: [],
    datasets: [{
      label: "CPU %",
      data: [],
      borderColor: "#22d3ee",
      backgroundColor: "rgba(34, 211, 238, 0.18)",
      fill: true,
      tension: 0.35,
      borderWidth: 2
    }]
  },
  options: commonOptions
});

const memoryChart = new Chart(memoryCtx, {
  type: "line",
  data: {
    labels: [],
    datasets: [{
      label: "Memory %",
      data: [],
      borderColor: "#a78bfa",
      backgroundColor: "rgba(167, 139, 250, 0.18)",
      fill: true,
      tension: 0.35,
      borderWidth: 2
    }]
  },
  options: commonOptions
});

const combinedChart = new Chart(combinedCtx, {
  type: "line",
  data: {
    labels: [],
    datasets: [
      {
        label: "CPU %",
        data: [],
        borderColor: "#22d3ee",
        backgroundColor: "rgba(34, 211, 238, 0.12)",
        fill: false,
        tension: 0.35,
        borderWidth: 2
      },
      {
        label: "Memory %",
        data: [],
        borderColor: "#a78bfa",
        backgroundColor: "rgba(167, 139, 250, 0.12)",
        fill: false,
        tension: 0.35,
        borderWidth: 2
      }
    ]
  },
  options: commonOptions
});

function formatUptime(seconds) {
  const days = Math.floor(seconds / 86400);
  const hrs = String(Math.floor((seconds % 86400) / 3600)).padStart(2, "0");
  const mins = String(Math.floor((seconds % 3600) / 60)).padStart(2, "0");
  const secs = String(seconds % 60).padStart(2, "0");
  return days > 0 ? `${days}d ${hrs}:${mins}:${secs}` : `${hrs}:${mins}:${secs}`;
}

function getUsageState(value) {
  if (value >= 90) return "Critical";
  if (value >= 75) return "Warning";
  return "Normal";
}

function getTempState(value) {
  if (value === null || value === undefined) return "Unknown";
  if (value >= 80) return "Critical";
  if (value >= 70) return "Warning";
  return "Normal";
}

function applyStatusClass(element, state) {
  if (!element) return;
  element.classList.remove("status-normal", "status-warning", "status-critical", "status-unknown");

  const stateMap = {
    Normal: "status-normal",
    Warning: "status-warning",
    Critical: "status-critical",
    Unknown: "status-unknown",
    Healthy: "status-normal"
  };

  element.classList.add(stateMap[state] || "status-unknown");
}

function setActiveView(viewName) {
  document.querySelectorAll(".view").forEach(section => {
    section.classList.toggle("active", section.dataset.view === viewName);
  });

  document.querySelectorAll("[data-view-link]").forEach(link => {
    link.classList.toggle("active", link.dataset.viewLink === viewName);
  });

  setTimeout(() => {
    cpuChart.resize();
    memoryChart.resize();
    combinedChart.resize();
    cpuChart.update("none");
    memoryChart.update("none");
    combinedChart.update("none");
  }, 50);
}

function handleRoute() {
  const hash = window.location.hash.replace("#", "") || "overview";
  const validViews = ["overview", "performance", "health"];
  setActiveView(validViews.includes(hash) ? hash : "overview");
}

window.addEventListener("hashchange", handleRoute);
window.addEventListener("load", handleRoute);

async function loadStats() {
  try {
    const response = await fetch("/api/stats");
    const payload = await response.json();

    const current = payload.current;
    const history = payload.history;

    const cpuState = getUsageState(current.cpu_percent);
    const memoryState = getUsageState(current.memory_percent);
    const tempState = getTempState(current.temperature_c);

    const overallHealth =
      [cpuState, memoryState, tempState].includes("Critical")
        ? "Critical"
        : [cpuState, memoryState, tempState].includes("Warning")
        ? "Warning"
        : "Healthy";

    document.getElementById("cpuValue").textContent = `${current.cpu_percent}%`;
    document.getElementById("memValue").textContent = `${current.memory_percent}%`;
    document.getElementById("memUsed").textContent = `${current.memory_used_mb} MB`;
    document.getElementById("memTotal").textContent = `of ${current.memory_total_mb} MB total`;
    document.getElementById("tempValue").textContent =
      current.temperature_c !== null ? `${current.temperature_c}°C` : "--";
    document.getElementById("cpuCount").textContent = current.cpu_count;
    document.getElementById("uptimeValue").textContent = formatUptime(current.uptime_seconds);

    document.getElementById("cpuStatus").textContent = cpuState;
    document.getElementById("memoryStatus").textContent = memoryState;
    document.getElementById("loadAverage").textContent =
      current.load_average_1m !== null && current.load_average_1m !== undefined
        ? current.load_average_1m
        : "--";
    document.getElementById("memAvailable").textContent = `${current.memory_available_mb} MB`;
    document.getElementById("cpuLevelText").textContent = cpuState;
    document.getElementById("memoryLevelText").textContent = memoryState;

    document.getElementById("overallHealth").textContent = overallHealth;
    document.getElementById("tempStatus").textContent = tempState;
    document.getElementById("monitoringState").textContent = "Online";

    document.getElementById("healthCpuBadge").textContent = cpuState;
    document.getElementById("healthMemoryBadge").textContent = memoryState;
    document.getElementById("healthTempBadge").textContent = tempState;
    document.getElementById("healthUptime").textContent = formatUptime(current.uptime_seconds);

    applyStatusClass(document.getElementById("cpuStatus"), cpuState);
    applyStatusClass(document.getElementById("memoryStatus"), memoryState);
    applyStatusClass(document.getElementById("cpuLevelText"), cpuState);
    applyStatusClass(document.getElementById("memoryLevelText"), memoryState);
    applyStatusClass(document.getElementById("overallHealth"), overallHealth);
    applyStatusClass(document.getElementById("tempStatus"), tempState);
    applyStatusClass(document.getElementById("healthCpuBadge"), cpuState);
    applyStatusClass(document.getElementById("healthMemoryBadge"), memoryState);
    applyStatusClass(document.getElementById("healthTempBadge"), tempState);

    const labels = history.map(item => item.time);
    const cpuValues = history.map(item => item.cpu);
    const memoryValues = history.map(item => item.memory);

    cpuChart.data.labels = labels;
    cpuChart.data.datasets[0].data = cpuValues;
    memoryChart.data.labels = labels;
    memoryChart.data.datasets[0].data = memoryValues;

    combinedChart.data.labels = labels;
    combinedChart.data.datasets[0].data = cpuValues;
    combinedChart.data.datasets[1].data = memoryValues;

    cpuChart.update("none");
    memoryChart.update("none");
    combinedChart.update("none");
  } catch (error) {
    console.error("Failed to load stats:", error);
    document.getElementById("monitoringState").textContent = "Offline";
    applyStatusClass(document.getElementById("monitoringState"), "Critical");
  }
}

handleRoute();
loadStats();
setInterval(loadStats, 2000);