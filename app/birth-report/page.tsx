"use client";

import Link from "next/link";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { STEM_DISPLAY, type ReportLanguage } from "../../lib/birthChartStem";
import { shopifyStorefrontProductUrl } from "../../lib/shopifyStorefrontProductUrl";

type PreviewPayload = { summaryDate: string; stemIndex: number; language: ReportLanguage };

const PAGE = {
  en: {
    loading: "Loading…",
    missing: "Open the birth form on the home page and tap FATE REPORT first.",
    back: "Back to home",
    title: "Full fate report",
    priceLine: "Unlock the complete reading for $9.90 USD",
    priceNote:
      "Checkout happens on our Shopify store (new tab). When order webhooks are wired to your account email, access unlocks automatically. Friends testing the UI can use the demo link below without paying.",
    coverageTitle: "Full report covers",
    coverageList:
      "Marriage & love · Family & household harmony · Career & leadership · Studies & exams · Wealth & cash flow · Health & sleep · Annual timing windows",
    unlockShopCta: "Pay $9.90 View FULL report",
    skipDemo: "Preview without payment (demo)",
    shareTitle: "Share",
    savePdf: "Save PDF",
    copyLink: "Copy link",
    copied: "Copied",
    printHint: "Use your browser print dialog and choose “Save as PDF” where available.",
    fullHeadline: "Complete reading (preview)",
    fullPara1:
      "With {stem} as your anchor tone, the next ninety days favor clarity over speed. Name the one relationship you want to deepen, and protect one weekly block for it.",
    fullPara2:
      "Carry one small ritual—light, incense, or breath—before important calls. Consistency matters more than intensity.",
    shareText: "My REVERENT birth fortune preview — full report covers marriage, career, study, wealth, and more.",
  },
  zh: {
    loading: "加载中…",
    missing: "请先在首页填写出生信息并点击 FATE REPORT 生成预览。",
    back: "返回首页",
    title: "完整运势报告",
    priceLine: "解锁完整解读：9.90 美元",
    priceNote:
      "付款在 Shopify 店铺完成（新标签页打开）。后续接入订单 Webhook 与邮箱后，可自动开通阅读权限。朋友体验界面可用下方「演示」无需付款。",
    coverageTitle: "完整报告涵盖",
    coverageList:
      "婚姻感情 · 家庭和睦 · 事业升迁 · 学业考试 · 财运流转 · 健康养生 · 流年节奏与吉时提示",
    unlockShopCta: "支付 $9.90 查看完整报告",
    skipDemo: "不付款预览完整版式（演示）",
    shareTitle: "分享",
    savePdf: "保存 PDF",
    copyLink: "复制链接",
    copied: "已复制",
    printHint: "将打开系统打印窗口，可选择「另存为 PDF」（视浏览器而定）。",
    fullHeadline: "完整解读（预览）",
    fullPara1:
      "以「{stem}」为气机主线，未来九十天宜求稳不求快。写出你最想经营的一段关系，并每周留出一小段不被打扰的相处时间。",
    fullPara2: "重要通话或决策前，保留一小段固定仪式（点灯、焚香或呼吸），贵在坚持而非用力过猛。",
    shareText: "我在 REVERENT 的生辰运势预览——完整报告含婚姻、事业、学业、财运等。",
  },
  es: {
    loading: "Cargando…",
    missing: "Primero completa el formulario en inicio y pulsa FATE REPORT.",
    back: "Volver al inicio",
    title: "Informe completo de energia",
    priceLine: "Desbloquea la lectura completa por 9,90 USD",
    priceNote:
      "El pago ocurre en nuestra tienda Shopify (nueva pestana). Cuando conectemos webhooks con tu email de pedido, el acceso se liberara solo. Para demos, usa la vista previa sin pago.",
    coverageTitle: "El informe completo incluye",
    coverageList:
      "Amor y matrimonio · Familia y hogar · Carrera y liderazgo · Estudio y examenes · Dinero y flujo · Salud y sueno · Ventanas de tiempo anual",
    unlockShopCta: "Pagar 9,90 USD — Ver informe COMPLETO",
    skipDemo: "Vista previa sin pago (demo)",
    shareTitle: "Compartir",
    savePdf: "Guardar PDF",
    copyLink: "Copiar enlace",
    copied: "Copiado",
    printHint: "Se abrira la impresion del navegador; elige Guardar como PDF si aparece.",
    fullHeadline: "Lectura completa (vista previa)",
    fullPara1:
      "Con {stem} como tono guia, los proximos noventa dias premian claridad sobre velocidad. Elige una relacion para profundizar y reserva un bloque semanal.",
    fullPara2: "Antes de llamadas clave, un ritual breve (luz, incienso o respiracion) sostiene la constancia.",
    shareText: "Mi vista previa REVERENT de carta natal — el informe completo cubre matrimonio, carrera, estudio y mas.",
  },
} as const satisfies Record<ReportLanguage, Record<string, string>>;

