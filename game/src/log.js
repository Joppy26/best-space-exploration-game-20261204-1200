// Ember Reach — the discovery log: timestamped entries the player earns by scanning.
export class DiscoveryLog {
  constructor() {
    this.entries = [];
  }

  add(timeSeconds, text) {
    const minutes = Math.floor(timeSeconds / 60);
    const seconds = Math.floor(timeSeconds % 60);
    const stamp = String(minutes).padStart(2, '0') + ':' + String(seconds).padStart(2, '0');
    this.entries.push({ time: stamp, text });
    if (this.entries.length > 40) this.entries.shift();
  }

  get latest() {
    return this.entries[this.entries.length - 1] || null;
  }

  get count() {
    return this.entries.length;
  }
}
