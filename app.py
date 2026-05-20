from flask import Flask, render_template, jsonify
import psutil
import time
import os
from collections import deque

app = Flask(__name__)

history = deque(maxlen=30)

def get_temperature():
    thermal_path = "/sys/class/thermal/thermal_zone0/temp"
    if os.path.exists(thermal_path):
        try:
            with open(thermal_path, "r") as f:
                return round(int(f.read().strip()) / 1000, 1)
        except Exception:
            return None
    return None

def get_load_average():
    if hasattr(os, "getloadavg"):
        try:
            return round(os.getloadavg()[0], 2)
        except Exception:
            return None
    return None

def get_stats():
    vm = psutil.virtual_memory()
    boot_time = psutil.boot_time()

    stats = {
        "cpu_percent": round(psutil.cpu_percent(interval=0.3), 1),
        "memory_percent": round(vm.percent, 1),
        "memory_used_mb": round(vm.used / (1024 * 1024), 1),
        "memory_total_mb": round(vm.total / (1024 * 1024), 1),
        "memory_available_mb": round(vm.available / (1024 * 1024), 1),
        "cpu_count": psutil.cpu_count(logical=True),
        "uptime_seconds": int(time.time() - boot_time),
        "temperature_c": get_temperature(),
        "load_average_1m": get_load_average()
    }
    return stats

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/api/stats")
def stats():
    current = get_stats()

    history.append({
        "time": time.strftime("%H:%M:%S"),
        "cpu": current["cpu_percent"],
        "memory": current["memory_percent"]
    })

    return jsonify({
        "current": current,
        "history": list(history)
    })

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5001, debug=True)