"use client";

import { useMemo, useState } from "react";

export function useSimpleForm<T extends Record<string, any>>(initial: T) {
  const [values, setValues] = useState<T>(initial);
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [loading, setLoading] = useState(false);

  const set = (key: keyof T, value: any) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [String(key)]: null }));
  };

  const hasErrors = useMemo(
    () => Object.values(errors).some((e) => !!e),
    [errors]
  );

  return {
    values,
    set,
    errors,
    setErrors,
    loading,
    setLoading,
    hasErrors,
  };
}