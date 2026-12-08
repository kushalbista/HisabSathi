import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, CheckCircle2, Loader2, Mic, MicOff, Send } from 'lucide-react';
import type { Language, ParsedTransactionDraft, TransactionType } from '../../types/hisabsathi';

interface HisabSathiAIAssistantViewProps {
  language: Language;
  onBack: () => void;
  onConfirmTransaction: (draft: ParsedTransactionDraft, source: 'voice' | 'manual') => Promise<void>;
}

const SAMPLE_PHRASES: Record<'ne' | 'en', string[]> = {
  ne: [
    'आज रामले १५०० रुपैयाँको सामान उधारो लग्यो।',
    'मायाले १००० रुपैयाँ उधारो तिरी।',
    '४५० को तेल नगद बेचें।',
  ],
  en: [
    'Today Ram took goods worth 1,500 rupees on credit.',
    'Maya paid back 1,000 rupees towards her khata.',
    'Sold 3 bottles of mustard oil for 840 rupees cash.',
  ],
};

const INITIAL_DRAFT_BY_LANG: Record<'ne' | 'en', ParsedTransactionDraft> = {
  ne: {
    customerName: 'Ram',
    transactionType: 'credit_sale',
    amount: 1500,
    receivedAmount: 0,
    itemsSummary: 'Kirana goods (Udharo)',
    productName: '',
    quantitySold: 0,
    unitLabel: '',
    assistantReply: 'Review before saving to Khata',
  },
  en: {
    customerName: 'Ram',
    transactionType: 'credit_sale',
    amount: 1500,
    receivedAmount: 0,
    itemsSummary: 'Kirana goods (Udharo)',
    productName: '',
    quantitySold: 0,
    unitLabel: '',
    assistantReply: 'Review before saving to Khata',
  },
};

const TX_TYPE_LABELS: Record<TransactionType, { label: string; colorClass: string }> = {
  credit_sale: { label: 'Credit sale', colorClass: 'text-warning' },
  cash_sale: { label: 'Cash sale', colorClass: 'text-success' },
  repayment: { label: 'Repayment', colorClass: 'text-success' },
  expense: { label: 'Shop expense', colorClass: 'text-error' },
  purchase: { label: 'Stock purchase', colorClass: 'text-secondary' },
};

