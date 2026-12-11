# AGENTS.md — Artifacts リポジトリ運用規約

本リポジトリは、[agent-hub](https://github.com/tia-nn/agent-hub) 基盤上で配信する **独立 Artifact PWA（`/apps/<app-slug>/`）** のソースコードを管理するためのリポジトリです。
全体設計の正本は `agent-hub` リポジトリの [AGENTS.md](https://github.com/tia-nn/agent-hub/blob/main/AGENTS.md) および [docs/artifacts.md](https://github.com/tia-nn/agent-hub/blob/main/docs/artifacts.md) を参照してください。

## 1. 機密・クレデンシャル保護（必須）

- **クレデンシャル厳禁**: API キー、Bearer トークン（`AGENT_HUB_API_TOKEN` 等）、パスワード、秘密鍵、VPN/LAN 詳細などの秘匿情報を、コード・設定ファイル・コミット履歴に一切含めないでください。
- **静的ファイルに実データを置かない**: CloudFront + S3 には空のアプリシェルのみを配置し、ユーザーデータや機密データはすべて `/web/apps/{slug}/records` 等の認証付き API 経由で取得・保存してください。
- **公開範囲の確認**: 本リポジトリが Public か Private かを常に確認し、`private_cloud` 相当の個人情報や非公開情報を Public リポジトリへ書き込まないでください。

## 2. 独立 PWA の必須要件

すべての PWA は `apps/<app-slug>/` 配下に配置し、以下を満たしてください。

1. **対象環境**: Android / PC Chrome 等向け（iOS 対象外）。
2. **厳格 CSP 準拠**:
   - `script-src 'self'` が強制されるため、**インライン `<script>` および `onclick="..."` 等のインラインイベントハンドラは禁止**。必ず `index.html` + `app.js` に分離する。
   - 外部 CDN からのスクリプト読み込みは禁止。Markdown 描画が必要な場合は `/shared/vendor/marked.min.js` と `/shared/vendor/purify.min.js` を利用し、必ず `DOMPurify.sanitize()` を通す。
3. **認証・API 連携**:
   - `/shared/auth.js`（`window.AgentHubAuth`）を読み込み、`getValidAccessToken()` / `login()` / `apiFetch()` を使用する。
   - データ永続化には汎用データ API（`/web/apps/{slug}/records`）を利用する（1 レコード上限 UTF-8 300KB、`PUT` は上書き）。
4. **独立インストール設定**:
   - `manifest.webmanifest` の `id` / `start_url` / `scope` を `/apps/<app-slug>/` に固定する。
   - `sw.js` はアプリシェルのみ Network-First とし、`/auth/*`・`/shared/config.json`・認証付き API レスポンスは絶対にキャッシュしない。
5. **命名・デプロイ制約**:
   - `<app-slug>` は小文字英数字とハイフン（1〜64文字）。予約スラッグ `hub` は使用・上書き禁止。
   - バンドル上限は最大 50 ファイル・展開後合計 4MiB、ルート直下に `index.html` 必須。

## 3. 作業フロー

1. 新規アプリ追加: `python3 scripts/new_app.py --slug <app-slug> --title "<表示名>"`
2. 実装・確認: `apps/<app-slug>/` 配下を編集（`git status` / `git diff` で機密混入がないことを確認）。
3. デプロイ: `AGENT_HUB_API_BASE_URL` と `AGENT_HUB_API_TOKEN` を設定し、`python3 scripts/deploy_pwa_api.py <app-slug>` を実行。
4. メタデータ登録: 初回のみ `POST /agent/artifacts` で `artifact_kind: "pwa"`, `app_slug: "<app-slug>"`, `role_scopes`（必須）を登録し、管理画面 `/apps/hub/` から起動できるようにする。
