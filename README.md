# 家計簿アプリ

レシート撮影 → OCRで自動記録し、複数端末で共有しながら収支をグラフで確認できる家計簿PWA。

- フロントエンドのみで完結するSPA(バックエンドサーバー無し)
- データ保存: Google Sheets(取引)+ Google Drive(レシート画像)
- OCR: Google Cloud Vision API
- 認証・共有: Googleアカウントサインイン(共有権限がそのままアクセス制御になる)
- ホスティング: GitHub Pages

## 開発

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # 型チェック + 本番ビルド
```

## 環境変数

`.env.example` をコピーして `.env` を作成し、Google Cloud側で発行した値を設定する。
発行手順は [docs/google-cloud-setup.md](docs/google-cloud-setup.md) を参照。

```bash
cp .env.example .env
```

## デプロイ

`main` ブランチへのpushで `.github/workflows/deploy.yml` がGitHub Pagesへ自動デプロイする。`VITE_GOOGLE_CLIENT_ID` などはリポジトリの Settings → Secrets and variables → Actions に登録すること。