interface SpeechRecognitionEventLike {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function HisabSathiAIAssistantView({
  language: appLanguage,
  onBack,
  onConfirmTransaction,
}: HisabSathiAIAssistantViewProps) {
  const [voiceLang, setVoiceLang] = useState<'ne' | 'en'>(appLanguage === 'en' ? 'ne' : 'ne');
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState(
    '"आज रामले १५०० रुपैयाँको सामान उधारो लग्यो।"'
  );
  const [inputText, setInputText] = useState('');
  const [draft, setDraft] = useState<ParsedTransactionDraft | null>(INITIAL_DRAFT_BY_LANG.ne);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [savedBannerText, setSavedBannerText] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState(
    'Tap microphone to speak or type below'
  );

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore cleanup stop errors
      }
    };
  }, []);

  function handleLangSwitch(lang: 'ne' | 'en') {
    setVoiceLang(lang);
    if (!savedBannerText && draft?.customerName === 'Ram' && draft?.amount === 1500) {
      setTranscript(
        lang === 'ne'
          ? '"आज रामले १५०० रुपैयाँको सामान उधारो लग्यो।"'
          : '"Today Ram took goods worth 1,500 rupees on credit."'
      );
    }
    setStatusMessage(
      lang === 'ne'
        ? 'नेपालीमा बोल्न माइक थिच्नुहोस् वा लेख्नुहोस्'
        : 'Tap microphone to speak in English or type below'
    );
  }

  async function analyzeTranscript(rawText: string) {
    const cleaned = rawText.trim().replace(/^"|"$/g, '');
    if (!cleaned) return;
    setTranscript(`"${cleaned}"`);
    setSavedBannerText(null);
    setParseError(null);
    setParsing(true);
    setStatusMessage(voiceLang === 'ne' ? 'हिसाबसाथी AI ले बुझ्दैछ...' : 'Analyzing with HisabSathi AI...');

    try {
      const response = await fetch('/api/ai/parse-transaction', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transcript: cleaned,
          language: voiceLang,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not parse transaction.');
      }

      setDraft({
        customerName: data.customerName || 'Walk-in Customer',
        transactionType: data.transactionType || 'credit_sale',
        amount: Number(data.amount) || 0,
        receivedAmount: Number(data.receivedAmount) || 0,
        itemsSummary: data.itemsSummary || cleaned.slice(0, 80),
        productName: data.productName || '',
        quantitySold: Number(data.quantitySold) || 0,
        unitLabel: data.unitLabel || '',
        assistantReply: data.assistantReply || 'Review before saving to Khata',
      });
      setIsEditing(false);
      setStatusMessage(
        voiceLang === 'ne'
          ? 'सजिलो जाँच: कृपया Confirm गर्नुहोस्'
          : 'Ready! Please review and Confirm below'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to parse entry right now.';
      setParseError(msg);
      setStatusMessage('Please try speaking or typing again.');
    } finally {
      setParsing(false);
    }
  }

  function toggleListening() {
    if (isListening) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore
      }
      setIsListening(false);
      setStatusMessage('Paused. Tap microphone to speak');
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setParseError(
        'Browser speech microphone is unavailable here. Use the text box or quick voice examples below.'
      );
      setIsListening(false);
      return;
    }

    try {
      const recognition = new SpeechRec();
      recognition.lang = voiceLang === 'ne' ? 'ne-NP' : 'en-US';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onresult = (event) => {
        const spoken = event.results?.[0]?.[0]?.transcript || '';
        setIsListening(false);
        if (spoken) {
          void analyzeTranscript(spoken);
        }
      };

      recognition.onerror = () => {
        setIsListening(false);
        setStatusMessage('Could not capture audio. Tap microphone or type below.');
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      setParseError(null);
      setIsListening(true);
      setStatusMessage(
        voiceLang === 'ne'
          ? 'Listening in Nepali… Tap to pause'
          : 'Listening in English… Tap to pause'
      );
      recognition.start();
    } catch {
      setIsListening(false);
      setParseError('Microphone permission is blocked or unavailable.');
    }
  }

  async function handleConfirm() {
    if (!draft) return;
    setSaving(true);
    try {
      await onConfirmTransaction(draft, 'voice');
      const confirmedName = draft.customerName;
      const confirmedAmount = draft.amount;
      const typeLabel = TX_TYPE_LABELS[draft.transactionType].label.toLowerCase();
      setSavedBannerText(
        `Saved! ${confirmedName}'s ${typeLabel} of रु. ${confirmedAmount.toLocaleString()} is now recorded in Customer Khata.`
      );
      setDraft(null);
      setIsEditing(false);
    } finally {
      setSaving(false);
    }
  }

  function handleCancel() {
    setDraft(null);
    setIsEditing(false);
    setStatusMessage('Entry discarded. Tap mic or type to try again.');
  }

  function handleTextSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!inputText.trim() || parsing) return;
    const text = inputText.trim();
    setInputText('');
    void analyzeTranscript(text);
  }

  const typeInfo = draft ? TX_TYPE_LABELS[draft.transactionType] : null;

  return (
    <div className="flex flex-col min-h-full">
      {/* Top Contextual Header */}
      <header className="bg-surface-container-lowest border-b border-outline-variant px-4 py-4 flex items-center justify-between gap-2 sticky top-0 z-20">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to Home Dashboard"
            className="w-10 h-10 rounded-full bg-surface-container-low text-on-surface flex items-center justify-center hover:bg-surface-container-high shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          </button>
          <div className="min-w-0">
            <h1 className="font-title text-[16px] leading-[22px] font-semibold text-on-surface truncate">
              HisabSathi AI
            </h1>
            <p className="font-label text-[12px] leading-4 font-semibold text-success">
              {isListening ? 'Listening...' : parsing ? 'Thinking...' : 'Ready to listen'}
            </p>
          </div>
        </div>

        {/* Nepali & English Toggle */}
        <div
          className="inline-flex items-center bg-surface-container-low border border-outline-variant rounded-full p-1 shrink-0"
          role="group"
          aria-label="Voice Language"
        >
          <button
            type="button"
            onClick={() => handleLangSwitch('ne')}
            className={`px-2.5 py-1 rounded-full font-label text-[12px] leading-4 font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              voiceLang === 'ne' ? 'bg-primary text-on-primary' : 'text-on-surface-variant'
            }`}
          >
            नेपाली
          </button>
          <button
            type="button"
            onClick={() => handleLangSwitch('en')}
            className={`px-2.5 py-1 rounded-full font-label text-[12px] leading-4 font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              voiceLang === 'en' ? 'bg-primary text-on-primary' : 'text-on-surface-variant'
            }`}
          >
            English
          </button>
        </div>
      </header>

      <main className="flex-1 px-4 py-4 flex flex-col gap-4 pb-24">
        {/* Conversation History */}
        <section aria-label="Conversation History" className="flex flex-col gap-2">
          <div className="bg-surface-container-low rounded-[16px] p-3 self-start max-w-[88%]">
            <p className="font-body text-[14px] leading-5 text-on-surface">
              Namaste! Tell me about a sale, purchase, expense, or customer udharo. Nothing is
              saved until you confirm.
            </p>
          </div>

          <div className="bg-primary text-on-primary rounded-[16px] p-3 self-end max-w-[88%]">
            <p className="font-body text-[14px] leading-5">{transcript}</p>
          </div>
        </section>

        {/* Parse Error Banner */}
        {parseError && (
          <div
            role="alert"
            className="bg-error-container text-on-error-container rounded-[16px] p-3 text-[13px] leading-5 font-medium"
          >
            {parseError}
          </div>
        )}

        {/* Transaction Confirmation Card (Never saves without user confirmation) */}
        {draft && typeInfo && (
          <section aria-label="Transaction Confirmation">
            <article className="bg-surface-container-lowest border border-outline-variant rounded-[16px] p-4 shadow-sm flex flex-col gap-4">
              <header className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-title text-[16px] leading-[22px] font-semibold text-on-surface">
                    Confirm Transaction
                  </h2>
                  <p className="font-body text-[13px] leading-5 text-on-surface-variant">
                    {draft.assistantReply || 'Review before saving to Khata'}
                  </p>
                </div>
                <span
                  role="status"
                  className="px-2.5 py-1 rounded-full bg-warning-container text-on-warning-container font-label text-[12px] leading-4 font-semibold shrink-0"
                >
                  Not Saved
                </span>
              </header>

              {/* Extracted Fields */}
              <div className="bg-surface-container-low rounded-[12px] p-4 grid grid-cols-2 gap-3">
                <div>
                  <p className="font-label text-[12px] leading-4 font-semibold text-on-surface-variant">
                    Customer
                  </p>
                  <p className="font-title text-[16px] leading-[22px] font-semibold text-on-surface truncate">
                    {draft.customerName}
                  </p>
                </div>
                <div>
                  <p className="font-label text-[12px] leading-4 font-semibold text-on-surface-variant">
                    Transaction
                  </p>
                  <p className={`font-title text-[16px] leading-[22px] font-semibold ${typeInfo.colorClass}`}>
                    {typeInfo.label}
                  </p>
                </div>
                <div>
                  <p className="font-label text-[12px] leading-4 font-semibold text-on-surface-variant">
                    Amount
                  </p>
                  <p className="font-title text-[16px] leading-[22px] font-semibold text-on-surface tabular-nums">
                    रु. {draft.amount.toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="font-label text-[12px] leading-4 font-semibold text-on-surface-variant">
                    Received
                  </p>
                  <p className="font-title text-[16px] leading-[22px] font-semibold text-on-surface tabular-nums">
                    रु. {draft.receivedAmount.toLocaleString()}
                  </p>
                </div>
              </div>

              {/* Inline Edit Form */}
              {isEditing && (
                <div className="flex flex-col gap-2.5 border-t border-outline-variant pt-3">
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-[12px] font-semibold text-on-surface">
                      Customer / Payee Name
                    </span>
                    <input
                      type="text"
                      value={draft.customerName}
                      onChange={(e) =>
                        setDraft((prev) => (prev ? { ...prev, customerName: e.target.value } : prev))
                      }
                      className="w-full min-h-[44px] px-3.5 rounded-[12px] bg-surface-container-lowest border border-outline-variant text-on-surface font-body text-[14px] focus:border-primary focus:outline-none"
                    />
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="flex flex-col gap-1">
                      <span className="font-label text-[12px] font-semibold text-on-surface">
                        Type
                      </span>
                      <select
                        value={draft.transactionType}
                        onChange={(e) =>
                          setDraft((prev) =>
                            prev
                              ? { ...prev, transactionType: e.target.value as TransactionType }
                              : prev
                          )
                        }
                        className="w-full min-h-[44px] px-3 rounded-[12px] bg-surface-container-lowest border border-outline-variant text-on-surface font-body text-[14px] focus:border-primary focus:outline-none"
                      >
                        <option value="credit_sale">Credit sale</option>
                        <option value="cash_sale">Cash sale</option>
                        <option value="repayment">Repayment</option>
                        <option value="expense">Shop expense</option>
                        <option value="purchase">Stock purchase</option>
                      </select>
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="font-label text-[12px] font-semibold text-on-surface">
                        Amount (NPR)
                      </span>
                      <input
                        type="number"
                        min={1}
                        value={draft.amount}
                        onChange={(e) =>
                          setDraft((prev) =>
                            prev ? { ...prev, amount: Number(e.target.value) || 0 } : prev
                          )
                        }
                        className="w-full min-h-[44px] px-3.5 rounded-[12px] bg-surface-container-lowest border border-outline-variant text-on-surface font-body text-[14px] tabular-nums focus:border-primary focus:outline-none"
                      />
                    </label>
                  </div>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-[12px] font-semibold text-on-surface">
                      Cash Received Now (NPR)
                    </span>
                    <input
                      type="number"
                      min={0}
                      value={draft.receivedAmount}
                      onChange={(e) =>
                        setDraft((prev) =>
                          prev ? { ...prev, receivedAmount: Number(e.target.value) || 0 } : prev
                        )
                      }
                      className="w-full min-h-[44px] px-3.5 rounded-[12px] bg-surface-container-lowest border border-outline-variant text-on-surface font-body text-[14px] tabular-nums focus:border-primary focus:outline-none"
                    />
                  </label>
                </div>
              )}

              {/* Confirm / Edit / Cancel Actions */}
              <footer className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleConfirm}
                  disabled={saving}
                  className="flex-1 min-h-[44px] px-4 py-2 rounded-[12px] bg-primary text-on-primary hover:bg-on-primary-container font-label text-[14px] leading-5 font-semibold transition-colors cursor-pointer disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Confirm'}
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditing((v) => !v)}
                  className="min-h-[44px] px-4 py-2 rounded-[12px] bg-surface-container-lowest border border-outline-variant text-on-surface hover:bg-surface-container-low font-label text-[14px] leading-5 font-semibold transition-colors cursor-pointer"
                >
                  {isEditing ? 'Done' : 'Edit'}
                </button>
                <button
                  type="button"
                  onClick={handleCancel}
                  className="min-h-[44px] px-4 py-2 rounded-[12px] bg-error-container text-on-error-container hover:bg-error hover:text-on-error font-label text-[14px] leading-5 font-semibold transition-colors cursor-pointer"
                >
                  Cancel
                </button>
              </footer>
            </article>
          </section>
        )}

        {/* Saved Feedback Banner */}
        {savedBannerText && (
          <div
            role="status"
            className="bg-success-container text-on-success-container rounded-[16px] p-4 flex items-center gap-2.5"
          >
            <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
            <p className="font-body text-[14px] leading-5">{savedBannerText}</p>
          </div>
        )}

        {/* Central Voice Control Area */}
        <section
          aria-label="Voice Microphone Control"
          className="mt-auto bg-surface-container-lowest border border-outline-variant rounded-[24px] p-5 flex flex-col items-center gap-3.5"
        >
          {/* Live Waveform Animation */}
          <div
            className={`flex items-center justify-center gap-1.5 h-10 ${
              isListening || parsing ? '' : 'wave-paused'
            }`}
            aria-hidden="true"
          >
            <span className="wave-bar w-1.5 h-6 rounded-full bg-primary" style={{ animationDelay: '0ms' }} />
            <span className="wave-bar w-1.5 h-9 rounded-full bg-primary" style={{ animationDelay: '150ms' }} />
            <span className="wave-bar w-1.5 h-10 rounded-full bg-primary" style={{ animationDelay: '300ms' }} />
            <span className="wave-bar w-1.5 h-7 rounded-full bg-primary" style={{ animationDelay: '450ms' }} />
            <span className="wave-bar w-1.5 h-9 rounded-full bg-primary" style={{ animationDelay: '200ms' }} />
            <span className="wave-bar w-1.5 h-5 rounded-full bg-primary" style={{ animationDelay: '100ms' }} />
          </div>

          {/* Large Central Microphone Button */}
          <button
            type="button"
            onClick={toggleListening}
            disabled={parsing}
            aria-label={isListening ? 'Pause listening' : 'Tap to speak'}
            className={`w-20 h-20 rounded-full shadow-md flex items-center justify-center transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary ${
              isListening
                ? 'bg-error text-on-error hover:opacity-90'
                : 'bg-primary text-on-primary hover:bg-on-primary-container'
            }`}
          >
            {parsing ? (
              <Loader2 className="w-9 h-9 animate-spin" aria-hidden="true" />
            ) : isListening ? (
              <MicOff className="w-9 h-9" aria-hidden="true" />
            ) : (
              <Mic className="w-9 h-9" aria-hidden="true" />
            )}
          </button>

          <p className="font-label text-[13px] leading-5 font-semibold text-on-surface text-center">
            {statusMessage}
          </p>

          {/* Direct Text / Voice Prompt Input */}
          <form onSubmit={handleTextSubmit} className="w-full flex items-center gap-2 pt-1">
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={
                voiceLang === 'ne'
                  ? 'जस्तै: सीताले ६०० को चामल उधारो लग्यो'
                  : 'e.g., Maya paid back 1000 rupees'
              }
              className="flex-1 min-h-[44px] px-3.5 rounded-[12px] bg-surface-container-low border border-outline-variant text-[13px] text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none"
            />
            <button
              type="submit"
              disabled={!inputText.trim() || parsing}
              aria-label="Send phrase to HisabSathi AI"
              className="min-h-[44px] min-w-[44px] rounded-[12px] bg-primary text-on-primary flex items-center justify-center hover:bg-on-primary-container transition-colors cursor-pointer disabled:opacity-40"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>

          {/* Quick Tap Sample Phrases */}
          <div className="w-full flex flex-wrap gap-1.5 pt-1">
            {SAMPLE_PHRASES[voiceLang].map((phrase) => (
              <button
                key={phrase}
                type="button"
                disabled={parsing}
                onClick={() => void analyzeTranscript(phrase)}
                className="text-left text-[11px] leading-4 font-medium px-2.5 py-1.5 rounded-[10px] bg-surface-container-low border border-outline-variant text-on-surface-variant hover:border-primary hover:text-primary transition-colors cursor-pointer"
              >
                {phrase}
              </button>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
