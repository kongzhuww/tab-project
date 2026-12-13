import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { loadTsModule } from "./helpers/load-ts.mjs";

const {
  DEFAULT_VISUALIZER_BAR_COUNT,
  DEFAULT_WAVEFORM_POINT_COUNT,
  createEmptyVisualizerFrame,
  createLogBinBoundaries,
  extractVisualizerFrame,
  isMediaElementAnalyserSafe,
  VisualizerFrameSmoother,
  LocalAudioAnalyserPipeline,
} = await loadTsModule("src/sidepanel/audio-visualizer-engine.ts");

test("createLogBinBoundaries produces monotonic logarithmic bin ranges within Nyquist", () => {
  const boundaries = createLogBinBoundaries(512, 36);
  assert.equal(boundaries.length, 36);

  let prevStart = -1;
  for (const [start, end] of boundaries) {
    assert.ok(start >= 0 && start < 512);
    assert.ok(end >= start && end < 512);
    assert.ok(start >= prevStart);
    prevStart = start;
  }

  // First bins have narrower span than high-frequency bins
  const firstSpan = boundaries[0][1] - boundaries[0][0] + 1;
  const lastSpan = boundaries[35][1] - boundaries[35][0] + 1;
  assert.ok(lastSpan >= firstSpan);
});

test("extractVisualizerFrame normalizes frequency bins, waveform, and L/M/H energy bands", () => {
  const boundaries = createLogBinBoundaries(128, DEFAULT_VISUALIZER_BAR_COUNT);
  const silentFreq = new Uint8Array(128).fill(0);
  const silentTime = new Uint8Array(256).fill(128);
  const silentFrame = extractVisualizerFrame(silentFreq, silentTime, boundaries, DEFAULT_WAVEFORM_POINT_COUNT);

  assert.equal(silentFrame.hasSignal, false);
  assert.equal(silentFrame.bass, 0);
  assert.equal(silentFrame.mid, 0);
  assert.equal(silentFrame.high, 0);
  assert.equal(silentFrame.rms, 0);
  assert.ok(silentFrame.waveform.every((v) => v === 0));

  const activeFreq = new Uint8Array(128).fill(0);
  activeFreq.fill(255, 0, 10); // strong bass
  activeFreq.fill(128, 20, 50); // moderate mid
  const activeTime = new Uint8Array(256);
  for (let i = 0; i < activeTime.length; i++) {
    activeTime[i] = i < 128 ? 255 : 1;
  }
  const activeFrame = extractVisualizerFrame(activeFreq, activeTime, boundaries, DEFAULT_WAVEFORM_POINT_COUNT);

  assert.equal(activeFrame.hasSignal, true);
  assert.ok(activeFrame.bass > 0.7);
  assert.ok(activeFrame.mid > 0.1);
  assert.ok(activeFrame.rms > 0.5);
  assert.ok(activeFrame.waveform.some((v) => v > 0.8));
  assert.ok(activeFrame.waveform.some((v) => v < -0.8));
});

test("isMediaElementAnalyserSafe guards against silencing non-CORS cross-origin media", () => {
  assert.equal(isMediaElementAnalyserSafe(null), false);
  assert.equal(
    isMediaElementAnalyserSafe({ crossOrigin: "anonymous", currentSrc: "https://cdn.example.com/a.mp3" }, "chrome-extension://ext"),
    true
  );
  assert.equal(
    isMediaElementAnalyserSafe({ crossOrigin: "", currentSrc: "https://upos-sz-mirror.bilivideo.com/a.m4s" }, "chrome-extension://ext"),
    false
  );
  assert.equal(
    isMediaElementAnalyserSafe({ crossOrigin: "", currentSrc: "blob:chrome-extension://ext/123" }, "chrome-extension://ext"),
    true
  );
  assert.equal(
    isMediaElementAnalyserSafe({ crossOrigin: "", currentSrc: "chrome-extension://ext/audio.mp3" }, "chrome-extension://ext"),
    true
  );
});

test("VisualizerFrameSmoother tracks peaks and settles to idle when silent", () => {
  const smoother = new VisualizerFrameSmoother(8, 8);
  const burst = {
    bins: [0.9, 0.7, 0.5, 0.3, 0.2, 0.1, 0.05, 0],
    waveform: [0.6, -0.6, 0.4, -0.4, 0.2, -0.2, 0, 0],
    bass: 0.8,
    mid: 0.3,
    high: 0.05,
    rms: 0.5,
    hasSignal: true,
  };

  const stepped = smoother.step(burst, 0.016);
  assert.ok(stepped.bins[0] > 0.2);
  assert.ok(stepped.peakCaps[0] >= stepped.bins[0]);
  assert.equal(stepped.settled, false);

  const zero = createEmptyVisualizerFrame(8, 8);
  let lastState = stepped;
  for (let i = 0; i < 180; i++) {
    lastState = smoother.step(zero, 0.033);
  }
  assert.equal(lastState.settled, true);
  assert.equal(lastState.hasSignal, false);
  assert.equal(lastState.bins[0], 0);
  assert.equal(lastState.peakCaps[0], 0);
});

