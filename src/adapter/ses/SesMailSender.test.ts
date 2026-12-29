import { afterEach, describe, expect, it, vi } from "vitest";
import { SesMailSender } from "./SesMailSender";

afterEach(() => vi.unstubAllGlobals());

describe("SesMailSender", () => {
  it("posts the exact SES v2 payload to the regional endpoint with AWS signing", async () => {
    const fetchMock = vi.fn(async () => new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    await new SesMailSender({ region: "ap-northeast-1", accessKeyId: "accessKey", secretAccessKey: "secretKey", fromAddress: "from@example.test" }).send({ to: "to@example.test", subject: "件名", text: "本文" });
    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://email.ap-northeast-1.amazonaws.com/v2/email/outbound-emails");
    expect(init.method).toBe("POST");
    expect(new Headers(init.headers).get("Content-Type")).toBe("application/json");
    expect(new Headers(init.headers).get("Authorization")).toMatch(/^AWS4-HMAC-SHA256 Credential=accessKey\//);
    expect(JSON.parse(String(init.body))).toEqual({ FromEmailAddress: "from@example.test", Destination: { ToAddresses: ["to@example.test"] }, Content: { Simple: { Subject: { Data: "件名" }, Body: { Text: { Data: "本文" } } } } });
  });

  it("trims a custom API origin", async () => {
    const fetchMock = vi.fn(async () => new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    await new SesMailSender({ region: "us-east-1", accessKeyId: "accessKey", secretAccessKey: "secretKey", fromAddress: "from@example.test", apiOrigin: "https://ses.example.test///" }).send({ to: "to@example.test", subject: "s", text: "t" });
    expect((fetchMock.mock.calls[0] as unknown as [string, RequestInit])[0]).toBe("https://ses.example.test/v2/email/outbound-emails");
  });

  it("rejects with the SES status and response body", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("bad request body", { status: 400 })));
    await expect(new SesMailSender({ region: "ap-northeast-1", accessKeyId: "accessKey", secretAccessKey: "secretKey", fromAddress: "from@example.test" }).send({ to: "to@example.test", subject: "s", text: "t" })).rejects.toThrow("SES request failed: 400 bad request body");
  });
});
