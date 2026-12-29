import type { AreaVisitorForecast } from "../../../../domain/area-visitor-forecast/area-visitor-forecast";

type Source = {
  figures: string;
  kind: string;
  period: string;
  checkedAt: string;
  links: { label: string; url: string }[];
};

const checkedOn = "2026-12-29";
const unknownCheckedAt = "不明（データに記録なし）";
const withheldName = "資料の名前は出していません";

export function SourcesSection({ data }: { data: AreaVisitorForecast }) {
  const first = data.history[0]?.season ?? "";
  const last = data.history[data.history.length - 1]?.season ?? "";
  const historyPeriod = `${first}〜${last} シーズン`;
  const sources: Source[] = [
    {
      figures: "来場者数の実績、過去シーズンの当てはめ",
      kind: `運営会社が 2016 年 12 月から公表している月次の来場者数報告（${withheldName}）`,
      period: historyPeriod,
      checkedAt: unknownCheckedAt,
      links: [],
    },
    {
      figures: "予測（訪日客を含む）",
      kind: "訪日外客数（国籍別・月別）",
      period: "2003 年〜2026 年",
      checkedAt: checkedOn,
      links: [{ label: "日本政府観光局（JNTO）", url: "https://www.jnto.go.jp/statistics/data/visitors-statistics/" }],
    },
    {
      figures: "予測（宿泊を含む）",
      kind: "宿泊旅行統計調査 推移表（都道府県別・月別の延べ宿泊者数）",
      period: "年ごとの表（ファイルは平成 23 年の表から掲載）",
      checkedAt: checkedOn,
      links: [{ label: "観光庁", url: "https://www.mlit.go.jp/kankocho/siryou/toukei/shukuhakutoukei.html" }],
    },
    {
      figures: "予測（降雪を含む）",
      kind: "白馬（長野県）の観測所の月別の値（平均気温、降雪、最深積雪）",
      period: "年を指定して表示（確認したページは 2025 年の月別の値）",
      checkedAt: checkedOn,
      links: [{ label: "気象庁", url: "https://www.data.jma.go.jp/stats/etrn/view/monthly_a1.php?prec_no=48&block_no=0396&year=2025&month=&day=&view=p1" }],
    },
    {
      figures: "群馬県 4地区合計の保存済み予測",
      kind: "年末年始の観光客数の報道提供資料（令和 7 年度、令和 6 年度）",
      period: "令和 6 年度・令和 7 年度の年末年始",
      checkedAt: checkedOn,
      links: [
        { label: "群馬県（令和 7 年度）", url: "https://www.pref.gunma.jp/site/houdou/738138.html" },
        { label: "群馬県（令和 6 年度）", url: "https://www.pref.gunma.jp/site/houdou/682425.html" },
      ],
    },
    {
      figures: "売上確認の前年比",
      kind: `有価証券報告書に載る 3 社の売上の合計（${withheldName}）`,
      period: "2022 年 7 月期〜2026 年 7 月期（決算年度）",
      checkedAt: unknownCheckedAt,
      links: [],
    },
  ];
  return (
    <section className="min-w-0 rounded-lg border border-[#BDBFC3] bg-white p-4 shadow-sm">
      <h3 className="mb-3 font-serif text-base font-bold">出典</h3>
      <ul className="grid gap-3 text-sm">
        {sources.map((source) => (
          <li key={source.kind} className="grid gap-1 border-b border-slate-100 pb-3">
            <span className="font-medium">{source.kind}</span>
            <span className="text-[#565960]">使う数値: {source.figures}</span>
            <span className="text-[#565960]">期間: {source.period}</span>
            <span className="text-[#565960]">確認日: {source.checkedAt}</span>
            {source.links.map((link) => (
              <a
                key={link.url}
                className="break-all text-[#2F5E9E] underline"
                href={link.url}
                target="_blank"
                rel="noreferrer"
              >
                {link.label}
              </a>
            ))}
          </li>
        ))}
      </ul>
    </section>
  );
}
