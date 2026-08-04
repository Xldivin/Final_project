# Smart Stock Flow

Smart Stock Flow is an AI-powered demand forecasting and smart inventory reordering system. The project has three main parts:

- `smart-stock-flow-be` - Laravel backend API
- `smart-stock-flow-fe` - React + TypeScript frontend
- `ai` - Python FastAPI AI forecasting service

## macOS Requirements

Install these tools before running the system on macOS:

| Tool | Required / Recommended Version | Purpose |
| --- | --- | --- |
| PHP | `8.2+` | Runs the Laravel backend |
| Composer | Latest stable | Installs Laravel/PHP dependencies |
| Node.js | `20 LTS` or `22` | Runs the React frontend |
| npm | Comes with Node.js | Installs frontend packages |
| TypeScript | `^5.8.3` | Frontend language support |
| React | `18.3.1` | Frontend UI framework |
| Vite | `5.4.19` | Frontend dev server/build tool |
| Python | `3.10+`, recommended `3.11` | Runs the AI service |
| PostgreSQL | Recommended `15` or `16` | Main application database |

Install common tools with Homebrew:

```bash
brew install php composer node postgresql@16 python@3.11
brew services start postgresql@16
```

Check versions:

```bash
php -v
composer -V
node -v
npm -v
python3.11 --version
psql --version
```

## PostgreSQL Setup

Create the database:

```bash
createdb smart_stock_flow
```

The backend uses PostgreSQL. In `smart-stock-flow-be/.env`, configure:

```env
DB_CONNECTION=pgsql
DB_HOST=127.0.0.1
DB_PORT=5432
DB_DATABASE=smart_stock_flow
DB_USERNAME=postgres
DB_PASSWORD=12345
```

On macOS, if your PostgreSQL user is your Mac username instead of `postgres`, update the values:

```env
DB_USERNAME=your_mac_username
DB_PASSWORD=
```

Make sure PHP has PostgreSQL extensions enabled:

```bash
php -m | grep pgsql
```

You should see:

```bash
pdo_pgsql
pgsql
```

## Backend Setup

```bash
cd smart-stock-flow-be
composer install
cp .env.example .env
php artisan key:generate
```

Update `smart-stock-flow-be/.env`:

```env
APP_URL=http://127.0.0.1:8000

DB_CONNECTION=pgsql
DB_HOST=127.0.0.1
DB_PORT=5432
DB_DATABASE=smart_stock_flow
DB_USERNAME=postgres
DB_PASSWORD=12345

AI_SERVICE_URL=http://127.0.0.1:8100

SESSION_DRIVER=file
CACHE_DRIVER=file
```

Run migrations and seeders:

```bash
php artisan migrate --seed
```

Start the backend:

```bash
php artisan serve
```

Backend URL:

```text
http://127.0.0.1:8000
```

## Frontend Setup

```bash
cd smart-stock-flow-fe
npm install
```

Create `smart-stock-flow-fe/.env` if it does not exist:

```env
VITE_API_URL=http://127.0.0.1:8000/api
```

Start the frontend:

```bash
npm run dev
```

Frontend URL:

```text
http://localhost:8080
```

## AI Service Setup

```bash
cd ai
python3.11 -m venv .venv
source .venv/bin/activate
pip install --upgrade pip
pip install -r requirements.txt
pip install -e .
```

Start the AI service:

```bash
python -m uvicorn app.main:app --reload --port 8100
```

AI service URL:

```text
http://127.0.0.1:8100
```

Useful AI endpoints:

```text
GET  /health
POST /train
GET  /metrics
POST /forecast
POST /smart-reorder
```

## Startup Order

Start the system in this order:

1. Start PostgreSQL.
2. Start the AI service on port `8100`.
3. Start the Laravel backend on port `8000`.
4. Start the React frontend on port `8080`.

Then open:

```text
http://localhost:8080
```

## Common Commands

Backend:

```bash
cd smart-stock-flow-be
php artisan migrate
php artisan migrate:fresh --seed
php artisan serve
```

Frontend:

```bash
cd smart-stock-flow-fe
npm run dev
npm run build
```

AI:

```bash
cd ai
source .venv/bin/activate
python -m smart_stock_ai.training.train
python -m uvicorn app.main:app --reload --port 8100
```

## Notes

- The frontend should call only the Laravel backend.
- The Laravel backend communicates with the AI service through `AI_SERVICE_URL`.
- PostgreSQL must be running before running migrations or using the backend.
- If the AI service is not running, forecasting and model training features will fail.
