---
title: Cloudflare だけで独自ドメインのメールを Gmail で送受信できるようにした
date: 2027-01-02
tags: [技術]
summary: 独自ドメインのメールを、受信は Cloudflare Email Routing、送信は Cloudflare Email Service の SMTP を使って Gmail で送受信できるようにした。Terraform での設定、Gmail に入れる SMTP の値、つまずいた点、SPF / DKIM / DMARC の確認結果をまとめる。
---

独自ドメインのメールアドレス (`mail@example.com`) を、Gmail で受信して、Gmail から送信できるようにした。受信には Cloudflare Email Routing を、送信には Cloudflare Email Service の SMTP を使っている。ドメインの DNS を Cloudflare で管理していれば、Cloudflare と Gmail だけで完結する。

Gmail の「他のメールアドレスを追加」に `smtp.gmail.com` を設定する方法は、よく紹介されている。一方で、Cloudflare の SMTP を設定する方法はあまり見かけなかった。つまずいた点も多かったので、作業の記録として残しておく。

## なぜ Cloudflare の SMTP にしたのか

`smtp.gmail.com` ではなく Cloudflare の SMTP にした理由は 2 つある。どちらも、今回 `smtp.gmail.com` の経路を試して確かめたわけではなく、事前に調べた範囲での懸念だ。

1 つ目は、個人の Gmail アドレスが相手に見えてしまうかもしれないことだ。`smtp.gmail.com` 経由だと、実際に送信するのは Gmail のサーバーになる。差出人の表示は独自ドメインのアドレスになっても、メールのヘッダーには個人の Gmail アドレスが残ることがあるらしい。運営者の個人アドレスを知られたくない用途なので、その可能性は避けたかった。

2 つ目は、迷惑メールとして扱われやすくなるかもしれないことだ。送信元が Gmail のサーバーになると、独自ドメインとしての認証 (SPF と DKIM) が揃わないおそれがある。SPF は `include:_spf.google.com` を足せば対応できそうだが、DKIM の署名は独自ドメインのものにはならないはずだ。

## 全体の構成

受信と送信で、Cloudflare の別の機能を使う。

|  | 使う機能 | やること |
| --- | --- | --- |
| 受信 | Email Routing | `example.com` 宛てのメールを Gmail に転送する |
| 送信 | Email Service の SMTP | Gmail の「他のメールアドレスを追加」に設定する |

Email Routing は受信したメールを転送するだけの機能で、メールボックスは持たない。届いたメールは Gmail の受信トレイに入り、返信するときに差出人を `mail@example.com` に切り替える、という使い方になる。

送信に使う Email Service の Email Sending は、執筆時点のドキュメントでは Beta と表示されている。料金にも注意が必要だ。Workers Free プランで送れるのは、アカウントで確認済みの宛先アドレスだけになる。任意の相手に送るには Workers Paid プランが必要で、月に 3,000 通までが含まれ、それを超えると 1,000 通あたり $0.35 かかる。

僕は Workers Paid プランを使っているので、Gmail から任意の相手に送信できている。

## Email Routing で受信する

Email Routing は、Terraform の Cloudflare provider (v5) で管理している。使ったリソースは次の 3 つだ。

- `cloudflare_email_routing_dns`: Email Routing を有効にして、必要な DNS レコードを追加する
- `cloudflare_email_routing_address`: 転送先のアドレス (Gmail のアドレス) を登録する
- `cloudflare_email_routing_rule`: `mail@example.com` 宛てのメールを転送先に送るルールを作る

```hcl
# Email Routing を有効にし、受信に必要な DNS レコード (MX / SPF) を追加する
resource "cloudflare_email_routing_dns" "this" {
  zone_id = var.zone_id
}

# 転送先 (自分の Gmail アドレス)。アカウント単位で登録し、確認メールで承認する
resource "cloudflare_email_routing_address" "me" {
  account_id = var.account_id
  email      = var.forward_to
}

# mail@example.com 宛てを転送する
resource "cloudflare_email_routing_rule" "mail" {
  zone_id = var.zone_id
  name    = "mail@example.com を転送"
  enabled = true

  matchers = [{
    type  = "literal"
    field = "to"
    value = "mail@example.com"
  }]

  actions = [{
    type  = "forward"
    value = [cloudflare_email_routing_address.me.email]
  }]

  depends_on = [cloudflare_email_routing_dns.this]
}
```

