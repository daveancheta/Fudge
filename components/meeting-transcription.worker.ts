import { env, pipeline } from "@huggingface/transformers";

type WorkerMessage = { type: "load" } | { type: "audio"; samples: Float32Array };
type Recognizer = (samples: Float32Array) => Promise<{ text: string }>;

let recognizer: Recognizer | null = null;
let rollingAudio = new Float32Array(0);
let audioRevision = 0;
let transcribedRevision = 0;
let processing = false;

self.onmessage = async (event: MessageEvent<WorkerMessage>) => {
  if (event.data.type === "load") {
    if (recognizer) {
      self.postMessage({ type: "ready" });
      return;
    }
    try {
      env.useBrowserCache = true;
      const load = await pipeline("automatic-speech-recognition", "onnx-community/whisper-tiny", {
        dtype: "q8",
        progress_callback: (info) => {
          const progress = info as { status?: string; file?: string; progress?: number };
          self.postMessage({ type: "progress", status: progress.status, file: progress.file, progress: progress.progress });
        },
      });
      recognizer = load as unknown as Recognizer;
      self.postMessage({ type: "ready" });
      void transcribeLatestAudio();
    } catch (error) {
      self.postMessage({ type: "error", message: error instanceof Error ? error.message : "Could not load the local caption model." });
    }
    return;
  }

  rollingAudio = concatTail(rollingAudio, event.data.samples, 48_000);
  audioRevision += 1;
  void transcribeLatestAudio();
};

async function transcribeLatestAudio() {
  if (processing || !recognizer || rollingAudio.length < 24_000 || transcribedRevision === audioRevision) return;
  processing = true;
  try {
    const revision = audioRevision;
    const samples = rollingAudio.slice();
    const peak = samples.reduce((maximum, sample) => Math.max(maximum, Math.abs(sample)), 0);
    if (peak >= 0.012) {
      const result = await recognizer(samples);
      const text = result.text.trim();
      if (text) self.postMessage({ type: "caption", text });
    }
    transcribedRevision = revision;
  } catch (error) {
    self.postMessage({ type: "error", message: error instanceof Error ? error.message : "Local transcription stopped." });
  } finally {
    processing = false;
    if (transcribedRevision !== audioRevision) void transcribeLatestAudio();
  }
}

function concatTail(previous: Float32Array, next: Float32Array, limit: number) {
  const keep = Math.min(previous.length, limit - Math.min(next.length, limit));
  const result = new Float32Array(keep + Math.min(next.length, limit));
  if (keep > 0) result.set(previous.subarray(previous.length - keep));
  result.set(next.subarray(Math.max(0, next.length - limit)), keep);
  return result;
}
