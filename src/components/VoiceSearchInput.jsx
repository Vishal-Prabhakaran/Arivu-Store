import React, { useState, useEffect, useRef } from "react";
import { Input, Button, Tooltip } from "antd";
import { SearchOutlined, AudioOutlined, BorderOutlined } from "@ant-design/icons";
import { pickBestTranscript } from "../utils/grocerySearch";

const LANG_STORAGE_KEY = "arivu_voice_lang";

const getSpeechRecognition = () => {
  if (typeof window === "undefined") return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
};

const cleanTranscript = (text) =>
  String(text || "")
    .replace(/[.,!?।]+$/g, "")
    .trim();

const getInitialLang = (propLang) => {
  if (propLang) return propLang;
  try {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === "ta-IN" || saved === "en-IN") return saved;
  } catch {
    // ignore storage errors
  }
  return "ta-IN"; // Default to Tamil (India) — also catches common English store words in speech!
};

const VoiceSearchInput = ({
  value,
  onChange,
  items = [],
  placeholder = "Search or speak (தமிழ் / English)...",
  lang: propLang,
  className = "",
  ariaLabel = "Search",
}) => {
  const [voiceLang, setVoiceLang] = useState(() => getInitialLang(propLang));
  const [listening, setListening] = useState(false);
  const [interimText, setInterimText] = useState("");
  const [voiceError, setVoiceError] = useState("");
  const recognitionRef = useRef(null);
  const itemsRef = useRef(items);
  const isSupported = Boolean(getSpeechRecognition());

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore cleanup errors
        }
        recognitionRef.current = null;
      }
    };
  }, []);

  const stopListening = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore stop errors
      }
    }
    setListening(false);
    setInterimText("");
  };

  const toggleLanguage = () => {
    if (listening) stopListening();
    const next = voiceLang === "ta-IN" ? "en-IN" : "ta-IN";
    setVoiceLang(next);
    setVoiceError("");
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  };

  const toggleVoiceSearch = () => {
    setVoiceError("");

    if (listening) {
      stopListening();
      return;
    }

    const SpeechRecognition = getSpeechRecognition();
    if (!SpeechRecognition) {
      setVoiceError("Voice search is not supported in this browser. Try Chrome or Edge.");
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = voiceLang;
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 3;

      recognition.onstart = () => {
        setListening(true);
        setInterimText("");
        setVoiceError("");
      };

      recognition.onresult = (event) => {
        const finalAlternatives = [];
        let interim = "";

        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const result = event.results[i];
          if (result.isFinal) {
            for (let j = 0; j < result.length; j += 1) {
              if (result[j]?.transcript) {
                finalAlternatives.push(result[j].transcript);
              }
            }
          } else if (result[0]?.transcript) {
            interim += result[0].transcript;
          }
        }

        if (interim) {
          setInterimText(cleanTranscript(interim));
        }

        if (finalAlternatives.length > 0) {
          const best = pickBestTranscript(finalAlternatives, itemsRef.current);
          if (best) {
            onChange(best);
          }
          setInterimText("");
        }
      };

      recognition.onerror = (event) => {
        const code = event?.error;
        if (code === "not-allowed" || code === "service-not-allowed") {
          setVoiceError("Microphone permission denied. Please allow mic access.");
        } else if (code === "no-speech") {
          setVoiceError(
            voiceLang === "ta-IN"
              ? "குரல் கேட்கவில்லை. மீண்டும் மைக் பட்டனை அழுத்திப் பேசவும்."
              : "No speech detected. Tap the mic and try again."
          );
        } else if (code === "audio-capture") {
          setVoiceError("No microphone found on this device.");
        } else if (code === "language-not-supported") {
          setVoiceError("Tamil voice pack not available on this device. Switching to English (IN).");
          setVoiceLang("en-IN");
        } else if (code === "network") {
          setVoiceError("Network error during voice recognition.");
        } else if (code !== "aborted") {
          setVoiceError("Could not recognize voice. Please try again.");
        }
        setListening(false);
        setInterimText("");
      };

      recognition.onend = () => {
        setListening(false);
        setInterimText("");
        recognitionRef.current = null;
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setVoiceError("Unable to start voice search.");
      setListening(false);
      setInterimText("");
    }
  };

  const isTamil = voiceLang === "ta-IN";

  return (
    <div className={`w-full ${className}`}>
      <div className="flex items-center gap-1.5 min-w-0">
        <Input
          size="large"
          allowClear={!listening}
          aria-label={ariaLabel}
          prefix={<SearchOutlined className="text-slate-400" />}
          placeholder={
            listening
              ? isTamil
                ? "கேட்கிறது... தமிழில் பேசவும்"
                : "Listening... speak item name"
              : placeholder
          }
          value={listening && interimText ? interimText : value}
          onChange={(e) => {
            if (voiceError) setVoiceError("");
            onChange(e.target.value);
          }}
          status={listening ? "error" : undefined}
          className="flex-1 min-w-0"
        />

        <Tooltip
          title={
            isTamil
              ? "Voice language: தமிழ் (tap to switch to English)"
              : "Voice language: English (tap to switch to தமிழ்)"
          }
        >
          <Button
            size="large"
            onClick={toggleLanguage}
            aria-label={isTamil ? "Switch voice search to English" : "Switch voice search to Tamil"}
            className={`shrink-0 !px-2.5 !font-bold !text-xs ${
              isTamil
                ? "!border-amber-300 !bg-amber-50 !text-amber-800 hover:!bg-amber-100"
                : "!border-slate-300 !bg-white !text-slate-700 hover:!bg-slate-50"
            }`}
          >
            {isTamil ? "தமிழ்" : "EN"}
          </Button>
        </Tooltip>

        <Tooltip
          title={
            !isSupported
              ? "Voice search not supported in this browser"
              : listening
              ? "Tap to stop listening"
              : isTamil
              ? "தமிழ் குரல் தேடல்"
              : "Search by voice (English)"
          }
        >
          <Button
            size="large"
            danger={listening}
            type={listening ? "primary" : "default"}
            disabled={!isSupported && !listening}
            onClick={toggleVoiceSearch}
            aria-label={listening ? "Stop voice search" : "Start voice search"}
            icon={listening ? <BorderOutlined /> : <AudioOutlined />}
            className={
              listening
                ? "animate-pulse shrink-0"
                : isSupported
                ? "shrink-0 !border-emerald-300 !bg-emerald-50 !text-emerald-700 hover:!bg-emerald-100"
                : "shrink-0"
            }
          />
        </Tooltip>
      </div>

      {listening && (
        <p className="mt-1 px-1 text-[11px] font-medium text-red-600 flex items-center gap-1.5 !mb-0">
          <span className="inline-block w-2 h-2 rounded-full bg-red-600 animate-ping shrink-0" />
          <span>
            {isTamil
              ? "கேட்கிறது... பொருள் பெயரை தமிழில் அல்லது ஆங்கிலத்தில் சொல்லவும்"
              : "Listening (EN)... speak product name or SKU"}
          </span>
        </p>
      )}

      {voiceError && (
        <p className="mt-1 px-1 text-[11px] font-medium text-amber-700 !mb-0">{voiceError}</p>
      )}
    </div>
  );
};

export default VoiceSearchInput;
