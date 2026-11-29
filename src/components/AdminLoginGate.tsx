import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, KeyRound, Lock, Mail, RefreshCw, ShieldCheck } from 'lucide-react';
import {
  ADMIN_ALLOWED_EMAILS,
  createPendingOtp,
  isAllowedAdminEmail,
  saveAdminSession,
  type AdminSession,
  type PendingOtp,
} from '../data/adminAuth';

interface AdminLoginGateProps {
  onAuthenticated: (session: AdminSession) => void;
}

export function AdminLoginGate({ onAuthenticated }: AdminLoginGateProps) {
  const [step, setStep] = useState<'email' | 'otp'>('email');
  const [email, setEmail] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [pendingOtp, setPendingOtp] = useState<PendingOtp | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attemptsLeft, setAttemptsLeft] = useState(5);
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  const issueOtp = (targetEmail: string) => {
    const nextOtp = createPendingOtp(targetEmail);
    setPendingOtp(nextOtp);
    setOtpInput('');
    setAttemptsLeft(5);
    setResendCooldown(30);
    setError(null);
    setStep('otp');
  };

  const handleEmailSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) {
      setError('Please enter your admin email address.');
      return;
    }
    if (!isAllowedAdminEmail(trimmed)) {
      setError('This email is not authorized for Midtown Property Admin access.');
      return;
    }
    issueOtp(trimmed);
  };

  const handleOtpSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!pendingOtp) {
      setStep('email');
      return;
    }
    if (Date.now() > pendingOtp.expiresAt) {
      setError('This OTP has expired. Please request a new 6-digit code.');
      return;
    }
    if (attemptsLeft <= 1 && otpInput.trim() !== pendingOtp.code) {
      setError('Too many incorrect attempts. Please request a fresh OTP.');
      setPendingOtp(null);
      setStep('email');
      return;
    }
    if (otpInput.trim() !== pendingOtp.code) {
      setAttemptsLeft((prev) => prev - 1);
      setError(`Invalid OTP code. ${attemptsLeft - 1} attempts remaining.`);
      return;
    }

    const session = saveAdminSession(pendingOtp.email);
    onAuthenticated(session);
  };

  return (
    <section className="bg-[#F8F8F6] pt-32 pb-24 sm:pt-36 sm:pb-32 min-h-[85vh] text-[#0A0A0A]">
      <div className="mx-auto max-w-lg px-5 sm:px-8">
        <div className="mb-6">
          <Link
            to="/"
            className="inline-flex items-center gap-2 border border-[#D6D2C8] bg-white px-4 py-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[#0A0A0A] hover:border-[#0A0A0A] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Home</span>
          </Link>
        </div>

        <div className="border border-[#0A0A0A] bg-white p-7 sm:p-10 shadow-sm">
          <div className="flex items-center justify-between gap-3 pb-5 mb-6 border-b border-[#E2E2DD]">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#4B7F1E]">
                Authorized Access Only
              </p>
              <h1 className="mt-2 font-serif text-3xl sm:text-4xl text-[#0A0A0A]">
                Admin <span className="italic text-[#4B7F1E]">Sign In</span>
              </h1>
            </div>
            <span className="inline-flex h-11 w-11 items-center justify-center border border-[#E2E2DD] bg-[#F8F8F6] text-[#4B7F1E]">
              <Lock className="h-5 w-5" aria-hidden="true" />
            </span>
          </div>

          {step === 'email' ? (
            <form onSubmit={handleEmailSubmit} className="space-y-5">
              <p className="text-sm leading-relaxed text-[#57575C]">
                Enter an authorized Midtown Property email address to receive a 6-digit one-time
                verification code.
              </p>

              <div>
                <label
                  htmlFor="admin-email"
                  className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[#57575C] mb-1.5"
                >
                  Admin Email Address
                </label>
                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6E6E73]"
                    aria-hidden="true"
                  />
                  <input
                    id="admin-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setError(null);
                    }}
                    placeholder={ADMIN_ALLOWED_EMAILS[0]}
                    className="w-full border border-[#D6D2C8] bg-[#F8F8F6] pl-10 pr-4 py-3 text-sm text-[#0A0A0A] focus:border-[#0A0A0A] focus:outline-none"
                  />
                </div>
              </div>

              {error && (
                <p role="alert" className="border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="inline-flex w-full items-center justify-between bg-[#0A0A0A] px-5 py-3.5 font-mono text-xs uppercase tracking-[0.14em] text-white hover:bg-[#4B7F1E] transition-colors cursor-pointer"
              >
                <span>Send 6-Digit OTP</span>
                <ArrowRight className="h-4 w-4 text-[#84C44C]" aria-hidden="true" />
              </button>

              <p className="font-mono text-[10px] leading-relaxed text-[#6E6E73]">
                Authorized emails: {ADMIN_ALLOWED_EMAILS.join(' · ')}
              </p>
            </form>
          ) : (
            <form onSubmit={handleOtpSubmit} className="space-y-5">
              <div className="flex items-start justify-between gap-3 bg-[#F8F8F6] border border-[#E2E2DD] p-3.5">
                <div className="text-xs text-[#3F3F44]">
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#4B7F1E]">
                    Verifying Email
                  </p>
                  <p className="mt-0.5 font-medium text-[#0A0A0A]">{pendingOtp?.email}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setStep('email');
                    setError(null);
                  }}
                  className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#4B7F1E] underline underline-offset-4 cursor-pointer"
                >
                  Change
                </button>
              </div>

              {/* Static-site preview notice (until an email backend like Resend/EmailJS is connected) */}
              {pendingOtp && (
                <div className="border border-[#84C44C]/60 bg-[#84C44C]/10 p-3.5 text-xs text-[#0A0A0A]">
                  <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#4B7F1E]">
                    <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Static Site Verification Code</span>
                  </div>
                  <p className="mt-1.5 text-[#3F3F44]">
                    No email backend is connected yet, so your 6-digit OTP is shown here for
                    testing:{' '}
                    <strong className="font-mono text-base tracking-[0.2em] text-[#0A0A0A]">
                      {pendingOtp.code}
                    </strong>
                  </p>
                </div>
              )}

              <div>
                <label
                  htmlFor="admin-otp"
                  className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[#57575C] mb-1.5"
                >
                  Enter 6-Digit OTP
                </label>
                <div className="relative">
                  <KeyRound
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6E6E73]"
                    aria-hidden="true"
                  />
                  <input
                    id="admin-otp"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    autoFocus
                    value={otpInput}
                    onChange={(e) => {
                      setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6));
                      setError(null);
                    }}
                    placeholder="••••••"
                    className="w-full border border-[#D6D2C8] bg-[#F8F8F6] pl-10 pr-4 py-3 font-mono text-lg tracking-[0.3em] text-[#0A0A0A] focus:border-[#0A0A0A] focus:outline-none"
                  />
                </div>
              </div>

              {error && (
                <p role="alert" className="border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="inline-flex w-full items-center justify-between bg-[#0A0A0A] px-5 py-3.5 font-mono text-xs uppercase tracking-[0.14em] text-white hover:bg-[#4B7F1E] transition-colors cursor-pointer"
              >
                <span>Verify &amp; Open Admin Panel</span>
                <ArrowRight className="h-4 w-4 text-[#84C44C]" aria-hidden="true" />
              </button>

              <div className="flex items-center justify-between pt-2 text-xs text-[#57575C]">
                <span>Valid for 5 minutes</span>
                <button
                  type="button"
                  disabled={resendCooldown > 0 || !pendingOtp}
                  onClick={() => pendingOtp && issueOtp(pendingOtp.email)}
                  className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#0A0A0A] hover:text-[#4B7F1E] disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
                >
                  <RefreshCw className="h-3 w-3" aria-hidden="true" />
                  <span>
                    {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend OTP'}
                  </span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