ダッシュボードですでに Email Routing を有効にしてある場合は、apply の前に `terraform import` で既存の設定を取り込んでおく。

ここでつまずいた点が 3 つあった。

### ルートドメインでは name を指定しない

`cloudflare_email_routing_dns` に `name` でルートドメインを指定したところ、422 エラーになった。エラーメッセージは `must be a subdomains of ...` というものだ。`name` はサブドメインで受信するときのための引数で、ルートドメインで受信する場合は指定しなくてよい。`name` を外したら解決した。

### 転送先アドレスは確認するまで使えない

`cloudflare_email_routing_address` で転送先を登録すると、そのアドレスに確認メールが届く。メールのリンクを開くまで、そのアドレスは転送先として使えない。

そのため、1 回目の `terraform apply` はルールの作成で `Destination address is not verified` というエラーになって失敗する。確認メールのリンクを開いてから、もう一度 apply すると通る。

### API トークンに必要な権限

Terraform に渡す API トークンには、次の権限が必要だった。

| 対象 | 権限 |
| --- | --- |
| アカウント | Email Routing Addresses: Edit |
| ゾーン | Email Routing Rules: Edit |
| ゾーン | Zone Settings: Edit |
| ゾーン | DNS: Edit |

転送先アドレスはアカウントに紐づき、ルールと DNS レコードはゾーンに紐づくので、両方の権限がいる。

## Gmail に Cloudflare の SMTP を設定する

### 前提

