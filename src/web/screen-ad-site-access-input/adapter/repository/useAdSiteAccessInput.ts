import { useEffect, useState } from "react";
import { APP_BASE_PATH } from "../../../../shared/app-path";
import type { AdSiteAccessRecord } from "../../../../domain/ad-site-access/ad-site-access";

async function requestAdSiteAccessRecords(facilityId: string): Promise<AdSiteAccessRecord[]> {
  const response = await fetch(
    `${APP_BASE_PATH}/api/ad-site-access?facilityId=${encodeURIComponent(facilityId)}`,
    { credentials: "same-origin" },
  );
  const body = (await response.json().catch(() => null)) as {
    records?: unknown;
    messages?: string[];
  } | null;
  if (!response.ok || !Array.isArray(body?.records)) {
    throw new Error(
      body?.messages?.join("、") ??
        "広告・サイトアクセスを読み込めませんでした",
    );
  }
  return body.records as AdSiteAccessRecord[];
}

export function useAdSiteAccessInput(facilityId: string) {
  const [recordDate, setRecordDate] = useState("");
  const [channel, setChannel] = useState<"google" | "yahoo" | "meta" | "line" | "flyer" | "organic">("google");
  const [adCostYen, setAdCostYen] = useState("");
  const [impressionCount, setImpressionCount] = useState("");
  const [clickCount, setClickCount] = useState("");
  const [siteSessionCount, setSiteSessionCount] = useState("");
  const [advancePurchaseCount, setAdvancePurchaseCount] = useState("");
  const [records, setRecords] = useState<AdSiteAccessRecord[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [trackedFacilityId, setTrackedFacilityId] = useState(facilityId);
  if (trackedFacilityId !== facilityId) {
    setTrackedFacilityId(facilityId);
    setError(null);
    if (!facilityId) setRecords([]);
  }

  useEffect(() => {
    if (!facilityId) return;
    requestAdSiteAccessRecords(facilityId)
      .then((next) => setRecords(next))
      .catch((cause: unknown) => {
        setError(
          cause instanceof Error
            ? cause.message
            : "広告・サイトアクセスを読み込めませんでした",
        );
      });
  }, [facilityId]);

  const reset = () => {
    setRecordDate("");
    setChannel("google");
    setAdCostYen("");
    setImpressionCount("");
    setClickCount("");
    setSiteSessionCount("");
    setAdvancePurchaseCount("");
  };

  const submit = async () => {
    if (!facilityId) {
      setError("施設を選択してください");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch(`${APP_BASE_PATH}/api/ad-site-access`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          facilityId,
          recordDate,
          channel,
          adCostYen: channel === "organic" ? null : Number(adCostYen),
          impressionCount: channel === "organic" ? null : Number(impressionCount),
          clickCount: channel === "organic" ? null : Number(clickCount),
          siteSessionCount: Number(siteSessionCount),
          advancePurchaseCount:
            channel === "organic" || advancePurchaseCount === ""
              ? null
              : Number(advancePurchaseCount),
        }),
      });
      const body = (await response.json().catch(() => null)) as {
        record?: AdSiteAccessRecord;
        messages?: string[];
      } | null;
      if (!response.ok || body?.record === undefined) {
        setError(
          body?.messages?.join("、") ??
            "広告・サイトアクセスを登録できませんでした",
        );
        return;
      }
      reset();
      setRecords(await requestAdSiteAccessRecords(facilityId));
    } catch (cause: unknown) {
      setError(
        cause instanceof Error
          ? cause.message
          : "通信に失敗しました。時間をおいて再度お試しください",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return {
    recordDate,
    channel,
    adCostYen,
    impressionCount,
    clickCount,
    siteSessionCount,
    advancePurchaseCount,
    records,
    submitting,
    error,
    setRecordDate,
    setChannel,
    setAdCostYen,
    setImpressionCount,
    setClickCount,
    setSiteSessionCount,
    setAdvancePurchaseCount,
    reset,
    submit,
  };
}
