#!/usr/bin/env python3
"""apps/<app-slug>/ に新しい独立 PWA の雛形を生成する CLI。

使い方:
  python3 scripts/new_app.py --slug my-tool --title "マイツール"
"""

from __future__ import annotations

import argparse
import html
import json
from pathlib import Path
import re
import shutil
import sys

_SLUG_PATTERN = re.compile(r"^[a-z0-9][a-z0-9-]{0,63}$")
_RESERVED_SLUGS = frozenset({"hub"})
_REPO_ROOT = Path(__file__).resolve().parent.parent
_DEFAULT_TEMPLATE = "sample-memo"


def _rewrite_html(path: Path, template_slug: str, slug: str, title: str) -> None:
    content = path.read_text(encoding="utf-8")
    escaped_title = html.escape(title, quote=False)
    content = content.replace(f"/apps/{template_slug}/", f"/apps/{slug}/")
    content = re.sub(r"<title>.*?</title>", f"<title>{escaped_title}</title>", content, count=1)
    content = re.sub(r"<h1>.*?</h1>", f"<h1>{escaped_title}</h1>", content, count=1)
    path.write_text(content, encoding="utf-8")


def _rewrite_manifest(
    path: Path,
    slug: str,
    title: str,
    short_name: str,
    description: str,
) -> None:
    data = json.loads(path.read_text(encoding="utf-8"))
    base_path = f"/apps/{slug}/"
    data["id"] = base_path
    data["name"] = title
    data["short_name"] = short_name
    data["description"] = description
    data["start_url"] = base_path
    data["scope"] = base_path
    for icon in data.get("icons", []):
        src = icon.get("src", "")
        if "/icons/" in src:
            icon_name = src.split("/icons/", 1)[1]
            icon["src"] = f"{base_path}icons/{icon_name}"
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def _rewrite_js_slug(path: Path, template_slug: str, slug: str) -> None:
    content = path.read_text(encoding="utf-8")
    content = content.replace(f'const APP_SLUG = "{template_slug}";', f'const APP_SLUG = "{slug}";')
    content = content.replace(f"/apps/{template_slug}/", f"/apps/{slug}/")
    path.write_text(content, encoding="utf-8")


def main() -> int:
    parser = argparse.ArgumentParser(
        description="apps/<app-slug>/ に agent-hub 準拠の独立 PWA 雛形を生成します"
    )
    parser.add_argument("--slug", required=True, help="新規アプリのスラッグ（小文字英数字とハイフン）")
    parser.add_argument("--title", help="アプリ表示名（省略時は slug を整形して使用）")
    parser.add_argument("--short-name", help="ホーム画面用の短縮名（省略時は --title と同じ）")
    parser.add_argument(
        "--description",
        default="agent-hub 独立 PWA",
        help="manifest.webmanifest の説明文",
    )
    parser.add_argument(
        "--template",
        default=_DEFAULT_TEMPLATE,
        help=f"複製元の雛形アプリ名（既定: {_DEFAULT_TEMPLATE}）",
    )
    args = parser.parse_args()

    slug: str = args.slug.strip()
    if not _SLUG_PATTERN.match(slug):
        print(
            f"エラー: --slug は小文字英数字とハイフン（1〜64文字）で指定してください: {slug}",
            file=sys.stderr,
        )
        return 1

    if slug in _RESERVED_SLUGS:
        print(f"エラー: '{slug}' は予約スラッグのため作成できません。", file=sys.stderr)
        return 1

    template_dir = _REPO_ROOT / "apps" / args.template
    if not template_dir.is_dir():
        print(f"エラー: テンプレートディレクトリが見つかりません: {template_dir}", file=sys.stderr)
        return 1

    target_dir = _REPO_ROOT / "apps" / slug
    if target_dir.exists():
        print(f"エラー: 出力先が既に存在します: {target_dir}", file=sys.stderr)
        return 1

    title = (args.title or slug.replace("-", " ").title()).strip()
    short_name = (args.short_name or title).strip()

    shutil.copytree(template_dir, target_dir)

    index_path = target_dir / "index.html"
    if index_path.is_file():
        _rewrite_html(index_path, args.template, slug, title)

    manifest_path = target_dir / "manifest.webmanifest"
    if manifest_path.is_file():
        _rewrite_manifest(manifest_path, slug, title, short_name, args.description)

    for js_name in ("app.js", "sw.js"):
        js_path = target_dir / js_name
        if js_path.is_file():
            _rewrite_js_slug(js_path, args.template, slug)

    print(f"作成しました: {target_dir}")
    print("")
    print("次のステップ:")
    print(f"  1. {target_dir} 配下を実装・編集")
    print(f"  2. 権限不足（403）時は POST /agent/permission-requests で '{slug}' の")
    print("     deployable_apps / allowed_apps を申請し、/apps/hub/ の「権限」タブで承認")
    print(f"  3. デプロイ: python3 scripts/deploy_pwa_api.py {slug}")
    print("  4. 管理画面 (/apps/hub/) または POST /agent/artifacts で以下を登録:")
    print(
        f'     artifact_kind="pwa", app_slug="{slug}", '
        'role_scopes=["shared"]（shared / secretary / uncensored から選択）'
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
