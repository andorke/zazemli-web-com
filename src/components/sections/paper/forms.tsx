"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";
import { reachGoal } from "@/lib/metrika";
import copy from "@/content/paper/launch-copy.json";
import { useLocalPreview } from "./cookie";
import { JourneyLink } from "./journey-link";
import { startPaperTransition } from "./motion";
import type { Format, PlantSlug } from "@/content/paper/catalog";

type Purpose = "diary" | "waitlist";
type ProductInterest = { slug: PlantSlug; format: Format; gen: string };
type FormError = "network_error" | "server_error" | "email_unconfigured";
type Saved = {
  saved: true;
  mode: "live" | "preview";
  duplicate?: boolean;
  requestId?: string;
};
export type PlantRequest = { name: string; requestId: string };

class SubmissionError extends Error {
  constructor(readonly kind: FormError) {
    super(kind);
  }
}

async function save(
  path: string,
  payload: object,
  previewAllowed: boolean,
): Promise<Saved> {
  let response: Response;
  try {
    response = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    throw new SubmissionError("network_error");
  }
  const result = await response.json().catch(() => null);
  if (
    [404, 503].includes(response.status) &&
    (!result || result.error === "email_unconfigured")
  ) {
    throw new SubmissionError("email_unconfigured");
  }
  if (
    !response.ok ||
    result?.saved !== true ||
    !(result.mode === "live" || (previewAllowed && result.mode === "preview"))
  ) {
    throw new SubmissionError("server_error");
  }
  return result;
}

function errorMessage(error: unknown) {
  return copy.ui[
    `form.${error instanceof SubmissionError ? error.kind : "server_error"}`
  ];
}

