# 再会帳

まさと専用の振り返りアプリ。非公開の Obsidian vault（GitHub）を、スマホのブラウザから直接読んで、
下メニュー4つ（今日／書く／読む／棚）に整えて見せる。今日＝再会3つ・用語のおさらい・知識カード数枚・期限・新着、書く＝問い｜ネタ｜種｜フレーズ、読む＝知識カード｜用語｜Brain、棚＝タスク｜週次｜投資｜設定（画面内セグメントで切替。旧URL #questions/#library/#tasks 等もそのまま開ける）。

- このリポジトリには画面のコードだけがある。vault の中身は含まない
- vault は fine-grained personal access token（obsidian リポジトリだけ、Contents: Read and write）で読む
- 書くのは `99_System/reflect-app/inbox/` への入力ファイルだけ（問い・問いへの一言・ネタ・種・フレーズ・読了・お気に入り・覚えた）。毎晩 AI が Notion と Obsidian に反映する
- 用語・Brain の本文は vault の `99_System/reflect-app/pages/<ID>.md`（毎晩 Notion から取り込み）を、開いたときに読む
- 鍵と読んだ内容は、その端末のブラウザ（localStorage）の中にだけ保存される
- Quote Vault の言葉は vault の `99_System/reflect-app/quotes.json`（週次レビューで更新）から読む
- 「読む」はカード・用語・Brain の集約。知識カードは vault の `99_System/reflect-app/cards.json`（`06_Thoughts/Cards` から `cards_export.py` で書き出し）を読む。3種とも全文検索・絞り込み（テーマ／出典／分野／ジャンル／状態）・並び替え（新しい順／古い順／名前順／テーマ・分野・ジャンル順／ランダム）に対応
- 今日の再会の引用カードでお気に入りを三段階（★☆☆／★★☆／★★★）で登録・変更できる（2026-12-18追加）。評価は inbox の `quote-fav` イベント（NotionページID付き）として送られ、毎晩 AI が Quote Vault のお気に入り度へ反映する。反映前も端末内の入力を重ねて即時表示・重みに効く。再会の重みは ★★★4倍／★★☆2倍／★☆☆1倍、未設定は最優先（8倍）で優先的に表示される
- 「書く」の種セグメント（2026-12-19追加）でアイデアの種を書ける。評価ではなく新規入力で、inbox の `seed` イベント（title/text/dest=`07_Writing/1_Ideas/`）として送られ、毎晩 AI が Obsidian `07_Writing/1_Ideas/` に種（type: seed / status: seed）として入れる。既存の種一覧は vault の `07_Writing/1_Ideas/*.md` を直接読んで表示する
- 「書く」のフレーズセグメント（2026-12-19追加）で小説に使いたい一文・言い回しを書ける。inbox の `phrase` イベント（title/text/dest=`07_Writing/1_Ideas/フレーズ/`）として送られ、毎晩 AI が Obsidian `07_Writing/1_Ideas/フレーズ/` に1件1ファイル（type: phrase）として入れる。既存のフレーズ一覧は vault の `07_Writing/1_Ideas/フレーズ/*.md` を直接読んで表示し、種一覧には混ぜない
