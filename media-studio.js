(() => {
  const openButton = document.getElementById('openImagePromptLab');
  const promptPanel = document.getElementById('image-generation');
  if (openButton && promptPanel) {
    openButton.addEventListener('click', () => {
      promptPanel.open = true;
      promptPanel.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const topic = document.getElementById('aiTopic');
      if (topic) window.setTimeout(() => topic.focus({ preventScroll: true }), 350);
    });
  }
})();
