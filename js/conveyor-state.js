// The rules of the toy conveyor, with no DOM. A parcel ships whatever billing is
// doing; its billing event waits in a queue while billing is down; a repeated
// event is recognised, so nobody pays twice.

export class Conveyor {
  broken = false;
  queue = []; // billing events waiting, as parcel numbers in order of arrival
  repeats = []; // numbers of the repeated events that billing ignored
  #shipped = new Set();
  #billed = new Set();
  #issued = 0;

  /** A number for a new parcel. */
  issue() {
    return ++this.#issued;
  }

  /** A parcel is loaded on the van. */
  ship(id) {
    this.#shipped.add(id);
  }

  /** A billing event reaches billing. Returns 'waiting', 'billed' or 'repeat'. */
  arrive(id) {
    if (this.broken) {
      this.queue.push(id);
      return 'waiting';
    }
    if (this.#billed.has(id)) {
      this.repeats.push(id);
      return 'repeat';
    }
    this.#billed.add(id);
    return 'billed';
  }

  breakBilling() {
    this.broken = true;
  }

  /** Billing returns and works through the queue. Returns what happened to each. */
  fixBilling() {
    this.broken = false;
    return this.queue.splice(0).map(id => ({id, outcome: this.arrive(id)}));
  }

  get ignored() {
    return this.repeats.length;
  }

  get counts() {
    const unbilled = this.queue.filter(id => !this.#billed.has(id));
    return {
      shipped: this.#shipped.size,
      billed: this.#billed.size,
      waiting: new Set(unbilled).size,
      ignored: this.ignored,
    };
  }
}
