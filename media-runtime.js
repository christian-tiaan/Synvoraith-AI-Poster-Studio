(() => {
  const runtime = {
    owner: null,
    disposer: null,
    claimQueue: Promise.resolve(),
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
    claim(owner) {
      // Serialize claims so a second engine cannot enter while another engine's
      // asynchronous disposer is still releasing GPU resources.
      const claim = async () => {
        if (this.owner && this.owner !== owner) {
          if (!this.disposer) {
            throw new Error("Another media model is still loading. Wait for it to finish before starting another engine.");
          }
          const release = this.disposer;
          const released = await release();
          if (released === false) {
            throw new Error("Finish the current media generation before loading another model.");
          }
        }
        this.owner = owner;
      };
      const result = this.claimQueue.then(claim, claim);
      this.claimQueue = result.catch(() => {});
      return result;
    },
  };
  window.synvoraithMediaRuntime = runtime;
})();
