# hakobin

配送会社向け業務効率化システム「ハコビン」の新規構築ベースです。

## 構成

- `apps/frontend`: React + Vite + Tailwind による管理者 / ドライバー UI
- `apps/backend`: NestJS ベースの API
- `supabase`: Supabase 用の migration / seed SQL

## 初期MVP

- 認証状態取得
- 管理者ダッシュボード
- タスク管理
- シフト管理
- 点呼管理
- 車両管理
- ドライバー管理
- 報告管理
- 通知
- 給与管理
- 書類管理

## 環境変数

`.env.example` をコピーして使用します。

```bash
cp .env.example .env
```

必要な値:

- `VITE_FIREBASE_*`: フロントエンドの Firebase Web SDK 用
- `FIREBASE_*`: バックエンドの Firebase Admin SDK 用
- `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`: バックエンドの Supabase 接続用
- `SUPABASE_DOCUMENTS_BUCKET`: 書類 PDF を保存する Supabase Storage bucket 名

`FIREBASE_PRIVATE_KEY` は改行を `\n` のまま 1 行で設定できます。

## Supabase 初期化

1. [20260402_hakobin_mvp.sql](/Users/koma/Desktop/hakobin-new/supabase/migrations/20260402_hakobin_mvp.sql) を適用
2. [20260402_hakobin_security.sql](/Users/koma/Desktop/hakobin-new/supabase/migrations/20260402_hakobin_security.sql) を適用
3. [20260406_hakobin_notifications.sql](/Users/koma/Desktop/hakobin-new/supabase/migrations/20260406_hakobin_notifications.sql) を適用
4. [20260406_hakobin_payrolls.sql](/Users/koma/Desktop/hakobin-new/supabase/migrations/20260406_hakobin_payrolls.sql) を適用
5. [20260406_hakobin_documents.sql](/Users/koma/Desktop/hakobin-new/supabase/migrations/20260406_hakobin_documents.sql) を適用
6. [20260406_hakobin_document_files.sql](/Users/koma/Desktop/hakobin-new/supabase/migrations/20260406_hakobin_document_files.sql) を適用
7. [20260406_hakobin_document_details.sql](/Users/koma/Desktop/hakobin-new/supabase/migrations/20260406_hakobin_document_details.sql) を適用
8. [20260406_hakobin_member_contract_profile.sql](/Users/koma/Desktop/hakobin-new/supabase/migrations/20260406_hakobin_member_contract_profile.sql) を適用
9. [seed.sql](/Users/koma/Desktop/hakobin-new/supabase/seed.sql) を必要に応じて適用
10. `seed.sql` 内の `firebase_uid` を実際の Firebase UID に置換

`20260402_hakobin_security.sql` では以下を追加します。

- `updated_at` 自動更新トリガー
- `tenant_id`, `role`, `member_id` JWT claim を使う RLS 関数
- テナント単位の select / update / insert policy

## 起動

依存導入後にそれぞれ実行します。

```bash
npm install
npm run dev:backend
npm run dev:frontend
```

バックエンドは `http://localhost:4000`、フロントエンドは `http://localhost:5173` を想定しています。

## 認証、永続化の挙動

- Firebase 設定が入っている場合:
  フロントは Firebase Authentication でログインし、バックエンドは Bearer token を Firebase Admin SDK で検証します
- Supabase 設定が入っている場合:
  バックエンドは `accounts`, `members`, `vehicles`, `tasks`, `shift_requests`, `confirmed_shifts`, `rollcall_records`, `reports`, `notifications`, `payrolls`, `documents` を Supabase で永続化します
- 設定が未投入の場合:
  既存の開発モードとして `x-dev-role`, `x-dev-tenant-id`, `x-dev-member-id` ヘッダによる簡易ロール切替にフォールバックします

## 管理画面の一覧絞り込み

