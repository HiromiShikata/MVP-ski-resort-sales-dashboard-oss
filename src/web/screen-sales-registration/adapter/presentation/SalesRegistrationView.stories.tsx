import type { Meta, StoryObj } from "@storybook/react-vite";
import { SalesRegistrationView } from "./SalesRegistrationView";

const meta = { title: "SalesRegistration/SalesRegistrationView", component: SalesRegistrationView, args: { date: "2026-12-18", category: "lift_ticket", salesYen: "1250000", visitorCount: "820", records: [{ date: "2026-12-17", facilityId: "facility-a", category: "restaurant", salesYen: 342000, visitorCount: null }], message: null, submitting: false, loadError: null, sampleCsvUrl: "data:text/csv;charset=utf-8,%EF%BB%BFdate", onDateChange: () => undefined, onCategoryChange: () => undefined, onSalesYenChange: () => undefined, onVisitorCountChange: () => undefined, onSubmit: async () => undefined, onFileChange: async () => undefined } } satisfies Meta<typeof SalesRegistrationView>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Error: Story = { args: { message: { kind: "error", lines: ["登録に失敗しました（HTTP 400）"] } } };