export function EmailForm({
  purpose,
  plant,
  product,
  onClose,
  onResultTitle,
}: {
  purpose: Purpose;
  plant?: PlantRequest;
  product?: ProductInterest;
  onClose?: () => void;
  onResultTitle?: (id: string) => void;
}) {
  const preview = useLocalPreview();
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("");
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<Saved | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [receiptClosed, setReceiptClosed] = useState(false);
  const confirmation = useRef<HTMLDialogElement>(null);
  const receipt = useRef<HTMLDialogElement>(null);
  const statusRef = useRef<HTMLParagraphElement>(null);
  const resultRef = useRef<HTMLHeadingElement>(null);
  const formId = product ? "product" : purpose;
  const titleId = `result-title-${formId}`;
  const isDiary = purpose === "diary";
  const showReceipt = isDiary && result && !receiptClosed;
  const productText = (template: string) => product
    ? template.replaceAll("{product}", product.format === "box" ? "бокс" : "грунт").replaceAll("{gen}", product.gen)
    : template;
  const productName = product && `${product.format === "box" ? "Бокс" : "Грунт"} для ${product.gen}`;
  const pdn = "политики конфиденциальности";
  const [consentBefore, consentAfter] = copy.consents.pdn.split(pdn);
  const consentPdn = (
    <Consent name="consent_pdn">
      {consentBefore}
      <a href="/privacy">{pdn}</a>
      {consentAfter}
    </Consent>
  );
  const consentMail = (
    <Consent name="consent_mail">
      {product
        ? productText(copy.consents.product_waitlist)
        : copy.consents[purpose]}
    </Consent>
  );

  useEffect(() => {
    if (!result) return;
    if (showReceipt) {
      if (receipt.current && !receipt.current.open) receipt.current.showModal();
      return;
    }
    onResultTitle?.(titleId);
    resultRef.current?.focus({ preventScroll: isDiary });
  }, [result, titleId, onResultTitle, isDiary, showReceipt]);

  function closeConfirmation() {
    setConfirming(false);
    setStatus("");
    for (const field of confirmation.current?.querySelectorAll<HTMLInputElement>('input[type="checkbox"]') ?? []) {
      field.checked = false;
      field.removeAttribute("aria-invalid");
    }
  }

  function finishDiary() {
    const mount = receipt.current?.closest<HTMLElement>("[data-diary-mount]");
    if (mount) mount.style.minBlockSize = `${mount.getBoundingClientRect().height}px`;
    void startPaperTransition(() => {
      flushSync(() => setReceiptClosed(true));
    }, "diary-result");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    const fields = Array.from(form.elements).filter(
      (item): item is HTMLInputElement => item instanceof HTMLInputElement,
    );
    const confirm = confirmation.current;
    const invalid = fields.find((item) =>
      (item.name === "email" || !product || confirm?.open) && !item.validity.valid
    );
    if (invalid) {
      setStatus(
        invalid.name === "email"
          ? copy.ui["form.invalid_email"]
          : invalid.name === "consent_pdn"
            ? copy.ui["form.missing_pdn"]
            : copy.ui[`${formId}.missing_mail_consent`],
      );
      invalid.focus();
      invalid.setAttribute("aria-invalid", "true");
      return;
    }
    const address = email.trim();
    setEmail(address);
    setStatus("");
    if (product && confirm && !confirm.open) {
      confirm.showModal();
      confirm.querySelector<HTMLElement>('[name="consent_mail"]')?.focus();
      setConfirming(true);
      reachGoal("waitlist_form_open");
      return;
    }
    setPending(true);
    try {
      const data = await save(
        product ? "/api/waitlist/product" : isDiary ? "/api/diary/subscribe" : "/api/waitlist/email",
        {
          email: address,
          consent_pdn: true,
          consent_mail: true,
          consent_version: product ? copy.product_version : copy.version,
          ...(product ? { plant_slug: product.slug, format: product.format } : {}),
          ...(plant ? { requestId: plant.requestId } : {}),
        },
        preview,
      );
      if (confirm?.open) confirm.close();
      setResult(data);
      if (data.mode === "live" && !data.duplicate)
        reachGoal(isDiary ? "diary_signup_submit" : "waitlist_submit");
    } catch (error) {
      setStatus(errorMessage(error));
      reachGoal(isDiary ? "diary_signup_error" : "waitlist_error", {
        reason: error instanceof SubmissionError ? error.kind : "server_error",
      });
      statusRef.current?.focus();
    } finally {
      setPending(false);
    }
  }

  if (result && product) {
    const key = `product.${result.mode === "preview" ? "preview_" : ""}${result.duplicate ? "duplicate" : "success"}` as const;
    return (
      <section className="launch-result atelier-product-result" data-launch-result="product" aria-labelledby={titleId}>
        <h2 id={titleId} ref={resultRef} tabIndex={-1}>{productText(copy.ui[key])}</h2>
        <p className="launch-result-plant">{productName}</p>
        <strong className="launch-result-email">{email}</strong>
        {result.mode === "preview" && <p className="launch-preview">{copy.ui["result.preview_notice"]}</p>}
      </section>
    );
  }

  if (result && !showReceipt) {
    const local = result.mode === "preview";
    const emailKey = local
      ? "result.preview_email"
      : (`${purpose}.result_email` as const);
    const titleKey = local
      ? "result.preview_title"
      : (`${purpose}.${result.duplicate ? "result_repeat" : "result_title"}` as const);
    const [before, after] = copy.ui[emailKey].split("{email}");
    return (
      <section
        className="launch-result"
        data-launch-result={purpose}
        aria-labelledby={titleId}
      >
        <h2 id={titleId} ref={resultRef} tabIndex={-1}>
          {copy.ui[titleKey]}
        </h2>
        {plant && <p className="launch-result-plant">Растение: {plant.name}</p>}
        <p className="launch-result-detail">
          {before}
          <strong className="launch-result-email">{email}</strong>
          {after}
        </p>
        {local && (
          <p className="launch-preview">
            {
              copy.ui[
                result.duplicate
                  ? "result.preview_repeat"
                  : "result.preview_notice"
              ]
            }
          </p>
        )}
        {isDiary ? (
          <JourneyLink className="launch-result-link" href="/">
            {copy.ui["diary.result_close"]}
          </JourneyLink>
        ) : (
          <button
            className="launch-button launch-secondary"
            type="button"
            onClick={onClose}
          >
            {copy.ui["waitlist.result_close"]}
          </button>
        )}
      </section>
    );
  }

  const notice = (
    <p className="launch-preview" data-preview-notice="" hidden={!preview}>
      {copy.ui["form.preview_notice"]}
    </p>
  );
  const statusMessage = (
    <p className="launch-status" ref={statusRef} role="status" tabIndex={-1}>
      {status}
    </p>
  );
  const receiptOutcome = result?.duplicate ? "repeat" : "new";
  const receiptMode = result?.mode ?? "preview";

  return (
    <>
      <form
        className="launch-form"
        data-launch-form={formId}
        noValidate
        onSubmit={submit}
        onInput={(event) =>
          (event.target as HTMLElement).removeAttribute("aria-invalid")
        }
      >
        <label className="launch-email-label" htmlFor={`launch-email-${formId}`}>
          {copy.ui["form.email_label"]}
        </label>
        <input
          className="launch-email"
          type="email"
          name="email"
          autoComplete="email"
          required
          maxLength={254}
          placeholder={copy.ui["form.email_placeholder"]}
          id={`launch-email-${formId}`}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        {!product && (isDiary ? (
          <>
            {consentPdn}
            {consentMail}
          </>
        ) : (
          <>
            {consentMail}
            {consentPdn}
          </>
        ))}
        {!product && !isDiary && notice}
        <button className="launch-button" type="submit" disabled={pending || Boolean(result)} aria-haspopup={product ? "dialog" : undefined}>
          {pending ? copy.ui["form.loading"] : copy.ui[`${formId}.submit`]}
        </button>
        {!confirming && statusMessage}
        {product && (
          <dialog ref={confirmation} className="launch-dialog atelier-waitlist" aria-labelledby="product-confirm-title" onClose={closeConfirmation}>
            <button type="button" className="launch-close" aria-label="Закрыть" onClick={() => confirmation.current?.close()}>×</button>
            <h2 id="product-confirm-title">{copy.ui["product.confirm_title"]}</h2>
            <p className="launch-plant">{productName}</p>
            <p className="atelier-confirm-address">{email}</p>
            {consentMail}
            {consentPdn}
            {notice}
            <button className="launch-button" type="submit" disabled={pending}>
              {pending ? copy.ui["form.loading"] : copy.ui["product.confirm_submit"]}
            </button>
            {confirming && statusMessage}
          </dialog>
        )}
      </form>
      {showReceipt && (
        <dialog className="diary-receipt" ref={receipt} aria-labelledby="diary-receipt-title" aria-describedby="diary-receipt-address diary-receipt-message" onClose={finishDiary}>
          <form method="dialog">
            <span className="diary-receipt-mark" aria-hidden="true">❦</span>
            <h2 id="diary-receipt-title">{copy.ui[`diary.popup_${receiptOutcome}_${receiptMode}`]}</h2>
            <p id="diary-receipt-address" className="diary-receipt-address">{email}</p>
            <p id="diary-receipt-message">{copy.ui[`diary.popup_${result.duplicate ? "repeat" : receiptMode}_message`]}</p>
            {!result.duplicate && <p className="diary-receipt-signature">Настя · ЗАЗЕМЛИ</p>}
            {receiptMode === "preview" && <p className="launch-preview">{copy.ui["result.preview_notice"]}</p>}
            <button className="diary-receipt-dismiss" type="submit" autoFocus>Закрыть</button>
          </form>
        </dialog>
      )}
    </>
  );
}

