"use client";

import { useEffect, useRef, useState } from "react";
import { Captions, Square } from "lucide-react";
import { invoke, isTauri } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";

type CaptionWorkerMessage =
  | { type: "ready" }
  | { type: "progress"; status?: string; file?: string; progress?: number }
  | { type: "caption"; text: string }
  | { type: "error"; message: string };

const SAMPLE_RATE = 16_000;
const CHUNK_SECONDS = 1;
const CHUNK_SIZE = SAMPLE_RATE * CHUNK_SECONDS;

export function MeetingCaptionTool() {
  const workerRef = useRef<Worker | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const contextRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const captureAttemptRef = useRef(0);
  const stopCaptureRef = useRef<() => void>(() => {});
  const nativeCaptureRef = useRef(false);
  const nativeUnlistenRef = useRef<UnlistenFn[]>([]);
  const samplesRef = useRef<Float32Array[]>([]);
  const sampleCountRef = useRef(0);
  const captionsRef = useRef("");
  const [state, setState] = useState<"idle" | "capturing" | "loading" | "listening">("idle");
  const [caption, setCaption] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  useEffect(() => () => stopCaptureRef.current(), []);

  const stopCapture = () => {
    captureAttemptRef.current += 1;
    if (nativeCaptureRef.current) {
      nativeCaptureRef.current = false;
      void invoke("stop_meeting_audio_capture").catch(() => undefined);
    }
    nativeUnlistenRef.current.forEach((unlisten) => unlisten());
    nativeUnlistenRef.current = [];
    processorRef.current?.disconnect();
    processorRef.current = null;
    contextRef.current?.close().catch(() => undefined);
    contextRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    workerRef.current?.terminate();
    workerRef.current = null;
    samplesRef.current = [];
    sampleCountRef.current = 0;
    setState("idle");
    setStatus("");
  };
  stopCaptureRef.current = stopCapture;

  const startCapture = () => isTauri() ? startNativeCapture() : startBrowserCapture();

  const startNativeCapture = async () => {
    const attempt = ++captureAttemptRef.current;
    setError("");
    setCaption("");
    captionsRef.current = "";
    setState("capturing");
    setStatus("Starting direct device-audio capture");
    const worker = new Worker(new URL("./meeting-transcription.worker.ts", import.meta.url), { type: "module" });
    workerRef.current = worker;
    worker.onmessage = (event: MessageEvent<CaptionWorkerMessage>) => {
      const message = event.data;
      if (message.type === "progress") {
        if (message.status === "progress" && message.file && typeof message.progress === "number") {
          setStatus(`Downloading model · ${Math.round(message.progress)}%`);
        }
      } else if (message.type === "ready") {
        setState("listening");
        setStatus("Transcribing device audio locally");
      } else if (message.type === "caption") {
        mergeCaption(message.text);
      } else if (message.type === "error") {
        setError(message.message);
        stopCapture();
      }
    };
    worker.onerror = () => {
      setError("Local transcription stopped unexpectedly.");
      stopCapture();
    };

    try {
      const stopChunks = await listen<number[]>("meeting-audio-chunk", (event) => {
        const samples = Float32Array.from(event.payload);
        worker.postMessage({ type: "audio", samples }, [samples.buffer]);
      });
      const stopErrors = await listen<string>("meeting-audio-error", (event) => {
        setError(event.payload);
        stopCapture();
      });
      if (attempt !== captureAttemptRef.current) {
        stopChunks();
        stopErrors();
        worker.terminate();
        if (workerRef.current === worker) workerRef.current = null;
        return;
      }
      nativeUnlistenRef.current = [stopChunks, stopErrors];
      nativeCaptureRef.current = true;
      await invoke("start_meeting_audio_capture");
      worker.postMessage({ type: "load" });
      setState("loading");
      setStatus("Loading local Whisper model");
    } catch (captureError) {
      if (nativeCaptureRef.current) {
        nativeCaptureRef.current = false;
        void invoke("stop_meeting_audio_capture").catch(() => undefined);
      }
      nativeUnlistenRef.current.forEach((unlisten) => unlisten());
      nativeUnlistenRef.current = [];
      worker.terminate();
      workerRef.current = null;
      setState("idle");
      setStatus("");
      setError(captureError instanceof Error ? captureError.message : "Could not start device-audio capture.");
      return;
    }
  };

  const startBrowserCapture = async () => {
    setError("");
    setCaption("");
    captionsRef.current = "";
    if (!navigator.mediaDevices?.getDisplayMedia) {
      setError("This device does not support system-audio capture here.");
      return;
    }

    let stream: MediaStream;
    const captureAttempt = ++captureAttemptRef.current;
    try {
      setState("capturing");
      stream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: true,
        systemAudio: "include",
        windowAudio: "system",
        selfBrowserSurface: "exclude",
      } as DisplayMediaStreamOptions);
    } catch (captureError) {
      setState("idle");
      if (captureError instanceof DOMException && captureError.name === "NotAllowedError") return;
      setError("Could not start device-audio capture. Try again.");
      return;
    }
    if (captureAttempt !== captureAttemptRef.current) {
      stream.getTracks().forEach((track) => track.stop());
      return;
    }

    const audioTrack = stream.getAudioTracks()[0];
    if (!audioTrack) {
      stream.getTracks().forEach((track) => track.stop());
      setState("idle");
      setError("No system audio was shared. Choose a screen or window and enable its audio.");
      return;
    }

    streamRef.current = stream;
    stream.getVideoTracks().forEach((track) => track.addEventListener("ended", stopCapture, { once: true }));
    audioTrack.addEventListener("ended", stopCapture, { once: true });
    setState("loading");
    setStatus("Loading local Whisper model");

    const worker = new Worker(new URL("./meeting-transcription.worker.ts", import.meta.url), { type: "module" });
    workerRef.current = worker;
    worker.onmessage = (event: MessageEvent<CaptionWorkerMessage>) => {
      const message = event.data;
      if (message.type === "progress") {
        if (message.status === "progress" && message.file && typeof message.progress === "number") {
          setStatus(`Downloading model · ${Math.round(message.progress)}%`);
        } else if (message.status === "ready") {
          setStatus("Starting local transcription");
        }
      } else if (message.type === "ready") {
        void connectAudio(stream);
      } else if (message.type === "caption") {
        mergeCaption(message.text);
      } else if (message.type === "error") {
        setError(message.message);
        stopCapture();
      }
    };
    worker.postMessage({ type: "load" });
  };

  const connectAudio = async (stream: MediaStream) => {
    try {
      const context = new AudioContext();
      contextRef.current = context;
      await context.resume();
      const source = context.createMediaStreamSource(stream);
      const processor = context.createScriptProcessor(4096, 2, 1);
      const silent = context.createGain();
      silent.gain.value = 0;
      processor.onaudioprocess = (event) => {
        const input = event.inputBuffer.getChannelData(0);
        const converted = resample(input, context.sampleRate, SAMPLE_RATE);
        samplesRef.current.push(converted);
        sampleCountRef.current += converted.length;
        while (sampleCountRef.current >= CHUNK_SIZE) {
          const chunk = takeChunk(samplesRef.current, sampleCountRef, CHUNK_SIZE);
          workerRef.current?.postMessage({ type: "audio", samples: chunk }, [chunk.buffer]);
        }
      };
      source.connect(processor);
      processor.connect(silent);
      silent.connect(context.destination);
      processorRef.current = processor;
      setState("listening");
      setStatus("Transcribing device audio locally");
    } catch {
      setError("Could not process the captured device audio.");
      stopCapture();
    }
  };

  const listening = state === "listening" || state === "loading";

  return (
    <section aria-label="Meeting live captions" className="flex w-full max-w-[430px] flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-[color:var(--fg)] opacity-45">Live captions</p>
          <p className="mt-1 truncate text-[12px] text-[color:var(--fg)] opacity-70">{status || "Transcribe audio playing on this device"}</p>
        </div>
        <button type="button" onClick={listening || state === "capturing" ? stopCapture : startCapture} aria-pressed={listening} className="flex h-9 shrink-0 items-center gap-2 rounded-full border border-[color:var(--fg)]/15 px-3 text-[11px] text-[color:var(--fg)] transition-colors hover:bg-[color:var(--fg)]/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[color:var(--ac)]">
          {listening || state === "capturing" ? <Square aria-hidden="true" className="size-3" /> : <Captions aria-hidden="true" className="size-3.5" />}
          {listening || state === "capturing" ? "Stop" : "Start"}
        </button>
      </div>
      <div className="flex h-12 min-w-0 items-center overflow-hidden rounded-xl border border-[color:var(--fg)]/10 bg-[color:var(--fg)]/[0.035] px-3.5">
        <p aria-live="polite" aria-atomic="true" title={caption} className="w-full truncate text-[12px] leading-5 text-[color:var(--fg)]/85">
          {caption || (listening ? "Waiting for speech…" : "Your captions will appear here")}
        </p>
      </div>
      {error ? <p role="status" className="text-[10px] text-rose-400">{error}</p> : <p className="text-[9px] text-[color:var(--fg)] opacity-40">{isTauri() ? "Captures Windows device audio directly; no screen sharing needed." : "Select a screen/window and share system audio. Model downloads once, then runs offline."}</p>}
    </section>
  );

  function mergeCaption(text: string) {
    const previousWords = captionsRef.current.split(/\s+/).filter(Boolean);
    const nextWords = text.trim().split(/\s+/).filter(Boolean);
    let overlap = Math.min(previousWords.length, nextWords.length, 14);
    while (overlap > 0) {
      const previousTail = previousWords.slice(-overlap).map((word) => word.toLocaleLowerCase());
      const nextHead = nextWords.slice(0, overlap).map((word) => word.toLocaleLowerCase());
      if (previousTail.every((word, index) => word === nextHead[index])) break;
      overlap -= 1;
    }
    const merged = [...previousWords, ...nextWords.slice(overlap)].join(" ");
    captionsRef.current = merged.slice(-260);
    setCaption(captionsRef.current);
  }
}

function resample(input: Float32Array, fromRate: number, toRate: number) {
  const outputLength = Math.floor(input.length * toRate / fromRate);
  const output = new Float32Array(outputLength);
  const ratio = fromRate / toRate;
  for (let index = 0; index < outputLength; index += 1) {
    const position = index * ratio;
    const start = Math.floor(position);
    const fraction = position - start;
    output[index] = (input[start] ?? 0) * (1 - fraction) + (input[start + 1] ?? input[start] ?? 0) * fraction;
  }
  return output;
}

function takeChunk(samples: Float32Array[], sampleCount: { current: number }, length: number) {
  const output = new Float32Array(length);
  let offset = 0;
  while (offset < length && samples.length > 0) {
    const current = samples[0];
    const take = Math.min(length - offset, current.length);
    output.set(current.subarray(0, take), offset);
    offset += take;
    sampleCount.current -= take;
    if (take === current.length) samples.shift();
    else samples[0] = current.subarray(take);
  }
  return output;
}
