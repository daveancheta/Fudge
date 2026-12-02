const MAX_CONCURRENT_ICON_TASKS = 6;
const queue: Array<() => void> = [];
let active = 0;

function pump() {
  while (active < MAX_CONCURRENT_ICON_TASKS && queue.length) {
    const task = queue.shift();
    if (!task) continue;
    active += 1;
    task();
  }
}

export function runIconTask<T>(work: () => Promise<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    queue.push(() => {
      void work().then(resolve, reject).finally(() => { active -= 1; pump(); });
    });
    pump();
  });
}
