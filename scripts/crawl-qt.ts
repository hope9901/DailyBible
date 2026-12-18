import { crawlDurannoQt } from "../src/lib/crawler";
import { saveDailyWord, isDailyWordNotionConfigured } from "../src/lib/notion";
import { getKstComponents } from "../src/lib/qt-date";

async function main() {
  // 매일 00:30 KST에 실행될 때 당일 KST 날짜(YYYY-MM-DD)의 생명의 삶 말씀을 수집합니다.
  const targetDate =
    process.env.TARGET_DATE?.trim() || getKstComponents(new Date()).dateString;
  const isCi = process.env.GITHUB_ACTIONS === "true";

  // GitHub Actions 러너의 로컬 파일은 작업이 끝나면 사라지므로,
  // CI에서 Notion 설정이 없으면 "성공"으로 끝내지 않고 바로 실패시킵니다.
  if (isCi && !isDailyWordNotionConfigured()) {
    throw new Error(
      "NOTION_API_KEY / NOTION_DAILY_WORD_DB_ID secrets are missing. " +
        "Add them in GitHub → Settings → Secrets and variables → Actions."
    );
  }

  console.log(
    `[DailyQT Crawler] Starting crawl for date: ${targetDate} (KST)...`
  );

  const wordData = await crawlDurannoQt(targetDate, { strict: true });

  console.log(`[DailyQT Crawler] Crawled successfully:`);
  console.log(` - Date: ${wordData.date}`);
  console.log(` - Scripture: ${wordData.scripture}`);
  console.log(` - Title: ${wordData.title}`);
  console.log(` - Sections: ${wordData.sections.length}`);

  await saveDailyWord(wordData, { throwOnError: true });

  if (isDailyWordNotionConfigured()) {
    console.log(`[DailyQT Crawler] Saved to Notion Daily_Word DB.`);
  } else {
    console.log(
      `[DailyQT Crawler] Saved to local store (.data/local-store.json). Set NOTION_API_KEY and NOTION_DAILY_WORD_DB_ID to sync with Notion.`
    );
  }
}

main().catch((err) => {
  console.error("[DailyQT Crawler] Fatal error:", err);
  process.exit(1);
});
