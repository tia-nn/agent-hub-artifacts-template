# agent-hub-artifacts-template

[agent-hub](https://github.com/tia-nn/agent-hub) の **軽量独立 PWA（`/apps/<app-slug>/`）** のソースコードを継続保守するためのテンプレートリポジトリです。
用途やロールごとに **Private リポジトリとして複製（Use this template）** し、複数の独立 PWA を `apps/<app-slug>/` 配下でまとめて管理・デプロイできます。

- **親基盤リポジトリ**: [tia-nn/agent-hub](https://github.com/tia-nn/agent-hub)
- **Artifacts 設計・API 仕様**: [docs/artifacts.md](https://github.com/tia-nn/agent-hub/blob/main/docs/artifacts.md) / [docs/api-patterns.md](https://github.com/tia-nn/agent-hub/blob/main/docs/api-patterns.md)

## ディレクトリ構成

```text
.
├── AGENTS.md                 # AI エージェント向け開発規約・機密ガードレール
├── apps/
│   └── sample-memo/          # 厳格 CSP・/shared/auth.js・App Records API 対応サンプル PWA
│       ├── index.html
│       ├── app.js
│       ├── style.css
│       ├── manifest.webmanifest
│       ├── sw.js
│       └── icons/
│           ├── icon-192.png
│           └── icon-512.png
└── scripts/
    ├── new_app.py            # apps/<slug>/ に新規 PWA 雛形を生成する CLI
    └── deploy_pwa_api.py     # AWS ログイン不要の PWA バンドル API デプロイ CLI
```

## 使い方

### 1. このテンプレートからリポジトリを作成

GitHub の **Use this template** → **Create a new repository** から、個人用の **Private リポジトリ**（例：`agent-hub-artifacts-private` 等）を作成して clone します。

### 2. 新しい独立 PWA の雛形を作成

```bash
python3 scripts/new_app.py \
  --slug my-tool \
  --title "マイツール" \
  --short-name "マイツール" \
  --description "個人用の軽量ツール PWA"
```

`apps/my-tool/` に `index.html` / `app.js` / `style.css` / `manifest.webmanifest` / `sw.js` / `icons/` が生成されます（スラッグやパスは自動置換されます）。

### 3. 環境変数を設定して API 経由でデプロイ

AWS ログイン不要で、`agent-hub` の PWA バンドル API（`/agent/apps/{slug}/bundle`）へ ZIP 同期デプロイできます。

```bash
export AGENT_HUB_API_BASE_URL="https://<your-api-gateway-domain>"
export AGENT_HUB_API_TOKEN="<deployable_apps 権限を持つ Bearer トークン>"

# apps/my-tool/ を自動で参照してデプロイ（第2引数で別ディレクトリ指定も可）
python3 scripts/deploy_pwa_api.py my-tool

# デプロイ済みファイル一覧を確認
python3 scripts/deploy_pwa_api.py my-tool --list

# デプロイ済みバンドルを削除
python3 scripts/deploy_pwa_api.py my-tool --delete
```

### 4. 管理画面（`/apps/hub/`）へ Artifact を登録

初回のみ管理画面 `/apps/hub/` の「＋ 新規 Artifact」または `POST /agent/artifacts` で以下を登録すると、ランチャーから起動できるようになります。

- `artifact_kind`: `pwa`
- `app_slug`: `my-tool`
- `role_scopes`: 閲覧を許可するロール（例：`["shared"]`、`["secretary"]` 等・必須）

## 含まれているサンプル PWA（`apps/sample-memo`）

- `/shared/auth.js` による Cognito PKCE ログイン連携
- `/web/apps/sample-memo/records` を使ったメモの作成・一覧表示・削除
- 厳格 CSP 準拠（インライン `<script>` なし、`innerHTML` 不使用）
- 独立 `manifest.webmanifest` と Network-First `sw.js`（認証付き API は非キャッシュ）

不要になった場合は `apps/sample-memo/` を削除しても構いません（ただし `scripts/new_app.py` の雛形元として参照するため、独自テンプレートへ差し替えるまで残すことを推奨します）。
