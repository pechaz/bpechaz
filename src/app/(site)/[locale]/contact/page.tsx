"use client";

import { useState, FormEvent } from "react";
import { useLocale, useTranslations } from "next-intl";

import { submitContactMessage } from "@/actions/contact";
import { profile } from "@/config/profile";
import { Card } from "@/components/atomic/atoms/Card";
import { Button, ButtonLink } from "@/components/atomic/atoms/Button";
import { SectionHeading } from "@/components/atomic/atoms/SectionHeading";

type SubjectPreset = "role" | "project" | "other";

export default function Contact() {
  const t = useTranslations("contact");
  const locale = useLocale();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
    website: "", // honeypot: hidden from people, filled by bots
  });
  const [sending, setSending] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [preset, setPreset] = useState<SubjectPreset | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [submittedEmail, setSubmittedEmail] = useState("");
  const [copiedField, setCopiedField] = useState<"email" | "phone" | null>(
    null
  );

  const validate = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = t("nameRequired");
    }

    if (!formData.email.trim()) {
      newErrors.email = t("emailRequired");
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = t("emailInvalid");
    }

    if (!formData.subject.trim()) {
      newErrors.subject = t("subjectRequired");
    }

    if (!formData.message.trim()) {
      newErrors.message = t("messageRequired");
    } else if (formData.message.trim().length < 10) {
      newErrors.message = t("messageMinLength");
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (sending || !validate()) return;

    setSending(true);
    setSubmitError(null);
    try {
      const result = await submitContactMessage({
        ...formData,
        locale: locale === "fa" ? "fa" : "en",
      });

      if (result.ok) {
        setSubmittedEmail(formData.email);
        setSubmitted(true);
        setFormData({ name: "", email: "", subject: "", message: "", website: "" });
        setPreset(null);
      } else if (result.error === "rate_limited") {
        setSubmitError(t("rateLimited"));
      } else if (result.error === "invalid" && result.fieldErrors) {
        const map: Record<string, string> = {
          name_required: t("nameRequired"),
          email_invalid: t("emailInvalid"),
          subject_required: t("subjectRequired"),
          message_short: t("messageMinLength"),
          message_long: t("messageTooLong"),
        };
        const next: Record<string, string> = {};
        for (const [field, code] of Object.entries(result.fieldErrors)) {
          next[field] = map[code] ?? t("serverError");
        }
        setErrors(next);
      } else {
        setSubmitError(t("serverError"));
      }
    } catch {
      setSubmitError(t("serverError"));
    } finally {
      setSending(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (name === "subject") setPreset(null);
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const applyPreset = (key: SubjectPreset) => {
    const label = t(`subjectPresets.${key}`);
    setPreset(key);
    setFormData((prev) => ({ ...prev, subject: label }));
    if (errors.subject) {
      setErrors((prev) => ({ ...prev, subject: "" }));
    }
  };

  const copyValue = async (field: "email" | "phone", value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      // Clipboard may be unavailable; ignore.
    }
  };

  const inputClass = (hasError: boolean) =>
    `mt-1.5 block w-full rounded-xl border bg-(--tag-default-bg) px-4 py-3 text-(--foreground) transition-colors placeholder:text-(--foreground-subtle) focus:outline-none focus:ring-2 ${
      hasError
        ? "border-(--danger-text) focus:border-(--danger-text) focus:ring-(--danger-text)"
        : "border-(--border) focus:border-(--accent-primary) focus:ring-(--focus-ring)"
    }`;

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <SectionHeading title={t("title")} subtitle={t("subtitle")} />

      <div className="grid gap-8 md:grid-cols-2">
        <div className="space-y-6">
          <Card>
            <h3 className="mb-4 text-xl font-semibold text-(--foreground)">
              {t("contactInformation")}
            </h3>
            <div className="space-y-5">
              <div>
                <h4 className="text-sm font-medium text-(--foreground-subtle)">
                  {t("email")}
                </h4>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <a
                    href={`mailto:${profile.email}`}
                    className="text-(--foreground) transition-colors hover:text-(--accent-primary)"
                  >
                    {profile.email}
                  </a>
                  <button
                    type="button"
                    onClick={() => copyValue("email", profile.email)}
                    className="rounded-md px-2 py-1 text-xs font-medium text-(--accent-primary) hover:bg-(--hover-bg)"
                  >
                    {copiedField === "email" ? t("copied") : t("copy")}
                  </button>
                </div>
              </div>
              <div>
                <h4 className="text-sm font-medium text-(--foreground-subtle)">
                  {t("phone")}
                </h4>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <a
                    href={`tel:${profile.phone}`}
                    className="text-(--foreground) transition-colors hover:text-(--accent-primary)"
                  >
                    {profile.phone}
                  </a>
                  <button
                    type="button"
                    onClick={() => copyValue("phone", profile.phone)}
                    className="rounded-md px-2 py-1 text-xs font-medium text-(--accent-primary) hover:bg-(--hover-bg)"
                  >
                    {copiedField === "phone" ? t("copied") : t("copy")}
                  </button>
                </div>
              </div>
              <div>
                <h4 className="mb-2 text-sm font-medium text-(--foreground-subtle)">
                  {t("social")}
                </h4>
                <div className="space-y-2">
                  {profile.socialLinks.map((link) => (
                    <a
                      key={link.name}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block text-(--foreground) transition-colors hover:text-(--accent-primary)"
                    >
                      {link.name}{" "}
                      <span className="inline-block rtl:rotate-180">→</span>
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </Card>

          <Card>
            <h3 className="text-xl font-semibold text-(--foreground)">
              {t("bookTitle")}
            </h3>
            <p className="mt-2 text-sm text-(--foreground-muted)">
              {t("bookText")}
            </p>
            <ButtonLink href={`/${locale}/book`} className="mt-5 w-full">
              {t("bookCta")}
            </ButtonLink>
          </Card>
        </div>

        <div>
          <Card>
            <h3 className="mb-6 text-xl font-semibold text-(--foreground)">
              {t("sendMessage")}
            </h3>
            {submitted ? (
              <div className="rounded-lg bg-(--success-bg) p-4 text-(--success-text)">
                <p className="font-medium">{t("thankYou")}</p>
                <p className="mt-2 text-sm">
                  {t("thankYouSubtitle", { email: submittedEmail })}
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  className="mt-4"
                  onClick={() => setSubmitted(false)}
                >
                  {t("sendAnother")}
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <div>
                  <label
                    htmlFor="name"
                    className="block text-sm font-medium text-(--foreground)"
                  >
                    {t("name")}{" "}
                    <span className="text-(--danger-text)">
                      {t("required")}
                    </span>
                  </label>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    className={inputClass(!!errors.name)}
                    aria-invalid={errors.name ? "true" : "false"}
                    aria-describedby={errors.name ? "name-error" : undefined}
                  />
                  {errors.name && (
                    <p
                      id="name-error"
                      className="mt-1 text-sm text-(--danger-text)"
                    >
                      {errors.name}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="email"
                    className="block text-sm font-medium text-(--foreground)"
                  >
                    {t("email")}{" "}
                    <span className="text-(--danger-text)">
                      {t("required")}
                    </span>
                  </label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    className={inputClass(!!errors.email)}
                    aria-invalid={errors.email ? "true" : "false"}
                    aria-describedby={errors.email ? "email-error" : undefined}
                  />
                  {errors.email && (
                    <p
                      id="email-error"
                      className="mt-1 text-sm text-(--danger-text)"
                    >
                      {errors.email}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="subject"
                    className="block text-sm font-medium text-(--foreground)"
                  >
                    {t("subject")}{" "}
                    <span className="text-(--danger-text)">
                      {t("required")}
                    </span>
                  </label>
                  <div className="mt-2 mb-2 flex flex-wrap gap-2">
                    {(
                      ["role", "project", "other"] as const
                    ).map((key) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => applyPreset(key)}
                        className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                          preset === key
                            ? "bg-(--accent-primary) text-(--accent-primary-foreground)"
                            : "bg-(--tag-default-bg) text-(--tag-default-text) hover:bg-(--active-bg)"
                        }`}
                      >
                        {t(`subjectPresets.${key}`)}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    id="subject"
                    name="subject"
                    value={formData.subject}
                    onChange={handleChange}
                    className={inputClass(!!errors.subject)}
                    aria-invalid={errors.subject ? "true" : "false"}
                    aria-describedby={
                      errors.subject ? "subject-error" : undefined
                    }
                  />
                  {errors.subject && (
                    <p
                      id="subject-error"
                      className="mt-1 text-sm text-(--danger-text)"
                    >
                      {errors.subject}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="message"
                    className="block text-sm font-medium text-(--foreground)"
                  >
                    {t("message")}{" "}
                    <span className="text-(--danger-text)">
                      {t("required")}
                    </span>
                  </label>
                  <textarea
                    id="message"
                    name="message"
                    rows={6}
                    value={formData.message}
                    onChange={handleChange}
                    className={inputClass(!!errors.message)}
                    aria-invalid={errors.message ? "true" : "false"}
                    aria-describedby={
                      errors.message ? "message-error" : undefined
                    }
                  />
                  {errors.message && (
                    <p
                      id="message-error"
                      className="mt-1 text-sm text-(--danger-text)"
                    >
                      {errors.message}
                    </p>
                  )}
                </div>

                {/* Honeypot: invisible to people, tempting to bots */}
                <div
                  aria-hidden
                  className="sr-only"
                >
                  <label htmlFor="website">Website</label>
                  <input
                    type="text"
                    id="website"
                    name="website"
                    tabIndex={-1}
                    autoComplete="off"
                    value={formData.website}
                    onChange={handleChange}
                  />
                </div>

                {submitError && (
                  <p
                    role="alert"
                    className="rounded-lg bg-(--danger-text)/10 p-3 text-sm text-(--danger-text)"
                  >
                    {submitError}
                  </p>
                )}

                <Button type="submit" className="w-full" disabled={sending}>
                  {sending ? t("sending") : t("send")}
                </Button>
              </form>
            )}
          </Card>
        </div>
      </div>
    </main>
  );
}
