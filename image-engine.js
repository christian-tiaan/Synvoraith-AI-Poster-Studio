(() => {
  const byId = (id) => document.getElementById(id);
  const generateButton = byId("generateAiImage");
  const stopButton = byId("stopAiImage");
  const releaseButton = byId("releaseAiModel");
  const promptInput = byId("imagePrompt");
  const aspectInput = byId("imageAspect");
  const styleInput = byId("imageStyle");
  const seedInput = byId("imageSeed");
  const status = byId("imageEngineStatus");
  const progress = byId("imageEngineProgress");
  const preview = byId("generatedAiImage");
  const placeholder = byId("imagePreviewPlaceholder");
  const download = byId("downloadAiImage");
  const useAsPosterButton = byId("useAiImageAsPoster");
  const buildPosterButton = byId("buildPosterFromAiImage");
  const MODEL_ID = "prism-ml/bonsai-image-ternary-4B-mlx-2bit";
  const MODEL_SIZE_BYTES = 3.9 * 1024 * 1024 * 1024;
  const dimensions = {
    square: [768, 768],
    portrait: [768, 960],
    // Bonsai Image expects width and height to be multiples of 32.
    landscape: [1024, 544],
    story: [640, 1152],
  };

  let DiffusionPipeline = null;
  let Generator = null;
  let pipeline = null;
  let activeController = null;
  let imageUrl = null;
  let busy = false;

  const setStatus = (message) => { status.textContent = message; };
  const setBusy = (value) => {
    busy = value;
    generateButton.disabled = value;
    stopButton.disabled = true;
    releaseButton.disabled = value || !pipeline;
  };
  const revokePreview = () => {
    if (imageUrl) URL.revokeObjectURL(imageUrl);
    imageUrl = null;
  };

  async function checkStorage() {
    if (!navigator.storage?.estimate) return;
    const estimate = await navigator.storage.estimate();
    if (Number.isFinite(estimate.quota) && Number.isFinite(estimate.usage)) {
      const free = estimate.quota - estimate.usage;
      if (free < MODEL_SIZE_BYTES * 1.15) {
        const freeGb = (free / (1024 ** 3)).toFixed(1);
        throw new Error(`Your browser reports only ${freeGb} GB of available storage. The model needs about 3.9 GB plus working space. Free device storage and try again.`);
      }
    }
  }

  async function loadPipeline() {
    if (pipeline) return pipeline;
    await window.synvoraithMediaRuntime?.claim("image");
    if (!navigator.gpu) {
      throw new Error("WebGPU is unavailable. Open this page in an up-to-date Chrome or Edge browser on a device with WebGPU-compatible graphics.");
    }

    if (!DiffusionPipeline || !Generator) {
      setStatus("Loading the open-source WebGPU engine…");
      const library = await import("https://cdn.jsdelivr.net/npm/@huggingface/diffusers@0.0.1-preview.2");
      DiffusionPipeline = library.DiffusionPipeline;
      Generator = library.Generator;
    }
    setStatus("Checking whether this device can run the model…");
    const support = await DiffusionPipeline.checkAvailability(MODEL_ID);
    if (!support.ok) throw new Error(support.reason || "This device does not meet the model's WebGPU requirements.");

    await checkStorage();
    progress.hidden = false;
    progress.value = 0;
    setStatus("Preparing the open-source image model. The first download is approximately 3.9 GB and may take time.");

    pipeline = await DiffusionPipeline.from_pretrained(MODEL_ID, {
      device_map: "cpu",
      signal: activeController?.signal,
      progress_callback: ({ component, loaded, total, phase }) => {
        if (loaded !== undefined && total) {
          const percent = Math.max(0, Math.min(100, Math.round((loaded / total) * 100)));
          progress.value = percent;
          setStatus(`Downloading ${component || "model weights"}: ${percent}%`);
        } else if (phase === "loaded") {
          setStatus(`Loaded ${component || "model component"}…`);
        }
      },
    });
    // Register cleanup as soon as the pipeline exists. If offload setup fails,
    // the user can still release the partially initialized model safely.
    window.synvoraithMediaRuntime?.register("image", releaseModel);
    releaseButton.disabled = false;
    pipeline.enable_model_cpu_offload();
    progress.value = 100;
    setStatus("Image model loaded and ready. Weights may be reused from browser storage on later visits.");
    releaseButton.disabled = false;
    return pipeline;
  }

  async function generateImage() {
    if (busy) return;
    const prompt = promptInput.value.trim();
    if (!prompt) {
      setStatus("Enter an image description before generating.");
      promptInput.focus();
      return;
    }

    setBusy(true);
    activeController = new AbortController();
    stopButton.disabled = false;
    try {
      const pipe = await loadPipeline();
      const [width, height] = dimensions[aspectInput.value] || dimensions.portrait;
      const parsedSeed = Number.parseInt(seedInput.value, 10);
      const seed = Number.isFinite(parsedSeed) ? Math.max(0, Math.min(2147483647, parsedSeed)) : 42;
      setStatus("Generating your image on this device…");
      progress.hidden = false;
      progress.value = 0;

      const result = await pipe({
        prompt: `${prompt}. Visual style: ${styleInput.value}.`,
        width,
        height,
        num_inference_steps: 4,
        generator: new Generator().manual_seed(seed),
        signal: activeController.signal,
        progress_callback: (stage, step, total) => {
          if (stage === "denoise" && Number.isFinite(step) && Number.isFinite(total)) {
            progress.value = Math.round((step / total) * 100);
            setStatus(`Generating image: step ${step} of ${total}`);
          }
        },
      });

      if (!result.images?.length) throw new Error("The model completed without returning an image.");
      const blob = await result.images[0].toBlob();
      if (!(blob instanceof Blob) || blob.size === 0) {
        throw new Error("The image encoder did not return a usable PNG file.");
      }
      revokePreview();
      imageUrl = URL.createObjectURL(blob);
      preview.src = imageUrl;
      preview.hidden = false;
      placeholder.hidden = true;
      download.href = imageUrl;
      download.hidden = false;
      useAsPosterButton.hidden = false;
      buildPosterButton.hidden = false;
      setStatus("Image generated successfully. Preview it, download it, or send it to the poster editor.");
      progress.value = 100;
    } catch (error) {
      if (!pipeline) window.synvoraithMediaRuntime?.clear("image");
      else releaseButton.disabled = false;
      if (error?.name === "AbortError") {
        setStatus("Stopped. Model loading or image generation was cancelled.");
      } else {
        setStatus(error instanceof Error ? error.message : String(error));
      }
    } finally {
      activeController = null;
      setBusy(false);
    }
  }

  let modelReleasePromise = null;
  async function releaseModel() {
    if (modelReleasePromise) return modelReleasePromise;
    if (busy) return false;
    if (!pipeline) { window.synvoraithMediaRuntime?.clear("image"); return true; }
    const current = pipeline;
    modelReleasePromise = (async () => {
      releaseButton.disabled = true;
      setStatus("Releasing model resources…");
      try {
        await current.dispose();
        pipeline = null;
        window.synvoraithMediaRuntime?.clear("image");
        setStatus("Model released from GPU memory. Browser-cached weights can be loaded again later.");
        return true;
      } catch (error) {
        setStatus(`Model release reported: ${error instanceof Error ? error.message : String(error)}`);
        return false;
      } finally {
        modelReleasePromise = null;
        releaseButton.disabled = busy || !pipeline;
      }
    })();
    return modelReleasePromise;
  }

  generateButton.addEventListener("click", generateImage);
  stopButton.addEventListener("click", () => {
    if (activeController) activeController.abort();
  });
  releaseButton.addEventListener("click", releaseModel);
  useAsPosterButton.addEventListener("click", async () => {
    if (!imageUrl) return;
    try {
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const file = new File([blob], "synvoraith-ai-generated.png", { type: "image/png" });
      const transfer = new DataTransfer();
      transfer.items.add(file);
      const upload = document.getElementById("imageLayerUpload");
      upload.files = transfer.files;
      upload.dispatchEvent(new Event("change", { bubbles: true }));
      document.getElementById("workspace").scrollIntoView({ behavior: "smooth", block: "start" });
      setStatus("Generated image added as a separate movable poster image layer. Select it, resize it, and arrange it in the poster.");
    } catch (error) {
      setStatus(`Could not transfer image to Poster Studio: ${error instanceof Error ? error.message : String(error)}`);
    }
  });

  buildPosterButton.addEventListener("click", async () => {
    if (!imageUrl) return;
    try {
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const file = new File([blob], "synvoraith-ai-artwork.png", { type: "image/png" });
      const transfer = new DataTransfer();
      transfer.items.add(file);
      const upload = byId("imageLayerUpload");
      upload.files = transfer.files;
      upload.dispatchEvent(new Event("change", { bubbles: true }));

      const topic = byId("aiTopic")?.value.trim() || "A new creative idea";
      const posterFormat = byId("format");
      if (posterFormat && dimensions[aspectInput.value]) {
        posterFormat.value = aspectInput.value;
        posterFormat.dispatchEvent(new Event("input", { bubbles: true }));
        posterFormat.dispatchEvent(new Event("change", { bubbles: true }));
      }
      const headline = byId("headline");
      const support = byId("support");
      const footer = byId("footer");
      const fillIfEmpty = (field, value) => {
        if (!field || field.value.trim()) return;
        field.value = value;
        field.dispatchEvent(new Event("input", { bubbles: true }));
        field.dispatchEvent(new Event("change", { bubbles: true }));
      };
      fillIfEmpty(headline, topic.length > 54 ? topic.slice(0, 51).trimEnd() + "…" : topic);
      fillIfEmpty(support, "Explore the idea. Understand the impact. Create what comes next.");
      fillIfEmpty(footer, "SYNVORAITH AI  ·  MEDIA STUDIO");
      byId("workspace")?.scrollIntoView({ behavior: "smooth", block: "start" });
      const statusNode = byId("designPromptStatus");
      if (statusNode) statusNode.textContent = "Artwork added as an independent image layer and starter copy prepared. Position the artwork, then edit the headline and supporting text in Poster Studio.";
    } catch (error) {
      setStatus(`Could not prepare the editable poster: ${error instanceof Error ? error.message : String(error)}`);
    }
  });

  window.addEventListener("pagehide", (event) => {
    // A page entering the back-forward cache is suspended, not destroyed. Keep
    // its model and object URLs alive so a restored page does not race disposal.
    if (event.persisted) return;
    if (activeController) activeController.abort();
    // Do not dispose a pipeline while an inference promise may still be
    // unwinding after abort. The document is leaving permanently, so let the
    // browser reclaim its GPU context rather than racing an in-flight dispose.
    window.synvoraithMediaRuntime?.clear("image");
    revokePreview();
  });

  if (!navigator.gpu) {
    setStatus("WebGPU was not detected. You can still use the poster editor; AI image generation requires a compatible browser and GPU.");
  }
})();
