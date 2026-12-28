import { useState } from "react";
import { APP_BASE_PATH } from "../../../../shared/app-path";
import { facilityTypeOptions } from "../../../domain/facility";
import type { WebFacility, WebFacilityType } from "../../../domain/facility";

export function useFacilityRegistration(
  onRegistered: (facility: WebFacility) => void,
) {
  const [name, setName] = useState("");
  const [facilityType, setFacilityType] =
    useState<WebFacilityType>("ski_resort");
  const [jmaAreaCode, setJmaAreaCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [csvResults, setCsvResults] = useState<
    { name: string; ok: boolean; message: string }[]
  >([]);

  const reset = () => {
    setName("");
    setFacilityType("ski_resort");
    setJmaAreaCode("");
    setError(null);
  };

  const submit = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch(`${APP_BASE_PATH}/api/facilities`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ name, facilityType, jmaAreaCode }),
      });
      const body = (await response.json().catch(() => null)) as {
        facility?: WebFacility;
        messages?: string[];
      } | null;
      if (!response.ok || body?.facility === undefined) {
        setError(body?.messages?.join("、") ?? "施設を登録できませんでした");
        return false;
      }
      onRegistered(body.facility);
      reset();
      return true;
    } catch {
      setError("通信に失敗しました。時間をおいて再度お試しください");
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  const importCsv = async (text: string) => {
    const lines = text
      .replace(/^\uFEFF/, "")
      .replace(/\r\n?/g, "\n")
      .split("\n")
      .filter(Boolean);
    const header =
      lines
        .shift()
        ?.split(",")
        .map((value) => value.trim()) ?? [];
    if (header[0] !== "name" || header[1] !== "type") {
      setCsvResults([
        { name: "CSV", ok: false, message: "1行目の見出しが正しくありません" },
      ]);
      return;
    }
    const results: { name: string; ok: boolean; message: string }[] = [];
    for (const line of lines) {
      const [rowName = "", rowType = "", regionCode = ""] = line
        .split(",")
        .map((value) => value.trim());
      if (
        !rowName ||
        !facilityTypeOptions.some((option) => option.id === rowType) ||
        !regionCode
      ) {
        results.push({
          name: rowName || "CSV",
          ok: false,
          message: "施設名、施設種別、予報区を確認してください",
        });
        continue;
      }
      setName(rowName);
      setFacilityType(rowType as WebFacilityType);
      setJmaAreaCode(regionCode);
      const response = await fetch(`${APP_BASE_PATH}/api/facilities`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          name: rowName,
          facilityType: rowType,
          jmaAreaCode: regionCode,
        }),
      });
      results.push({
        name: rowName,
        ok: response.ok,
        message: response.ok ? "登録しました" : "登録できませんでした",
      });
    }
    setCsvResults(results);
  };

  return {
    name,
    facilityType,
    jmaAreaCode,
    submitting,
    error,
    setName,
    setFacilityType,
    setJmaAreaCode,
    submit,
    reset,
    csvResults,
    importCsv,
  };
}
