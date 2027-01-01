---
title: W3C Statement と Web Sustainability Guidelines の見出しを読む
date: 2027-01-01
tags: [技術]
summary: W3C の RSS を購読していて気づいた、仕様以外の文書である W3C Statement について整理した。あわせて、W3C Statement への昇格が提案された Web Sustainability Guidelines (WSG) の見出しをひととおり読み、全体の構成をまとめる。
---

会社の Slack の times チャンネルで、W3C の RSS を購読している。流れてくる記事を眺めているうちに、W3C が発行している文書は Web 標準の仕様だけではないことに気づいた。

去年の RSS のなかで特に気になったのが、Web Sustainability Guidelines (WSG) を W3C Statement にするという提案だった。W3C Statement とは何なのか、WSG には何が書いてあるのか。調べたことを、とりあえずまとめておく。

## W3C が発行する文書の種類

W3C の文書がどういう手続きで発行されるかは、[W3C Process Document](https://www.w3.org/policies/process/) に定められている。この記事では 2025 年 8 月 18 日版を参照した。

Process Document の「6.1. Types of Technical Reports」によると、W3C が発行する技術文書 (Technical Report) は大きく 3 種類に分かれる。

- **Recommendations**: Web の標準となる、規範的な仕様やガイドライン
- **Notes**: 仕様以外の情報をまとめた文書。ユースケースやベストプラクティスなど
- **Registries**: 値やデータの一覧を管理するための文書

それぞれに発行までの段階があり、Recommendation Track、Note Track、Registry Track と呼ばれている。

### Recommendation Track

RSS でよく見かける Working Draft や Candidate Recommendation は、仕様がいまどの段階にあるかを表している。

| 段階 | 略称 | 概要 |
| --- | --- | --- |
| Working Draft | WD | コミュニティのレビューのために公開される草案。最初の版は First Public Working Draft (FPWD) と呼ばれる |
| Candidate Recommendation | CR | Working Group の技術的な要件を満たし、広いレビューを受けた文書。最終レビューと実装経験の収集のために公開される |
| W3C Recommendation | REC | 合意形成を経て、W3C と W3C メンバーの支持を得た仕様。W3C が Web の標準として広く使われることを推奨する |

Candidate Recommendation には、Candidate Recommendation Snapshot (CRS) と Candidate Recommendation Draft (CRD) の 2 つの形がある。Snapshot は特許ポリシー上のレビュー対象になる版で、Draft は次の Snapshot に向けた変更をレビューしてもらうための版だ。

以前は CR と REC のあいだに Proposed Recommendation (PR) という段階があったが、現在の Process Document では廃止された用語として扱われている。

Recommendation になったあとも、後継の仕様に置き換えられた Superseded Recommendation、市場での必要性が薄れた Obsolete Recommendation、W3C が支持を取り下げた Rescinded Recommendation といった状態がある。

### Note Track

仕様ではない文書は Note Track で発行される。

| 段階 | 概要 |
| --- | --- |
| Note Draft | Group Note になる前の草案 |
| Group Note | 正式な標準にすることを意図していない、有用な文書のための安定した参照先 |
| W3C Statement | W3C 全体として支持された Group Note |

Group Note は、Working Group、Interest Group、TAG、AB が発行できる。例として挙げられているのは、仕様を補足する設計原則やユースケース、規範的ではないグッドプラクティスのガイドなどだ。Process Document には、Note は W3C の勧告としての位置づけを持たないと書かれている。特許ポリシーによるライセンスの要件も適用されない。

### Registry Track

Registry は、値の衝突や重複を避けるために、値やデータの一覧を管理する文書だ。Registry Draft、Candidate Registry、W3C Registry という段階があり、それぞれ Working Draft、Candidate Recommendation、Recommendation に相当する。

## W3C Statement とは

今回気になった W3C Statement は、Process Document の「[6.4.3. Elevating Group Notes to W3C Statement status](https://www.w3.org/policies/process/#w3c-statement)」で次のように定義されている。

> A W3C Statement is a Note that has been endorsed by W3C as a whole.

Group Note は発行したグループの文書だが、W3C Statement は W3C 全体が支持した文書ということになる。

Group Note を W3C Statement に昇格させるには、グループは次のことを示す必要がある。

- 文書が広いレビュー (wide review) を受けていること
- W3C Statement としての発行を求めるグループの決定を記録すること
- Note として最初に発行されてから寄せられたすべての issue に、正式に対応していること
- Formal Objection があれば、その内容を公開の文書にすること

これらを満たすと、W3C のチームが Advisory Committee Review を開始する。W3C メンバーの代表が、その文書を W3C Statement として発行するのが適切かどうかをレビューする手続きだ。レビュー期間中は Note を更新できない。

実装可能な技術を定める Note は、W3C Statement にするべきではないとも書かれている。そういう文書は Recommendation Track で進めるべきだからだ。W3C Statement は、仕様ではないけれど W3C として支持を表明したい文書のための枠だと理解した。

## Web Sustainability Guidelines が W3C Statement に提案された

2026 年 12 月 22 日、W3C のニュースに「[Proposal to endorse Web Sustainability Guidelines (WSG) as a W3C Statement](https://www.w3.org/news/2026/proposal-to-endorse-web-sustainability-guidelines-wsg-as-a-w3c-statement/)」という記事が掲載された。Sustainable Web Interest Group が Group Note として発行した WSG を、W3C Statement に進めるという提案だ。

[Web Sustainability Guidelines (WSG)](https://www.w3.org/TR/web-sustainability-guidelines/) は、デジタルプロダクトやサービスをより持続可能にするための推奨事項をまとめたガイドラインだ。Abstract には、地球 (planet)、人 (people)、繁栄 (prosperity) への影響を扱うと書かれている。この 3 つは PPP と略される。

サステナビリティと聞くと二酸化炭素の排出量を思い浮かべるが、WSG が扱う範囲はもっと広い。WSG のいうサステナビリティは、SDGs のそれに近い。

SDGs は環境だけの目標ではない。持続可能な開発には、経済成長、社会の福祉、環境の保護を統合することが必要だという考え方に立っている。WSG は Background の章で、このガイドラインは SDGs の価値観にもとづいていると書いている。地球、人、繁栄という PPP の 3 つも、SDGs の環境、社会、経済に対応していると読める。

違うのは対象と粒度だ。SDGs は国や社会全体に向けた 17 の目標で、WSG はデジタルプロダクトやサービスに対象を絞り、達成基準という実践できる形に落とし込んでいる。WSG には、デジタルの実践を SDGs のターゲットに対応づけるという説明もある。SDGs を Web の現場の言葉に翻訳したものが WSG だと理解した。

## WSG の構成

WSG の見出しをひととおり読んで、全体の構成をまとめた。ガイドラインは 4 つのカテゴリに分かれていて、合計で 71 個ある。それぞれのガイドラインには、達成基準 (Success Criterion) が 1 つ以上ついている。

| カテゴリ | ガイドライン | 達成基準 |
| --- | --- | --- |
| User Experience Design | 17 | 48 |
| Web Development | 16 | 45 |
| Hosting, Infrastructure, and Systems | 12 | 34 |
| Business Strategy and Product Management | 26 | 70 |
| 合計 | 71 | 197 |

数は、執筆時点で GitHub に公開されているエディターズドラフトを数えたものだ。

各ガイドラインは 3 つの層で書かれている。

- **Guideline**: 高いレベルの目標
- **Success Criteria**: 実行可能な形で書かれた達成基準
- **Additional Information**: 達成基準を満たす例や、関連する分野を示すタグ

ガイドラインの下に達成基準が並ぶ構造は、WCAG に近い。

### Introduction

ガイドラインの前に、WSG の位置づけを説明する章がある。

- **Background on WSG**: WSG の背景。国連の持続可能な開発目標 (SDGs) の価値観にもとづいている
- **WSG layers of guidance**: 上に書いた 3 つの層と 4 つのカテゴリの説明
- **Testing and metrics**: テストと計測。サーバーやネットワークの消費電力のデータが不完全であることなど、計測の難しさにも触れている
- **Conformance**: 適合の考え方。適合の主張は任意で、全体への適合は該当する達成基準の 80% を満たすことが条件になっている。グリーンウォッシングを避けるための注意もある
- **Relationships**: WCAG や Ethical Web Principles、GRI など、ほかの文書や標準との関係

Testing and metrics に出てくる「carbon tunnel vision」という言葉が印象に残った。炭素の排出量だけを見て、廃棄物や電子廃棄物、水の使用を見落としてしまうことを指している。

### User Experience Design

UX デザインに関する 17 個のガイドライン。影響の評価から、ユーザーの注意を奪わない設計、メディアやフォントの最適化、テストまでが並ぶ。

1. Identify, assess, disclose, review, and mitigate sustainability impacts（サステナビリティへの影響を特定、評価、開示、見直し、軽減する）
2. Understand user requirements or constraints（ユーザーの要件や制約を理解する）
3. Integrate sustainability into every stage of the ideation process（アイデア出しのすべての段階にサステナビリティを組み込む）
4. Design efficient and streamlined user journeys（効率的で無駄のないユーザージャーニーを設計する）
5. Design to assist and not to distract（気を散らすのではなく、助けるように設計する）
6. Avoid being manipulative or deceptive（操作的、欺瞞的にならない）
7. Make deliverables understandable and reusable（成果物を理解しやすく、再利用できるものにする）
8. Use a design system for interface consistency（インターフェースの一貫性のためにデザインシステムを使う）
9. Optimize media to reduce resource use（メディアを最適化してリソースの使用を減らす）
10. Ensure animation is proportionate and easy to control（アニメーションを適切な量にとどめ、制御しやすくする）
11. Use optimized web typography（最適化された Web タイポグラフィを使う）
12. Avoid unwanted notifications（望まれない通知を避ける）
13. Reduce the impact of downloadable and physical documents（ダウンロードする文書や印刷物の影響を減らす）
14. Involve users early in the project（プロジェクトの早い段階でユーザーを巻き込む）
15. Audit and test for bugs or issues requiring resolution（解決が必要なバグや問題を監査し、テストする）
16. Validate usability through testing and real-world usage（テストと実際の利用を通じてユーザビリティを検証する）
17. Provide cross-platform compatibility support（クロスプラットフォームの互換性を提供する）

ダークパターンやエンゲージメントを狙った設計を避けることが、サステナビリティの文脈で語られているのがおもしろい。

見出しを読んでいて、このカテゴリは WCAG と重なる部分が多そうだと感じた。実際、WSG は付録の Considerations で、User Experience Design のカテゴリ全体をアクセシビリティに関係するものとして挙げている。17 個のガイドラインすべてに Accessibility のタグもついている。わかりやすいナビゲーションを用意する、アニメーションを制御しやすくするといった項目は、アクセシビリティの文脈でもよく聞く話だ。WSG 自身も、WCAG と足並みをそろえていると書いている。それだけに、このカテゴリについて WCAG との違いを考えるのは難しい。

### Web Development

Web 開発に関する 16 個のガイドライン。僕の仕事にいちばん近いカテゴリだ。

1. Set goals based on performance and energy impact（パフォーマンスとエネルギーへの影響にもとづいて目標を定める）
2. Minify and remove unused code（コードを minify し、使われていないコードを取り除く）
3. Modularize bandwidth-heavy components（帯域を多く使うコンポーネントをモジュール化する）
4. Avoid redundancy and duplication in code（コードの冗長さや重複を避ける）
5. Address unsustainable practices in your supply chain as if they were your own（サプライチェーンの持続可能でない慣行を、自分たちのものとして扱う）
6. Ensure code follows good semantic practices（コードをセマンティクスのよい慣行に従わせる）
7. Defer the loading of non-critical resources（重要でないリソースの読み込みを遅らせる）
8. Structure metadata for machine readability（メタデータを機械が読めるように構造化する）
9. Use media queries that support sustainability goals（サステナビリティの目標を支えるメディアクエリを使う）
10. Ensure layouts work for different devices and requirements（さまざまなデバイスや要件でレイアウトが機能するようにする）
11. Use sustainable JavaScript and APIs（持続可能な JavaScript と API を使う）
12. Use dependencies sparingly and maintain them（依存を控えめに使い、メンテナンスする）
13. Include expected and beneficial files（期待されるファイルや有益なファイルを含める）
14. Use the most efficient solution for your service（サービスにとって最も効率のよい解決策を使う）
15. Use the latest stable language version（言語の最新の安定版を使う）
16. Reduce the number and complexity of database queries（データベースクエリの数と複雑さを減らす）

パフォーマンス改善としてふだんやっていることと重なる項目が多い。一方で、サードパーティや依存パッケージを自分たちの責任として扱うという 5 番や 12 番は、パフォーマンスとは別の視点だと感じた。

### Hosting, Infrastructure, and Systems

ホスティングやインフラに関する 12 個のガイドライン。

1. Use sustainable hosting（持続可能なホスティングを使う）
2. Optimize caching and support offline access（キャッシュを最適化し、オフラインでのアクセスをサポートする）
3. Reduce data transfer with compression（圧縮でデータ転送を減らす）
4. Set up necessary error pages and redirection links（必要なエラーページとリダイレクトを用意する）
5. Avoid maintaining unnecessary virtualized environments or containers（不要な仮想環境やコンテナを維持しない）
6. Use automation wisely（自動化を賢く使う）
7. Define the frequency of data refreshes（データを更新する頻度を定める）
8. Back up critical data at routine intervals（重要なデータを定期的にバックアップする）
9. Assess the impact and requirements of data processing（データ処理の影響と要件を評価する）
10. Use Content Delivery Networks (CDNs) when beneficial（有益な場合に CDN を使う）
11. Ensure infrastructure fits project requirements（インフラをプロジェクトの要件に合わせる）
12. Store data according to the needs of users（ユーザーのニーズに応じてデータを保存する）

### Business Strategy and Product Management

事業戦略とプロダクトマネジメントに関する 26 個のガイドライン。4 つのなかで最も数が多い。

1. Implement practices around ethics, sustainability, and responsible data use（倫理、サステナビリティ、責任あるデータ利用の慣行を実践する）
2. Assign a sustainability advocate（サステナビリティの推進役を置く）
3. Inform, raise awareness, and train for sustainability（サステナビリティについて知らせ、意識を高め、トレーニングする）
4. Communicate the environmental impact of user choices（ユーザーの選択が環境に与える影響を伝える）
5. Calculate the environmental impact（環境への影響を算出する）
6. Define clear organizational sustainability goals and metrics（組織としての明確なサステナビリティの目標と指標を定める）
7. Validate web sustainability efforts through external verification（外部の検証で Web サステナビリティの取り組みを確かめる）
8. Ensure transparent sustainability reporting（透明性のあるサステナビリティ報告を行う）
9. Create one or more impact business models（インパクトを生むビジネスモデルを 1 つ以上つくる）
10. Follow a product management and maintenance strategy（プロダクトの管理とメンテナンスの戦略に従う）
11. Implement continuous improvement procedures（継続的な改善の手順を実施する）
12. Document updates and evolutions（更新や変遷を文書化する）
13. Evaluate if a digital product or service is necessary（そのデジタルプロダクトやサービスが必要かどうかを評価する）
14. Work with suppliers to improve sustainability（サプライヤーと協力してサステナビリティを高める）
15. Share economic benefits（経済的な利益を分かち合う）
16. Share decision-making power with affected parties（影響を受ける人々と意思決定の権限を分かち合う）
17. Use Diversity, Equity, Justice, Inclusion (DEJI) practices（多様性、公平性、公正、包摂の慣行を取り入れる）
18. Promote responsible data practices（責任あるデータの慣行を推進する）
19. Establish responsible practices around AI and emerging or disruptive technologies（AI や新興技術、破壊的な技術について責任ある慣行を確立する）
20. Adopt responsible financial practices（責任ある財務の慣行を採用する）
21. Adopt organizational philanthropy practices（組織としてのフィランソロピーの慣行を採用する）
22. Plan for a digital product or service's care and end-of-life（デジタルプロダクトやサービスのケアと終了を計画する）
23. Repair, reuse, refurbish, recycle or reduce e-waste（電子廃棄物を修理、再利用、再生、リサイクル、削減する）
24. Define performance, environmental, and human budgets（パフォーマンス、環境、人に関する予算を定める）
25. Use and contribute to open source（オープンソースを使い、貢献する）
26. Create a business continuity and disaster recovery plan（事業継続と災害復旧の計画をつくる）

生活賃金や意思決定の共有、フィランソロピーまで含まれていて、Web のガイドラインという言葉から想像していた範囲をだいぶ超えている。PPP の people と prosperity にあたる部分なのだと思う。13 番の、そもそもそのプロダクトが必要かどうかを評価するという項目も目を引いた。

### Considerations とそのほか

ガイドラインのあとには、アクセシビリティ、プライバシー、セキュリティに関係するガイドラインを整理した Considerations、用語集の Glossary、謝辞、変更履歴が続く。

補足資料として、各ガイドラインの影響を people、planet、prosperity の 3 つの観点で評価した [WSG Impact Ratings](https://www.w3.org/TR/wsg-ir/) もある。

## 見出しを読んでのまとめ

見出しを読んだだけでも、WSG が扱う範囲の広さはわかった。二酸化炭素の排出量だけでなく、ユーザーへの誠実さ、依存パッケージやサプライヤーとの付き合い方、組織の運営までが、サステナビリティとしてまとめられている。

ただ、見出しだけでは具体的に何をすればいいのかまではわからない。気になったガイドラインは次のあたりだ。仕事に近い Web Development のものが多い。

- Use sustainable JavaScript and APIs
- Use media queries that support sustainability goals
- Structure metadata for machine readability
- Establish responsible practices around AI and emerging or disruptive technologies

WSG が W3C Statement になるかどうかは、Advisory Committee Review の結果しだいだ。RSS で続報を追っていく。
