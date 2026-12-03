# IDX Exchange

IDX Exchange is a React application and Express API for searching California
property listings, viewing listing details, and finding scheduled open houses.
The backend uses parameterized MySQL queries for filters and paginated results.

![IDX Exchange listings page](./listings-screenshot.png)

*The screenshot uses example UI data; a newly initialized development database
is empty until listing data is imported.*

## Technology

Versions below are the package ranges in the lockfiles.

| Area | Technology |
| --- | --- |
| Runtime | Node.js 22 LTS or newer |
| Frontend | React 18.3, React Router 6.30, Vite 6 |
| Backend | Express 4.19, mysql2 3.9 |
| Database | MySQL 8 |
| Backend tests | Jest 30, Supertest 7 |
| Frontend tests | Vitest 5, Testing Library 16, jsdom 31 |

## Local setup

### Prerequisites

Install Node.js 22 or newer, npm, and MySQL 8. The example database settings
below match the application defaults; use your own credentials if needed.

### 1. Create the development database

From the repository root, initialize the included minimal schema:

```sh
mysql -u root -p < backend/sql/schema.sql
```

In Windows PowerShell, run the same MySQL input redirection through `cmd`:

```powershell
cmd /c "mysql -u root -p < backend\sql\schema.sql"
```

This creates the `rets` database and the `rets_property` and `rets_openhouse`
tables required by the API. It contains no listing data, so the listings page
will show an empty result until you import data. The large listing dumps are
not included in this repository; if you have compatible dumps, import them
into the `rets` database after creating the schema.

### 2. Configure and install dependencies

Create `backend/.env` if your MySQL connection differs from the defaults:

```env
PORT=5000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=rets
```

Install each application's dependencies from the repository root:

```sh
cd backend
npm ci
cd ../frontend
npm ci
```

### 3. Start the applications

Start the API in one terminal:

```sh
cd backend
npm run dev
```

Start the frontend in a second terminal:

```sh
cd frontend
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Vite proxies `/api`
requests to the backend at `http://localhost:5000`. Check the API and database
connection at `http://localhost:5000/api/health`.

The property detail page can display a Google map when a Maps Embed API key is
configured. Add the following to `frontend/.env`, restrict the key to your
local development origin, and restart Vite:

```env
REACT_APP_GOOGLE_MAPS_API_KEY=your_key
```

Do not commit API keys.

### 4. Run checks

Run the backend and frontend test suites separately:

```sh
cd backend
npm test
cd ../frontend
npm test
```

Both commands generate coverage reports and enforce at least 70% coverage on
the critical backend route and frontend components. Frontend lint and
production build commands:

```sh
cd frontend
npm run lint
npm run build
```

## Architecture

- `backend/server.js` configures Express, request logging, health checks, and
  the properties API.
- `backend/db.js` creates the MySQL connection pool from environment settings.
- `backend/routes/properties.js` validates request inputs, builds parameterized
  filter predicates, and handles property and open-house lookups.
- `frontend/src/api/` contains the HTTP client.
- `frontend/src/components/` contains the reusable filters, property cards,
  pagination, photo viewers, and map.
- `frontend/src/pages/` contains the listings and property-detail pages.
- `frontend/src/hooks/` contains listing-fetch state and pagination requests.
- `frontend/src/utils/photos.js` parses listing photo data defensively.

The property card navigates to `/property/:id`. The detail page fetches the
property and its open houses separately so that open-house lookup failures can
be shown without hiding the property details.

## API reference

All API responses are JSON. Listing IDs are the `L_ListingID` value (digits
only, up to 255 characters). Database failures return HTTP 500.

### `GET /api/health`

Checks connectivity with a lightweight database query.

Example:

```sh
curl http://localhost:5000/api/health
```

Success (`200`):

```json
{ "status": "ok", "database": "connected" }
```

On a database failure it returns `500` with `status: "error"`,
`database: "disconnected"`, and an error message.

### `GET /api/properties`

Returns a page of matching properties. All filters are optional and can be
combined.

| Query parameter | Meaning |
| --- | --- |
| `city` | Exact city match, case-insensitive and trimmed (1-50 characters) |
| `zipcode` | ZIP code match (1-20 characters) |
| `minPrice` | Inclusive minimum price; non-negative number |
| `maxPrice` | Inclusive maximum price; non-negative number |
| `beds` | Exact bedroom count; non-negative integer |
| `baths` | Exact bathroom count; non-negative number |
| `limit` | Page size from 1 to 100; default `20` |
| `offset` | Number of matching rows to skip; default `0` |
| `sortBy` | `id`, `L_SystemPrice`, `ListingContractDate`, `LM_Int2_3`, or `L_Keyword2`; default `ListingContractDate` |
| `sortOrder` | `ASC` or `DESC`; default `DESC` |

