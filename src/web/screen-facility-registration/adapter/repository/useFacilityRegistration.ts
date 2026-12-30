import { useState } from "react";
import { APP_BASE_PATH } from "../../../../shared/app-path";
import { parseFacilityCsv } from "../../domain/facility-csv";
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
    const csv = parseFacilityCsv(text);
    if (csv.kind === "invalid_header") {
      setCsvResults([
        { name: "CSV", ok: false, message: "1行目の見出しが正しくありません" },
      ]);
      return;
    }
    const results: { name: string; ok: boolean; message: string }[] = [];
    for (const row of csv.rows) {
      if (row.kind === "invalid") {
        results.push({
          name: row.name || "CSV",
          ok: false,
          message: "施設名、施設種別、予報区を確認してください",
        });
        continue;
      }
      setName(row.name);
      setFacilityType(row.facilityType);
      setJmaAreaCode(row.jmaAreaCode);
      const response = await fetch(`${APP_BASE_PATH}/api/facilities`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          name: row.name,
          facilityType: row.facilityType,
          jmaAreaCode: row.jmaAreaCode,
        }),
      });
      const body = (await response.json().catch(() => null)) as {
        facility?: WebFacility;
      } | null;
      const ok = response.ok;
      if (ok && body?.facility !== undefined) onRegistered(body.facility);
      results.push({
        name: row.name,
        ok,
        message: ok ? "登録しました" : "登録できませんでした",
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
