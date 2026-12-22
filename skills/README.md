# skills/ — エージェント共通スキルの置き場

このディレクトリは、複製先の Private リポジトリで **エージェント向けスキル（手順書）** を管理するための置き場です。
テンプレート自体にはスキルの実体を入れず、構成規約だけを置きます。全体設計の正本は agent-hub リポジトリの
[docs/skills.md](https://github.com/tia-nn/agent-hub/blob/main/docs/skills.md) を参照してください。

## 構成

スキルごとにディレクトリを分けます。

```text
skills/
└── <skill-name>/
    ├── SKILL.md       # 必須。先頭 frontmatter（name / description）＋手順本文
    ├── scripts/       # 任意。スキルが使うスクリプト
    ├── references/    # 任意。必要時に読む参照資料
    └── assets/        # 任意。テンプレート等の静的ファイル
```

- `<skill-name>` は小文字英数字とハイフンのみ（先頭・末尾のハイフン不可）。frontmatter の `name` と一致させる。
- `description` は「何をするか／いつ使うか」を書く。ランタイムによっては 1 行・短文が推奨されるため、長文にする場合は対象ランタイムで読めるか確認する。
- スキルはエージェントへの実行指示です。変更は diff をレビューしてから取り込む前提で、自動生成・自動更新された内容を無確認で正本にしない。

## 分類と置き場

- このテンプレートから複製した **Private リポジトリ** には、そのリポジトリのロール可視性（`shared` / `secretary` 等）に合う `private_cloud` スキルを置く。ロールが異なるスキルは、リポジトリ自体を分ける。
- `public` な共通スキルは agent-hub 本体の `.agents/skills/` に置く（このテンプレートには実体を入れない）。
- `uncensored` スキルは OpenClaw ローカル専用とし、他環境へ clone しない。`local` は GitHub（Public / Private とも）へ置かない。
- `credential`（API キー・トークン・パスワード等）はスキルに書かない。参照する環境変数名・シークレット保管機構のキー名・専用ヘルパーの使い方だけを書く。
- 手順（Skill）と、よく変わる好み・一覧・記録（Memory / App Records）は分離する。

## 各ランタイムへの配布

正本はこのリポジトリの `skills/<skill-name>/SKILL.md`（frontmatter 含む）です。配布は単方向とし、配布先の写しを直接編集しない。

- **Meta Muse**: agent-hub の `scripts/sync_skills.py` で取り込む。`SKILL.md` は正本への symlink、`skill.yaml` は frontmatter から生成される派生物（正本リポジトリには置かない）。
  このリポジトリ直下で、正本ルート `--source skills` を指定して実行する（`AGENT_HUB_DIR` は `agent-hub` の clone 先パスを指す環境変数）。

  ```bash
  export AGENT_HUB_DIR=~/workspace/agent-hub

  # 事前確認（書き込みなし）
  python3 "$AGENT_HUB_DIR/scripts/sync_skills.py" import \
    --source skills \
    --target ~/workspace/custom-skills \
    --skill <skill-name> \
    --dry-run

  # 取り込み実行
  python3 "$AGENT_HUB_DIR/scripts/sync_skills.py" import \
    --source skills \
    --target ~/workspace/custom-skills \
    --skill <skill-name>

  # ドリフト検証（書き込みなし）
  python3 "$AGENT_HUB_DIR/scripts/sync_skills.py" check \
    --source skills \
    --target ~/workspace/custom-skills \
    --skill <skill-name>
  ```
- **Antigravity**: スキル発見ディレクトリ（`~/.gemini/config/skills/` 等）へスキル単位で symlink する。
- **OpenClaw**: `.agents/skills` 等の読み込みルート配下に置くか、追加ディレクトリ設定でこの `skills/` を指す（実機のバージョン・配置は環境ごとに確認する）。
- **Gemini Tasks**: スキル導入ができないため、常駐エージェントが指示時に必要な範囲をプロンプトへ転記する。`local` / `credential` / `uncensored` の内容は転記しない。