function Consent({ name, children }: { name: string; children: ReactNode }) {
  return (
    <label className="launch-consent">
      <input type="checkbox" name={name} required />
      <span>{children}</span>
    </label>
  );
}

function PlantWish({
  onFind,
  onRequest,
}: {
  onFind: (name: string) => boolean;
  onRequest: (request: PlantRequest) => void;
}) {
  const [status, setStatus] = useState("");
  const [pending, setPending] = useState(false);
  const preview = useLocalPreview();
  const inputRef = useRef<HTMLInputElement>(null);
  const statusRef = useRef<HTMLParagraphElement>(null);
  const tracked = useRef(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || !inputRef.current) return;
    const name = inputRef.current.value.trim().replace(/\s+/g, " ");
    if (
      name.length < 2 ||
      !/\p{L}/u.test(name) ||
      name.includes("@") ||
      name.includes("://")
    ) {
      inputRef.current.setCustomValidity(copy.ui["form.invalid_plant"]);
      inputRef.current.reportValidity();
      return;
    }
    if (onFind(name)) return;
    setPending(true);
    setStatus("");
    try {
      const result = await save(
        "/api/waitlist/plant",
        { plant: name },
        preview,
      );
      if (typeof result.requestId !== "string")
        throw new SubmissionError("server_error");
      onRequest({ name, requestId: result.requestId });
    } catch (error) {
      setStatus(errorMessage(error));
      statusRef.current?.focus();
      reachGoal("waitlist_error", {
        reason: error instanceof SubmissionError ? error.kind : "server_error",
      });
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <form className="atelier-plant-name" onSubmit={submit}>
        <label htmlFor="wish-name">{copy.ui["waitlist.plant_label"]}</label>
        <input
          ref={inputRef}
          id="wish-name"
          name="plant"
          required
          maxLength={70}
          placeholder={copy.ui["waitlist.plant_placeholder"]}
          autoComplete="off"
          aria-describedby="plant-request-note"
          onInput={(event) => {
            event.currentTarget.setCustomValidity("");
            setStatus("");
            if (!tracked.current && event.currentTarget.value.trim()) {
              tracked.current = true;
              reachGoal("waitlist_plant_input");
            }
          }}
        />
        <button className="launch-button" type="submit" disabled={pending}>
          {copy.ui["waitlist.next"]}
        </button>
      </form>
      <p className="launch-status" role="status" ref={statusRef} tabIndex={-1}>
        {status}
      </p>
    </>
  );
}

