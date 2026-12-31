import type { Meta, StoryObj } from "@storybook/react-vite";
import { createCsvSampleUrl } from "../../../shared/csv-sample-url";
import { CsvImportGuide } from "./CsvImportGuide";

const meta = {
  title: "Components/CsvImportGuide",
  component: CsvImportGuide,
} satisfies Meta<typeof CsvImportGuide>;
export default meta;

export const Facility: StoryObj<typeof meta> = {
  args: {
    description: "1行目は見出しで、次の順に書きます。",
    columns: [{ name: "name", meaning: "施設名", format: "1〜50文字" }],
    header: "name,type,regionCode",
    sampleCsvUrl: createCsvSampleUrl("name,type,regionCode"),
    sampleFileName: "facility-sample.csv",
    sampleLabel: "見本のCSVをダウンロード",
    onFileChange: () => undefined,
  },
};
