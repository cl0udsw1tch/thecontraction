# @thecontraction/file-store

Files written once and read whole, such as images and PDFs: a folder on this machine during development, S3 on AWS. For APIs, not for the browser.

```ts
import { createFileStore } from "@thecontraction/file-store";

const files = createFileStore(process.env.MY_APP_FILES); // "/data/files" or "s3://bucket"
await files.put("folder/name.png", bytes, "image/png");
await files.get("folder/name.png"); // null when there is no such file
await files.deleteFolder("folder");
```

- Keys are made by the app, never taken from a request.
- For S3 the AWS SDK takes the region and credentials from the environment. The app needs `s3:GetObject`, `s3:PutObject` and `s3:DeleteObject` on the bucket's objects and `s3:ListBucket` on the bucket.
- Development servers read the source. Everything else reads `dist/`: `npm run build -w @thecontraction/file-store` after a change.
- Tests: `npm test -w @thecontraction/file-store`. Those for S3 are skipped unless `TEST_S3_ENDPOINT` points at a stand-in (see `file-store.test.ts`).
