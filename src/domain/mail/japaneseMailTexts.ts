import type { MailMessage } from "./mailSender";
import type { OperatorErrorEvent } from "../operator-error/operatorErrorEvent";

export const PRODUCT_NAME = "スキー場売上分析ダッシュボード";

export function buildAddressConfirmationMail(input: {
  to: string;
  confirmationUrl: string;
}): MailMessage {
  return {
    to: input.to,
    subject: `${PRODUCT_NAME} メールアドレスの確認`,
    text: `${PRODUCT_NAME}へのお申し込みありがとうございます。\n次のURLからメールアドレスを確認してください。\n${input.confirmationUrl}\nこのURLは24時間有効です。`,
  };
}

export function buildAlreadyRegisteredMail(input: {
  to: string;
  loginUrl: string;
}): MailMessage {
  return {
    to: input.to,
    subject: `${PRODUCT_NAME} 登録済みのお知らせ`,
    text: `${PRODUCT_NAME}では、このメールアドレスは既に登録されています。\nログインはこちらです。\n${input.loginUrl}`,
  };
}

export function buildPasswordResetMail(input: {
  to: string;
  resetUrl: string;
}): MailMessage {
  return {
    to: input.to,
    subject: `${PRODUCT_NAME} パスワード再設定`,
    text: `${PRODUCT_NAME}のパスワードを再設定するには、次のURLを開いてください。\n${input.resetUrl}\nこのURLは1時間有効です。`,
  };
}

export function buildOperatorErrorNoticeMail(input: {
  to: string;
  event: OperatorErrorEvent;
}): MailMessage {
  const path =
    input.event.requestPath === null ? "" : `\nリクエスト: ${input.event.requestPath}`;
  return {
    to: input.to,
    subject: `${PRODUCT_NAME} 運営者エラー通知`,
    text: `${PRODUCT_NAME}でエラーが発生しました。\n発生日時: ${input.event.occurredAt}\n種別: ${input.event.kind}\n内容: ${input.event.message}${path}`,
  };
}

export function buildOperatorDailySummaryMail(input: {
  to: string;
  date: string;
  events: OperatorErrorEvent[];
}): MailMessage {
  const details = input.events
    .map(
      (event) =>
        `日時: ${event.occurredAt}\n種別: ${event.kind}\n内容: ${event.message}${event.requestPath === null ? "" : `\nリクエスト: ${event.requestPath}`}`,
    )
    .join("\n\n");
  return {
    to: input.to,
    subject: `${PRODUCT_NAME} 運営者エラー日次 summary`,
    text: `${PRODUCT_NAME}の${input.date}のエラー通知です。\n件数: ${input.events.length}\n\n${details}`,
  };
}
