/**
 * The Talk button's on-device listener for computers (static/voice/voice.js once built): the workspace's own
 * dictation (system/libs/workspace_voice), which turns speech into words on this computer, in a worker, with a
 * speech model downloaded once from Hugging Face and kept by the browser. app.js imports this module the first
 * time the writer taps Talk on a computer, and keeps using the browser's own speech recognition on a phone.
 *
 * Everything the writer is told comes out of here as plain sentences; app.js shows them in its bubble and toast.
 */

import { QueryObserver, skipToken } from "@tanstack/query-core";
import { createDictation, describeSpeechModelLoadError } from "../../../libs/workspace_voice/src/dictation";
import type { DictationProblem, DictationState } from "../../../libs/workspace_voice/src/dictation";
import { probeEngineDownload } from "../../../libs/workspace_voice/src/downloadProbe";
import { getSpeechModels, getVoiceQueryClient } from "../../../libs/workspace_voice/src/speechModel";
import type { SpeechModel, SpeechModelProgress } from "../../../libs/workspace_voice/src/speechModel";
import { describeHost, isDictationSupported, pageDictationOptions } from "../../../libs/workspace_voice/src/support";
import type { PageDictationOptions } from "../../../libs/workspace_voice/src/support";

/** Where the build puts the runtime's files: static/voice/, served at /voice/. */
const VOICE_BASE_PATH = "/voice";

function options(): PageDictationOptions {
  // Always the computer's engine: this module is only used where a finger is not the pointer.
  return pageDictationOptions(localStorage, VOICE_BASE_PATH, location.href, "desktop");
}

/** Whether this page can run the on-device listener: a secure page with a microphone, audio worklets,
 *  WebAssembly and workers. */
export function isSupported(): boolean {
  return isDictationSupported(describeHost());
}

/** Whether the speech model is loaded and talking can start at once. */
export function isReady(): boolean {
  return getVoiceQueryClient().getQueryData<SpeechModel>(getSpeechModels().loadQueryOptions(options()).queryKey) !== undefined;
}

export class VoiceSetupError extends Error {}

/** The speech runtime's own files, which the app serves from the workspace chat's build (runner.py). */
const RUNTIME_FILES = [
  "transformers-ort/ort-wasm-simd-threaded.jsep.mjs",
  "transformers-ort/ort-wasm-simd-threaded.jsep.wasm",
  "vad-ort/ort-wasm-simd-threaded.mjs",
  "vad-ort/ort-wasm-simd-threaded.wasm",
  "vad/vad.worklet.bundle.min.js",
  "vad/silero_vad_v5.onnx",
];

export const MISSING_RUNTIME_MESSAGE =
  "Talking on this computer needs the workspace's speech files, which aren't there. Restart the workspace, or talk from your phone.";

async function checkRuntimeFiles(assetBase: string): Promise<void> {
  const answers = await Promise.all(
    RUNTIME_FILES.map((file) =>
      fetch(`${assetBase}${file}`, { method: "HEAD", cache: "no-store" }).then(
        (response) => response.ok,
        () => false,
      ),
    ),
  );
  if (answers.includes(false)) throw new VoiceSetupError(MISSING_RUNTIME_MESSAGE);
}

function megabytes(bytes: number): string {
  return `${Math.max(1, Math.round(bytes / 1_000_000))} MB`;
}

/**
 * Get the speech model ready: from the browser's own store when it was downloaded before, else downloaded now.
 * ``onStatus`` hears a sentence to show while it happens (with the download's percent), and null once it is
 * ready. Rejects with a ``VoiceSetupError`` whose message says what went wrong in plain words.
 */
export async function prepare(onStatus: (status: string | null) => void): Promise<void> {
  const pageOptions = options();
  const models = getSpeechModels();
  if (isReady()) return;
  await checkRuntimeFiles(pageOptions.assetBase);
  let downloadBytes: number | null = null;
  try {
    const probe = await probeEngineDownload(pageOptions);
    if (!probe.isDownloaded) downloadBytes = probe.totalBytes;
  } catch {
    // Not knowing whether it is kept only changes the wording.
  }
  const preparing =
    downloadBytes === null
      ? "Getting talking ready on this computer..."
      : `Downloading the speech model (${megabytes(downloadBytes)}, first time only)...`;
  onStatus(preparing);
  const progress = new QueryObserver<SpeechModelProgress | null, Error>(getVoiceQueryClient(), {
    queryKey: models.progressQueryKey(pageOptions),
    queryFn: skipToken,
  });
  let lastPercent = -1;
  const stopProgress = progress.subscribe((result) => {
    const data = result.data;
    if (data == null || data.totalBytes <= 0) return;
    const percent = Math.min(100, Math.floor((data.loadedBytes / data.totalBytes) * 100));
    if (percent === lastPercent) return;
    lastPercent = percent;
    onStatus(
      percent >= 100
        ? "Starting the speech model..."
        : `Downloading the speech model (${megabytes(data.totalBytes)}, first time only)... ${percent}%`,
    );
  });
  try {
    await models.request(pageOptions);
  } catch (error) {
    throw new VoiceSetupError(describeSpeechModelLoadError(error).message);
  } finally {
    stopProgress();
    onStatus(null);
  }
}

export interface SessionEvents {
  onState(state: DictationState): void;
  /** Words that are final, to add after the ones so far. */
  onFinalWords(words: string): void;
  /** The words still being worked out, replacing the last ones; "" when there are none. */
  onTentativeWords(words: string): void;
  /** Something went wrong, as a sentence to show; the listener has stopped when it says so. */
  onProblem(message: string): void;
}

export interface Session {
  readonly state: DictationState;
  /** Open the microphone and listen. The speech model must be ready (``prepare``). */
  start(): Promise<void>;
  /** Close the microphone and finish the words already heard; settles once they are all in. */
  stop(): Promise<void>;
  /** Close the microphone and drop the words still being worked out. */
  cancel(): Promise<void>;
  dispose(): void;
}

export function createSession(events: SessionEvents): Session {
  const dictation = createDictation(options(), {
    onStateChange: events.onState,
    onLevel: () => undefined,
    onFinalWords: events.onFinalWords,
    onTentativeWords: events.onTentativeWords,
    onUtteranceEnd: () => events.onTentativeWords(""),
    onProblem: (problem: DictationProblem | null) => {
      if (problem === null) return;
      // The library's own wording offers a Retry the Talk button doesn't have: what was heard is sent as it is.
      events.onProblem(
        problem.kind === "held" ? "Some of what you said couldn't be turned into text, so it was left out." : problem.message,
      );
    },
  });
  return {
    get state() {
      return dictation.state;
    },
    start: () => dictation.start(),
    stop: () => dictation.stop(),
    cancel: () => dictation.cancel(),
    dispose: () => dictation.dispose(),
  };
}
