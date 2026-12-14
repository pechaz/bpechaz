export type ActionResult<T = undefined> =
  | { ok: true; data?: T; message?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

export const fail = (
  error: string,
  fieldErrors?: Record<string, string>
): { ok: false; error: string; fieldErrors?: Record<string, string> } => ({
  ok: false,
  error,
  fieldErrors,
});

export const succeed = <T = undefined>(
  data?: T,
  message?: string
): ActionResult<T> => ({ ok: true, data, message });