test("LocalAudioAnalyserPipeline caches MediaElementSource and isolates MediaStream from destination", async (t) => {
  const prevWindow = globalThis.window;
  const prevNavigatorDescriptor = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  t.after(() => {
    globalThis.window = prevWindow;
    if (prevNavigatorDescriptor) {
      Object.defineProperty(globalThis, "navigator", prevNavigatorDescriptor);
    }
  });

  let createdMediaSources = 0;
  let destinationConnections = 0;
  let streamSourceDestConnections = 0;
  let streamStoppedCount = 0;

  class MockAnalyser {
    constructor() {
      this.fftSize = 1024;
      this.smoothingTimeConstant = 0.8;
    }
    get frequencyBinCount() {
      return this.fftSize / 2;
    }
    getByteFrequencyData(arr) {
      arr.fill(64);
    }
    getByteTimeDomainData(arr) {
      arr.fill(140);
    }
  }

  class MockAudioContext {
    constructor() {
      this.state = "running";
      this.destination = { kind: "destination" };
    }
    createAnalyser() {
      return new MockAnalyser();
    }
    createMediaElementSource() {
      createdMediaSources++;
      return {
        connect(target) {
          if (target?.kind === "destination") destinationConnections++;
        },
        disconnect() {},
      };
    }
    createMediaStreamSource() {
      return {
        connect(target) {
          if (target?.kind === "destination") streamSourceDestConnections++;
        },
        disconnect() {},
      };
    }
    async suspend() {
      this.state = "suspended";
    }
    async resume() {
      this.state = "running";
    }
    async close() {
      this.state = "closed";
    }
  }

  globalThis.window = { AudioContext: MockAudioContext };

  const pipeline = new LocalAudioAnalyserPipeline(16, 16);
  const corsAudio = { crossOrigin: "anonymous", currentSrc: "https://cdn.example.com/song.mp3" };
  const nonCorsAudio = { crossOrigin: "", currentSrc: "https://bilivideo.com/stream.m4s" };

  assert.deepEqual(pipeline.attachMediaElement(nonCorsAudio), { ok: false, reason: "cors-restricted" });
  assert.deepEqual(pipeline.attachMediaElement(corsAudio), { ok: true });
  // Re-attaching same element must not create duplicate MediaElementAudioSourceNode
  pipeline.detachElement();
  assert.deepEqual(pipeline.attachMediaElement(corsAudio), { ok: true });
  assert.equal(createdMediaSources, 1);
  assert.ok(destinationConnections >= 1);

  const frame = pipeline.sampleFrame();
  assert.ok(frame);
  assert.equal(frame.bins.length, 16);
  assert.equal(frame.waveform.length, 16);
  assert.equal(frame.hasSignal, true);

  // Test getDisplayMedia stream isolation (video track disabled, never connected to destination)
  const videoTrack = { kind: "video", enabled: true, readyState: "live", stop() { streamStoppedCount++; } };
  const audioTrack = { kind: "audio", enabled: true, readyState: "live", addEventListener() {}, stop() { streamStoppedCount++; } };
  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    value: {
      mediaDevices: {
        async getDisplayMedia() {
          return {
            getAudioTracks: () => [audioTrack],
            getVideoTracks: () => [videoTrack],
            getTracks: () => [videoTrack, audioTrack],
          };
        },
        async getUserMedia() {
          return {
            getAudioTracks: () => [audioTrack],
            getVideoTracks: () => [],
            getTracks: () => [audioTrack],
          };
        },
      },
    },
  });

  const displayRes = await pipeline.attachDisplayMedia();
  assert.equal(displayRes.ok, true);
  assert.equal(videoTrack.enabled, false);
  assert.equal(streamSourceDestConnections, 0);

  const micRes = await pipeline.attachUserMedia();
  assert.equal(micRes.ok, true);
  assert.equal(streamSourceDestConnections, 0);

  pipeline.dispose();
  assert.ok(streamStoppedCount >= 2);
});

test("SidePanel visualizer integrates cleanly below queue with theme variables and offscreen spectrum port", async () => {
  const [musicVue, visVue, audioHost, drawerSrc] = await Promise.all([
    readFile(new URL("../src/sidepanel/SidePanelMusicControl.vue", import.meta.url), "utf8"),
    readFile(new URL("../src/sidepanel/SidePanelAudioVisualizer.vue", import.meta.url), "utf8"),
    readFile(new URL("../src/offscreen/audio-host.ts", import.meta.url), "utf8"),
    readFile(new URL("../src/background/web-side-drawer.ts", import.meta.url), "utf8"),
  ]);

  assert.match(musicVue, /<SidePanelAudioVisualizer/);
  assert.ok(
    musicVue.indexOf("<SidePanelAudioVisualizer") > musicVue.indexOf("sp-media-queue-panel"),
    "Visualizer must sit below the playback queue panel"
  );

  assert.match(visVue, /<canvas/);
  assert.match(visVue, /<AppIcon/);
  assert.doesNotMatch(visVue, /#0f172a|#121212|#6366f1|#7569ec|#4f46e5/i);
  assert.match(visVue, /attachDisplayMedia/);
  assert.match(visVue, /attachUserMedia/);
  assert.match(visVue, /spectrum/);
  assert.match(visVue, /waveform/);
  assert.match(visVue, /reactive/);

  assert.match(audioHost, /offscreen-audio-spectrum/);
  assert.match(audioHost, /createAnalyser/);
  assert.match(audioHost, /queueOmitted/);
  assert.match(audioHost, /itemsOmitted/);
  assert.match(drawerSrc, /display-capture;\s*microphone/);

  const appVue = await readFile(new URL("../src/sidepanel/SidePanelApp.vue", import.meta.url), "utf8");
  assert.match(visVue, /<AppSwitch/);
  assert.match(visVue, /setVisualizerEnabled/);
  assert.match(visVue, /cachedSpectrumGrad/);
  assert.match(musicVue, /QUEUE_WINDOW_SIZE/);
  assert.match(musicVue, /visibleQueue/);
  assert.match(appVue, /isPanelVisible/);
});
