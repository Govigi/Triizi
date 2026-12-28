import { type ClipboardEvent, type FormEvent, type KeyboardEvent, useEffect, useRef, useState } from 'react';
import triiziLogo from '../assets/triizi-logo.png';
import { FOOTER_CONTENT, NAV_LINKS, ROUTE_STOPS } from '../data/siteContent';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL?.trim() || 'http://localhost:8000').replace(
  /\/+$/,
  '',
);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const OTP_LENGTH = 4;
const OTP_RE = /^\d{4}$/;

function normalizeIndianPhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');
  if (/^[6-9]\d{9}$/.test(digits)) return `91${digits}`;
  if (/^0[6-9]\d{9}$/.test(digits)) return `91${digits.slice(1)}`;
  if (/^91[6-9]\d{9}$/.test(digits)) return digits;
  return null;
}

function formatIndianPhone(normalized: string): string {
  const local = normalized.startsWith('91') ? normalized.slice(2) : normalized;
  if (local.length === 10) return `+91 ${local.slice(0, 5)} ${local.slice(5)}`;
  return normalized.startsWith('+') ? normalized : `+${normalized}`;
}

async function postJson<T extends { success?: boolean; message?: string }>(
  path: string,
  payload: Record<string, string>,
): Promise<{ ok: boolean; status: number; data: T }> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = (await response.json().catch(() => ({}))) as T;
  return { ok: response.ok && data.success !== false, status: response.status, data };
}

type FlowStep = 'details' | 'otp' | 'confirmed';

