(() => {
  const $ = (id) => document.getElementById(id);
  const MODEL_VIDEO = "Wan-AI/Wan2.1-T2V-1.3B-Diffusers";
  const MODEL_AUDIO = "ACE-Music/acestep-v15-xl-turbo-diffusers";
  const VIDEO_BYTES = 6.7 * 1024 ** 3;
  const AUDIO_BYTES = 10.8 * 1024 ** 3;
  let library = null;
  let videoPipeline = null;
  let audioPipeline = null;
  let videoBusy = false;
  let audioBusy = false;
  let videoController = null;
  let audioController = null;
  let videoUrl = null;
  let audioUrl = null;

  async function getLibrary() {
    if (!library) library = await import("https://cdn.jsdelivr.net/npm/@huggingface/diffusers@0.0.1-preview.2");
    return library;
  }

  async function checkDeviceAndStorage(modelBytes, statusNode) {
    if (!navigator.gpu) throw new Error("WebGPU is unavailable. Use an up-to-date Chrome or Edge browser with compatible graphics.");
    if (navigator.storage?.estimate) {
      const { quota, usage } = await navigator.storage.estimate();
      if (Number.isFinite(quota) && Number.isFinite(usage) && quota - usage < modelBytes * 1.15) {
        const free = ((quota - usage) / 1024 ** 3).toFixed(1);
        throw new Error(`Browser storage estimate: ${free} GB free. This model needs about ${(modelBytes / 1024 ** 3).toFixed(1)} GB plus working space.`);
      }
    }
    statusNode.textContent = "Checking WebGPU model compatibility…";
  }

  function setVideoBusy(value) {
    videoBusy = value;
    $("generateAiVideo").disabled = value;
    $("stopAiVideo").disabled = true;
    $("releaseAiVideo").disabled = value || !videoPipeline;
  }
  function setAudioBusy(value) {
    audioBusy = value;
    $("generateAiAudio").disabled = value;
    $("stopAiAudio").disabled = true;
    $("releaseAiAudio").disabled = value || !audioPipeline;
  }
  function setProgress(node, stage, step, total) {
    if (stage === "denoise" && Number.isFinite(step) && Number.isFinite(total)) {
      node.value = Math.round(step / total * 100);
    }
  }
  async function loadVideoPipeline() {
    if (videoPipeline) return videoPipeline;
    await window.synvoraithMediaRuntime?.claim("video");
    const lib = await getLibrary();
    await checkDeviceAndStorage(VIDEO_BYTES, $("videoEngineStatus"));
    const support = await lib.WanPipeline.checkAvailability(MODEL_VIDEO);
    if (!support.ok) throw new Error(support.reason || "This device cannot run the selected video model.");
    $("videoEngineProgress").hidden = false;
    $("videoEngineProgress").value = 0;
    $("videoEngineStatus").textContent = "Downloading Wan 2.1 model weights (about 6.7 GB)…";
    videoPipeline = await lib.WanPipeline.from_pretrained(MODEL_VIDEO, {
      device_map: "cpu",
      signal: videoController?.signal,
      progress_callback: ({ component, loaded, total, phase }) => {
        if (loaded !== undefined && total) {
          const percent = Math.max(0, Math.min(100, Math.round(loaded / total * 100)));
          $("videoEngineProgress").value = percent;
          $("videoEngineStatus").textContent = `Downloading ${component || "video model"}: ${percent}%`;
        } else if (phase === "loaded") {
          $("videoEngineStatus").textContent = `Loaded ${component || "video component"}…`;
        }
      },
    });
    // Keep a disposer registered even if the offload setup below fails.
    window.synvoraithMediaRuntime?.register("video", releaseVideoPipeline);
    $("releaseAiVideo").disabled = false;
    videoPipeline.enable_model_cpu_offload();
    $("videoEngineStatus").textContent = "Wan 2.1 is loaded. Ready to generate a video.";
    return videoPipeline;
  }
  async function loadAudioPipeline() {
    if (audioPipeline) return audioPipeline;
    await window.synvoraithMediaRuntime?.claim("audio");
    const lib = await getLibrary();
    await checkDeviceAndStorage(AUDIO_BYTES, $("audioEngineStatus"));
    const support = await lib.AceStepPipeline.checkAvailability(MODEL_AUDIO);
    if (!support.ok) throw new Error(support.reason || "This device cannot run the selected music model.");
    $("audioEngineProgress").hidden = false;
    $("audioEngineProgress").value = 0;
    $("audioEngineStatus").textContent = "Downloading ACE-Step 1.5 model weights (about 10.8 GB)…";
    audioPipeline = await lib.AceStepPipeline.from_pretrained(MODEL_AUDIO, {
      device_map: "cpu",
      signal: audioController?.signal,
      progress_callback: ({ component, loaded, total, phase }) => {
        if (loaded !== undefined && total) {
          const percent = Math.max(0, Math.min(100, Math.round(loaded / total * 100)));
          $("audioEngineProgress").value = percent;
          $("audioEngineStatus").textContent = `Downloading ${component || "music model"}: ${percent}%`;
        } else if (phase === "loaded") {
          $("audioEngineStatus").textContent = `Loaded ${component || "music component"}…`;
        }
      },
    });
    // Keep a disposer registered even if the offload setup below fails.
    window.synvoraithMediaRuntime?.register("audio", releaseAudioPipeline);
    $("releaseAiAudio").disabled = false;
    audioPipeline.enable_model_cpu_offload();
    $("audioEngineStatus").textContent = "ACE-Step is loaded. Ready to generate music.";
    return audioPipeline;
  }

  let videoReleasePromise = null;
  async function releaseVideoPipeline() {
    if (videoReleasePromise) return videoReleasePromise;
    if (videoBusy) return false;
    if (!videoPipeline) { window.synvoraithMediaRuntime?.clear("video"); return true; }
    const current = videoPipeline;
    videoReleasePromise = (async () => {
      $("releaseAiVideo").disabled = true;
      $("videoEngineStatus").textContent = "Releasing video model from GPU memory…";
      try {
        await current.dispose();
        videoPipeline = null;
        window.synvoraithMediaRuntime?.clear("video");
        $("videoEngineStatus").textContent = "Video model released. Cached weights can be loaded again.";
        return true;
      } catch (error) {
        $("videoEngineStatus").textContent = error instanceof Error ? error.message : String(error);
        return false;
      } finally {
        videoReleasePromise = null;
        $("releaseAiVideo").disabled = videoBusy || !videoPipeline;
      }
    })();
    return videoReleasePromise;
  }
  let audioReleasePromise = null;
  async function releaseAudioPipeline() {
    if (audioReleasePromise) return audioReleasePromise;
    if (audioBusy) return false;
    if (!audioPipeline) { window.synvoraithMediaRuntime?.clear("audio"); return true; }
    const current = audioPipeline;
    audioReleasePromise = (async () => {
      $("releaseAiAudio").disabled = true;
      $("audioEngineStatus").textContent = "Releasing music model from GPU memory…";
      try {
        await current.dispose();
        audioPipeline = null;
        window.synvoraithMediaRuntime?.clear("audio");
        $("audioEngineStatus").textContent = "Music model released. Cached weights can be loaded again.";
        return true;
      } catch (error) {
        $("audioEngineStatus").textContent = error instanceof Error ? error.message : String(error);
        return false;
      } finally {
        audioReleasePromise = null;
        $("releaseAiAudio").disabled = audioBusy || !audioPipeline;
      }
    })();
    return audioReleasePromise;
  }

  async function generateVideo() {
    if (videoBusy) return;
    const prompt = $("videoPrompt").value.trim();
    if (!prompt) { $("videoEngineStatus").textContent = "Describe the video scene first."; return; }
    setVideoBusy(true);
    videoController = new AbortController();
    $("stopAiVideo").disabled = false;
    try {
      const pipe = await loadVideoPipeline();
      const lib = await getLibrary();
      const preview = $("videoSize").value === "preview";
      const width = preview ? 256 : 480;
      const height = preview ? 416 : 832;
      const frames = preview ? 17 : 81;
      const steps = preview ? 20 : 30;
      const seed = Math.max(0, Math.min(2147483647, Number.parseInt($("videoSeed").value, 10) || 42));
      $("videoEngineStatus").textContent = "Generating video on your device…";
      $("videoEngineProgress").value = 0;
      const result = await pipe({
        prompt: `${prompt}. Camera movement: ${$("videoCamera").value}.`, height, width, num_frames: frames,
        num_inference_steps: steps, guidance_scale: 5,
        generator: new lib.Generator().manual_seed(seed),
        signal: videoController.signal,
        progress_callback: (stage, step, total) => {
          setProgress($("videoEngineProgress"), stage, step, total);
          if (stage === "denoise" && Number.isFinite(step)) $("videoEngineStatus").textContent = `Generating video: step ${step} of ${total}`;
        },
      });
      if (!result.frames?.length) throw new Error("The video model returned no frames.");
      $("videoEngineStatus").textContent = "Encoding MP4 video…";
      const blob = await lib.export_to_video(result.frames[0], undefined, 16);
      if (!(blob instanceof Blob) || blob.size === 0) throw new Error("The video encoder did not return a usable MP4 file.");
      if (videoUrl) URL.revokeObjectURL(videoUrl);
      videoUrl = URL.createObjectURL(blob);
      $("generatedAiVideo").src = videoUrl;
      $("generatedAiVideo").hidden = false;
      $("downloadAiVideo").href = videoUrl;
      $("downloadAiVideo").hidden = false;
      $("videoEngineStatus").textContent = "Video generated successfully. Preview or download your MP4.";
      $("videoEngineProgress").value = 100;
    } catch (error) {
      if (!videoPipeline) window.synvoraithMediaRuntime?.clear("video");
      else $("releaseAiVideo").disabled = false;
      $("videoEngineStatus").textContent = error?.name === "AbortError" ? "Stopped. Model loading or video generation was cancelled." : (error instanceof Error ? error.message : String(error));
    } finally {
      videoController = null;
      setVideoBusy(false);
    }
  }

  async function generateAudio() {
    if (audioBusy) return;
    const prompt = $("audioPrompt").value.trim();
    if (!prompt) { $("audioEngineStatus").textContent = "Describe the music first."; return; }
    setAudioBusy(true);
    audioController = new AbortController();
    $("stopAiAudio").disabled = false;
    try {
      const pipe = await loadAudioPipeline();
      const lib = await getLibrary();
      const seed = Math.max(0, Math.min(2147483647, Number.parseInt($("audioSeed").value, 10) || 42));
      const args = {
        prompt: `${$("audioGenre").value}. ${prompt}`,
        bpm: Math.max(60, Math.min(180, Number.parseInt($("audioBpm").value, 10) || 110)),
        audio_duration: Number.parseInt($("audioDuration").value, 10) || 15,
        num_inference_steps: 8,
        generator: new lib.Generator().manual_seed(seed),
      };
      const lyrics = $("audioLyrics").value.trim();
      if (lyrics) args.lyrics = lyrics;
      $("audioEngineStatus").textContent = "Generating music on your device…";
      $("audioEngineProgress").value = 0;
      const result = await pipe({
        ...args,
        signal: audioController.signal,
        progress_callback: (stage, step, total) => {
          setProgress($("audioEngineProgress"), stage, step, total);
          if (stage === "denoise" && Number.isFinite(step)) $("audioEngineStatus").textContent = `Generating music: step ${step} of ${total}`;
        },
      });
      if (!result.audios?.length) throw new Error("The music model returned no audio.");
      const blob = result.audios[0].toBlob();
      if (!(blob instanceof Blob) || blob.size === 0) throw new Error("The music encoder did not return a usable WAV file.");
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      audioUrl = URL.createObjectURL(blob);
      $("generatedAiAudio").src = audioUrl;
      $("generatedAiAudio").hidden = false;
      $("downloadAiAudio").href = audioUrl;
      $("downloadAiAudio").hidden = false;
      $("audioEngineStatus").textContent = "Music generated successfully. Preview or download your WAV.";
      $("audioEngineProgress").value = 100;
    } catch (error) {
      if (!audioPipeline) window.synvoraithMediaRuntime?.clear("audio");
      else $("releaseAiAudio").disabled = false;
      $("audioEngineStatus").textContent = error?.name === "AbortError" ? "Stopped. Model loading or music generation was cancelled." : (error instanceof Error ? error.message : String(error));
    } finally {
      audioController = null;
      setAudioBusy(false);
    }
  }

  $("generateAiVideo").addEventListener("click", generateVideo);
  $("stopAiVideo").addEventListener("click", () => videoController?.abort());
  $("releaseAiVideo").addEventListener("click", releaseVideoPipeline);
  $("generateAiAudio").addEventListener("click", generateAudio);
  $("stopAiAudio").addEventListener("click", () => audioController?.abort());
  $("releaseAiAudio").addEventListener("click", releaseAudioPipeline);

  $("openVideoStudio").addEventListener("click", () => {
    $("video-engine").open = true;
    $("video-engine").scrollIntoView({ behavior: "smooth", block: "start" });
    $("videoPrompt").focus({ preventScroll: true });
  });
  $("openAudioStudio").addEventListener("click", () => {
    $("audio-engine").open = true;
    $("audio-engine").scrollIntoView({ behavior: "smooth", block: "start" });
    $("audioPrompt").focus({ preventScroll: true });
  });

  window.addEventListener("pagehide", (event) => {
    // Preserve loaded engines and preview URLs when the browser suspends this
    // page in the back-forward cache; cleanup only on a real page departure.
    if (event.persisted) return;
    if (videoController) videoController.abort();
    if (audioController) audioController.abort();
    // Avoid racing model disposal against inference promises that are still
    // unwinding from abort. The departing document's GPU context is reclaimed
    // by the browser; explicit release remains available while the page is open.
    window.synvoraithMediaRuntime?.clear("video");
    window.synvoraithMediaRuntime?.clear("audio");
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    if (audioUrl) URL.revokeObjectURL(audioUrl);
  });
})();