export function WishDialog({
  onFind,
  onDismiss,
}: {
  onFind: (name: string) => boolean;
  onDismiss: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const stepTitle = useRef<HTMLHeadingElement>(null);
  const [request, setRequest] = useState<PlantRequest | null>(null);
  const [resultTitle, setResultTitle] = useState("");
  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (!element.open) {
      element.showModal();
      element.querySelector<HTMLInputElement>("#wish-name")?.focus({ preventScroll: true });
    }
  }, []);
  useEffect(() => {
    if (!request) return;
    stepTitle.current?.focus({ preventScroll: true });
    reachGoal("waitlist_form_open");
  }, [request]);

  const close = () => dialog.current?.close();
  return (
    <dialog
      ref={dialog}
      className="launch-dialog atelier-plant-request"
      id="waitlist-dialog"
      aria-labelledby={resultTitle || "waitlist-question"}
      onClose={onDismiss}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const { left, right, top, bottom } =
          event.currentTarget.getBoundingClientRect();
        if (
          event.clientX < left ||
          event.clientX > right ||
          event.clientY < top ||
          event.clientY > bottom
        )
          close();
      }}
    >
      <button
        className="launch-close"
        type="button"
        aria-label={copy.ui["form.close"]}
        onClick={close}
      >
        ×
      </button>
      {request ? (
        <>
          <div data-waitlist-intro="" hidden={!!resultTitle}>
            <h2 ref={stepTitle} id="waitlist-question" tabIndex={-1}>Растение записали</h2>
            <p className="launch-plant">{request.name}</p>
            <p className="launch-modal-note">Хочешь узнать, когда появится грунт? Оставь почту — пришлём одно письмо.</p>
          </div>
          <EmailForm purpose="waitlist" plant={request} onClose={close} onResultTitle={setResultTitle} />
          {!resultTitle && <button className="atelier-plant-skip" type="button" onClick={close}>Без письма</button>}
        </>
      ) : (
        <>
          <h2 id="waitlist-question">{copy.ui["waitlist.heading"]}</h2>
          <p id="plant-request-note" className="launch-modal-note">Напиши, что у тебя растёт. Попробуем подобрать для него состав грунта.</p>
          <PlantWish onRequest={setRequest} onFind={(name) => {
            const found = onFind(name);
            if (found) close();
            return found;
          }} />
        </>
      )}
    </dialog>
  );
}
