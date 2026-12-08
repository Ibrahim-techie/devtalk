# DevTalk

DevTalk is a developer Q&A community built with Next.js App Router, Appwrite TablesDB, React Hook Form and TinyMCE. Members can post tagged questions with an optional image, answer, comment, vote, and mark a solution as accepted. The public feed supports search, tag filters, vote ordering and unanswered questions. Profiles show contributions and reputation.

## Run locally

Use Node.js 22.13 or later with npm and an Appwrite project that supports TablesDB transactions.

1. Run `npm ci`.
2. Create `.env.local` in the project root with the settings below. Existing `.env` settings also work.
3. Enable email/password authentication in Appwrite. Run `npm run setup:appwrite` once for a new project or an earlier DevTalk schema.
4. Start DevTalk with `npm run dev` and open [localhost:3000](http://localhost:3000).

```dotenv
NEXT_PUBLIC_APPWRITE_ENDPOINT=https://<region>.cloud.appwrite.io/v1
NEXT_PUBLIC_APPWRITE_PROJECT_ID=<project-id>
APPWRITE_API_KEY=<server-api-key>
NEXT_PUBLIC_TINYMCE_API_KEY=<tiny-cloud-api-key>
```

Add the development and production hostnames to your Tiny Cloud account. The editor uses React Hook Form’s controlled-field API. When the key is omitted or the editor script fails to load, the form offers an HTML text area.

## Appwrite setup

The setup command provisions the `devtalk-db` database, its four tables, their columns and indexes, and the question attachment bucket. It can be run again after an interrupted setup. It keeps existing rows and updates table and bucket permissions. All community data access goes through the Next.js server. Question attachments are publicly readable and limited to JPEG, PNG, GIF and WebP images up to 5 MiB.

The setup key needs permission to read and manage databases, tables, columns, indexes and buckets. The running server needs row and file access, user lookup, and permission to create account sessions. Keep the server key private. Sessions use an HTTP-only cookie. Use HTTPS for production. [Appwrite API key scopes](https://appwrite.io/docs/advanced/platform/api-keys)

A member earns one reputation point for each answer, plus the net votes on their questions and answers. Deleting an answer or withdrawing a vote updates the totals. Appwrite transactions keep changes to a question and its replies together. [Appwrite transactions](https://appwrite.io/docs/products/databases/tablesdb/transactions)

## Production checks

```sh
npm run lint
npm run build
npm start
```

Set the public environment variables before building. The production server uses the configured Appwrite project.

## Inspiration

The Q&A workflow draws inspiration from [Hitesh Choudhary’s StackFlow Appwrite project](https://github.com/hiteshchoudhary/stackflow-appwrite). DevTalk uses TablesDB, server-managed sessions, a React Hook Form/TinyMCE editor and its own responsive interface.
