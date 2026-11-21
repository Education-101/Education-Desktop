/**
 * Max flow (Edmonds–Karp) on a small dense graph.
 * Used to share teachers' weekly hours between the subjects they can teach:
 * source → teacher (their hour limit) → subject (if qualified) → sink (hours needed).
 */
export class FlowNetwork {
  private capacity: number[][];
  private flow: number[][];

  constructor(private size: number) {
    this.capacity = Array.from({ length: size }, () => new Array(size).fill(0));
    this.flow = Array.from({ length: size }, () => new Array(size).fill(0));
  }

  addEdge(from: number, to: number, capacity: number) {
    this.capacity[from][to] += capacity;
  }

  /** Flow sent along an edge after `maxFlow` ran. */
  flowOn(from: number, to: number) {
    return this.flow[from][to];
  }

  maxFlow(source: number, sink: number): number {
    let total = 0;
    for (;;) {
      // shortest augmenting path by BFS in the residual graph
      const parent = new Array(this.size).fill(-1);
      parent[source] = source;
      const queue = [source];
      while (queue.length && parent[sink] === -1) {
        const u = queue.shift() as number;
        for (let v = 0; v < this.size; v++) {
          if (parent[v] === -1 && this.capacity[u][v] - this.flow[u][v] > 0) {
            parent[v] = u;
            queue.push(v);
          }
        }
      }
      if (parent[sink] === -1) return total;

      let push = Infinity;
      for (let v = sink; v !== source; v = parent[v]) {
        const u = parent[v];
        push = Math.min(push, this.capacity[u][v] - this.flow[u][v]);
      }
      for (let v = sink; v !== source; v = parent[v]) {
        const u = parent[v];
        this.flow[u][v] += push;
        this.flow[v][u] -= push;
      }
      total += push;
    }
  }
}
