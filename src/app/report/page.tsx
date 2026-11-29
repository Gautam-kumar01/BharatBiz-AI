'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  Info,
  MapPin,
  Mic,
  MicOff,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useLanguage } from '@/components/LanguageContext';
import {
  INDORE_LOCALITIES,
  ISSUE_CATEGORIES,
  MAX_DESCRIPTION_LENGTH,
  MAX_IMAGE_BYTES,
  MIN_DESCRIPTION_LENGTH,
  PRIORITY_LABELS,
} from '@/lib/constants';
import {
  IssueCategory,
  PossibleDuplicate,
  PriorityLevel,
  TriageSuggestion,
} from '@/lib/types';

function ReportWizardInner() {
  const { lang, t } = useLanguage();
  const searchParams = useSearchParams();

  const initialCatParam = searchParams.get('category');
  const initialCatValid =
    initialCatParam === 'road_damage' ||
    initialCatParam === 'waste_sanitation' ||
    initialCatParam === 'streetlight'
      ? initialCatParam
      : null;
  const initialLocParam = searchParams.get('locality');
  const initialLocValid =
    initialLocParam && INDORE_LOCALITIES.some((l) => l.id === initialLocParam)
      ? initialLocParam
      : 'vijay_nagar';

  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [selectedCategory, setSelectedCategory] = useState<IssueCategory | 'auto'>(
    initialCatValid || 'auto'
  );
  const [description, setDescription] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [photoFileName, setPhotoFileName] = useState<string>('');
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [photoChecking, setPhotoChecking] = useState(false);
  const [photoVerification, setPhotoVerification] = useState<{
    matches_category: boolean;
    detected_subject: string;
    reason: string;
    provider: string;
  } | null>(null);

  const [localityId, setLocalityId] = useState(initialLocValid);
  const [landmark, setLandmark] = useState('');
  const [exactCoords, setExactCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoStatus, setGeoStatus] = useState<string | null>(null);
  const [geoError, setGeoError] = useState<string | null>(null);

  const [triageLoading, setTriageLoading] = useState(false);
  const [triageError, setTriageError] = useState<string | null>(null);
  const [triageSuggestion, setTriageSuggestion] = useState<TriageSuggestion | null>(null);
  const [duplicates, setDuplicates] = useState<PossibleDuplicate[]>([]);
  const [aiSkipped, setAiSkipped] = useState(false);

  const [finalCategory, setFinalCategory] = useState<IssueCategory>(
    initialCatValid || 'waste_sanitation'
  );
  const [finalSummary, setFinalSummary] = useState('');
  const [finalPriority, setFinalPriority] = useState<PriorityLevel>('standard');

  const [consentChecked, setConsentChecked] = useState(false);
  const [phoneInput, setPhoneInput] = useState('');
  const [smsResult, setSmsResult] = useState<{
    requested: boolean;
    delivered: boolean;
    mode: string;
    masked_phone?: string;
    preview_message?: string;
    message_sid?: string;
    error_hint?: string;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [createdCode, setCreatedCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);

  const handleCategorySelect = (cat: IssueCategory | 'auto') => {
    setSelectedCategory(cat);
    if (cat !== 'auto') setFinalCategory(cat);
    if (photoDataUrl) {
      verifyPhotoWithAi(photoDataUrl, photoFileName, cat);
    }
  };

  const computeVisualStats = (dataUrl: string) =>
    new Promise<{
      lightLowSatRatio: number;
      lowSatMidRatio: number;
      darkRatio: number;
      avgBrightness: number;
      edgeScore: number;
    }>((resolve) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const size = 64;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({
            lightLowSatRatio: 0,
            lowSatMidRatio: 0,
            darkRatio: 0,
            avgBrightness: 128,
            edgeScore: 20,
          });
          return;
        }
        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);
        let lightLowSat = 0;
        let lowSatMid = 0;
        let dark = 0;
        let sumB = 0;
        let edgeSum = 0;
        const total = size * size;
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const max = Math.max(r, g, b);
          const min = Math.min(r, g, b);
          const brightness = (r + g + b) / 3;
          const sat = max === 0 ? 0 : (max - min) / max;
          sumB += brightness;
          if (brightness > 155 && sat < 0.22) lightLowSat++;
          if (brightness > 95 && sat < 0.22) lowSatMid++;
          if (brightness < 50) dark++;
          if (i >= 4) {
            const prevB = (data[i - 4] + data[i - 3] + data[i - 2]) / 3;
            edgeSum += Math.abs(brightness - prevB);
          }
        }
        resolve({
          lightLowSatRatio: Number((lightLowSat / total).toFixed(3)),
          lowSatMidRatio: Number((lowSatMid / total).toFixed(3)),
          darkRatio: Number((dark / total).toFixed(3)),
          avgBrightness: Number((sumB / total).toFixed(1)),
          edgeScore: Number((edgeSum / total).toFixed(2)),
        });
      };
      img.onerror = () =>
        resolve({
          lightLowSatRatio: 0,
          lowSatMidRatio: 0,
          darkRatio: 0,
          avgBrightness: 128,
          edgeScore: 20,
        });
      img.src = dataUrl;
    });

  const verifyPhotoWithAi = async (
    dataUrl: string,
    fileName: string,
    cat: IssueCategory | 'auto'
  ) => {
    setPhotoChecking(true);
    setPhotoVerification(null);
    try {
      const stats = await computeVisualStats(dataUrl);
      const res = await fetch('/api/verify-photo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          photo_data_url: dataUrl,
          selected_category: cat,
          file_name: fileName,
          visual_stats: stats,
        }),
      });
      const data = await res.json();
      if (res.ok && typeof data.matches_category === 'boolean') {
        setPhotoVerification(data);
      } else {
        setPhotoVerification({
          matches_category: false,
          detected_subject: 'Verification unavailable',
          reason: data.error || 'Could not verify photo relevance. Please retry.',
          provider: 'client-guard',
        });
      }
    } catch {
      setPhotoVerification({
        matches_category: false,
        detected_subject: 'Network error',
        reason: 'Could not reach photo verification service. Please retry.',
        provider: 'client-guard',
      });
    } finally {
      setPhotoChecking(false);
    }
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPhotoError(null);
    setPhotoVerification(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setPhotoError('Only JPG, PNG, or WebP images are supported.');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setPhotoError('Image must be 2 MB or smaller.');
      return;
    }
    setPhotoFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const result = reader.result;
        setPhotoDataUrl(result);
        verifyPhotoWithAi(result, file.name, selectedCategory);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRequestGeolocation = () => {
    setGeoError(null);
    setGeoStatus(null);

    if (typeof window !== 'undefined' && !window.isSecureContext) {
      setGeoError(
        lang === 'hi'
          ? 'ब्राउज़र GPS के लिए localhost या HTTPS आवश्यक है। कृपया ऊपर से क्षेत्र चुनें।'
          : 'Browser GPS requires HTTPS or http://localhost. Please select your locality above.'
      );
      return;
    }

    if (!navigator.geolocation) {
      setGeoError(
        lang === 'hi'
          ? 'इस डिवाइस/ब्राउज़र में GPS उपलब्ध नहीं है।'
          : 'Browser geolocation is not available on this device.'
      );
      return;
    }

    setGeoLoading(true);
    setGeoStatus(
      lang === 'hi'
        ? 'स्थान अनुमति मांगी जा रही है — कृपया ब्राउज़र में Allow पर क्लिक करें...'
        : 'Requesting location permission — please tap Allow in your browser prompt...'
    );

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setExactCoords({ lat, lng });

        // Auto-match nearest Indore locality from coordinates
        let nearest = INDORE_LOCALITIES[0];
        let minDist = Infinity;
        for (const loc of INDORE_LOCALITIES) {
          const d = (loc.coarse_lat - lat) ** 2 + (loc.coarse_lng - lng) ** 2;
          if (d < minDist) {
            minDist = d;
            nearest = loc;
          }
        }
        setLocalityId(nearest.id);
        setGeoLoading(false);
        setGeoStatus(
          lang === 'hi'
            ? `स्थान मिल गया: ${nearest.name_hi} (${lat}, ${lng} — केवल स्टाफ के लिए)`
            : `Location detected: ${nearest.name_en} (${lat}, ${lng} — kept staff-only)`
        );
      },
      (err) => {
        setGeoLoading(false);
        setGeoStatus(null);
        if (err.code === 1) {
          setGeoError(
            lang === 'hi'
              ? 'लोकेशन अनुमति अस्वीकार की गई। कृपया ब्राउज़र सेटिंग से Location Allow करें या मैन्युअल क्षेत्र चुनें।'
              : 'Location permission denied. Please allow location in your browser address bar or choose locality manually.'
          );
        } else if (err.code === 3) {
          setGeoError(
            lang === 'hi'
              ? 'GPS समय समाप्त हो गया। कृपया पुनः प्रयास करें या मैन्युअल क्षेत्र चुनें।'
              : 'Location request timed out. Please retry or select your locality manually.'
          );
        } else {
          setGeoError(
            lang === 'hi'
              ? 'वर्तमान स्थान पता नहीं चल सका। कृपया मैन्युअल क्षेत्र चुनें।'
              : 'Could not detect current location. Please select your locality manually.'
          );
        }
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  };

  const handleRunTriage = async (skipAi = false) => {
    if (skipAi) {
      setAiSkipped(true);
      setTriageSuggestion(null);
      setDuplicates([]);
      setFinalCategory(selectedCategory === 'auto' ? 'waste_sanitation' : selectedCategory);
      setFinalSummary(description.trim().slice(0, 140));
      setFinalPriority('standard');
      setStep(4);
      return;
    }

    setAiSkipped(false);
    setTriageLoading(true);
    setTriageError(null);
    setStep(3);

    try {
      const res = await fetch('/api/triage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          description,
          selected_category: selectedCategory,
          locality_id: localityId,
          landmark,
          has_photo: Boolean(photoDataUrl),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Triage service unavailable.');
      }
      const sug = data.suggestion as TriageSuggestion;
      setTriageSuggestion(sug);
      setDuplicates(Array.isArray(data.duplicates) ? data.duplicates : []);
      setFinalCategory(
        selectedCategory !== 'auto' ? selectedCategory : sug.category_suggestion
      );
      setFinalSummary(sug.summary_suggestion);
      setFinalPriority(sug.priority_suggestion);
    } catch (err) {
      setTriageError(
        err instanceof Error
          ? err.message
          : 'AI triage could not be reached. You can continue manually.'
      );
      setFinalCategory(selectedCategory === 'auto' ? 'waste_sanitation' : selectedCategory);
      setFinalSummary(description.trim().slice(0, 140));
    } finally {
      setTriageLoading(false);
    }
  };

  const handleSubmitReport = async () => {
    setSubmitError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          confirmed: true,
          category: finalCategory,
          description,
          preferred_language: lang,
          locality_id: localityId,
          landmark,
          exact_lat: exactCoords?.lat,
          exact_lng: exactCoords?.lng,
          photo_data_url: photoDataUrl || undefined,
          phone: phoneInput.trim() || undefined,
          priority_suggestion: finalPriority,
          ai_skipped: aiSkipped,
          triage_suggestion:
            !aiSkipped && triageSuggestion
              ? { ...triageSuggestion, summary_suggestion: finalSummary }
              : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not submit report.');
      }
      setCreatedCode(data.tracking_code);
      setSmsResult(data.sms_notification || null);
      setStep(5);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyCode = async () => {
    if (!createdCode) return;
    try {
      await navigator.clipboard.writeText(createdCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleVoiceInput = () => {
    setVoiceNote(null);
    const w = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
      };
    };
    const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SpeechRec) {
      setVoiceNote(
        lang === 'hi'
          ? 'इस ब्राउज़र में वॉइस-टू-टेक्स्ट समर्थित नहीं है। कृपया टाइप करें।'
          : 'Voice-to-text is not supported in this browser. Please type your description.'
      );
      return;
    }
    const recognition = new SpeechRec();
    recognition.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    setListening(true);
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) {
        setDescription((prev) =>
          (prev ? `${prev.trim()} ${transcript}` : transcript).slice(0, MAX_DESCRIPTION_LENGTH)
        );
        setVoiceNote(
          lang === 'hi'
            ? 'आवाज़ से टेक्स्ट जोड़ा गया — कृपया नीचे समीक्षा व संपादन करें।'
            : 'Transcript added — please review and edit the text below before continuing.'
        );
      }
    };
    recognition.onerror = () => {
      setVoiceNote(
        lang === 'hi'
          ? 'माइक्रोफ़ोन अनुमति नहीं मिली या ऑडियो स्पष्ट नहीं था।'
          : 'Microphone permission denied or no speech detected.'
      );
      setListening(false);
    };
    recognition.onend = () => setListening(false);
    recognition.start();
  };

  const getDescriptionError = (text: string): string | null => {
    const clean = text.trim();
    if (clean.length === 0) return null;
    if (clean.length < MIN_DESCRIPTION_LENGTH) {
      return lang === 'hi'
        ? `कृपया कम से कम ${MIN_DESCRIPTION_LENGTH} अक्षर लिखें।`
        : `Please write at least ${MIN_DESCRIPTION_LENGTH} characters.`;
    }
    if (/(.)\1{4,}/u.test(clean)) {
      return lang === 'hi'
        ? 'कृपया बार-बार दोहराए गए अक्षर नहीं, समस्या का सही विवरण लिखें।'
        : 'Please enter a genuine description (repeated characters detected).';
    }
    const words = clean.split(/\s+/).filter((w) => w.length >= 2);
    if (words.length < 3) {
      return lang === 'hi'
        ? 'कृपया कम से कम 3 सार्थक शब्दों में समस्या और स्थान बताएं।'
        : 'Please describe the issue in at least 3 meaningful words.';
    }
    const hasDevanagari = /[\u0900-\u097F]/.test(clean);
    if (!hasDevanagari) {
      const letters = clean.replace(/[^A-Za-z]/g, '');
      const vowels = clean.replace(/[^AEIOUaeiou]/g, '');
      if (letters.length >= 8 && vowels.length / letters.length < 0.16) {
        return lang === 'hi'
          ? 'यह विवरण स्पष्ट नहीं लग रहा है। कृपया हिंदी, अंग्रेजी या हिंग्लिश में सही जानकारी लिखें।'
          : 'Text appears unreadable or gibberish. Please write a clear description.';
      }
    }
    return null;
  };

  const trimmedLen = description.trim().length;
  const descQualityError = getDescriptionError(description);
  const photoMissing = !photoDataUrl;
  const photoBlocked = Boolean(
    photoMissing || photoChecking || photoVerification?.matches_category !== true
  );
  const step1Valid =
    trimmedLen >= MIN_DESCRIPTION_LENGTH &&
    trimmedLen <= MAX_DESCRIPTION_LENGTH &&
    !descQualityError &&
    !photoBlocked;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#1C1917]">{t.report.title}</h1>
        <p className="mt-1 text-sm text-[#57534E]">{t.report.subtitle}</p>
      </div>

      {/* Step progress bar */}
      {step <= 4 && (
        <nav aria-label="Report steps" className="grid grid-cols-4 gap-2">
          {t.report.steps.map((label, idx) => {
            const num = (idx + 1) as 1 | 2 | 3 | 4;
            const active = step === num;
            const done = step > num;
            return (
              <div
                key={label}
                className={`rounded-lg border px-2.5 py-2 text-xs font-semibold text-center ${
                  active
                    ? 'border-[#EA580C] bg-[#FFFBEB] text-[#1C1917]'
                    : done
                    ? 'border-[#1B4332] bg-[#EDF5F0] text-[#1B4332]'
                    : 'border-[#E7DFD1] bg-white text-[#57534E]'
                }`}
              >
                {label}
              </div>
            );
          })}
        </nav>
      )}

      {/* Step 1: Issue & Photo */}
      {step === 1 && (
        <section className="rounded-2xl border border-[#E7DFD1] bg-white p-6 space-y-6 shadow-sm">
          <div className="space-y-3">
            <label className="block text-sm font-bold text-[#1C1917]">
              {t.report.categoryLabel}
            </label>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => handleCategorySelect('auto')}
                className={`rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                  selectedCategory === 'auto'
                    ? 'border-[#EA580C] bg-[#FFFBEB]'
                    : 'border-[#E7DFD1] hover:bg-[#FAF8F3]'
                }`}
              >
                <div className="flex items-center gap-2 font-semibold text-sm text-[#1C1917]">
                  <Sparkles className="h-4 w-4 text-[#EA580C]" aria-hidden="true" />
                  <span>{t.report.helpClassify}</span>
                </div>
                <p className="mt-1 text-xs text-[#57534E]">{t.report.helpClassifyDesc}</p>
              </button>

              {Object.values(ISSUE_CATEGORIES).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleCategorySelect(cat.id)}
                  className={`rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                    selectedCategory === cat.id
                      ? 'border-[#EA580C] bg-[#FFFBEB]'
                      : 'border-[#E7DFD1] hover:bg-[#FAF8F3]'
                  }`}
                >
                  <div className="font-semibold text-sm text-[#1C1917]">
                    {lang === 'hi' ? cat.label_hi : cat.label_en}
                  </div>
                  <p className="mt-1 text-xs text-[#57534E]">
                    {lang === 'hi' ? cat.desc_hi : cat.desc_en}
                  </p>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="issue-desc" className="text-sm font-bold text-[#1C1917]">
                {t.report.descLabel}
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleVoiceInput}
                  disabled={listening}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                    listening
                      ? 'border-rose-400 bg-rose-50 text-rose-800'
                      : 'border-[#1C1917] bg-white text-[#1C1917] hover:bg-[#FEF3C7]'
                  }`}
                >
                  {listening ? (
                    <MicOff className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Mic className="h-3.5 w-3.5 text-[#EA580C]" aria-hidden="true" />
                  )}
                  <span>
                    {listening
                      ? lang === 'hi'
                        ? 'सुन रहा है...'
                        : 'Listening...'
                      : lang === 'hi'
                      ? 'बोलकर लिखें (P1)'
                      : 'Voice input (P1)'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setDescription(
                      'Vijay Nagar square ke paas corner dustbin 2 din se overflow ho raha hai, kachra road par fail raha hai.'
                    )
                  }
                  className="rounded-md bg-[#FFFBEB] border border-[#FCD34D] px-2 py-0.5 text-[11px] font-semibold text-[#92400E] hover:bg-[#FEF3C7] cursor-pointer"
                >
                  {lang === 'hi' ? 'सैंपल: हिंग्लिश कचरा' : 'Sample: Hinglish Waste'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setDescription(
                      'भंवरकुआं चौराहे के पास मुख्य सड़क पर गहरा गड्ढा है, दोपहिया फिसल रहे हैं।'
                    )
                  }
                  className="rounded-md bg-[#FFFBEB] border border-[#FCD34D] px-2 py-0.5 text-[11px] font-semibold text-[#92400E] hover:bg-[#FEF3C7] cursor-pointer"
                >
                  {lang === 'hi' ? 'सैंपल: हिन्दी गड्ढा' : 'Sample: Hindi Pothole'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setDescription(
                      'Three streetlights are not working near Palasia park lane after 7 PM.'
                    )
                  }
                  className="rounded-md bg-[#FFFBEB] border border-[#FCD34D] px-2 py-0.5 text-[11px] font-semibold text-[#92400E] hover:bg-[#FEF3C7] cursor-pointer"
                >
                  {lang === 'hi' ? 'सैंपल: स्ट्रीटलाइट' : 'Sample: English Light'}
                </button>
              </div>
            </div>
            {voiceNote && (
              <p aria-live="polite" className="text-xs font-medium text-[#1B4332]">
                {voiceNote}
              </p>
            )}
            <textarea
              id="issue-desc"
              rows={4}
              maxLength={MAX_DESCRIPTION_LENGTH}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t.report.descPlaceholder}
              className="w-full rounded-xl border border-[#D6CEBF] bg-[#FAF8F3] p-3 text-sm text-[#1C1917] placeholder:text-[#7A8396]"
            />
            <div className="flex items-center justify-between text-xs text-[#57534E]">
              <span>{t.report.descHint}</span>
              <span
                className={
                  trimmedLen > 0 && trimmedLen < MIN_DESCRIPTION_LENGTH
                    ? 'text-[#B91C1C] font-semibold'
                    : ''
                }
              >
                {description.length} / {MAX_DESCRIPTION_LENGTH}
              </span>
            </div>

            {descQualityError && (
              <p role="alert" className="text-xs font-semibold text-[#B91C1C]">
                {descQualityError}
              </p>
            )}

            {/* Highlighted Civic & Legal Warning Note */}
            <div className="rounded-xl border border-amber-400 bg-amber-50 p-3.5 text-xs text-amber-950 flex items-start gap-2.5">
              <AlertTriangle className="h-4 w-4 shrink-0 text-[#EA580C] mt-0.5" aria-hidden="true" />
              <div className="space-y-0.5">
                <div className="font-bold text-[#92400E]">{t.report.civicLegalNoticeTitle}</div>
                <p className="leading-relaxed">{t.report.civicLegalNotice}</p>
              </div>
            </div>
          </div>

          {/* Required Photo with AI Category Verification */}
          <div className="space-y-2 rounded-xl border border-[#E7DFD1] bg-[#FAF8F3] p-4">
            <label htmlFor="issue-photo" className="block text-sm font-bold text-[#1C1917]">
              {lang === 'hi'
                ? 'समस्या की फ़ोटो (अनिवार्य — अधिकतम 1, JPG/PNG/WebP, 2 MB तक)'
                : 'Issue photo (required — max 1 image, JPG/PNG/WebP up to 2 MB)'}
            </label>
            <p className="text-xs text-[#1B4332] flex items-start gap-1.5">
              <Info className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{t.report.photoPrivacyWarning}</span>
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <label className="inline-flex items-center gap-2 rounded-lg border border-[#1C1917] bg-white px-3.5 py-2 text-xs font-semibold text-[#1C1917] hover:bg-[#FEF3C7] cursor-pointer">
                <Camera className="h-4 w-4" aria-hidden="true" />
                <span>{t.report.photoButton}</span>
                <input
                  id="issue-photo"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePhotoChange}
                  className="sr-only"
                />
              </label>
              {photoDataUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setPhotoDataUrl(null);
                    setPhotoFileName('');
                    setPhotoVerification(null);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#B91C1C] hover:underline cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.report.photoRemove}</span>
                </button>
              )}
            </div>
            {photoError && (
              <p role="alert" className="text-xs font-semibold text-[#B91C1C]">
                {photoError}
              </p>
            )}
            {photoChecking && (
              <p aria-live="polite" className="text-xs font-semibold text-[#92400E]">
                {lang === 'hi'
                  ? 'AI द्वारा फ़ोटो की जांच हो रही है कि यह चुनी गई श्रेणी से मेल खाती है या नहीं...'
                  : 'Checking photo relevance with AI for the selected category...'}
              </p>
            )}
            {photoVerification && !photoVerification.matches_category && (
              <div
                role="alert"
                className="rounded-xl border border-rose-300 bg-rose-50 p-3.5 text-xs text-rose-950 space-y-1.5"
              >
                <div className="flex items-center gap-1.5 font-bold text-rose-900">
                  <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    {lang === 'hi'
                      ? 'फ़ोटो श्रेणी से मेल नहीं खाती — कृपया सही फ़ोटो अपलोड करें'
                      : 'Photo does not match selected category — please re-upload'}
                  </span>
                </div>
                <p>
                  <span className="font-semibold">Detected: </span>
                  {photoVerification.detected_subject}
                </p>
                <p>{photoVerification.reason}</p>
                <p className="font-semibold text-rose-900">
                  {lang === 'hi'
                    ? 'नोट: कृपया इस फ़ोटो को हटाएं और केवल चुनी गई समस्या की वास्तविक फ़ोटो अपलोड करें।'
                    : 'Note: Please remove this photo and upload a genuine photo of the selected issue (or proceed without a photo).'}
                </p>
              </div>
            )}
            {photoVerification && photoVerification.matches_category && (
              <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-xs text-emerald-950 flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#1B4332] mt-0.5" aria-hidden="true" />
                <div>
                  <span className="font-bold">Photo check passed: </span>
                  <span>{photoVerification.reason}</span>
                </div>
              </div>
            )}
            {photoDataUrl && (
              <img
                src={photoDataUrl}
                alt="Selected issue preview"
                className="mt-2 max-h-48 rounded-lg border border-[#E7DFD1] object-cover"
              />
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            {photoMissing ? (
              <p className="text-xs font-semibold text-[#92400E]">
                {lang === 'hi'
                  ? 'आगे बढ़ने के लिए कृपया समस्या की एक सत्यापित फ़ोटो अपलोड करें।'
                  : 'Please upload a verified photo of the issue to continue.'}
              </p>
            ) : (
              <span />
            )}
            <button
              type="button"
              disabled={!step1Valid}
              onClick={() => setStep(2)}
              className="inline-flex items-center gap-2 rounded-xl bg-[#EA580C] px-5 py-3 text-sm font-semibold text-white disabled:opacity-45 hover:bg-[#C2410C] cursor-pointer"
            >
              <span>{t.report.next}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </section>
      )}

      {/* Step 2: Location */}
      {step === 2 && (
        <section className="rounded-2xl border border-[#E7DFD1] bg-white p-6 space-y-6 shadow-sm">
          <h2 className="text-lg font-bold text-[#1C1917]">{t.report.locationTitle}</h2>

          <div className="space-y-2">
            <label htmlFor="locality-select" className="block text-sm font-bold text-[#1C1917]">
              {t.report.localityLabel}
            </label>
            <select
              id="locality-select"
              value={localityId}
              onChange={(e) => setLocalityId(e.target.value)}
              className="w-full rounded-xl border border-[#D6CEBF] bg-[#FAF8F3] p-3 text-sm text-[#1C1917]"
            >
              {INDORE_LOCALITIES.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {lang === 'hi' ? loc.name_hi : loc.name_en} ({loc.zone_label})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label htmlFor="landmark-input" className="block text-sm font-bold text-[#1C1917]">
              {t.report.landmarkLabel}
            </label>
            <input
              id="landmark-input"
              type="text"
              maxLength={160}
              value={landmark}
              onChange={(e) => setLandmark(e.target.value)}
              placeholder={t.report.landmarkPlaceholder}
              className="w-full rounded-xl border border-[#D6CEBF] bg-[#FAF8F3] p-3 text-sm text-[#1C1917]"
            />
          </div>

          <div className="rounded-xl border border-[#F59E0B] bg-[#FFFBEB] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#92400E]">
                {lang === 'hi'
                  ? 'ऑफ़िसर के लिए सटीक GPS लोकेशन (वैकल्पिक लेकिन अनुशंसित)'
                  : 'Exact GPS Coordinates for Area Municipal Officer (Recommended)'}
              </span>
            </div>
            <button
              type="button"
              disabled={geoLoading}
              onClick={handleRequestGeolocation}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#EA580C] to-[#F59E0B] px-4 py-2.5 text-xs font-bold text-white hover:from-[#C2410C] hover:to-[#D97706] disabled:opacity-60 cursor-pointer shadow-2xs"
            >
              <MapPin className="h-4 w-4" aria-hidden="true" />
              <span>
                {geoLoading
                  ? lang === 'hi'
                    ? 'लोकेशन पता की जा रही है...'
                    : 'Detecting exact latitude & longitude...'
                  : lang === 'hi'
                  ? 'मेरा वर्तमान स्थान ऑटो-डिटेक्ट करें (GPS)'
                  : 'Auto-Detect My Current Location (Exact GPS)'}
              </span>
            </button>
            {geoStatus && (
              <p className="text-xs font-semibold text-[#1B4332]" aria-live="polite">
                {geoStatus}
              </p>
            )}
            {geoError && (
              <p className="text-xs font-semibold text-[#B91C1C]" role="alert">
                {geoError}
              </p>
            )}
            <p className="text-xs text-[#57534E]">{t.report.geoPrivacyBox}</p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#D6CEBF] bg-white px-4 py-2.5 text-sm font-semibold text-[#1C1917] hover:bg-[#FEF3C7] cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>{t.report.back}</span>
            </button>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleRunTriage(true)}
                className="rounded-xl border border-[#1C1917] bg-white px-4 py-2.5 text-sm font-semibold text-[#1C1917] hover:bg-[#FEF3C7] cursor-pointer"
              >
                {t.report.skipAiDirect}
              </button>
              <button
                type="button"
                onClick={() => handleRunTriage(false)}
                className="inline-flex items-center gap-2 rounded-xl bg-[#EA580C] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#C2410C] cursor-pointer"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>{t.report.nextToAi}</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Step 3: AI Review Card */}
      {step === 3 && (
        <section className="rounded-2xl border border-[#E7DFD1] bg-white p-6 space-y-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-[#1C1917]">{t.report.aiCardTitle}</h2>
            <button
              type="button"
              onClick={() => handleRunTriage(true)}
              className="text-xs font-semibold text-[#57534E] underline hover:text-[#1C1917] cursor-pointer"
            >
              {t.report.skipAiDirect}
            </button>
          </div>

          {triageLoading ? (
            <div className="py-8 text-center text-sm text-[#57534E]" aria-live="polite">
              Preparing structured draft suggestion...
            </div>
          ) : (
            <>
              {triageError && (
                <div
                  role="alert"
                  className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900"
                >
                  {triageError}
                </div>
              )}

              {triageSuggestion?.fallback_used && (
                <div className="rounded-xl border border-[#E7DFD1] bg-[#FEF3C7] p-3 text-xs text-[#1B4332]">
                  {t.report.aiFallbackNotice}
                </div>
              )}

              <div className="grid gap-4 md:grid-cols-2">
                {/* Original text preserved side-by-side */}
                <div className="rounded-xl border border-[#E7DFD1] bg-[#FAF8F3] p-4 space-y-2">
                  <div className="text-xs font-bold uppercase tracking-wide text-[#57534E]">
                    Original Resident Text
                  </div>
                  <p className="text-sm text-[#1C1917] whitespace-pre-wrap">{description}</p>
                  {triageSuggestion?.translation_suggestion && (
                    <div className="mt-3 border-t border-[#E7DFD1] pt-2 text-xs text-[#57534E]">
                      <span className="font-semibold text-[#1C1917]">
                        Draft translation suggestion:{' '}
                      </span>
                      {triageSuggestion.translation_suggestion}
                    </div>
                  )}
                </div>

                {/* Editable AI Suggestions */}
                <div className="rounded-xl border border-[#EA580C]/40 bg-[#FFFBEB] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wide text-[#EA580C]">
                      AI Suggestion (Editable)
                    </span>
                    {triageSuggestion && (
                      <span className="rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-[11px] font-semibold text-[#1C1917]">
                        {t.report.confidenceLabels[triageSuggestion.confidence]}
                      </span>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="ai-cat"
                      className="block text-xs font-semibold text-[#1C1917] mb-1"
                    >
                      {t.report.suggestedCategory}
                    </label>
                    <select
                      id="ai-cat"
                      value={finalCategory}
                      onChange={(e) => setFinalCategory(e.target.value as IssueCategory)}
                      className="w-full rounded-lg border border-[#D6CEBF] bg-white p-2 text-sm"
                    >
                      {Object.values(ISSUE_CATEGORIES).map((c) => (
                        <option key={c.id} value={c.id}>
                          {lang === 'hi' ? c.label_hi : c.label_en}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="ai-summary"
                      className="block text-xs font-semibold text-[#1C1917] mb-1"
                    >
                      {t.report.suggestedSummary}
                    </label>
                    <textarea
                      id="ai-summary"
                      rows={3}
                      maxLength={240}
                      value={finalSummary}
                      onChange={(e) => setFinalSummary(e.target.value)}
                      className="w-full rounded-lg border border-[#D6CEBF] bg-white p-2 text-sm"
                    />
                  </div>

                  <div className="text-xs text-[#57534E]">
                    <span className="font-semibold text-[#1C1917]">
                      {t.report.suggestedPriority}:{' '}
                    </span>
                    <span>{PRIORITY_LABELS[finalPriority][lang]}</span>
                  </div>
                </div>
              </div>

              {triageSuggestion && triageSuggestion.missing_information.length > 0 && (
                <div className="rounded-xl border border-[#E7DFD1] bg-[#FAF8F3] p-4 space-y-1.5">
                  <div className="text-xs font-bold text-[#1C1917]">
                    {t.report.missingInfoTitle}
                  </div>
                  <ul className="list-disc pl-5 text-xs text-[#57534E] space-y-1">
                    {triageSuggestion.missing_information.map((m) => (
                      <li key={m}>{m}</li>
                    ))}
                  </ul>
                </div>
              )}

              {duplicates.length > 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
                    <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{t.report.duplicatesTitle}</span>
                  </div>
                  <p className="text-xs text-amber-900/80">{t.report.duplicatesHint}</p>
                  <div className="space-y-2 pt-1">
                    {duplicates.map((dup) => (
                      <div
                        key={dup.candidate_id}
                        className="rounded-lg border border-amber-200 bg-white p-2.5 text-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1"
                      >
                        <div>
                          <span className="font-mono font-bold text-[#1C1917]">
                            {dup.candidate_code}
                          </span>{' '}
                          · <span className="text-[#57534E]">{dup.candidate_locality}</span>
                          <p className="text-[#1C1917] mt-0.5">{dup.candidate_summary}</p>
                        </div>
                        <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-900">
                          {Math.round(dup.similarity_score * 100)}% match hint
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <p className="text-xs text-[#57534E]">{t.report.aiDisclaimer}</p>

              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#D6CEBF] bg-white px-4 py-2.5 text-sm font-semibold text-[#1C1917] hover:bg-[#FEF3C7] cursor-pointer"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  <span>{t.report.back}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStep(4)}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#EA580C] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#C2410C] cursor-pointer"
                >
                  <span>{t.report.next}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </>
          )}
        </section>
      )}

      {/* Step 4: Confirm & Submit */}
      {step === 4 && (
        <section className="rounded-2xl border border-[#E7DFD1] bg-white p-6 space-y-5 shadow-sm">
          <h2 className="text-lg font-bold text-[#1C1917]">{t.report.confirmTitle}</h2>
          <p className="text-xs text-[#1B4332] font-medium">{t.report.confirmNote}</p>

          <dl className="grid gap-3 rounded-xl border border-[#E7DFD1] bg-[#FAF8F3] p-4 text-sm">
            <div>
              <dt className="text-xs font-semibold text-[#57534E]">{t.track.category}</dt>
              <dd className="font-semibold text-[#1C1917]">
                {lang === 'hi'
                  ? ISSUE_CATEGORIES[finalCategory].label_hi
                  : ISSUE_CATEGORIES[finalCategory].label_en}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-[#57534E]">
                {t.track.coarseLocation}
              </dt>
              <dd className="font-semibold text-[#1C1917]">
                {INDORE_LOCALITIES.find((l) => l.id === localityId)?.name_en}
                {landmark ? ` — ${landmark}` : ''}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-[#57534E]">
                {t.track.submittedDesc}
              </dt>
              <dd className="text-[#1C1917] whitespace-pre-wrap">{description}</dd>
            </div>
          </dl>

          {/* Optional Mobile Number for SMS Confirmation */}
          <div className="rounded-xl border border-[#FCD34D] bg-[#FFFBEB] p-4 space-y-2">
            <label htmlFor="resident-phone" className="block text-xs font-bold text-[#92400E]">
              {lang === 'hi'
                ? 'SMS पुष्टि के लिए मोबाइल नंबर (वैकल्पिक)'
                : 'Mobile number for SMS confirmation with tracking code (optional)'}
            </label>
            <div className="flex items-center gap-2">
              <span className="rounded-lg border border-[#E7DFD1] bg-white px-3 py-2 text-xs font-bold text-[#1C1917]">
                +91
              </span>
              <input
                id="resident-phone"
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value.replace(/\D/g, '').slice(0, 10))}
                placeholder="98XXXXXXXX"
                className="flex-1 rounded-lg border border-[#E7DFD1] bg-white px-3 py-2 text-sm font-mono text-[#1C1917]"
              />
            </div>
            <p className="text-[11px] text-[#57534E]">
              {lang === 'hi'
                ? 'गोपनीयता: यह नंबर केवल शिकायत दर्ज होने का SMS भेजने के लिए उपयोग होगा और सार्वजनिक ट्रैकर पर कभी नहीं दिखेगा।'
                : 'Privacy: Used only to send your complaint tracking code via SMS. Never shown on the public tracker.'}
            </p>
          </div>

          <label className="flex items-start gap-2.5 text-xs text-[#1C1917] cursor-pointer">
            <input
              type="checkbox"
              checked={consentChecked}
              onChange={(e) => setConsentChecked(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-[#D6CEBF]"
            />
            <span>{t.report.consentLabel}</span>
          </label>

          {submitError && (
            <p role="alert" className="text-xs font-semibold text-[#B91C1C]">
              {submitError}
            </p>
          )}

          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setStep(aiSkipped ? 2 : 3)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#D6CEBF] bg-white px-4 py-2.5 text-sm font-semibold text-[#1C1917] hover:bg-[#FEF3C7] cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>{t.report.back}</span>
            </button>
            <button
              type="button"
              disabled={!consentChecked || submitting}
              onClick={handleSubmitReport}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1B4332] px-6 py-3 text-sm font-semibold text-white disabled:opacity-45 hover:bg-[#143326] cursor-pointer"
            >
              <span>{submitting ? t.report.submitting : t.report.submitBtn}</span>
            </button>
          </div>
        </section>
      )}

      {/* Step 5: Confirmation */}
      {step === 5 && createdCode && (
        <section
          aria-live="polite"
          className="rounded-2xl border border-[#1B4332]/30 bg-white p-6 sm:p-8 space-y-6 shadow-sm"
        >
          <div className="flex items-center gap-3 text-[#1B4332]">
            <CheckCircle2 className="h-8 w-8 shrink-0" aria-hidden="true" />
            <div>
              <h2 className="text-xl font-bold text-[#1C1917]">{t.confirm.title}</h2>
              <p className="text-sm text-[#57534E]">{t.confirm.subtitle}</p>
            </div>
          </div>

          <div className="rounded-xl border border-[#E7DFD1] bg-[#FAF8F3] p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="text-xs font-semibold text-[#57534E]">
                {t.confirm.codeLabel}
              </div>
              <div className="mt-1 font-mono text-2xl font-bold tracking-wider text-[#1C1917]">
                {createdCode}
              </div>
            </div>
            <button
              type="button"
              onClick={handleCopyCode}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#1C1917] bg-white px-4 py-2 text-xs font-semibold text-[#1C1917] hover:bg-[#FEF3C7] cursor-pointer"
            >
              {copied ? <Check className="h-4 w-4 text-[#1B4332]" /> : <Copy className="h-4 w-4" />}
              <span>{copied ? t.confirm.copied : t.confirm.copyCode}</span>
            </button>
          </div>

          {smsResult && smsResult.requested && smsResult.preview_message && (
            <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 space-y-1.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-[#1B4332]">
                  {smsResult.delivered
                    ? `SMS Confirmation Sent to ${smsResult.masked_phone}`
                    : `Simulated Demo SMS Preview (${smsResult.masked_phone})`}
                </span>
                <span className="rounded-full bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-[#1B4332] border border-emerald-200">
                  {smsResult.mode === 'simulated_demo'
                    ? 'Simulated Preview'
                    : smsResult.mode === 'twilio'
                      ? 'Twilio SMS'
                      : smsResult.mode}
                </span>
              </div>
              <p className="rounded-lg bg-white p-2.5 font-mono text-[11px] text-[#1C1917] border border-emerald-200">
                {smsResult.preview_message}
              </p>
              {smsResult.message_sid && (
                <p className="text-[11px] text-[#1B4332] font-mono">
                  Twilio SID: {smsResult.message_sid}
                </p>
              )}
              {!smsResult.delivered && smsResult.error_hint && (
                <p className="text-[11px] text-[#92400E]">
                  {smsResult.error_hint}
                </p>
              )}
            </div>
          )}

          <div className="space-y-2">
            <h3 className="text-sm font-bold text-[#1C1917]">{t.confirm.whatNextTitle}</h3>
            <ul className="space-y-1.5 text-sm text-[#57534E] list-disc pl-5">
              {t.confirm.whatNextSteps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href={`/track/${createdCode}`}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#EA580C] to-[#F59E0B] px-5 py-3 text-sm font-bold text-white hover:from-[#C2410C] hover:to-[#D97706]"
            >
              <span>{t.confirm.trackNow}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={() => window.print()}
              className="rounded-xl border border-[#FCD34D] bg-[#FFFBEB] px-5 py-3 text-sm font-semibold text-[#92400E] hover:bg-[#FEF3C7] cursor-pointer"
            >
              {lang === 'hi' ? 'रसीद प्रिंट करें' : 'Print Receipt'}
            </button>
            <button
              type="button"
              onClick={() => {
                setStep(1);
                setDescription('');
                setPhotoDataUrl(null);
                setCreatedCode(null);
                setConsentChecked(false);
              }}
              className="rounded-xl border border-[#D6CEBF] bg-white px-5 py-3 text-sm font-semibold text-[#1C1917] hover:bg-[#FEF3C7] cursor-pointer"
            >
              {t.confirm.reportAnother}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}

export default function ReportPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-3xl px-4 py-12 text-sm text-[#57534E]">
          Loading report wizard...
        </div>
      }
    >
      <ReportWizardInner />
    </Suspense>
  );
}
