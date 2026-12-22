# agent-hub-artifacts-template

[agent-hub](https://github.com/tia-nn/agent-hub) の **軽量独立 PWA（`/apps/<app-slug>/`）**、**複数 Markdown＋画像の doc Artifact バンドル（`/apps/_docs/<id>/`）**、および **エージェント向けスキル（`skills/<skill-name>/`）** のソースコードを継続保守するためのテンプレートリポジトリです。
用途やロールごとに **Private リポジトリとして複製（Use this template）** し、複数の独立 PWA やドキュメント一式、スキルをまとめて管理・デプロイできます。

- **親基盤リポジトリ**: [tia-nn/agent-hub](https://github.com/tia-nn/agent-hub)
- **Artifacts 設計**: [docs/artifacts.md](https://github.com/tia-nn/agent-hub/blob/main/docs/artifacts.md)
- **スキル共有設計**: [docs/skills.md](https://github.com/tia-nn/agent-hub/blob/main/docs/skills.md)
- **REST API 仕様・呼び出し例**: [docs/api-spec.md](https://github.com/tia-nn/agent-hub/blob/main/docs/api-spec.md) / [docs/api-patterns.md](https://github.com/tia-nn/agent-hub/blob/main/docs/api-patterns.md)
- **AWS インフラ構成・認証保護**: [docs/infrastructure.md](https://github.com/tia-nn/agent-hub/blob/main/docs/infrastructure.md)

## ディレクトリ構成

```text
.
├── AGENTS.md                 # AI エージェント向け開発規約・データ分類/機密ガードレール
├── apps/
│   └── sample-memo/          # 厳格 CSP・Signed Cookies・/shared/auth.js・App Records API 対応サンプル PWA
│       ├── index.html
│       ├── app.js
│       ├── style.css
│       ├── manifest.webmanifest
│       ├── sw.js
│       └── icons/
│           ├── icon-192.png
│           └── icon-512.png
├── docs/
│   └── sample-doc/           # 複数 Markdown + 画像の doc Artifact バンドル用サンプル
│       └── README.md
├── skills/
│   └── README.md             # スキル別ディレクトリ構成・分類・配布の規約（実体は複製先 Private リポジトリで管理）
└── scripts/
    ├── new_app.py            # apps/<slug>/ に新規 PWA 雛形を生成する CLI
    ├── deploy_pwa_api.py     # AWS ログイン不要の PWA バンドル API デプロイ CLI
    └── deploy_doc_bundle.py  # AWS ログイン不要の doc Artifact バンドルデプロイ CLI
```

## 使い方

### 1. このテンプレートからリポジトリを作成

GitHub の **Use this template** → **Create a new repository** から、個人用の **Private リポジトリ**（例：`agent-hub-artifacts-private` 等）を作成して clone します。

### 2. 独立 PWA を作成・デプロイする（`apps/<slug>/`）

#### (a) 新しい独立 PWA の雛形を作成

```bash
python3 scripts/new_app.py \
  --slug my-tool \
  --title "マイツール" \
  --short-name "マイツール" \
  --description "個人用の軽量ツール PWA"
```

`apps/my-tool/` に `index.html`（`crossorigin="use-credentials"` 付き manifest 参照）/ `app.js` / `style.css` / `manifest.webmanifest` / `sw.js` / `icons/` が生成されます。

#### (b) 環境変数を設定して API 経由でデプロイ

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

> **権限不足（`403`）の場合**: エージェント用トークンに `deployable_apps` / `allowed_apps` が未付与の場合は、`POST /agent/permission-requests` で権限を申請し、管理画面 `/apps/hub/` の **「権限」タブ** で承認してください（承認後、最大約 6 分以内に反映されます）。

#### (c) 管理画面（`/apps/hub/`）へ Artifact を登録

初回のみ管理画面 `/apps/hub/` の「＋ 新規 Artifact」または `POST /agent/artifacts` で以下を登録すると、ランチャーから起動できるようになります。

- `artifact_kind`: `pwa`
- `app_slug`: `my-tool`
- `role_scopes`: 閲覧を許可するロール（`shared` / `secretary` / `uncensored` から 1 件以上・必須。※`coding` は `shared` 扱い）

### 3. 複数 Markdown＋画像の doc Artifact をデプロイする（`docs/<artifact-id>/`）

設計書一式などの `.md` と画像（`.png` / `.jpg` / `.jpeg` / `.webp` / `.gif` / `.svg`）をまとめてデプロイし、管理画面 `/apps/hub/` の目次ツリーから閲覧できます（親 Artifact の `role_scopes` で認可されるため、`deployable_apps` 承認は不要です）。

```bash
# 送信対象とサイズのみ事前確認（API 通信なし）
python3 scripts/deploy_doc_bundle.py sample-doc --dry-run

# 親 doc Artifact を新規作成して docs/sample-doc/ をデプロイ
python3 scripts/deploy_doc_bundle.py sample-doc \
  --create --title "サンプル設計書一式" --role shared

# 既存 doc Artifact のバンドルを更新（第2引数で別ディレクトリ指定も可）
python3 scripts/deploy_doc_bundle.py sample-doc

# 一覧確認 / 削除
python3 scripts/deploy_doc_bundle.py sample-doc --list
python3 scripts/deploy_doc_bundle.py sample-doc --delete
```

### 4. エージェント向けスキルを管理する（`skills/<skill-name>/`）

複製先の Private リポジトリでは、ロール可視性に合うスキルを `skills/<skill-name>/SKILL.md` としてスキル別ディレクトリで管理できます。
構成・命名・分類・各ランタイムへの配布方法は [`skills/README.md`](./skills/README.md) を参照してください。
テンプレート自体にはスキルの実体を入れません（`public` な共通スキルは agent-hub 本体の `.agents/skills/` が正本です）。

## 含まれているサンプル PWA（`apps/sample-memo`）

- CloudFront Signed Cookies 保護対応（`<link rel="manifest" ... crossorigin="use-credentials">`）
- `/shared/auth.js` による Cognito PKCE ログイン・Signed Cookies 自動管理連携
- `/web/apps/sample-memo/records` を使ったメモの作成・一覧表示・削除
- 厳格 CSP 準拠（インライン `<script>` なし、`innerHTML` 不使用）
- 独立 `manifest.webmanifest` と Network-First `sw.js`（認証付き API や `/shared/config.json` は非キャッシュ）

不要になった場合は `apps/sample-memo/` を削除しても構いません（ただし `scripts/new_app.py` の雛形元として参照するため、独自テンプレートへ差し替えるまで残すことを推奨します）。
