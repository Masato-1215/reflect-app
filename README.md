# 再会帳

まさと専用の振り返りアプリ。非公開の Obsidian vault（GitHub）を、スマホのブラウザから直接読んで、
下メニュー4つ（今日／書く／読む／棚）に整えて見せる。今日＝再会3つ・用語のおさらい・期限・新着、書く＝問い｜ネタ｜種｜フレーズ、読む＝用語｜Brain、棚＝タスク｜週次｜投資｜設定（画面内セグメントで切替。旧URL #questions/#library/#tasks 等もそのまま開ける）。

- このリポジトリには画面のコードだけがある。vault の中身は含まない
- vault は fine-grained personal access token（obsidian リポジトリだけ、Contents: Read and write）で読む
- 書くのは `99_System/reflect-app/inbox/` への入力ファイルだけ（問い・問いへの一言・ネタ・ネタの修正・種・フレーズ・読了・お気に入り・覚えた）。毎晩 AI が Notion と Obsidian に反映する
- 用語・Brain の本文は vault の `99_System/reflect-app/pages/<ID>.md`（毎晩 Notion から取り込み）を、開いたときに読む
- 鍵と読んだ内容は、その端末のブラウザ（localStorage）の中にだけ保存される
- Quote Vault の言葉は vault の `99_System/reflect-app/quotes.json`（週次レビューで更新）から読む
- 「読む」は用語・Brain の集約。2種とも全文検索・絞り込み・並び替えに対応
- 今日の再会の引用カードでお気に入りを三段階（★☆☆／★★☆／★★★）で登録・変更できる（2026-12-18追加）。評価は inbox の `quote-fav` イベント（NotionページID付き）として送られ、毎晩 AI が Quote Vault のお気に入り度へ反映する。反映前も端末内の入力を重ねて即時表示・重みに効く。再会の重みは ★★★4倍／★★☆2倍／★☆☆1倍、未設定は最優先（8倍）で優先的に表示される
- ネタは開いた画面の「修正する」から種類・タイトル・話・使いどころを直せる（2027-01-01追加）。inbox の `neta-edit` イベント（修正前の内容 `base` 付き）として送られ、毎晩 vault の `06_Thoughts/Neta/` のノートへ反映する。反映前も端末内の入力を重ねて即時表示する。Obsidian 側でも直されていたら Obsidian 側を残す
- 「書く」の種セグメント（2026-12-19追加）でアイデアの種を書ける。評価ではなく新規入力で、inbox の `seed` イベント（title/text/dest=`07_Writing/1_Ideas/`）として送られ、毎晩 AI が Obsidian `07_Writing/1_Ideas/` に種（type: seed / status: seed）として入れる。既存の種一覧は vault の `07_Writing/1_Ideas/*.md` を直接読んで表示する
- 「書く」のフレーズセグメント（2026-12-19追加）で小説に使いたい一文・言い回しを書ける。inbox の `phrase` イベント（title/text/dest=`07_Writing/1_Ideas/フレーズ/`）として送られ、毎晩 AI が Obsidian `07_Writing/1_Ideas/フレーズ/` に1件1ファイル（type: phrase）として入れる。既存のフレーズ一覧は vault の `07_Writing/1_Ideas/フレーズ/*.md` を直接読んで表示し、種一覧には混ぜない
