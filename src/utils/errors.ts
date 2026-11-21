import { t } from '../i18n';
/** Readable message from anything thrown or rejected. */
export const errorMessage = (err: unknown, fallback = 'Something went wrong') => {
  if (err instanceof Error) return err.message;
  if (typeof err === 'string') return err;
  if (err && typeof err === 'object' && 'message' in err) {
    return String((err as { message: unknown }).message);
  }
  return t(fallback); // fallbacks are English texts from the dictionaries
};
