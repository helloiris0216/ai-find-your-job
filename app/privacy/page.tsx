/**
 * 隱私權政策（/privacy）
 *
 * 內容依照本網站實際的資料處理方式撰寫：
 *   - 不需註冊、不建立帳號
 *   - 履歷草稿存在使用者瀏覽器的 localStorage；面試對話只存在分頁記憶體
 *   - 送出內容會經由伺服器轉交 OpenAI 產生文字，伺服器不保存
 *   - 語音功能：錄音只在使用者按下麥克風後開始，轉交 OpenAI 轉成文字後即丟棄；面試官朗讀由 OpenAI 產生語音
 *   - 使用 Google AdSense 時，Google 依其政策使用 Cookie（AdSense 要求網站揭露這一點）
 *
 * 這是一般性的範本說明，正式上線前建議依實際營運情況檢視，必要時諮詢法律專業人士。
 */
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "隱私權政策｜職日可待",
  description: "職日可待如何處理你填寫的履歷、面試內容與語音錄音，以及網站使用的 Cookie 與廣告服務。",
};

const UPDATED_AT = "2026 年 12 月 18 日";
const CONTACT_EMAIL = "yanaisuisi@gmail.com"; // 隱私權相關問題的聯絡信箱（會公開顯示在頁面上）

export default function PrivacyPage() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-16">
      <p className="font-mono text-xs uppercase tracking-[0.2em] text-accent">Privacy policy</p>
      <h1 className="mt-3 text-4xl font-bold tracking-tight">隱私權政策</h1>
      <p className="mt-3 text-sm text-ink-soft">最後更新：{UPDATED_AT}</p>

      <div className="mt-10 space-y-10 leading-8 text-ink-soft [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-ink [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-6">
        <section>
          <h2>1. 我們收集哪些資料</h2>
          <p className="mt-3">
            職日可待（以下稱「本網站」）不需要註冊，也不會建立會員帳號。你使用服務時提供的內容包括：
          </p>
          <ul>
            <li>履歷產生器：你填寫的姓名、聯絡方式、經歷、學歷、技能等履歷資料。</li>
            <li>模擬面試：你貼上的職缺描述，以及你在面試中的回答。</li>
            <li>語音回答（選用）：使用語音輸入或語音對話時，你回答時的錄音。</li>
          </ul>
        </section>

        <section>
          <h2>2. 資料存在哪裡、如何使用</h2>
          <ul>
            <li>
              <strong className="text-ink">履歷草稿</strong>只儲存在你這台裝置的瀏覽器（localStorage），方便你下次繼續編輯；本網站的伺服器不會保存。
            </li>
            <li>
              <strong className="text-ink">面試對話</strong>只存在目前開啟的瀏覽器分頁中，重新整理或關閉頁面後就會消失。
            </li>
            <li>
              當你按下「產生不同風格履歷」或送出面試回答時，相關內容會傳送到本網站的伺服器，並轉交給
              <strong className="text-ink"> OpenAI </strong>
              產生履歷文字、面試題目與回饋。本網站的伺服器只負責轉送，不會保存這些內容。OpenAI 對資料的處理方式請參考
              <a href="https://openai.com/policies/privacy-policy" target="_blank" rel="noopener noreferrer" className="text-accent underline underline-offset-4">
                OpenAI 隱私權政策
              </a>
              。
            </li>
            <li>請避免在履歷或面試回答中填寫身分證字號、銀行帳號等不必要的敏感資料。</li>
          </ul>
        </section>

        <section>
          <h2>3. 語音功能</h2>
          <ul>
            <li>
              語音功能是選用的。只有在你選擇「語音對話」或按下「語音輸入」，並在瀏覽器允許麥克風權限後，本網站才會開始錄音；
              畫面上會顯示錄音中的提示，錄音結束或離開頁面時就會關閉麥克風。
            </li>
            <li>
              錄音結束後，音檔會傳送到本網站的伺服器並轉交給
              <strong className="text-ink"> OpenAI </strong>
              轉成文字。本網站的伺服器只負責轉送，不會保存錄音；轉出的文字會和打字的回答一樣，只存在目前的瀏覽器分頁中。
            </li>
            <li>
              面試官的朗讀語音由 OpenAI 依面試題目文字產生，屬於 AI 合成的聲音，並非真人錄音。
            </li>
            <li>
              你可以隨時改用文字輸入，或在瀏覽器的網站設定中關閉麥克風權限。不使用語音功能，也能完整使用模擬面試。
            </li>
          </ul>
        </section>

        <section>
          <h2>4. Cookie 與廣告</h2>
          <p className="mt-3">本網站使用 Google AdSense 顯示廣告：</p>
          <ul>
            <li>第三方供應商（包括 Google）會使用 Cookie，根據使用者先前造訪本網站或其他網站的紀錄放送廣告。</li>
            <li>
              Google 使用廣告 Cookie，讓 Google 及其合作夥伴能根據使用者造訪本網站和／或網際網路上其他網站的紀錄，向使用者放送廣告。
            </li>
            <li>
              你可以前往 Google 的
              <a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer" className="text-accent underline underline-offset-4">
                廣告設定
              </a>
              停用個人化廣告，或前往
              <a href="https://www.aboutads.info/choices/" target="_blank" rel="noopener noreferrer" className="text-accent underline underline-offset-4">
                aboutads.info
              </a>
              停用第三方供應商用於個人化廣告的 Cookie。
            </li>
            <li>
              更多說明請參考
              <a href="https://policies.google.com/technologies/ads" target="_blank" rel="noopener noreferrer" className="text-accent underline underline-offset-4">
                Google 如何使用廣告 Cookie
              </a>
              。
            </li>
          </ul>
        </section>

        <section>
          <h2>5. 網站流量分析</h2>
          <p className="mt-3">
            本網站使用 Vercel Web Analytics 統計頁面瀏覽次數、來源網站、裝置與國家等匿名的整體數據，用來了解網站使用情況並改善服務。
            這項服務不使用 Cookie，也不會記錄你在履歷或面試中填寫的內容。詳細說明請參考
            <a href="https://vercel.com/docs/analytics/privacy-policy" target="_blank" rel="noopener noreferrer" className="text-accent underline underline-offset-4">
              Vercel Web Analytics 隱私說明
            </a>
            。
          </p>
        </section>

        <section>
          <h2>6. 你的選擇</h2>
          <ul>
            <li>在履歷產生器按「清空表單」，或清除瀏覽器的網站資料，即可刪除儲存在你裝置上的履歷草稿。</li>
            <li>你可以透過瀏覽器設定封鎖或刪除 Cookie，但部分廣告功能可能因此無法正常顯示。</li>
            <li>你可以在瀏覽器的網站設定中隨時撤銷麥克風權限。</li>
          </ul>
        </section>

        <section>
          <h2>7. 政策更新</h2>
          <p className="mt-3">本網站可能因服務調整而更新本政策，更新後會修改本頁上方的「最後更新」日期。</p>
        </section>

        <section>
          <h2>8. 聯絡我們</h2>
          <p className="mt-3">
            如果你對本政策或資料處理方式有任何疑問，歡迎來信：
            <a href={`mailto:${CONTACT_EMAIL}`} className="text-accent underline underline-offset-4">
              {CONTACT_EMAIL}
            </a>
          </p>
        </section>
      </div>
    </main>
  );
}
