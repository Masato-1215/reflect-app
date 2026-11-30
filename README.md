# 再会帳

まさと専用の振り返りアプリ。非公開の Obsidian vault（GitHub）を、スマホのブラウザから直接読んで、
今日の再会・残りのタスク・問い・週次レビュー・投資レポート・用語・Brain Vault に整えて見せる。

- このリポジトリには画面のコードだけがある。vault の中身は含まない
- vault は fine-grained personal access token（obsidian リポジトリだけ、Contents: Read and write）で読む
- 書くのは `99_System/reflect-app/inbox/` への入力ファイルだけ（問い・問いへの一言・読了・お気に入り・覚えた）。毎晩 AI が Notion と Obsidian に反映する
- 用語・Brain の本文は vault の `99_System/reflect-app/pages/<ID>.md`（毎晩 Notion から取り込み）を、開いたときに読む
- 鍵と読んだ内容は、その端末のブラウザ（localStorage）の中にだけ保存される
- Quote Vault の言葉は vault の `99_System/reflect-app/quotes.json`（週次レビューで更新）から読む
