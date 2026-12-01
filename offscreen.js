let voiceCfg = {
  enabled: false,
  apiKey: "",
  voiceId: "JBFqnCBsd6RMkjVDRZzb",
  ttsModel: "eleven_flash_v2_5",
  sttModel: "scribe_v1"
};

try {
  const mod = await import("./voice-config.local.js");
  if (mod && mod.VOICE_CONFIG) voiceCfg = { ...voiceCfg, ...mod.VOICE_CONFIG };
} catch (_) {
  // voice-config.local.js not present; voice alerts stay disabled unless key is set
}

const audioCache = new Map();
let currentAudio = null;

function stopCurrentAudio() {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
    currentAudio = null;
  }
}

async function speakText(text, overrideKey) {
  const clean = String(text || "").trim().slice(0, 220);
  if (!clean) return { ok: false, reason: "empty" };
  const apiKey = overrideKey || voiceCfg.apiKey;
  if (!voiceCfg.enabled || !apiKey) return { ok: false, reason: "disabled_or_no_key" };

  stopCurrentAudio();

  let objectUrl = audioCache.get(clean);
  if (!objectUrl) {
    const res = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceCfg.voiceId)}?output_format=mp3_44100_128`,
      {
        method: "POST",
        headers: {
          "xi-api-key": apiKey,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          text: clean,
          model_id: voiceCfg.ttsModel
        })
      }
    );
    if (!res.ok) {
      return { ok: false, status: res.status, reason: "tts_error" };
    }
    const blob = await res.blob();
    objectUrl = URL.createObjectURL(blob);
    audioCache.set(clean, objectUrl);
  }

  currentAudio = new Audio(objectUrl);
  await currentAudio.play().catch(() => {});
  return { ok: true, cached: audioCache.has(clean) };
}

async function transcribeAudio(base64Audio, mimeType = "audio/webm", overrideKey) {
  const apiKey = overrideKey || voiceCfg.apiKey;
  if (!apiKey) return { ok: false, reason: "no_key" };

  const bytes = Uint8Array.from(atob(base64Audio), (c) => c.charCodeAt(0));
  const form = new FormData();
  form.append("model_id", voiceCfg.sttModel);
  form.append("file", new Blob([bytes], { type: mimeType }), "voice.webm");

  const res = await fetch("https://api.elevenlabs.io/v1/speech-to-text", {
    method: "POST",
    headers: { "xi-api-key": apiKey },
    body: form
  });
  if (!res.ok) return { ok: false, status: res.status };
  const data = await res.json();
  return { ok: true, text: data.text || "" };
}

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (!msg || msg.target !== "offscreen") return false;

  if (msg.type === "OFFSCREEN_SPEAK") {
    speakText(msg.text, msg.apiKey)
      .then((r) => sendResponse(r))
      .catch((e) => sendResponse({ ok: false, error: e.message }));
    return true;
  }

  if (msg.type === "OFFSCREEN_STOP") {
    stopCurrentAudio();
    sendResponse({ ok: true });
    return false;
  }

  if (msg.type === "OFFSCREEN_TRANSCRIBE") {
    transcribeAudio(msg.base64Audio, msg.mimeType, msg.apiKey)
      .then((r) => sendResponse(r))
      .catch((e) => sendResponse({ ok: false, error: e.message }));
    return true;
  }

  return false;
});