- フロントは管理画面の `tasks / shifts / rollcalls / vehicles / members / reports` で絞り込みフォームを持ちます
- 絞り込み条件は URL query に反映されるため、再読込や共有が可能です
- URL query が無い場合は `localStorage` の `hakobin.admin-ui-state.v1` から前回状態を復元します
- フィルタ入力は debounce され、一覧 API への再取得は約 `350ms` 遅延で発火します
- 0 件時は各一覧で `絞り込みをクリア`、または登録フォームへの導線を表示します

現在の backend query 対応:

- `GET /api/v1/tasks`
  `status`, `priority`, `assigneeMemberId`, `dueDateFrom`, `dueDateTo`
- `GET /api/v1/shifts`
  `memberId`, `dateFrom`, `dateTo`, `requestStatus`
- `GET /api/v1/rollcalls`
  `type`, `alertStatus`, `dateFrom`, `dateTo`
- `GET /api/v1/vehicles`
  `status`
- `GET /api/v1/members`
  `memberId`, `employmentStatus`, `officeName`
- `GET /api/v1/reports`
  `status`, `type`, `dateFrom`, `dateTo`
- `GET /api/v1/notifications`
  `category`, `unreadOnly`
- `GET /api/v1/payrolls`
  `memberId`, `payrollMonth`, `status`
- `GET /api/v1/documents`
  `memberId`, `documentType`, `status`, `targetRole`

通知機能:

- 管理画面に `notifications` タブを追加
- `POST /api/v1/notifications` で管理者が手動通知を送信可能
- `PATCH /api/v1/notifications/:notificationId` で既読化可能
- `tasks / shift_requests / confirmed_shifts / rollcalls / reports` の更新に連動して自動通知を発行

給与機能:

- 管理画面に `payrolls` タブを追加
- `POST /api/v1/payrolls` で給与明細を登録可能
- `PATCH /api/v1/payrolls/:payrollId` で管理者は金額・状態更新、ドライバーは `confirmed` のみ更新可能
- `POST /api/v1/payrolls/:payrollId/create-document` で給与明細から `payroll_statement` 書類を自動起票可能
- 状態は `draft / sent / confirmed / paid`
- `sent` 以上でドライバー通知、`confirmed` で管理者通知を発行
- 同じ対象月・同じドライバーの給与明細書類が存在する場合は新規作成せず更新します

書類機能:

