# Google Cloud / GitHub 事前準備手順

このアプリはバックエンドサーバーを持たず、ユーザーのGoogleアカウント権限で直接
Google Sheets / Drive / Cloud Vision APIを呼び出す構成のため、以下の設定は
ユーザー(Googleアカウントの所有者)自身が行う必要があります。完了したら、
発行された値をClaudeに共有してください(`.env`への設定を行います)。

## 1. Google Cloudプロジェクトの作成

1. https://console.cloud.google.com/ にアクセスし、新規プロジェクトを作成(例: `kakeibo-app`)
2. 上部の検索バーから以下のAPIを検索し、それぞれ「有効にする」
   - Google Sheets API
   - Google Drive API
   - Cloud Vision API(有効化には請求先アカウントの紐付けが必要です。無料枠内では課金は発生しませんが、請求先アカウント自体の登録は必須です)

## 2. OAuth同意画面 + クライアントID

1. 「APIとサービス」→「OAuth同意画面」で、User Type: 外部 を選択して設定(アプリ名・サポートメール等)
2. スコープに以下を追加:
   - `.../auth/drive.file`
   - `.../auth/spreadsheets`
3. テストユーザーに、このアプリを使わせたい全員のGoogleアカウントを追加(公開審査を受けない限りテストユーザー以外はログインできません)
4. 「認証情報」→「認証情報を作成」→「OAuthクライアントID」→ アプリケーションの種類: ウェブアプリケーション
5. 「承認済みのJavaScript生成元」に以下を追加:
   - `http://localhost:5173`(開発用)
   - `https://TEPPEI-SYSTEM.github.io`(GitHub Pages公開後のURL)
6. 発行された「クライアントID」を控える → `.env` の `VITE_GOOGLE_CLIENT_ID`

## 3. Cloud Vision APIキー

1. 「認証情報を作成」→「APIキー」を発行
2. 発行したキーの「アプリケーションの制限」を「HTTPリファラー」にし、開発用(`http://localhost:5173/*`)と本番用(`https://<GitHubユーザー名>.github.io/*`)を登録
3. 「APIの制限」で Cloud Vision API のみに絞る
4. 発行された値を控える → `.env` の `VITE_VISION_API_KEY`

## 4. データ保存先の準備

1. Google Sheetsで新規スプレッドシートを作成し、1行目に見出しを入力:
   `id | date | type | category | amount | memo | store_name | receipt_drive_file_id | created_at | device`
2. URLの `/d/` と `/edit` の間の文字列を控える → `.env` の `VITE_SPREADSHEET_ID`
3. Google Driveでレシート画像用の新規フォルダを作成
4. フォルダを開いたときのURL末尾のIDを控える → `.env` の `VITE_DRIVE_FOLDER_ID`

## 5. 共有設定(= アクセス制御)

1. 上記スプレッドシートとDriveフォルダの両方を、利用を許可する各Googleアカウントに
   「編集者」権限で共有する
2. 共有していないアカウントはサインインできてもAPI呼び出しが失敗するため、
   これがそのままアクセス制御になる

## 6. GitHubリポジトリ + Pages

1. GitHubで新規リポジトリを **Public** で作成
   (GitHub PagesはFreeプランではPublicリポジトリのみ対応のため。
   ソースコードは公開されるが、APIキーや家計簿データはリポジトリに含まれない
   ―― APIキーはリファラー制限、データへのアクセス制御はGoogle Sheets/Driveの
   共有設定側で行う構成のため、Publicで問題ない)
   既にPrivateで作成済みの場合は Settings → General → Danger Zone →
   Change visibility → Public で変更する
2. ローカルの `E:\KakeiboApp` を作成したリポジトリにpush
3. リポジトリの Settings → Pages → Source を「GitHub Actions」に設定
4. Settings → Secrets and variables → Actions →「Secrets」タブの
   **Repository secrets**(Environment secretsではない)に以下を登録
   (`.github/workflows/deploy.yml` の `build` ジョブがビルド時に使用する。
   `build` ジョブはEnvironmentを指定していないため、Environment secretsに
   登録しても参照できない点に注意):
   - `VITE_GOOGLE_CLIENT_ID`
   - `VITE_VISION_API_KEY`
   - `VITE_SPREADSHEET_ID`
   - `VITE_DRIVE_FOLDER_ID`
5. `main` ブランチにpushすると自動でビルド・デプロイされる

## 完了後

控えた4つの値をClaudeに共有してください。ローカルの `.env` に設定し、
Phase 2(Googleサインイン + Sheets/Drive連携)の実装・動作確認に進みます。
