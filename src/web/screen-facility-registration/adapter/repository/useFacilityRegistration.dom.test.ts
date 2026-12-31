import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useFacilityRegistration } from "./useFacilityRegistration";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("useFacilityRegistration CSV import", () => {
  it("notifies the facility list for every successful imported facility only", async () => {
    const onRegistered = vi.fn();
    const fetchMock = vi.fn(async (_input: string, init: { body: string }) => {
      const body = JSON.parse(init.body) as { name: string };
      if (body.name === "Broken") return new Response(JSON.stringify({ messages: ["登録できません"] }), { status: 422 });
      return new Response(JSON.stringify({ facility: { id: body.name.toLowerCase(), name: body.name } }), { status: 201 });
    });
    vi.stubGlobal("fetch", fetchMock);

    const { result } = renderHook(() => useFacilityRegistration(onRegistered));
    await act(() => result.current.importCsv([
      "name,type,regionCode",
      "North,ski_resort,hakuba",
      "Broken,other,200000",
      "South,other,200001",
    ].join("\n")));

    expect(onRegistered.mock.calls).toEqual([
      [{ id: "north", name: "North" }],
      [{ id: "south", name: "South" }],
    ]);
    expect(result.current.csvResults).toEqual([
      { name: "North", ok: true, message: "登録しました" },
      { name: "Broken", ok: false, message: expect.any(String) },
      { name: "South", ok: true, message: "登録しました" },
    ]);
  });

  it.each([
    {
      name: "a header that does not start with name,type",
      text: "title,type,regionCode\nNorth,ski_resort,hakuba",
      results: [{ name: "CSV", ok: false, message: "1行目の見出しが正しくありません" }],
      requests: [],
    },
    {
      name: "a byte order mark, CRLF line ends and blank lines",
      text: "\uFEFFname,type,regionCode\r\n\r\n North , ski_resort , hakuba \r\n",
      results: [{ name: "North", ok: true, message: "登録しました" }],
      requests: [{ name: "North", facilityType: "ski_resort", jmaAreaCode: "hakuba" }],
    },
    {
      name: "rows with a missing name, an unknown type or no region",
      text: "name,type,regionCode\n,ski_resort,hakuba\nSouth,park,hakuba\nEast,other,\nWest,other,200000",
      results: [
        { name: "CSV", ok: false, message: "施設名、施設種別、予報区を確認してください" },
        { name: "South", ok: false, message: "施設名、施設種別、予報区を確認してください" },
        { name: "East", ok: false, message: "施設名、施設種別、予報区を確認してください" },
        { name: "West", ok: true, message: "登録しました" },
      ],
      requests: [{ name: "West", facilityType: "other", jmaAreaCode: "200000" }],
    },
  ])("handles $name", async ({ text, results, requests }) => {
    const fetchMock = vi.fn(async (input: string, init: { body: string }) => new Response(init.body, { status: input ? 201 : 500 }));
    vi.stubGlobal("fetch", fetchMock);
    const { result } = renderHook(() => useFacilityRegistration(() => undefined));
    await act(() => result.current.importCsv(text));
    expect(result.current.csvResults).toEqual(results);
    expect(fetchMock.mock.calls.map(([, init]) => JSON.parse(init.body))).toEqual(requests);
  });
});