Example request:

```sh
curl "http://localhost:5000/api/properties?city=Irvine&minPrice=300000&beds=3&limit=2&offset=0&sortBy=L_SystemPrice&sortOrder=ASC"
```

Success (`200`):

```json
{
  "total": 1,
  "limit": 2,
  "offset": 0,
  "results": [
    {
      "id": 42,
      "L_ListingID": "1190952876",
      "L_Address": "123 Example Street",
      "L_City": "Irvine",
      "L_State": "CA",
      "L_SystemPrice": 850000,
      "L_Keyword2": 3,
      "LM_Dec_3": 2.5,
      "LM_Int2_3": 1850,
      "L_Photos": "[\"https://images.example/home.jpg\"]"
    }
  ]
}
```

Each result contains the columns available in the database; the example shows
the fields used by the listings card. Invalid, repeated, or unknown query
parameters return `400` with `{ "error": "..." }`. When filters are active,
`total` is the count before pagination. Results are ordered by the requested
column, with `id ASC` as a stable tie-breaker.

### `GET /api/properties/:id`

Returns the first property for the supplied listing ID.

Example:

```sh
curl http://localhost:5000/api/properties/1190952876
```

Success (`200`) returns a property object, for example:

```json
{
  "id": 42,
  "L_ListingID": "1190952876",
  "L_Address": "123 Example Street",
  "L_City": "Irvine",
  "L_State": "CA",
  "L_SystemPrice": 850000,
  "L_Keyword2": 3,
  "LM_Dec_3": 2.5,
  "LM_Int2_3": 1850,
  "L_Photos": "[\"https://images.example/home.jpg\"]"
}
```

Malformed IDs return `400`; a valid ID with no matching property returns
`404` with an error message.

### `GET /api/properties/:id/openhouses`

Returns the listing's open-house records, ordered by date and start time.

Example:

```sh
curl http://localhost:5000/api/properties/1190952876/openhouses
```

Success (`200`), including when a known property has no scheduled events:

```json
[
  {
    "id": 7,
    "L_ListingID": "1190952876",
    "OpenHouseDate": "2026-09-27T00:00:00.000Z",
    "OH_StartTime": "13:30:00",
    "OH_EndTime": "15:30:00",
    "all_data": "{\"OpenHouseRemarks\":\"Please contact the listing agent.\"}"
  }
]
```

An empty result is `200` with `[]`. Malformed IDs return `400`. If neither a
property nor open-house records exist for the ID, the endpoint returns `404`.
Existing open-house records are returned even when their property row is
missing.

## Database schema

The API reads two tables:

| Table | Key columns | Purpose / relationship |
| --- | --- | --- |
| `rets_property` | `id` (primary key), `L_ListingID`, `L_Address`, `L_City`, `L_Zip`, `L_SystemPrice`, `L_Keyword2` (beds), `LM_Dec_3` (baths), `LM_Int2_3` (sq. ft.), `L_Photos` | Listing and detail data; `L_ListingID` is indexed for API lookups. |
| `rets_openhouse` | `id` (primary key), `L_ListingID`, `OpenHouseDate`, `OH_StartTime`, `OH_EndTime`, `all_data` | Open-house records associated by `L_ListingID`. |

The two tables are related by `L_ListingID`; the API does not require a
database foreign-key constraint, allowing it to return open-house records that
outlive a property row. `backend/sql/schema.sql` provides a minimal empty
development schema. Production/imported tables may have additional columns.
`california_sold` is an ancillary data dump and is not queried by the app.

For imported datasets, `backend/sql/property_search_indexes.sql` adds optional
search indexes. It assumes the full imported property table and should be run
only once against that table.

## Known issues and future improvements

- Listing and open-house data dumps are large and excluded from this
  repository. The development schema is empty; provide compatible data to see
  real listings.
- City filtering wraps `L_City` in `LOWER(TRIM(...))`; the generated normalized
  city index in the optional index script is not currently used by that query.
  Update the query and migration together if optimizing city search.
- The Maps Embed API key is optional, but maps require a valid restricted key.
- The API returns all columns from matching property/open-house rows. A
  production deployment should consider selecting only fields needed by each
  response.
- Future improvements include adding representative non-sensitive seed data,
  paginated detail tests, and database-backed integration tests in addition to
  the current mocked-pool route tests.
