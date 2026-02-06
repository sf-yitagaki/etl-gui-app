# ETL GUI Application for Snowflake

Snowflake上でGUIベースのETLワークフローを構築・実行できるWebアプリケーションです。
Snowpark Container Services (SPCS) 上で動作します。

## 機能

### データ入力
- Snowflakeテーブルからのデータ読み込み
- データベース/スキーマ/テーブルの選択

### データ変換
- **Filter**: WHERE条件によるフィルタリング
- **Select**: カラム選択・リネーム
- **Sort**: ソート
- **Join**: 複数テーブルの結合 (INNER, LEFT, RIGHT, FULL)
- **Aggregate**: GROUP BY + 集約関数 (COUNT, SUM, AVG, MIN, MAX)
- **Calculated**: 計算カラムの追加
- **Distinct**: 重複除去
- **Limit**: 行数制限
- **Union**: テーブルの結合

### データ出力
- Snowflakeテーブルへの書き込み (CREATE, APPEND, REPLACE)

### ワークフロー管理
- ワークフローの保存・読み込み
- リアルタイムプレビュー
- 生成SQLの確認

## 技術スタック

- **Frontend**: React 18 + TypeScript + React Flow + TailwindCSS
- **Backend**: FastAPI + Snowflake Connector for Python
- **Deploy**: Snowpark Container Services (SPCS)

## ドキュメント

詳細なアーキテクチャとセットアップ手順は `docs/architecture.html` をブラウザで開いてご確認ください。

## クイックスタート

### 前提条件
- Node.js 20+
- Python 3.11+
- Docker Desktop
- Snowflake CLI (`snow`)
- Snowflakeアカウント (SPCS対応リージョン)

### 1. Snowflake環境のセットアップ

```sql
-- setup.sql を実行してデータベース、スキーマ、Compute Pool等を作成
```

### 2. Dockerイメージのビルド

```bash
# linux/amd64向けにビルド
docker build --platform linux/amd64 -t etl-gui-app:latest .
```

### 3. Snowflake Image Registryへのプッシュ

```bash
# Snowflake CLIでレジストリにログイン
snow spcs image-registry login --connection <CONNECTION_NAME>

# イメージにタグを付けてプッシュ
docker tag etl-gui-app:latest <ACCOUNT>.registry.snowflakecomputing.com/<DB>/<SCHEMA>/<REPO>/etl-gui-app:latest
docker push <ACCOUNT>.registry.snowflakecomputing.com/<DB>/<SCHEMA>/<REPO>/etl-gui-app:latest
```

### 4. SPCSサービスの作成

```sql
CREATE SERVICE <DB>.<SCHEMA>.ETL_GUI_SERVICE
  IN COMPUTE POOL <COMPUTE_POOL>
  FROM SPECIFICATION $$
spec:
  containers:
    - name: etl-gui
      image: /<db>/<schema>/<repo>/etl-gui-app:latest
      resources:
        requests:
          memory: 2G
          cpu: 1
        limits:
          memory: 4G
          cpu: 2
  endpoints:
    - name: app
      port: 80
      public: true
$$;
```

### 5. アプリケーションへのアクセス

```sql
-- エンドポイントURLを確認
SHOW ENDPOINTS IN SERVICE <DB>.<SCHEMA>.ETL_GUI_SERVICE;
```

## ローカル開発

### バックエンド起動
```bash
cd backend
poetry install
SNOWFLAKE_ACCOUNT=xxx SNOWFLAKE_USER=xxx SNOWFLAKE_PASSWORD=xxx python -m uvicorn main:app --reload
```

### フロントエンド起動
```bash
cd frontend
npm install
npm run dev
```

## プロジェクト構成

```
SPCS_GUI_APP/
├── backend/
│   ├── app/
│   │   ├── api/          # APIエンドポイント
│   │   ├── core/         # 設定・DB接続
│   │   ├── models/       # Pydanticモデル
│   │   └── services/     # ビジネスロジック
│   ├── main.py
│   └── pyproject.toml
├── frontend/
│   ├── src/
│   │   ├── components/   # Reactコンポーネント
│   │   ├── store/        # Zustand状態管理
│   │   ├── types/        # TypeScript型定義
│   │   └── utils/        # APIユーティリティ
│   ├── package.json
│   └── vite.config.ts
├── docs/
│   └── architecture.html # アーキテクチャ図・セットアップガイド
├── Dockerfile
├── nginx.conf
├── setup.sql             # Snowflakeセットアップスクリプト
└── start.sh              # コンテナ起動スクリプト
```

## ライセンス

MIT License