送信するドメインが、Email Service の Email Sending に登録 (オンボード) されている必要がある。僕の場合は、アプリから認証コードのメールを送る用途ですでに登録してあったので、今回は登録の作業をしていない。手順は[公式ドキュメント](https://developers.cloudflare.com/email-service/configuration/domains/)を見てほしい。ドキュメントによると、登録すると `cf-bounce` サブドメインに SPF と DKIM のレコードが自動で追加される。

もうひとつ、SMTP のパスワードとして使う API トークンを用意する。権限は「Email Sending: Edit」だけでよい。

### Gmail に入れる値

Gmail の設定の「アカウントとインポート」にある「他のメールアドレスを追加」から、`mail@example.com` を追加する。SMTP サーバーの画面では、次の値を入れる。

| 項目 | 値 |
| --- | --- |
| SMTP サーバー | `smtp.mx.cloudflare.net` |
| ポート | 465 |
| ユーザー名 | `api_token` |
| パスワード | 「Email Sending: Edit」権限の API トークン |
| 接続 | SSL |

ユーザー名の `api_token` は、トークンの値ではなく、この文字列をそのまま入れる。

「エイリアスとして扱います」のチェックは外した。

値を入れて進むと、Gmail は `mail@example.com` 宛てに確認コードのメールを送る。このメールは Email Routing 経由で Gmail に届くので、届いたコードを入力すれば追加が完了する。受信の設定を先に済ませておく必要があるのは、このためだ。

設定後、差出人を `mail@example.com` にしてメールを送信できることを確認した。

### Gmail が自動で入れる値では送信できない

いちばんつまずいたのがここだ。アドレスを入力すると、Gmail はドメインの MX レコードを見て、SMTP サーバーに MX レコードにある `route3.mx.cloudflare.net`、ポートに 587 を自動で入れてくる。

この `route3.mx.cloudflare.net` は Email Routing の受信用のサーバーで、送信には使えない。サーバー名を `smtp.mx.cloudflare.net` に書き換える必要がある。

ポートも 587 のままでは送信できない。Cloudflare の SMTP は 465 番ポートの暗黙的な TLS だけに対応していて、STARTTLS には対応していない。Gmail の画面では、ポートを 465 に変えて、接続を「SSL」にする。

### 届いたメールのヘッダーを確認する

別のドメインのアドレス宛てにテストメールを送り、受信側でヘッダーを確認した。認証の結果は次のとおり (ドメインを置き換えて、必要な部分だけ抜き出している)。

```
Authentication-Results: mx.example.net;
  dkim=pass header.d=example.com header.s=cf-bounce;
  dkim=pass header.d=cloudflare-email.net header.s=cf2024-1;
  spf=pass smtp.mailfrom=bounces@cf-bounce.example.com;
  dmarc=pass (policy=reject) header.from=example.com
```

DKIM は、独自ドメインの署名 (セレクタは `cf-bounce`) と、cloudflare-email.net の署名の 2 つが付いていて、どちらも pass になっている。SPF は、エンベロープの送信元である `cf-bounce.example.com` で pass だ。DMARC も、ポリシーが reject の状態で pass している。独自ドメインとしての認証は揃っていた。

Gmail のアドレスが残っていないかも確認した。ヘッダーには、Gmail のサーバーを経由した記録 (`Received` や `X-Gmail-Original-Message-ID`) は残っている。ただ、送信に使った Gmail のアドレスそのものは、ヘッダーのどこにも含まれていなかった。Gmail から送ったことはわかるが、どのアドレスから送ったかはわからない、という状態だ。

### 送信の制限

ドキュメントによると、1 通あたりの宛先は To、Cc、Bcc を合わせて 50 件まで、メッセージのサイズは添付を含めて 25 MiB までだ。1 日あたりの送信数にも上限がある。新しいアカウントは控えめな上限から始まり、送信の実績に応じて引き上げられるとのことで、具体的な数は書かれていない。上限に達すると、SMTP では `451 4.7.1` が返る。

個人のメールを Gmail から送るくらいの使い方なら、気にしなくてよさそうだ。

## Gmail の「他のメールアドレスから送信」は終了しない

この構成を調べていると、「Gmail の他のメールアドレスからの送信は 2027 年 1 月に終了する」という情報が出てくる。これは古い情報だ。

Google は当初、サードパーティのアドレスを差出人にする機能、POP での受信、Gmailify の 3 つを 2027 年 1 月に終了すると告知していた。その後、2026 年 12 月 16 日に[英語版のヘルプ](https://support.google.com/mail/answer/17101213?hl=en)が更新され、差出人の機能は残ることが明記された。終了するのは、Web 版の Gmail での Gmailify と、POP での受信 (他のアカウントのメールを確認) の 2 つだけだ。

注意したいのは、[日本語版のヘルプ](https://support.google.com/mail/answer/17101213?hl=ja)だ。2026 年 12 月の時点では、サードパーティのアドレスからの送信も 2027 年 1 月に終了する、という古い記載のままだった。日本語で調べると終了するように読めるので、英語版を見たほうがよい。

今回の構成は、受信が転送で、送信が差出人の機能なので、どちらも終了の対象ではない。

## まとめ

Cloudflare の Email Routing と Email Service の SMTP を組み合わせて、独自ドメインのメールを Gmail で送受信できるようになった。つまずいた点をまとめると次のとおりだ。

- ルートドメインで受信するなら、`cloudflare_email_routing_dns` に `name` を指定しない
- 転送先アドレスは、確認メールのリンクを開いてからもう一度 apply する
- Gmail が自動で入れる SMTP サーバーとポートは、`smtp.mx.cloudflare.net` と 465 に書き換える
- ユーザー名は `api_token`、パスワードは API トークン

届いたメールのヘッダーでは、SPF、DKIM、DMARC がすべて独自ドメインで pass になっていて、Gmail のアドレスも残っていなかった。`smtp.gmail.com` を避ける理由として挙げた 2 つの懸念は、この構成では起きていないことを確認できた。

## 参考にしたページ

- [Cloudflare Email Service: SMTP での送信](https://developers.cloudflare.com/email-service/examples/email-sending/smtp/)
- [Cloudflare Email Service: ドメインの登録と DNS レコード](https://developers.cloudflare.com/email-service/configuration/domains/)
- [Cloudflare Email Service: 上限](https://developers.cloudflare.com/email-service/platform/limits/)
- [Cloudflare Email Service: 料金](https://developers.cloudflare.com/email-service/platform/pricing/)
- [Gmail ヘルプ (英語版): サードパーティのメールアカウントのサポートの変更](https://support.google.com/mail/answer/17101213?hl=en)
- [Gmail ヘルプ (日本語版): サードパーティのメールアカウントのサポートの変更](https://support.google.com/mail/answer/17101213?hl=ja)
- [Gmail コミュニティ: 「Send mail as」は残るという案内](https://support.google.com/mail/community-guide/481710170/send-mail-as-for-third-party-accounts-is-staying-in-gmail-pop-gmailify-still-retiring-jan-2027?hl=en)
