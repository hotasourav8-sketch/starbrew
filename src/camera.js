export function createCameraController({
  fileInputEl,
  openCameraBtnEl,
  cameraStageEl,
  videoEl,
  captureBtnEl,
  closeCameraBtnEl,
  feedbackEl,
  onBillImageReady,
  onStatus,
}) {
  let activeStream = null;

  function stopStream() {
    if (activeStream) {
      activeStream.getTracks().forEach((track) => track.stop());
      activeStream = null;
    }
    if (videoEl.srcObject) {
      videoEl.srcObject = null;
    }
    cameraStageEl.hidden = true;
  }

  function showFeedback(message) {
    if (!message) {
      feedbackEl.hidden = true;
      feedbackEl.textContent = "";
      return;
    }
    feedbackEl.textContent = message;
    feedbackEl.hidden = false;
  }

  async function openLiveCamera() {
    showFeedback("");
    stopStream();

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showFeedback(
        "Live browser camera is unavailable here. Tap \"Upload Bill Photo\" to use your phone's native camera or photo library."
      );
      onStatus("Use \"Upload Bill Photo\" for native camera.", "warning");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
      activeStream = stream;
      videoEl.srcObject = stream;
      cameraStageEl.hidden = false;
      await videoEl.play().catch(() => {});
    } catch {
      stopStream();
      showFeedback(
        "Camera permission was denied or blocked in this browser. Tap \"Upload Bill Photo\" to snap or choose a receipt photo."
      );
      onStatus("Camera unavailable — tap \"Upload Bill Photo\" instead.", "warning");
    }
  }

  function captureFrame() {
    if (!activeStream || !videoEl.videoWidth || !videoEl.videoHeight) {
      onStatus("Camera is still warming up. Try again in a moment.", "warning");
      return;
    }

    const canvas = document.createElement("canvas");
    canvas.width = videoEl.videoWidth;
    canvas.height = videoEl.videoHeight;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);

    const dataUrl = canvas.toDataURL("image/jpeg", 0.88);
    stopStream();
    showFeedback("");
    onBillImageReady({ dataUrl, label: "Captured receipt photo" });
  }

  function handleFileChange(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;

    stopStream();
    showFeedback("");

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        onBillImageReady({
          dataUrl: reader.result,
          label: file.name || "Uploaded receipt photo",
        });
      }
    };
    reader.onerror = () => {
      onStatus("Could not read that image file. Please try another photo.", "error");
    };
    reader.readAsDataURL(file);
  }

  openCameraBtnEl.addEventListener("click", openLiveCamera);
  captureBtnEl.addEventListener("click", captureFrame);
  closeCameraBtnEl.addEventListener("click", () => {
    stopStream();
  });
  fileInputEl.addEventListener("change", handleFileChange);

  // Ensure mobile camera indicator turns off if tab is backgrounded
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stopStream();
    }
  });

  window.addEventListener("pagehide", stopStream);

  return {
    stopStream,
    clearInput() {
      fileInputEl.value = "";
    },
  };
}
