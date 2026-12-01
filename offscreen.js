let voiceCfg = {
  enabled: false,
  apiKey: "",
  voiceId: "JBFqnCBsd6RMkjVDRZzb",
  ttsModel: "eleven_flash_v2_5",
  sttModel: "scribe_v1"
};
let cfgLoaded = false;

async function loadVoiceConfig() {
  if (cfgLoaded) return voiceCfg;
  cfgLoaded = true;
  try {
    const mod = await import("./voice-config.local.js");
    if (mod && mod.VOICE_CONFIG) voiceCfg = { ...voiceCfg, ...mod.VOICE_CONFIG };
  } catch (_) {}
  return voiceCfg;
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
  await loadVoiceConfig();
  const clean = String(text || "").trim().slice(0, 220);
  if (!clean) return { ok: false, reason: "empty" };
  const apiKey = overrideKey || voiceCfg.apiKey;
  if (!voiceCfg.enabled || !apiKey) return { ok: false, reason: "disabled_or_no_key" };

  stopCurrentAudio();

  let objectUrl = audioCache.get(clean);
  let fromCache = Boolean(objectUrl);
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
      return { ok: false, status: res.status, reason: await res.text() };
    }
    const blob = await res.blob();
    objectUrl = URL.createObjectURL(blob);
    audioCache.set(clean, objectUrl);
  }

  currentAudio = new Audio(objectUrl);
  try {
    await currentAudio.play();
    return { ok: true, cached: fromCache };
  } catch (err) {
    return { ok: false, reason: "audio_play_blocked", error: err.message };
  }
}

async function transcribeAudio(base64Audio, mimeType = "audio/webm", overrideKey) {
  await loadVoiceConfig();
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

// Register listener synchronously so messages sent right after createDocument() are never dropped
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
