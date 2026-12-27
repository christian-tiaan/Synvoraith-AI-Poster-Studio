(() => {
  const openButton = document.getElementById('openImagePromptLab');
  const imagePanel = document.getElementById('image-engine');
  if (openButton && imagePanel) {
    openButton.addEventListener('click', () => {
      imagePanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
      const prompt = document.getElementById('imagePrompt');
      if (prompt) window.setTimeout(() => prompt.focus({ preventScroll: true }), 350);
    });
  }
})();
