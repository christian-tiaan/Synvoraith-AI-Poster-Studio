(() => {
  const runtime = {
    owner: null,
    disposer: null,
    register(owner, disposer) {
      this.owner = owner;
      this.disposer = disposer;
    },
    clear(owner) {
      if (this.owner === owner) {
        this.owner = null;
        this.disposer = null;
      }
    },
    async claim(owner) {
      if (this.owner && this.owner !== owner) {
        if (!this.disposer) throw new Error("Another media model is still loading. Wait for it to finish before starting another engine.");
        const release = this.disposer;
        const released = await release();
        if (released === false) throw new Error("Finish the current media generation before loading another model.");
      }
      this.owner = owner;
    },
  };
  window.synvoraithMediaRuntime = runtime;
})();
