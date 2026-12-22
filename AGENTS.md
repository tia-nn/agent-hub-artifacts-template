# AGENTS.md — Artifacts リポジトリ運用規約

本リポジトリは、[agent-hub](https://github.com/tia-nn/agent-hub) 基盤上で配信・閲覧する **独立 Artifact PWA（`apps/<app-slug>/`）** および **複数 Markdown＋画像の doc Artifact バンドル（`docs/<artifact-id>/`）** と、各エージェントランタイムへ配布・同期する **エージェント向けスキル（`skills/<skill-name>/`）** のソースコードを管理するためのリポジトリです。
全体設計の正本は `agent-hub` リポジトリの [AGENTS.md](https://github.com/tia-nn/agent-hub/blob/main/AGENTS.md)、[docs/artifacts.md](https://github.com/tia-nn/agent-hub/blob/main/docs/artifacts.md)、[docs/skills.md](https://github.com/tia-nn/agent-hub/blob/main/docs/skills.md)、および [docs/api-spec.md](https://github.com/tia-nn/agent-hub/blob/main/docs/api-spec.md) を参照してください。

## 1. データ分類と機密保護（必須）

- **保存・公開境界 4 区分（`public` / `private_cloud` / `local` / `credential`）の遵守**:
  - `credential`（API キー・Bearer トークン・パスワード・秘密鍵・VPN/LAN 詳細等）および `local`（外部クラウド送信禁止データ）は、コード・設定ファイル・Markdown・コミット履歴・PWA バンドルに一切含めないでください。
  - 本リポジトリが Public か Private かを常に確認し、`private_cloud` 相当の個人情報や非公開情報を Public リポジトリへ書き込まないでください。
- **ロール可視性 3 区分（`role_scopes`）の明示**:
  - Artifact 登録時は必ず `role_scopes` を **`shared` / `secretary` / `uncensored`**（`coding` は `shared` 扱い）から明示指定してください。
- **S3 に機密クレデンシャルを置かない**:
  - CloudFront Signed Cookies により `/apps/*` 全体が認証保護されますが、運用データは引き続き認証付き API（`/web/apps/{slug}/records` 等）で管理し、`credential` / `local` は S3 にも API にも置かないでください。

## 2. 独立 PWA の必須要件（`apps/<app-slug>/`）

1. **対象環境**: Android / PC Chrome 等向け（iOS 対象外）。
2. **CloudFront Signed Cookies 対応（必須）**:
   - `/apps/*` 配下の `manifest.webmanifest` 取得時に Cookie を送信させるため、`index.html` では必ず `<link rel="manifest" href="/apps/<app-slug>/manifest.webmanifest" crossorigin="use-credentials">` を指定する。
3. **厳格 CSP 準拠**:
   - `script-src 'self'` が強制されるため、**インライン `<script>` および `onclick="..."` 等のインラインイベントハンドラは禁止**。必ず `index.html` + `app.js` に分離する。
   - 外部 CDN からのスクリプト読み込みは禁止。Markdown 描画が必要な場合は `/shared/vendor/marked.min.js` と `/shared/vendor/purify.min.js` を利用し、必ず `DOMPurify.sanitize()` を通す。
4. **認証・API 連携**:
   - `/shared/auth.js`（`window.AgentHubAuth`）を読み込み、`getValidAccessToken()` / `login()` / `logout()` / `apiFetch()` を使用する（Signed Cookies の発行・自動延長・失効も `/shared/auth.js` が処理する）。
   - データ永続化には汎用データ API（`/web/apps/{slug}/records`）を利用する（1 レコード上限 UTF-8 300KB、`PUT` は上書き）。
5. **独立インストール設定**:
   - `manifest.webmanifest` の `id` / `start_url` / `scope` を `/apps/<app-slug>/` に固定する。
   - `sw.js` はアプリシェルのみ Network-First とし、`/auth/*`・`/shared/config.json`・認証付き API レスポンスは絶対にキャッシュしない。また `activate` 時は自アプリのキャッシュプレフィックスのみ削除する。
6. **命名・デプロイ制約**:
   - `<app-slug>` は小文字英数字とハイフン（1〜64文字）。予約スラッグ `hub` は使用・上書き禁止。
   - バンドル上限は最大 50 ファイル・展開後合計 4MiB、ルート直下に `index.html` 必須。

## 3. doc Artifact バンドルの要件（`docs/<artifact-id>/`）

- 複数 `.md` ファイルと画像（`.png` / `.jpg` / `.jpeg` / `.webp` / `.gif` / `.svg`）を 1 つの `doc` Artifact として `/apps/_docs/<id>/` へ配信できる。
- 最低 1 件の `.md` が必須。最大 **100 ファイル**・展開後合計 **4MiB**・パス 256 文字以内（ドット始まり・`..` 禁止、日本語パス可）。
- 認可は親 Artifact の `role_scopes` で判定されるため、`deployable_apps` の個別承認は不要。

## 4. スキルの要件（`skills/<skill-name>/`）

- スキルはスキル別ディレクトリ `skills/<skill-name>/SKILL.md` で管理し、先頭 frontmatter の `name` / `description` を正本とする。`<skill-name>` は小文字英数字とハイフンのみで、frontmatter の `name` と一致させる。詳細は [`skills/README.md`](./skills/README.md) を参照。
- 本リポジトリのロール可視性に合わないスキルは置かない。ロールが異なるスキルはリポジトリ自体を分ける。`uncensored` は OpenClaw ローカル専用、`local` は GitHub 配置禁止、`credential` はスキルに書かず参照方法のみを書く。
- スキルはエージェントへの実行指示のため、変更は diff をレビューしてから取り込む。配布先（各ランタイムのスキル配置先）の写しを直接編集せず、正本を直して再配布する。Meta Muse 向けの `skill.yaml` は取り込み時に frontmatter から生成される派生物であり、本リポジトリには置かない。

## 5. 作業フロー

### 独立 PWA
1. 新規アプリ追加: `python3 scripts/new_app.py --slug <app-slug> --title "<表示名>"`
2. 実装・確認: `apps/<app-slug>/` 配下を編集（`git status` / `git diff` で機密混入がないことを確認）。
3. 権限申請（`403` 時）: `deployable_apps` / `allowed_apps` が不足している場合は、`POST /agent/permission-requests` で `app_slug`・`permissions`・`reason` を送信し、ユーザーへ管理画面（`/apps/hub/` の「権限」タブ）での承認を依頼する（承認後、反映まで最大約 6 分）。
4. デプロイ: `AGENT_HUB_API_BASE_URL` と `AGENT_HUB_API_TOKEN` を設定し、`python3 scripts/deploy_pwa_api.py <app-slug>` を実行。
5. メタデータ登録: 初回のみ管理画面 `/apps/hub/` または `POST /agent/artifacts` で `artifact_kind: "pwa"`, `app_slug: "<app-slug>"`, `role_scopes`（必須）を登録する。

### doc Artifact バンドル
1. `docs/<artifact-id>/` 配下に `.md` と画像を配置。
2. 確認: `python3 scripts/deploy_doc_bundle.py <artifact-id> --dry-run`
3. デプロイ: 初回は `--create --title "<タイトル>" --role shared` 付き、更新時は `python3 scripts/deploy_doc_bundle.py <artifact-id>` を実行。

### エージェント向けスキル
1. `skills/<skill-name>/SKILL.md`（および必要な `scripts/` 等）を編集し、`git diff` で内容と機密混入がないことを確認。
2. 対象ランタイムへ配布・同期する（Meta Muse は `sync_skills.py import --dry-run` → `import` → `check`、Antigravity は symlink。手順詳細は [`skills/README.md`](./skills/README.md) を参照）。
