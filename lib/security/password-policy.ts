// Mirrors the backend rule (acceptInviteBodySchema): at least 12 characters and at most 72 bytes,
// because bcrypt only reads the first 72 bytes. The backend stays the real gatekeeper; this just
// gives the person a clear message before anything is sent.
export const PASSWORD_MIN_LENGTH = 12;
export const PASSWORD_MAX_BYTES = 72;
export const NAME_MAX_LENGTH = 255;

interface NewAccountInput {
  name: string;
  password: string;
  confirm: string;
}

export function validateNewAccount(input: NewAccountInput): string | null {
  const name = input.name.trim();
  if (!name) return 'Enter your full name.';
  if (name.length > NAME_MAX_LENGTH) return 'Your name is too long.';
  if (input.password.length < PASSWORD_MIN_LENGTH) {
    return `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`;
  }
  if (new TextEncoder().encode(input.password).length > PASSWORD_MAX_BYTES) {
    return `Password is too long (maximum ${PASSWORD_MAX_BYTES} bytes; emoji and accented letters count as more than one).`;
  }
  if (input.password !== input.confirm) return 'The two passwords do not match.';
  return null;
}