export function ContactFooterSection() {
  const [step, setStep] = useState<FlowStep>('details');
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [routes, setRoutes] = useState('');
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '']);
  const [verifiedPhone, setVerifiedPhone] = useState('');
  const [inquiryId, setInquiryId] = useState('');
  const [resendSeconds, setResendSeconds] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (resendSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setResendSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendSeconds]);

  const validateDetails = () => {
    const cleanCompany = company.trim();
    const cleanEmail = email.trim().toLowerCase();
    const normalizedPhone = normalizeIndianPhone(phone);
    const cleanRoutes = routes.trim();

    if (!cleanCompany || cleanCompany.length > 160) {
      return { error: 'Please enter a valid company name.' };
    }
    if (!EMAIL_RE.test(cleanEmail) || cleanEmail.length > 200) {
      return { error: 'Please enter a valid work email address.' };
    }
    if (!normalizedPhone) {
      return { error: 'Please enter a valid 10-digit Indian mobile number.' };
    }
    if (!cleanRoutes || cleanRoutes.length > 2000) {
      return { error: 'Please describe your shipment routes and volume.' };
    }

    return {
      payload: {
        company: cleanCompany,
        email: cleanEmail,
        phone: normalizedPhone,
        routes: cleanRoutes,
      },
    };
  };

  const requestOtp = async () => {
    const check = validateDetails();
    if ('error' in check) {
      setErrorMessage(check.error ?? 'Invalid form details.');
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
      }>('/triizi/inquiries/send-otp', check.payload);

      if (!ok) {
        if (status === 429 && typeof data.retryAfterSeconds === 'number') {
          setResendSeconds(data.retryAfterSeconds);
        }
        setErrorMessage(data.message || 'Unable to send verification OTP. Please try again.');
        return;
      }

      setVerifiedPhone(data.phone || check.payload.phone);
      setOtpDigits(['', '', '', '']);
      setResendSeconds(30);
      setStep('otp');
      window.setTimeout(() => otpRefs.current[0]?.focus(), 0);
    } catch {
      setErrorMessage(
        'Could not reach the Triizi verification service. Please check your connection and try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDetailsSubmit = async (e: FormEvent<HTMLFormElement>) => {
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
      const focusIdx = Math.min(OTP_LENGTH - 1, index + digits.length - 1);
      otpRefs.current[focusIdx]?.focus();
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
    const check = validateDetails();
    if ('error' in check) {
      setErrorMessage(check.error ?? 'Invalid form details.');
      setStep('details');
      return;
    }

    const cleanOtp = otpDigits.join('');
    if (!OTP_RE.test(cleanOtp)) {
      setErrorMessage('Please enter all 4 digits of the OTP sent to your mobile number.');
      return;
    }

    setSubmitting(true);
    setErrorMessage('');

    try {
      const { ok, data } = await postJson<{
        success?: boolean;
        message?: string;
        inquiryId?: string;
      }>('/triizi/inquiries/verify-submit', {
        ...check.payload,
        otp: cleanOtp,
      });

      if (!ok) {
        setErrorMessage(data.message || 'Invalid OTP. Please check the code and try again.');
        return;
      }

      setInquiryId(data.inquiryId || '');
      setVerifiedPhone(check.payload.phone);
      setStep('confirmed');
    } catch {
      setErrorMessage('Could not verify your OTP right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setCompany('');
    setEmail('');
    setPhone('');
    setRoutes('');
    setOtpDigits(['', '', '', '']);
    setInquiryId('');
    setVerifiedPhone('');
    setResendSeconds(0);
    setErrorMessage('');
    setStep('details');
  };

  const displayPhone = formatIndianPhone(verifiedPhone || normalizeIndianPhone(phone) || phone);
  const shortRef = inquiryId ? `#${inquiryId.slice(-6).toUpperCase()}` : '#LOGGED';

  return (
    <>
      <section id="contact" className="band band--light">
        <div className="rail-inner contact">
          <div className="contact__grid">
            <div className="contact__copy">
              <p className="eyebrow eyebrow--light">PARTNER WITH TRIIZI</p>
              <h2 className="display-heading">
                Ready to electrify
                <br />
                your freight routes?
              </h2>
              <p className="contact__lead">
                Share your origin and destination hubs, goods type, and daily load volume — our
                operations team will propose a managed electric route plan.
              </p>
            </div>

            {step === 'details' && (
              <form className="contact-form" onSubmit={handleDetailsSubmit} noValidate>
                <div className="contact-form__row">
                  <label className="field">
                    <span className="field__label">Company name</span>
                    <input
                      className="field__input"
                      type="text"
                      name="company"
                      autoComplete="organization"
                      required
                      disabled={submitting}
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      placeholder="Enter company name"
                    />
                  </label>

                  <label className="field">
                    <span className="field__label">Work email</span>
                    <input
                      className="field__input"
                      type="email"
                      name="email"
                      autoComplete="email"
                      required
                      disabled={submitting}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@company.com"
                    />
                  </label>
                </div>

                <label className="field">
                  <span className="field__label">Mobile number (+91)</span>
                  <input
                    className="field__input"
                    type="tel"
                    inputMode="tel"
                    name="phone"
                    autoComplete="tel"
                    required
                    disabled={submitting}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                  />
                  <span className="field__hint">
                    We&apos;ll send a one-time OTP to verify your mobile before logging your
                    request.
                  </span>
                </label>

                <label className="field">
                  <span className="field__label">Shipment routes &amp; volume</span>
                  <textarea
                    className="field__textarea"
                    name="routes"
                    required
                    disabled={submitting}
                    value={routes}
                    onChange={(e) => setRoutes(e.target.value)}
                    placeholder="Origin & destination hubs, goods category, daily load & dispatch window…"
                  />
                </label>

                <button type="submit" className="btn btn--primary btn--full" disabled={submitting}>
                  {submitting ? 'Sending OTP…' : 'Verify mobile & submit'}
                </button>

                {errorMessage && (
                  <p className="form-status form-status--error" role="alert">
                    {errorMessage}
                  </p>
                )}
              </form>
            )}

            {step === 'otp' && (
              <form className="contact-form" onSubmit={handleOtpSubmit} noValidate>
                <div className="otp-top">
                  <div className="otp-header">
                    <h3 className="otp-title">Verify mobile number</h3>
                    <button
                      type="button"
                      className="otp-link"
                      disabled={submitting}
                      onClick={() => {
                        setErrorMessage('');
                        setStep('details');
                      }}
                    >
                      Change number
                    </button>
                  </div>
                  <p className="otp-subtitle">
                    Enter the 4-digit OTP sent to {displayPhone}
                  </p>
                </div>

                <div className="otp-digits" role="group" aria-label="4-digit verification code">
                  {otpDigits.map((digit, index) => (
                    <input
                      key={index}
                      ref={(el) => {
                        otpRefs.current[index] = el;
                      }}
                      className="otp-digit"
                      type="text"
                      inputMode="numeric"
                      autoComplete={index === 0 ? 'one-time-code' : 'off'}
                      maxLength={index === 0 ? OTP_LENGTH : 1}
                      aria-label={`OTP digit ${index + 1}`}
                      disabled={submitting}
                      value={digit}
                      onChange={(e) => handleOtpChange(index, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(index, e)}
                      onPaste={handleOtpPaste}
                    />
                  ))}
                </div>

                <button type="submit" className="btn btn--primary btn--full" disabled={submitting}>
                  {submitting ? 'Verifying…' : 'Verify & submit'}
                </button>

                <div className="otp-meta">
                  {resendSeconds > 0 ? (
                    <span>Didn&apos;t receive code? Resend OTP in {resendSeconds}s</span>
                  ) : (
                    <button
                      type="button"
                      className="otp-link otp-link--dark"
                      disabled={submitting}
                      onClick={() => {
                        void requestOtp();
                      }}
                    >
                      Didn&apos;t receive code? Resend OTP
                    </button>
                  )}
                </div>

                {errorMessage && (
                  <p className="form-status form-status--error" role="alert">
                    {errorMessage}
                  </p>
                )}
              </form>
            )}

            {step === 'confirmed' && (
              <div className="contact-form otp-confirmed" role="status">
                <div className="otp-confirmed__left">
                  <span className="otp-verified-icon" aria-hidden="true">
                    <svg width="18" height="18" viewBox="0 0 20 20" fill="none">
                      <path
                        d="M16.667 5L7.5 14.167L3.333 10"
                        stroke="#15803D"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                  <div className="otp-confirmed__copy">
                    <h3 className="otp-confirmed__title">Route request confirmed</h3>
                    <p className="otp-confirmed__meta">
                      Verified {displayPhone} · Ref {shortRef}
                    </p>
                  </div>
                </div>

                <button type="button" className="otp-link" onClick={handleReset}>
                  New request
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      <footer className="band band--dark">
        <div className="rail-inner site-footer">
          <div className="site-footer__wrap">
            <div className="site-footer__top">
              <div>
                <div className="brand-lockup">
                  <img
                    src={triiziLogo}
                    alt="Triizi"
                    className="brand-lockup__logo brand-lockup__logo--footer"
                    width={141}
                    height={30}
                  />
                </div>
                <p className="footer-tagline">{FOOTER_CONTENT.tagline}</p>
              </div>

              <div className="footer-col">
                <h3 className="footer-col__heading">Journey</h3>
                {ROUTE_STOPS.map((stop) => (
                  <a key={stop.id} href="#how-it-works">
                    {stop.title}
                  </a>
                ))}
              </div>

              <div className="footer-col">
                <h3 className="footer-col__heading">Company</h3>
                {NAV_LINKS.filter((l) => l.href !== '#how-it-works').map((link) => (
                  <a key={link.href} href={link.href}>
                    {link.label}
                  </a>
                ))}
              </div>

              <div className="footer-col">
                <h3 className="footer-col__heading">Contact</h3>
                <a href={`mailto:${FOOTER_CONTENT.email}`}>{FOOTER_CONTENT.email}</a>
                <a href={FOOTER_CONTENT.phoneHref}>{FOOTER_CONTENT.phone}</a>
                <span>{FOOTER_CONTENT.location}</span>
              </div>
            </div>

            <div className="site-footer__bottom">
              <span>{FOOTER_CONTENT.copyright}</span>
              <span>PRIVACY  ·  TERMS</span>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}
