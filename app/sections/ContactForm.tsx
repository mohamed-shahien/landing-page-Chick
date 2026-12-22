"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowUpLeft, Chevron, Check, LoaderCircle } from "../components/Icons";
import { COUNTRY_CODES } from "../../data/country-codes";
import { services } from "../../data/services";

function CountryPicker() {
  const [current, setCurrent] = useState(COUNTRY_CODES[0]);
  const picker = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    function outside(e: PointerEvent) {
      if (picker.current?.open && !picker.current.contains(e.target as Node))
        picker.current.open = false;
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, []);
  return (
    <>
      <input type="hidden" name="country" value={current.code} />
      <details
        ref={picker}
        className="countryPicker"
        onBlur={(event) => {
          if (
            event.relatedTarget &&
            !event.currentTarget.contains(event.relatedTarget)
          )
            event.currentTarget.open = false;
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.currentTarget.open = false;
            event.currentTarget.querySelector("summary")?.focus();
          }
        }}
      >
        <summary
          aria-label={"مفتاح الدولة، " + current.nameAr + " " + current.code}
        >
          <img
            src={"/flags/" + current.flag + ".svg"}
            alt=""
            width="24"
            height="18"
          />
          {current.code}
          <Chevron />
        </summary>

        <div data-lenis-prevent>
          {COUNTRY_CODES.map((c) => (
            <button
              key={c.flag}
              type="button"
              aria-pressed={current.flag === c.flag}
              onMouseDown={(e) => e.preventDefault()}
              onClick={(event) => {
                setCurrent(c);
                const root = event.currentTarget.closest("details")!;
                root.querySelector("summary")?.focus();
                root.open = false;
              }}
            >
              <img
                src={"/flags/" + c.flag + ".svg"}
                alt=""
                width="24"
                height="18"
              />
              {c.code}
              <span dir="rtl">{c.nameAr}</span>
            </button>
          ))}
        </div>
      </details>
    </>
  );
}

export default function ContactForm() {
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [other, setOther] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    const values = Object.fromEntries(new FormData(event.currentTarget));
    setSending(true);
    setError("");
    try {
      const response = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      if (response.status === 429)
        return setError(
          "وصلت الطلبات للحد المسموح. جرّب لاحقًا أو تواصل عبر واتساب.",
        );
      if (response.status === 400)
        return setError(
          "راجع بيانات التواصل وتأكد أن تفاصيل المشروع لا تقل عن 10 أحرف.",
        );
      if (!response.ok || !(await response.json()).success) throw new Error();
      setSent(true);
    } catch {
      setError(
        "تعذّر تأكيد استلام الطلب. تحقّق من اتصالك أو تواصل معنا عبر واتساب.",
      );
    } finally {
      setSending(false);
    }
  }

  if (sent)
    return (
      <div className="receipt" role="status">
        <Check />
        <h3>استلمنا طلبك</h3>
        <p>شكرًا لمشاركة تفاصيل مشروعك مع استوديو مريم.</p>
        <button
          className="btn"
          onClick={() => {
            setOther(false);
            setSent(false);
          }}
        >
          طلب جديد
        </button>
      </div>
    );

  return (
    <form onSubmit={handleSubmit}>
      <label>
        الاسم
        <input
          name="name"
          autoComplete="name"
          placeholder="اسمك الكامل"
          pattern=".*\S.*"
          required
        />
      </label>
      <label>
        البريد الإلكتروني
        <input
          name="email"
          type="email"
          autoComplete="email"
          dir="ltr"
          placeholder="you@example.com"
          required
        />
      </label>
      <div>
        <label htmlFor="phone">رقم الهاتف</label>
        <div className="phoneRow" dir="ltr">
          <CountryPicker />
          <input
            id="phone"
            type="tel"
            name="phone"
            autoComplete="tel-national"
            minLength={5}
            placeholder="50 000 0000"
            required
          />
        </div>
      </div>
      <label>
        الخدمة
        <select
          name="service"
          defaultValue=""
          required
          onChange={(e) => setOther(e.target.value === "Other")}
        >
          <option value="" disabled>
            اختر خدمة
          </option>
          {services.map(([value, title]) => (
            <option key={value} value={value}>
              {title}
            </option>
          ))}
        </select>
      </label>
      {other && (
        <label className="wide">
          تفاصيل الخدمة
          <input
            name="serviceOther"
            placeholder="ما نوع الخدمة التي تحتاجها؟"
            pattern=".*\S.*"
            required
          />
        </label>
      )}
      <label>
        الميزانية المتوقعة
        <input
          name="budget"
          placeholder="أدخل ميزانيتك"
          pattern=".*\S.*"
          required
        />
      </label>
      <label>
        المدة (اختياري)
        <input name="timeline" placeholder="أدخل الفترة الزمنية" />
      </label>
      <label className="wide">
        تفاصيل المشروع
        <textarea
          name="message"
          rows={5}
          minLength={10}
          required
          placeholder="حدثني عن مشروعك وأهدافك وأي مراجع…"
          onChange={(e) =>
            e.target.setCustomValidity(
              e.target.value.trim().length < 10
                ? "اكتب 10 أحرف على الأقل."
                : "",
            )
          }
        />
      </label>
      {error && (
        <p className="wide error" role="alert">
          {error}
        </p>
      )}
      <button className="btn wide" disabled={sending}>
        {sending ? (
          <>
            جارٍ الإرسال <LoaderCircle />
          </>
        ) : (
          <>
            إرسال الطلب <ArrowUpLeft />
          </>
        )}
      </button>
    </form>
  );
}
