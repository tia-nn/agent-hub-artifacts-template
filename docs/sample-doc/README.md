# サンプルドキュメント一式（doc Artifact バンドル）

複数 Markdown ファイルと画像（`.png` / `.jpg` / `.jpeg` / `.webp` / `.gif` / `.svg`）をまとめて `doc` Artifact としてデプロイするためのサンプルディレクトリです。

## デプロイ例

```bash
# 送信内容の確認（dry-run）
python3 scripts/deploy_doc_bundle.py sample-doc --dry-run

# 親 doc Artifact を新規作成してデプロイ（deployable_apps 承認不要・role_scopes で認可）
python3 scripts/deploy_doc_bundle.py sample-doc \
  --create --title "サンプル設計書一式" --role shared
```

## 閲覧時の挙動（`/apps/hub/`）

- ディレクトリ階層が目次のツリーとして表示されます。
- Markdown 内の相対パス画像は `/apps/_docs/<artifact-id>/...` へ解決され、CloudFront Signed Cookies 付きで描画されます。
- 相対リンクは同一 Artifact 内の別 Markdown ファイルへ遷移します。
