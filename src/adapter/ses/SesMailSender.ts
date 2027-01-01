import { AwsClient } from "aws4fetch";

type SesMailSenderOptions = { region: string; accessKeyId: string; secretAccessKey: string; fromAddress: string; apiOrigin?: string };
type SesMailInput = { to: string; subject: string; text: string };

export class SesMailSender {
  constructor(private readonly options: SesMailSenderOptions) {}

  async send(input: SesMailInput): Promise<void> {
    const origin = (this.options.apiOrigin ?? `https://email.${this.options.region}.amazonaws.com`).replace(/\/+$/, "");
    const url = `${origin}/v2/email/outbound-emails`;
    const body = JSON.stringify({ FromEmailAddress: this.options.fromAddress, Destination: { ToAddresses: [input.to] }, Content: { Simple: { Subject: { Data: input.subject }, Body: { Text: { Data: input.text } } } } });
    const signedRequest = await new AwsClient({ accessKeyId: this.options.accessKeyId, secretAccessKey: this.options.secretAccessKey, service: "ses", region: this.options.region }).sign(url, { method: "POST", headers: { "Content-Type": "application/json" }, body });
    const response = await fetch(url, { method: signedRequest.method, headers: signedRequest.headers, body });
    if (!response.ok) throw new Error(`SES request failed: ${response.status} ${await response.text()}`);
  }
}
