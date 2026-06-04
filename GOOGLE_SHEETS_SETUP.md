# 使用 Google 試算表 + Google Apps Script 建立單字卡管理後端

這份說明檔適用於你目前的前端專案，讓主頁與管理頁面資料改成由 Google 試算表儲存與讀取。

---

## 1. 建立 Google 試算表

1. 開啟 Google Drive，建立一個新的 Google 試算表。
2. 將第一列設定為欄位標題，範例：
   - A1: `word`
   - B1: `meaning`
   - C1: `partOfSpeech`
   - D1: `example`
   - E1: `rootAnalysis`
3. 將試算表儲存為直觀名稱，例如 `Flashcard Data`。
4. 記下試算表 ID，它在網址中：
   `https://docs.google.com/spreadsheets/d/<<SPREADSHEET_ID>>/edit`

---

## 2. 建立 Google Apps Script 專案

1. 在試算表中，點選 `擴充功能` > `Apps Script`。
2. 進入 Apps Script 編輯器後，建立新的腳本檔案（預設為 `Code.gs`）。
3. 將下列程式碼貼上：

```javascript
const SPREADSHEET_ID = 'YOUR_SPREADSHEET_ID';
const SHEET_NAME = '工作表1';

function getSheet() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  return ss.getSheetByName(SHEET_NAME);
}

function doGet(e) {
  const sheet = getSheet();
  const rows = sheet.getDataRange().getValues();
  const headers = rows.shift();
  const data = rows.map(row => {
    const item = {};
    headers.forEach((header, index) => {
      item[header] = row[index];
    });
    return item;
  });
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  const sheet = getSheet();
  const body = JSON.parse(e.postData.contents || '{}');

  const newRow = [
    body.word || '',
    body.meaning || '',
    body.partOfSpeech || '',
    body.example || '',
    body.rootAnalysis || ''
  ];

  sheet.appendRow(newRow);

  return ContentService
    .createTextOutput(JSON.stringify({ success: true, added: newRow }))
    .setMimeType(ContentService.MimeType.JSON);
}
```

4. 將 `YOUR_SPREADSHEET_ID` 換成你在第 1 步記下的試算表 ID。
5. 若你的工作表名稱不是 `工作表1`，請修改 `SHEET_NAME` 的值。

---

## 3. 部署為 Web 應用程式

1. 在 Apps Script 編輯器右上角，點選 `部署` > `新增部署`。
2. 選擇 `Web 應用程式`。
3. 設定：
   - `描述`：例如 `Flashcard API`。
   - `執行應用程式的身分`：選 `我自己`。
   - `可存取的使用者`：選 `任何人（即使未登入）`。
4. 部署之後，會得到一個 `Web 應用程式 URL`。
5. 這個 URL 即為前端請求後端的 API 端點。

---

## 4. 調整前端請求 API 的方式

### 4.1 讀取單字資料

- 在主頁 `script.js` 中，將原本讀取本機服務器資料的邏輯改成呼叫 Apps Script 的 `doGet`。
- 假設你的 Apps Script URL 為 `https://script.google.com/macros/s/AKfycbx.../exec`，那麼讀取資料的方式：

```javascript
const API_URL = 'https://script.google.com/macros/s/AKfycbx.../exec';

async function loadCards() {
  const res = await fetch(API_URL);
  const cards = await res.json();
  // ...後續 render
}
```

### 4.2 新增單字資料

- 在管理頁面的 `admin.js` 中，將 `saveCard` 函數改成透過 `POST` 發送到 Apps Script URL：

```javascript
async function saveCard(data) {
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(data)
  });
  return res.json();
}
```

- 若你同時需要編輯和刪除功能，Apps Script 也可以擴充 `doPost` 或 `doPut/doDelete`，但最簡單的是先建立單字後再手動更新試算表。

---

## 5. 管理頁面欄位應該包含

管理頁面新增單字時，表單欄位應包含：

- 英文單字：`word`
- 中文翻譯：`meaning`
- 詞性：`partOfSpeech`
- 例句：`example`
- 字根分析：`rootAnalysis`

範例 JSON 內容：

```json
{
  "word": "serendipity",
  "meaning": "意外收穫；幸運的發現",
  "partOfSpeech": "名詞",
  "example": "Finding that book in the attic was pure serendipity.",
  "rootAnalysis": "sero-（意外） + -dipity（來自希臘語，意為發現）"
}
```

---

## 6. 進階擴充：修改與刪除

如果你想讓管理頁面支援「修改」與「刪除」，可再加上：

1. 在 Google 試算表中增加 `id` 欄位，並為每筆資料填入唯一值。
2. 修改 Apps Script，使用 `doGet` 支援查詢 `?id=`，並使用 `doPost` / `doPut` / `doDelete` 判斷不同操作。
3. 前端送出不同 HTTP 方法時，用 Apps Script 解析 `e.parameter` 或 `e.postData.contents`。

但最簡單的步驟是：先透過 `POST` 新增，然後直接在試算表中手動更新/刪除資料。

---

## 7. 注意事項

- Google Apps Script Web 應用部署之後，URL 變動時需重新更新前端 `API_URL`。
- Apps Script 的 `doPost` 會接收 `Content-Type: application/json`，因此請務必用 `JSON.stringify`。
- 若要在本地開發前端，可保留靜態檔案伺服器，僅將資料來源改為 Google Apps Script URL。
- 如果想讓 Google 試算表資料公開，可搭配 `Google 表單` 或在 Apps Script 中加上額外的讀取/搜尋機制。

---

## 8. 範例部署流程小結

1. 建立試算表並設定欄位。
2. 開啟 Apps Script，貼上 `doGet` / `doPost` 程式碼。
3. 部署為 Web 應用程式。
4. 在前端 `script.js` / `admin.js` 中設定 `API_URL`。
5. 確認主頁能讀到資料、管理頁能新增資料到試算表。