- 管理画面に `documents` タブを追加
- `POST /api/v1/documents` で書類台帳を登録可能
- `PATCH /api/v1/documents/:documentId` で管理者は内容更新、ドライバーは `acknowledged` のみ更新可能
- `GET /api/v1/documents/:documentId/preview` で日本語表示用 HTML プレビューを取得可能
- `GET /api/v1/documents/:documentId/preview?print=1` で印刷ダイアログ付きプレビューを開けます
- `POST /api/v1/documents/:documentId/generate-pdf` で簡易 PDF を生成可能
- `GET /api/v1/documents/:documentId/file` で認証付き配信が可能
- 書類ごとに `detailItems` を持てるため、契約条件、請求明細、通知項目を行単位で管理可能
- frontend は `契約書 / 請求書 / 給与明細 / 通知書` のテンプレート下書きをワンクリックで流し込めます
- preview / PDF は共通の presentation 定義を使い、`contract / invoice / payroll_statement / notice / other` ごとにセクション分けして表示します
- preview は書類種別ごとのメタカード、締め案内、署名欄を含む正式レイアウトに寄せています
- 自動起票される給与明細、シフト通知、報告控え、点呼記録票も帳票向けの項目ラベルへ揃えています
- `POST /api/v1/payrolls/:payrollId/create-invoice` で給与明細から admin 向け請求書を自動起票可能
- `GET /api/v1/company-settings` と `PATCH /api/v1/company-settings` で tenant ごとの会社設定を取得・更新可能
- 会社設定では `会社名 / 請求番号 prefix / 税率 / 支払期限` に加えて、`書類ヘッダ文言 / 書類種別ごとの導入文・締め文 / 定型文 / 署名欄文言` を管理可能
- 会社設定には `契約書の初期項目テンプレート` も含まれ、書類管理の `テンプレート適用` から tenant ごとの契約書下書きを流し込めます
- 契約書では `契約書タイトル雛形` と `契約期間(月数)` も設定でき、`{{contractStartDate}} / {{contractEndDate}}` を使ってタイトル・初期項目へ自動反映できます
- 契約書の `所属候補` は、書類登録で対象者を選んだ場合に member の先頭営業所を優先して初期反映します
- member には `雇用形態 / 契約種別 / 標準報酬条件` を持たせており、契約書の `テンプレート適用` では tenant default より個人設定を優先します
- 給与明細と通知書のテンプレート適用でも、対象者の `所属 / 役職` を初期反映します
- 契約書 preview / PDF では、署名欄の手前に `契約種別 / 報酬条件 / 支払条件` の固定確認ブロックを表示します
- 請求書 preview / PDF では、署名欄の手前に `請求先 / 支払期限 / 請求額` の確認ブロックを表示します
- 給与明細 preview / PDF では、署名欄の手前に `対象月 / 支払日 / 差引支給額` の確認ブロックを表示します
- 通知書 preview / PDF では、署名欄の手前に `通知区分 / 通知日 / 対応先` の確認ブロックを表示します
- 報告控え preview / PDF では、署名欄の手前に `報告種別 / 発生日時 / 報告ID` の確認ブロックを表示します
- 点呼記録票 preview / PDF では、署名欄の手前に `点呼区分 / 実施日時 / 車両番号` の確認ブロックを表示します
- その他記録 preview / PDF では、署名欄の手前に `件名 / 記録日 / 状態` の確認ブロックを表示します
- 請求書ルールは company settings が優先され、未設定時のみ `.env` の `INVOICE_NUMBER_PREFIX / INVOICE_TAX_RATE_PERCENT / INVOICE_DUE_DAY / INVOICE_DUE_MONTH_OFFSET` を既定値として利用します
- `POST /api/v1/reports/:reportId/create-document` で報告から提出控え書類を自動起票可能
- `POST /api/v1/confirmed-shifts/:confirmedShiftId/create-document` で確定シフトから通知書を自動起票可能
- `POST /api/v1/rollcalls/:rollcallId/create-document` で点呼から点呼記録票を自動起票可能
- 状態は `draft / issued / acknowledged / archived`
- `issued` 以上でドライバー通知、`acknowledged` で管理者通知を発行
- `SUPABASE_DOCUMENTS_BUCKET` が設定されていれば Supabase Storage に保存します
- bucket 未設定時は [storage/generated-documents](/Users/koma/Desktop/hakobin-new/apps/backend/storage/generated-documents) にローカル保存します
- PDF は CJK フォント指定で日本語出力を試みる構成ですが、環境依存のため本番前に実 viewer で表示確認してください
- preview / PDF は tenant の company settings 文言を使用し、`{{companyName}} / {{recipientName}} / {{documentTitle}} / {{documentDate}}` を差し込めます
- `other` 書類は presentation 側で `報告控え / 点呼記録票 / その他記録` を判定し、それぞれ別テンプレート文言を適用します

## 型定義メモ

- Supabase の schema snapshot は [generated/supabase.types.ts](/Users/koma/Desktop/hakobin-new/apps/backend/src/integrations/generated/supabase.types.ts) に置いています
- backend から参照する補助型は [database.types.ts](/Users/koma/Desktop/hakobin-new/apps/backend/src/integrations/database.types.ts) にまとめています
- 互換用の re-export は [supabase.types.ts](/Users/koma/Desktop/hakobin-new/apps/backend/src/integrations/supabase.types.ts) に残しています

schema を更新したら、Supabase CLI を入れた上で次を実行します。

```bash
npm run db:types
```

remote project から生成する場合は `SUPABASE_PROJECT_ID` を指定して実行します。

```bash
SUPABASE_PROJECT_ID=your-project-id npm run db:types -- project
```
