# 再会帳

まさと専用の振り返りビューア。非公開の Obsidian vault（GitHub）を、スマホのブラウザから直接読んで、
今日の再会・残りのタスク・問い・週次レビュー・投資レポートに整えて見せる。

- このリポジトリには画面のコードだけがある。vault の中身は含まない
- vault は読み取り専用の鍵（fine-grained personal access token、Contents: Read-only、obsidian リポジトリだけ）で読む
- 鍵と読んだ内容は、その端末のブラウザ（localStorage）の中にだけ保存される
- Quote Vault の言葉は vault の `99_System/reflect-app/quotes.json`（週次レビューで更新）から読む
