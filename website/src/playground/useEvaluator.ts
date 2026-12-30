import { useEffect, useRef, useState } from 'react';
import type { PlaygroundOptions, WorkerEvalRequest, WorkerEvalResponse } from './types';

const TIME_LIMIT_MS = 500;
const TYPING_PAUSE_MS = 140;

type WorkerMessage = WorkerEvalResponse | { ready: true };

/**
 * Runs the schema in a web worker and stops it if it takes too long. The limit starts after the
 * worker has loaded, so a slow download is never reported as an endless loop.
 */
class Evaluator {
  private worker: Worker | undefined;
  private ready = false;
  private pending: WorkerEvalRequest | undefined;
  private timer: number | undefined;
  private lastId = 0;

  constructor(private readonly onResult: (result: WorkerEvalResponse) => void) {}

  run(request: Omit<WorkerEvalRequest, 'id'>): void {
    this.lastId += 1;
    this.pending = { ...request, id: this.lastId };
    if (!this.worker) this.start();
    else if (this.ready) this.flush();
  }

  stop(): void {
    window.clearTimeout(this.timer);
    this.worker?.terminate();
    this.worker = undefined;
    this.ready = false;
  }

  private start(): void {
    const worker = new Worker(new URL('./evaluator.worker.ts', import.meta.url), {
      type: 'module',
    });
    this.worker = worker;
    worker.onmessage = ({ data }: MessageEvent<WorkerMessage>) => {
      if ('ready' in data) {
        this.ready = true;
        this.flush();
      } else if (data.id === this.lastId) {
        window.clearTimeout(this.timer);
        this.onResult(data);
      }
    };
    worker.onerror = () => {
      this.fail("The playground couldn't start. Check your connection and reload the page.");
    };
  }

  private flush(): void {
    if (!this.pending) return;
    this.worker?.postMessage(this.pending);
    this.pending = undefined;
    window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => {
      this.fail(`Stopped after ${TIME_LIMIT_MS} ms. Look for an endless loop in the schema.`);
    }, TIME_LIMIT_MS);
  }

  private fail(error: string): void {
    this.stop();
    this.onResult({ id: this.lastId, ok: false, stage: 'runtime', error });
  }
}

export function useEvaluator(
  schemaCode: string,
  inputJson: string,
  options: PlaygroundOptions,
): WorkerEvalResponse | null {
  const [result, setResult] = useState<WorkerEvalResponse | null>(null);
  const evaluator = useRef<Evaluator | null>(null);

  useEffect(() => {
    const instance = new Evaluator(setResult);
    evaluator.current = instance;
    return () => instance.stop();
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(
      () => evaluator.current?.run({ schemaCode, inputJson, options }),
      TYPING_PAUSE_MS,
    );
    return () => window.clearTimeout(timer);
  }, [schemaCode, inputJson, options]);

  return result;
}
