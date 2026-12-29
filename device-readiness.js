(() => {
  const button = document.getElementById("checkDeviceReadiness");
  const status = document.getElementById("deviceReadinessStatus");
  const results = document.getElementById("deviceReadinessResults");
  if (!button || !status || !results) return;

  const models = [
    { name: "Image · Bonsai Image", bytes: 3.9 * 1024 ** 3 },
    { name: "Video · Wan 2.1", bytes: 6.7 * 1024 ** 3 },
    { name: "Music · ACE-Step 1.5", bytes: 10.8 * 1024 ** 3 },
  ];
  const gb = (bytes) => (bytes / 1024 ** 3).toFixed(1);

  function addResult(label, detail, state) {
    const item = document.createElement("li");
    item.className = state ? `readiness-result ${state}` : "readiness-result";
    const title = document.createElement("strong");
    title.textContent = label;
    const description = document.createElement("span");
    description.textContent = detail;
    item.append(title, description);
    results.append(item);
  }

  async function check() {
    button.disabled = true;
    results.replaceChildren();
    status.textContent = "Checking browser, WebGPU adapter and available browser storage…";
    try {
      if (!window.isSecureContext) {
        addResult("Secure page", "Open the studio through HTTPS or localhost. WebGPU is restricted on insecure pages.", "warning");
      } else {
        addResult("Secure page", "HTTPS / secure context detected.", "success");
      }

      let adapter = null;
      if (!navigator.gpu) {
        addResult("WebGPU", "Not available in this browser context. Try an up-to-date Chrome or Edge browser with compatible graphics.", "warning");
      } else {
        try {
          adapter = await navigator.gpu.requestAdapter();
        } catch (error) {
          addResult("WebGPU", error instanceof Error ? error.message : String(error), "warning");
        }
        if (adapter) {
          addResult("WebGPU", "A GPU adapter was detected. This does not guarantee enough GPU memory for every model.", "success");
        } else if (navigator.gpu) {
          addResult("WebGPU", "The browser exposes WebGPU, but no compatible adapter was returned. Check browser settings and graphics drivers.", "warning");
        }
      }

      let available = null;
      if (navigator.storage?.estimate) {
        try {
          const estimate = await navigator.storage.estimate();
          if (Number.isFinite(estimate.quota) && Number.isFinite(estimate.usage)) {
            available = Math.max(0, estimate.quota - estimate.usage);
            addResult("Browser storage estimate", `${gb(available)} GB available of ${gb(estimate.quota)} GB reported quota. Actual model caching can still be limited by browser and device policies.`, "info");
          } else {
            addResult("Browser storage", "The browser did not provide a usable quota estimate.", "info");
          }
        } catch (error) {
          addResult("Browser storage", `Could not read storage estimate: ${error instanceof Error ? error.message : String(error)}`, "info");
        }
      } else {
        addResult("Browser storage", "Storage quota estimates are not supported in this browser.", "info");
      }

      for (const model of models) {
        if (available === null) {
          addResult(model.name, `Approximately ${gb(model.bytes)} GB plus working space is needed; storage availability could not be confirmed.`, "info");
        } else {
          const needed = model.bytes * 1.15;
          const enough = available >= needed;
          addResult(model.name, `About ${gb(model.bytes)} GB model download, plus working space. ${enough ? "The reported quota estimate appears sufficient." : "The reported quota estimate may be too low; free browser storage before downloading."}`, enough ? "success" : "warning");
        }
      }

      status.textContent = adapter
        ? "GPU adapter detected. Review the storage estimates below; model-specific checks still run before each download."
        : "WebGPU readiness check found a blocker. The poster editor remains available; browser AI generation needs a compatible GPU adapter.";
      return { webgpu: Boolean(adapter), availableBytes: available };
    } catch (error) {
      status.textContent = `Readiness check failed: ${error instanceof Error ? error.message : String(error)}`;
      return { webgpu: false, availableBytes: null, error: status.textContent };
    } finally {
      button.disabled = false;
    }
  }

  button.addEventListener("click", check);
  window.synvoraithDeviceReadiness = { check };
})();