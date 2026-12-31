import { useEffect, useEffectEvent, useState } from 'react';
import { readAloud, stopReading } from '../lib/speech';
import { showToast } from '../lib/toast';

// While it is on, reads the text aloud, and again whenever the text changes.
export function useListening(text: string, isAllowed: boolean, onFinished: () => void) {
  const [isOn, setIsOn] = useState(false);
  const isListening = isOn && isAllowed;
  const finish = useEffectEvent(onFinished);

  useEffect(() => {
    if (!isListening) return;
    readAloud(text.split('\n'), {
      onFinished: () => finish(),
      onFailed: () => {
        setIsOn(false);
        showToast('This device could not read it aloud');
      },
    });
    return stopReading;
  }, [isListening, text]);

  return { isListening, toggleListening: () => setIsOn(!isListening) };
}
