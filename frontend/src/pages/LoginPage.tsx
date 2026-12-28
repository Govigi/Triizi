import { type ClipboardEvent, type FormEvent, type KeyboardEvent, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import loginMicrohubImg from '../assets/login-microhub-3d.png';
import triiziLogo from '../assets/triizi-logo.png';
import { type AuthUser, formatIndianPhone, normalizeIndianPhone, postJson } from '../lib/api';
import { useAuth } from '../lib/auth';

const OTP_LENGTH = 4;
const OTP_RE = /^\d{4}$/;

export function LoginPage() {
  const { user, setSession } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState<'mobile' | 'otp'>('mobile');
  const [phoneInput, setPhoneInput] = useState('');
  const [normalizedPhone, setNormalizedPhone] = useState('');
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '']);
  const [resendSeconds, setResendSeconds] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (user) {
      navigate(user.role === 'ops' ? '/ops' : '/shipments', { replace: true });
    }
  }, [user, navigate]);

  useEffect(() => {
    if (resendSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setResendSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendSeconds]);

  const requestOtp = async (rawPhone?: string) => {
    const cleanPhone = normalizeIndianPhone(rawPhone ?? phoneInput);
    if (!cleanPhone) {
      setErrorMessage('Please enter a valid 10-digit Indian mobile number.');
      return;
    }

    setSubmitting(true);
    setErrorMessage('');

    try {
      const { ok, status, data } = await postJson<{
        success?: boolean;
        message?: string;
        phone?: string;
        retryAfterSeconds?: number;
      }>('/auth/send-otp', { phone: cleanPhone });

      if (!ok) {
        if (status === 429 && typeof data.retryAfterSeconds === 'number') {
          setResendSeconds(data.retryAfterSeconds);
        }
        setErrorMessage(data.message || 'Unable to send verification code. Please try again.');
        return;
      }

      setNormalizedPhone(data.phone || cleanPhone);
      setOtpDigits(['', '', '', '']);
      setResendSeconds(30);
      setStep('otp');
      window.setTimeout(() => otpRefs.current[0]?.focus(), 0);
    } catch {
      setErrorMessage('Could not reach the Triizi API. Please check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleMobileSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    await requestOtp();
  };

  const handleOtpChange = (index: number, raw: string) => {
    const digits = raw.replace(/\D/g, '');
    if (!digits) {
      setOtpDigits((prev) => prev.map((d, i) => (i === index ? '' : d)));
      return;
    }

    if (digits.length > 1) {
      const next = ['', '', '', ''];
      for (let offset = 0; offset < OTP_LENGTH - index && offset < digits.length; offset += 1) {
        next[index + offset] = digits[offset];
      }
      setOtpDigits((prev) => prev.map((d, i) => next[i] || d));
      otpRefs.current[Math.min(OTP_LENGTH - 1, index + digits.length - 1)]?.focus();
      return;
    }

    setOtpDigits((prev) => prev.map((d, i) => (i === index ? digits : d)));
    if (index < OTP_LENGTH - 1) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      e.preventDefault();
      setOtpDigits((prev) => prev.map((d, i) => (i === index - 1 ? '' : d)));
      otpRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowLeft' && index > 0) {
      e.preventDefault();
      otpRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < OTP_LENGTH - 1) {
      e.preventDefault();
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH);
    if (!pasted) return;
    e.preventDefault();
    const next = ['', '', '', ''];
    for (let i = 0; i < pasted.length; i += 1) {
      next[i] = pasted[i];
    }
    setOtpDigits(next);
    otpRefs.current[Math.min(OTP_LENGTH - 1, pasted.length - 1)]?.focus();
  };

  const handleOtpSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const otp = otpDigits.join('');
    if (!OTP_RE.test(otp)) {
      setErrorMessage('Please enter all 4 digits of your verification code.');
      return;
    }

    setSubmitting(true);
    setErrorMessage('');

    try {
      const { ok, data } = await postJson<{
        success?: boolean;
        message?: string;
        token?: string;
        user?: AuthUser;
      }>('/auth/verify-otp', { phone: normalizedPhone, otp });

      if (!ok || !data.token || !data.user) {
        setErrorMessage(data.message || 'Invalid code. Please try again.');
        return;
      }

      setSession(data.token, data.user);
      navigate(data.user.role === 'ops' ? '/ops' : '/shipments', { replace: true });
    } catch {
      setErrorMessage('Could not verify your code right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const displayPhone = formatIndianPhone(normalizedPhone || normalizeIndianPhone(phoneInput) || phoneInput);

  return (
    <div className="login-page">
      <section className="login-visual" aria-label="Triizi electric freight portal">
        <Link to="/" className="portal-brand-link" aria-label="Back to Triizi home">
          <img src={triiziLogo} alt="Triizi" className="login-visual__logo" width={128} height={27} />
        </Link>

        <div className="login-visual__media">
          <img
            src={loginMicrohubImg}
            alt="Triizi matte-obsidian electric logistics micro-hub with cargo van and operations team"
            className="login-visual__img"
          />
        </div>

        <div className="login-visual__caption">
          <h2 className="login-visual__title">Electric freight, simply managed.</h2>
          <p className="login-visual__desc">
            Coordinate pickups, live routes, and verified delivery proof from one calm workspace.
          </p>
        </div>
      </section>

      <main className="login-form-pane">
        <div className="login-card">
          {step === 'mobile' ? (
            <form className="login-form" onSubmit={handleMobileSubmit} noValidate>
              <div className="login-form__head">
                <h1 className="login-form__title">Sign in to your portal</h1>
                <p className="login-form__subtitle">
                  Enter your mobile number to receive a 4-digit code.
                </p>
              </div>

              <label className="portal-field">
                <span className="portal-field__label">Mobile number</span>
                <input
                  className="portal-input"
                  type="tel"
                  inputMode="tel"
                  name="phone"
                  autoComplete="tel"
                  placeholder="+91 98765 43210"
                  required
                  disabled={submitting}
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                />
              </label>

              <button type="submit" className="portal-btn portal-btn--primary portal-btn--lg" disabled={submitting}>
                {submitting ? 'Sending code…' : 'Continue with OTP'}
              </button>

              {errorMessage && (
                <p className="portal-alert portal-alert--error" role="alert">
                  {errorMessage}
                </p>
              )}

              <p className="login-form__note">Protected by one-time SMS verification.</p>
            </form>
          ) : (
            <form className="login-form" onSubmit={handleOtpSubmit} noValidate>
              <div className="login-form__head">
                <div className="login-otp-top">
                  <h1 className="login-form__title">Enter code</h1>
                  <button
                    type="button"
                    className="login-link-red"
                    disabled={submitting}
                    onClick={() => {
                      setErrorMessage('');
                      setStep('mobile');
                    }}
                  >
                    Change number
                  </button>
                </div>
                <p className="login-form__subtitle">Sent to {displayPhone}</p>
              </div>

              <div className="login-otp-grid" role="group" aria-label="4-digit sign-in code">
                {otpDigits.map((digit, index) => (
                  <input
                    key={index}
                    ref={(el) => {
                      otpRefs.current[index] = el;
                    }}
                    className="login-otp-box"
                    type="text"
                    inputMode="numeric"
                    autoComplete={index === 0 ? 'one-time-code' : 'off'}
                    maxLength={index === 0 ? OTP_LENGTH : 1}
                    aria-label={`Code digit ${index + 1}`}
                    disabled={submitting}
                    value={digit}
                    onChange={(e) => handleOtpChange(index, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(index, e)}
                    onPaste={handleOtpPaste}
                  />
                ))}
              </div>

              <button type="submit" className="portal-btn portal-btn--primary portal-btn--lg" disabled={submitting}>
                {submitting ? 'Verifying…' : 'Verify & sign in'}
              </button>

              <div className="login-resend">
                {resendSeconds > 0 ? (
                  <span>Resend code in {resendSeconds}s</span>
                ) : (
                  <button
                    type="button"
                    className="login-link-dark"
                    disabled={submitting}
                    onClick={() => {
                      void requestOtp(normalizedPhone);
                    }}
                  >
                    Resend code
                  </button>
                )}
              </div>

              {errorMessage && (
                <p className="portal-alert portal-alert--error" role="alert">
                  {errorMessage}
                </p>
              )}
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
