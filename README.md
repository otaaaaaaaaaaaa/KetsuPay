# ケツペイ

QRコードを使った、非換金型の独自ポイントサービス。

## 初期仕様
- ポイント単位: 1ケツ
- ログイン: LINE Login（Supabase AuthのカスタムOAuthプロバイダー経由）
- データベース: Supabase
- QRスキャナー: 支払い・送金・ケツ叩きで共通化
- ケツ叩き: 仮想アクション。双方の確認後に1ケツを移動し、同じ組み合わせでは成功後60分間のクールダウンを設ける
- ゲーム: 参加料なし。ポイントを賭けたり、参加者から集めたポイントを勝者へ分配したりしない。報酬を設ける場合は運営からの固定付与方式とする

## LINE Loginの設定

このアプリはSupabase AuthのカスタムOAuthプロバイダー `custom:line` を使用する。LINEのチャネル情報はアプリの環境変数やGitHubには置かず、Supabase Dashboardに登録する。

1. Supabase Dashboardで **Authentication → Sign In / Providers → Custom OAuth Providers** を開く。
2. **New Provider** から **Manual configuration (OAuth2)** を選ぶ。
3. 次の内容で登録する。
   - Provider identifier: `custom:line`
   - Name: `LINE`
   - Client ID: LINE LoginチャネルID
   - Client Secret: LINE Loginチャネルシークレット
   - Authorization URL: `https://access.line.me/oauth2/v2.1/authorize`
   - Token URL: `https://api.line.me/oauth2/v2.1/token`
   - UserInfo URL: `https://api.line.me/oauth2/v2.1/userinfo`
   - Scopes: `profile openid`
   - Allow users without email: ON
   - PKCE: ON（利用可能な場合）
4. Supabase側に表示されるCallback URLをコピーし、LINE DevelopersのLINE Loginチャネル設定にあるCallback URLへ登録する。KetsuPayプロジェクトのCallback URLは通常 `https://lzkpjomxoueesqaxmiho.supabase.co/auth/v1/callback`。
5. Supabase Dashboardの **Authentication → URL Configuration** で、アプリのリダイレクト先として本番URLの `/auth/callback` を許可する。開発時は `http://localhost:3000/auth/callback` も追加する。

LINE Loginのメールアドレス権限は要求しない。ユーザー識別にはLINEの内部ユーザーIDを使用する。

## 開発方針
- ケツは現金ではなく、購入・換金・現金相当品との交換をできない独自ポイントとする。
- 残高は整数で管理する。
- 残高更新はサーバー側のトランザクションで行う。
- 取引履歴は追記型とし、残高の直接編集を避ける。
- QRには短命なランダムトークンのみを含め、残高や個人情報を含めない。
- 秘密鍵・アクセストークン・Supabase service role keyは絶対にGitへ登録しない。
- このリポジトリには秘密情報をコミットしない。

## 開発環境
Node.js 20以上を推奨。

```bash
npm install
npm run dev
```

環境変数は `.env.local.example` を参照。Supabaseの公開可能キーのみをブラウザ用環境変数に設定し、service role keyはサーバー専用にする。

## 注意
公開・運用前に、利用規約、プライバシー、未成年者の利用に関する確認を行う。実際の金銭や換金可能な価値を扱う機能は設けない。
