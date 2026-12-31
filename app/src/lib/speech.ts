// Reads text aloud with the voices of the device. It is free and works offline.

const LANGUAGES: [RegExp, string][] = [
  [/\p{Script=Arabic}/u, 'ar'],
  [/\p{Script=Hebrew}/u, 'he'],
  [/\p{Script=Cyrillic}/u, 'ru'],
  [/[\p{Script=Hiragana}\p{Script=Katakana}]/u, 'ja'],
  [/\p{Script=Hangul}/u, 'ko'],
  [/\p{Script=Han}/u, 'zh'],
];
const languageOf = (text: string) => LANGUAGES.find(([letters]) => letters.test(text))?.[1] ?? 'en';

export const canReadAloud = () => 'speechSynthesis' in window;

// Kept here because some browsers forget an utterance, and its events, while it is being read.
let utterances: SpeechSynthesisUtterance[] = [];

interface Listeners {
  onFinished: () => void;
  onFailed: () => void;
}

// Reads sentence by sentence, because some browsers stop in the middle of a long text.
export function readAloud(texts: string[], { onFinished, onFailed }: Listeners) {
  stopReading();
  const sentences = new Intl.Segmenter(undefined, { granularity: 'sentence' });
  const turn = texts
    .flatMap(text => [...sentences.segment(text)].map(({ segment }) => segment.trim()))
    .filter(Boolean)
    .map(sentence => {
      const utterance = new SpeechSynthesisUtterance(sentence);
      utterance.lang = languageOf(sentence);
      utterance.onerror = () => {
        if (utterances !== turn) return; // stopped on purpose
        stopReading();
        onFailed();
      };
      return utterance;
    });
  utterances = turn;
  const last = turn.at(-1);
  if (!last) return onFinished();
  last.onend = () => utterances === turn && onFinished();
  for (const utterance of turn) speechSynthesis.speak(utterance);
}

export function stopReading() {
  utterances = [];
  if (canReadAloud()) speechSynthesis.cancel();
}
