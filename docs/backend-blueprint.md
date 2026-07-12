# Backend Blueprint — Fase 2 (Product REST Service)

Module dependency graph and HTTP-method-to-function relations for `/backend`
as of Fase 2. Source of truth for code is the files themselves; this is a
navigation aid.

## Module dependency graph

```mermaid
graph TB
  server["server.js<br/>express app, cors, json"]
  db["db.js<br/>connectDB()"]
  routes["routes/products.js<br/>productsRouter, metaRouter"]
  ctrl["controllers/productController.js<br/>6 handlers"]
  model["models/Product.js<br/>Product schema"]
  slug["utils/slug.js<br/>generateSlug(), slugify()"]
  mongo[("MongoDB<br/>nineteen_shop")]
  tests["tests/*.test.js<br/>Supertest + mongodb-memory-server"]

  server -->|"connectDB()"| db
  server -->|"mounts /api/products, /api/meta"| routes
  routes -->|"5 routes"| ctrl
  routes -->|"1 route"| ctrl
  ctrl -->|"find/create/findOneAndUpdate/findOneAndDelete/distinct"| model
  ctrl -->|"generateSlug(name)"| slug
  db -->|"mongoose.connect(MONGO_URI)"| mongo
  model -->|"queries"| mongo
  tests -.->|"imports exported app<br/>(require.main guard skips listen/connectDB)"| server
```

## HTTP method → handler → data-layer relations

| Method | Path                  | Router          | Handler               | Model / util calls                                                  | Success | Errors        |
|--------|------------------------|-----------------|------------------------|-----------------------------------------------------------------------|---------|----------------|
| GET    | `/api/products`        | `productsRouter` | `getProducts`          | `Product.find(filter).sort({isFeatured, ...})`                        | 200     | 500            |
| GET    | `/api/products/:slug`  | `productsRouter` | `getProductBySlug`     | `Product.findOne({ slug })`                                           | 200     | 404, 500       |
| POST   | `/api/products`        | `productsRouter` | `createProduct`        | `generateSlug(name)` → `Product.create()` (retries on slug collision) | 201     | 400, 500       |
| PUT    | `/api/products/:slug`  | `productsRouter` | `updateProduct`        | `Product.findOneAndUpdate({ slug }, data)` (slug stripped from body)  | 200     | 400, 404, 500  |
| DELETE | `/api/products/:slug`  | `productsRouter` | `deleteProduct`        | `Product.findOneAndDelete({ slug })`                                  | 204     | 404, 500       |
| GET    | `/api/meta`             | `metaRouter`     | `getMeta`               | `Product.distinct('category')`, `Product.distinct('brand')`           | 200     | 500            |

## Notes

- `server.js` only calls `connectDB()` / `app.listen()` when run directly
  (`require.main === module`); tests import the exported `app` and manage
  their own `mongodb-memory-server` connection instead.
- `slug` is computed server-side in `createProduct` and stripped from the
  body in both `createProduct` and `updateProduct` — enforced in the
  controller, not just the schema's `immutable: true`.
- Validation (400s) comes from Mongoose schema validators (`required`,
  min-1-item checks on `colors`/`images`/`sizes`), caught in each handler
  and converted to `{ error }` JSON.
