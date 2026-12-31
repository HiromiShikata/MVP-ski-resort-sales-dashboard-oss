import type { WebFacility, WebFacilityType } from "../../../domain/facility";
import { maxFacilityNameLength } from "../../../../domain/facility/facility";
import { japaneseDateOfInstant } from "../../../../shared/business-date";
import { createCsvSampleUrl } from "../../../../shared/csv-sample-url";
import { CsvImportGuide, type CsvColumn } from "../../../components/csv-import/CsvImportGuide";
import { facilityCsvHeader } from "../../domain/facility-csv";

const facilityCsvColumns: readonly CsvColumn[] = [
  { name: "name", meaning: "施設名", format: `1〜${maxFacilityNameLength}文字` },
  { name: "type", meaning: "施設種別", format: facilityTypeOptions.map((option) => `${option.id}（${option.name}）`).join("・") },
  { name: "regionCode", meaning: "予報区", format: jmaAreaCodeOptions.map((code) => `${code}：${jmaAreaCodeLabels[code]}`).join("、") },
];
import {
  facilityTypeLabels,
  facilityTypeOptions,
  jmaAreaCodeLabels,
  jmaAreaCodeOptions,
} from "../../../domain/facility";

type FacilityRegistrationViewProps = {
  name: string;
  facilityType: WebFacilityType;
  jmaAreaCode: string;
  facilities: readonly WebFacility[];
  submitting: boolean;
  error: string | null;
  onNameChange: (value: string) => void;
  onFacilityTypeChange: (value: WebFacilityType) => void;
  onJmaAreaCodeChange: (value: string) => void;
  onCancel?: () => void;
  onSubmit: () => Promise<void>;
  csvResults?: readonly { name: string; ok: boolean; message: string }[];
  onCsvUpload?: (text: string) => Promise<void>;
  registrationGuidanceReleased?: boolean;
};

export function FacilityRegistrationView({
  name,
  facilityType,
  jmaAreaCode,
  facilities,
  submitting,
  error,
  onNameChange,
  onFacilityTypeChange,
  onJmaAreaCodeChange,
  onCancel = () => undefined,
  onSubmit,
  csvResults = [],
  onCsvUpload,
  registrationGuidanceReleased = false,
}: FacilityRegistrationViewProps) {
  return (
    <section className="mx-auto flex w-full min-w-0 max-w-4xl flex-col gap-5 text-[#1B2A41]">
      <h2 className="text-2xl font-bold">施設を登録</h2>
      <form
        className="grid min-w-0 gap-4 rounded-lg border border-[#BDBFC3] bg-white p-5"
        onSubmit={(event) => {
          event.preventDefault();
          void onSubmit();
        }}
      >
        <label className="grid gap-1 text-sm">
          施設名
          <input
            required
            value={name}
            onChange={(event) => onNameChange(event.target.value)}
            className="h-10 w-full min-w-0 rounded-md border px-3"
          />
        </label>
        <label className="grid gap-1 text-sm">
          施設種別
          <select
            value={facilityType}
            onChange={(event) =>
              onFacilityTypeChange(event.target.value as WebFacilityType)
            }
            className="h-10 w-full min-w-0 rounded-md border px-3"
          >
            {facilityTypeOptions.map((option) => (
              <option key={option.id} value={option.id}>
                {option.name}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm">
          予報区
          <select
            required
            value={jmaAreaCode}
            onChange={(event) => onJmaAreaCodeChange(event.target.value)}
            className="h-10 w-full min-w-0 rounded-md border px-3"
          >
            <option value="">選択してください</option>
            {jmaAreaCodeOptions.map((code) => (
              <option key={code} value={code}>
                {jmaAreaCodeLabels[code]}
              </option>
            ))}
          </select>
        </label>
        {error !== null && (
          <p role="alert" className="text-sm text-[#B5473A]">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="h-10 rounded-md border border-[#2F5E9E] px-5 text-sm font-semibold text-[#2F5E9E]"
          >
            取消
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="h-10 rounded-md bg-[#2F5E9E] px-5 text-sm font-semibold text-white disabled:opacity-50"
          >
            登録
          </button>
        </div>
      </form>
      <div className="rounded-lg border border-[#BDBFC3] bg-white p-5">
        <h3 className="font-bold">CSVで登録</h3>
        {registrationGuidanceReleased ? <div className="mt-3">
          <CsvImportGuide
            description="1行目は見出しで、次の順に書きます。1行が1施設です。値にカンマは使えません。"
            columns={facilityCsvColumns}
            header={facilityCsvHeader}
            sampleCsvUrl={createCsvSampleUrl(facilityCsvHeader)}
            sampleFileName="facility-sample.csv"
            sampleLabel="見本のCSVをダウンロード"
            onFileChange={(file) => (file && onCsvUpload ? file.text().then(onCsvUpload) : undefined)}
          />
        </div> : <>
          <p className="mt-1 text-xs text-[#565960]">name,type,regionCode</p>
          <input className="mt-3" type="file" accept=".csv,text/csv" onChange={(event) => {
            const file = event.target.files?.[0];
            if (file && onCsvUpload) void file.text().then(onCsvUpload);
          }} />
        </>}
        {csvResults.length > 0 && (
          <ul className="mt-3 grid gap-1 text-sm">
            {csvResults.map((result, index) => (
              <li
                key={`${result.name}-${index}`}
                className={result.ok ? "text-green-700" : "text-red-700"}
              >
                {result.name}: {result.message}
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="overflow-x-auto rounded-lg border border-[#BDBFC3] bg-white p-5">
        <h3 className="font-bold">登録済みの施設</h3>
        <table className="mt-3 w-full whitespace-nowrap text-left text-sm">
          <thead>
            <tr className="border-b text-[#565960]">
              <th className="py-2">施設名</th>
              <th>施設種別</th>
              <th>予報区</th>
              <th>登録日</th>
            </tr>
          </thead>
          <tbody>
            {facilities.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-4 text-center text-[#565960]">
                  —
                </td>
              </tr>
            ) : (
              facilities.map((facility) => (
                <tr key={facility.id} className="border-b">
                  <td className="py-2">{facility.name}</td>
                  <td>{facilityTypeLabels[facility.facilityType]}</td>
                  <td>{registrationGuidanceReleased ? jmaAreaCodeLabels[facility.jmaAreaCode as keyof typeof jmaAreaCodeLabels] : facility.jmaAreaCode}</td>
                  <td>{registrationGuidanceReleased ? japaneseDateOfInstant(facility.createdAtIso) : facility.createdAtIso.slice(0, 10)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