function readPayload(searchParams: ReturnType<typeof useSearchParams>): PreviewPayload | null {
  const stemRaw = searchParams.get("stem");
  const when = searchParams.get("when");
  const langRaw = searchParams.get("lang") as ReportLanguage | null;
  if (when && stemRaw !== null && stemRaw !== "") {
    const stemIndex = Math.min(9, Math.max(0, Number.parseInt(stemRaw, 10) || 0));
    const language: ReportLanguage = langRaw && langRaw in PAGE ? langRaw : "en";
    return {
      stemIndex,
      summaryDate: when,
      language,
    };
  }
  try {
    const raw = sessionStorage.getItem("birth-report-preview");
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PreviewPayload>;
    if (
      typeof parsed.summaryDate === "string" &&
      typeof parsed.stemIndex === "number" &&
      parsed.language &&
      parsed.language in PAGE
    ) {
      return {
        summaryDate: parsed.summaryDate,
        stemIndex: Math.min(9, Math.max(0, parsed.stemIndex)),
        language: parsed.language,
      };
    }
  } catch {
    return null;
  }
  return null;
}

function BirthReportContent() {
  const searchParams = useSearchParams();
  const [ready, setReady] = useState(false);
  const [data, setData] = useState<PreviewPayload | null>(null);
  const [unlocked, setUnlocked] = useState(false);
  const [copyDone, setCopyDone] = useState(false);

  useEffect(() => {
    setData(readPayload(searchParams));
    setReady(true);
  }, [searchParams]);

  const lang = data?.language ?? "en";
  const p = PAGE[lang];
  const stemLabel = data ? STEM_DISPLAY[lang][data.stemIndex] : "";

  const shareUrl = useMemo(() => {
    if (typeof window === "undefined" || !data) return "";
    const params = new URLSearchParams();
    params.set("stem", String(data.stemIndex));
    params.set("when", data.summaryDate);
    params.set("lang", data.language);
    return `${window.location.origin}/birth-report?${params.toString()}`;
  }, [data]);

  const shopPayUrl = useMemo(() => {
    const override = (process.env.NEXT_PUBLIC_BIRTH_REPORT_SHOPIFY_URL || "").trim();
    if (override) return override;
    const handle = process.env.NEXT_PUBLIC_BIRTH_REPORT_PRODUCT_HANDLE || "fate-report-service";
    return shopifyStorefrontProductUrl(handle) || "";
  }, []);

  const handleCopy = useCallback(async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopyDone(true);
      window.setTimeout(() => setCopyDone(false), 2000);
    } catch {
      /* ignore */
    }
  }, [shareUrl]);

  const handleNativeShare = useCallback(async () => {
    if (!shareUrl) return;
    try {
      await navigator.share({
        title: "REVERENT",
        text: p.shareText,
        url: shareUrl,
      });
    } catch {
      await handleCopy();
    }
  }, [handleCopy, p.shareText, shareUrl]);

  const handlePrintPdf = useCallback(() => {
    window.print();
  }, []);

  if (!ready) {
    return (
      <main className="page-shell birth-report-page">
        <p className="birth-report-fallback">{PAGE.en.loading}</p>
      </main>
    );
  }

  if (!data) {
    return (
      <main className="page-shell birth-report-page">
        <p className="birth-report-fallback">{PAGE.en.missing}</p>
        <Link className="primary-btn birth-report-back" href="/">
          {PAGE.en.back}
        </Link>
      </main>
    );
  }

  return (
    <main className="page-shell birth-report-page">
      <header className="birth-report-header birth-report-no-print">
        <Link className="secondary-btn birth-report-back" href="/">
          {p.back}
        </Link>
        <h1 className="birth-report-h1">{p.title}</h1>
      </header>

      <div className="birth-report-print-root">
        <article className="birth-report-stationery">
          <p className="birth-report-stationery__label">{p.title}</p>
          <p className="birth-report-stationery__meta">{data.summaryDate}</p>
          <p className="birth-report-stationery__stem">{stemLabel}</p>

          {!unlocked ? (
            <section className="birth-report-paywall birth-report-no-print">
              <p className="birth-report-price">{p.priceLine}</p>
              <p className="birth-report-price-note">{p.priceNote}</p>
              <p className="birth-report-coverage-title">{p.coverageTitle}</p>
              <p className="birth-report-coverage-list">{p.coverageList}</p>
              <div className="birth-report-pay-actions">
                {shopPayUrl ? (
                  <a
                    className="primary-btn birth-report-unlock"
                    href={shopPayUrl}
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    {p.unlockShopCta}
                  </a>
                ) : (
                  <p className="birth-report-no-store">Shopify store URL is not configured in this build.</p>
                )}
                <button className="secondary-btn birth-report-skip-demo" onClick={() => setUnlocked(true)} type="button">
                  {p.skipDemo}
                </button>
              </div>
            </section>
          ) : null}

          {unlocked ? (
            <section className="birth-report-full">
              <h2 className="birth-report-full__h">{p.fullHeadline}</h2>
              <p className="birth-report-full__p">{p.fullPara1.replace("{stem}", stemLabel)}</p>
              <p className="birth-report-full__p">{p.fullPara2}</p>
              <p className="birth-report-full__p">
                {lang === "zh"
                  ? "以下为纲要式延展，便于分享与存档：感情宜以诚为先，家庭以和为贵，事业以信为基，学业以恒为径，财运以守为进，健康以睡为先。"
                  : lang === "es"
                    ? "Resumen para compartir y archivar: el amor pide honestidad, la familia armonia, la carrera credibilidad, el estudio constancia, el dinero orden y el descanso prioridad."
                    : "Extended outline for sharing and archive: love asks honesty, family asks harmony, career asks credibility, study asks steady reps, wealth asks order, and health begins with sleep."}
              </p>
            </section>
          ) : null}
        </article>
      </div>

      {unlocked ? (
        <section className="birth-report-actions birth-report-no-print">
          <p className="birth-report-share-title">{p.shareTitle}</p>
          <div className="birth-report-share-row">
            <button
              className="secondary-btn"
              onClick={() =>
                window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`, "_blank", "noopener,noreferrer")
              }
              type="button"
            >
              Facebook
            </button>
            <button
              className="secondary-btn"
              onClick={() =>
                window.open(
                  `https://twitter.com/intent/tweet?text=${encodeURIComponent(p.shareText)}&url=${encodeURIComponent(shareUrl)}`,
                  "_blank",
                  "noopener,noreferrer",
                )
              }
              type="button"
            >
              X
            </button>
            <button
              className="secondary-btn"
              onClick={() =>
                window.open(`https://wa.me/?text=${encodeURIComponent(`${p.shareText} ${shareUrl}`)}`, "_blank", "noopener,noreferrer")
              }
              type="button"
            >
              WhatsApp
            </button>
            {typeof navigator !== "undefined" && typeof navigator.share === "function" ? (
              <button className="secondary-btn" onClick={handleNativeShare} type="button">
                System
              </button>
            ) : null}
            <button className="secondary-btn" onClick={handleCopy} type="button">
              {copyDone ? p.copied : p.copyLink}
            </button>
          </div>
          <button className="primary-btn birth-report-pdf-btn" onClick={handlePrintPdf} type="button">
            {p.savePdf}
          </button>
          <p className="birth-report-print-hint">{p.printHint}</p>
        </section>
      ) : null}
    </main>
  );
}

function BirthReportFallback() {
  return (
    <main className="page-shell birth-report-page">
      <p className="birth-report-fallback">{PAGE.en.loading}</p>
    </main>
  );
}

export default function BirthReportPage() {
  return (
    <Suspense fallback={<BirthReportFallback />}>
      <BirthReportContent />
    </Suspense>
  );
}
