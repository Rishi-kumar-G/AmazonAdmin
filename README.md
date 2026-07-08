# Amazon ML Admin Backend

Simple Node.js backend server with one POST API.

## Run

```bash
npm start
```

The server runs on `http://localhost:3000` by default.

## API

`POST /api`

```json
{
  "img": "image string",
  "source": "source string"
}
```

Only `img` and `source` are accepted, and both must be strings.

`GET /api`

Returns the latest 10 saved rows, newest first.

```json
{
  "count": 1,
  "data": [
    {
      "img": "image string",
      "source": "source string",
      "createdAt": "2026-07-07T05:30:00.000Z"
    }
  ]
}
```

Every successful POST is saved with a timestamp in:

```text
database/data.jsonl
```

Each line is one stored JSON record:

```json
{"img":"image string","source":"source string","createdAt":"2026-07-07T05:30:00.000Z"}
```

Health check:

```bash
GET /health
```
