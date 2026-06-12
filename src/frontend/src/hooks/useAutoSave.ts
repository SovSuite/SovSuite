import { useCallback, useEffect, useRef, useState } from "react";

interface UseAutoSaveOptions {
  interval?: number;
}

interface UseAutoSaveResult {
  isSaving: boolean;
  lastSavedAt: Date | null;
  error: string | null;
  triggerSave: () => void;
  markDirty: () => void;
  markClean: () => void;
}

export function useAutoSave(
  saveFn: () => Promise<void>,
  dirty: boolean,
  options: UseAutoSaveOptions = {},
): UseAutoSaveResult {
  const { interval = 2500 } = options;
  const [isSaving, setIsSaving] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);
  const dirtyRef = useRef(dirty);
  const savingRef = useRef(false);

  dirtyRef.current = dirty;

  const performSave = useCallback(async () => {
    if (savingRef.current) return;
    savingRef.current = true;
    setIsSaving(true);
    setError(null);
    try {
      await saveFn();
      setLastSavedAt(new Date());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Save failed");
    } finally {
      setIsSaving(false);
      savingRef.current = false;
    }
  }, [saveFn]);

  const triggerSave = useCallback(() => {
    if (dirtyRef.current) {
      performSave();
    }
  }, [performSave]);

  const markDirty = useCallback(() => {
    setError(null);
  }, []);

  const markClean = useCallback(() => {
    setError(null);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      if (dirtyRef.current && !savingRef.current) {
        performSave();
      }
    }, interval);
    return () => clearInterval(timer);
  }, [interval, performSave]);

  return { isSaving, lastSavedAt, error, triggerSave, markDirty, markClean };
}
