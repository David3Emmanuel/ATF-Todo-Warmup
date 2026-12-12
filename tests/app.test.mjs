// Runs the production build against an in-memory database, over real HTTP.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { after, before, test } from "node:test";

const PORT = 3457;
const BASE = `http://localhost:${PORT}`;
let server;

before(async () => {
  const env = { ...process.env, PGLITE_DIR: "memory://" };
  delete env.DATABASE_URL;
  server = spawn(
    process.execPath,
    ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)],
    { env, stdio: "inherit" },
  );
  for (let attempt = 0; attempt < 60; attempt++) {
    if (server.exitCode !== null) throw new Error("Server failed to start");
    if (await fetch(`${BASE}/login`).catch(() => null)) return;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error("Server did not become ready");
});

after(() => server?.kill());

/** A separate browser: keeps its own session cookie. */
function browser() {
  const client = {
    cookie: "",
    async send(method, path, body, headers = {}) {
      const response = await fetch(BASE + path, {
        method,
        redirect: "manual",
        headers: {
          "Content-Type": "application/json",
          Cookie: client.cookie,
          ...headers,
        },
        body: body && JSON.stringify(body),
      });
      const setCookie = response.headers.getSetCookie()[0];
      if (setCookie) client.cookie = setCookie.split(";")[0];
      const text = await response.text();
      const isJson = response.headers.get("content-type")?.includes("json");
      return {
        status: response.status,
        location: response.headers.get("location"),
        setCookie,
        data: isJson ? JSON.parse(text) : text,
      };
    },
  };
  return client;
}

const password = "correct horse";
let count = 0;
async function newUser() {
  const client = browser();
  const email = `user${++count}@example.com`;
  const { status } = await client.send("POST", "/api/auth/signup", {
    email,
    password,
  });
  assert.equal(status, 200);
  return { client, email };
}

test("sign-up and login explain what went wrong", async () => {
  const { email } = await newUser();
  const cases = [
    ["signup", { email: "", password }, 400, "email"],
    ["signup", { email: "nope", password }, 400, "email"],
    ["signup", { email: "a@example.com", password: "" }, 400, "password"],
    ["signup", { email: "a@example.com", password: "short" }, 400, "password"],
    ["signup", { email: email.toUpperCase(), password }, 409, "email"],
    ["login", { email, password: "" }, 400, "password"],
    ["login", { email, password: "wrong password" }, 401, undefined],
    ["login", { email: "nobody@example.com", password }, 401, undefined],
  ];
  for (const [path, body, status, field] of cases) {
    const result = await browser().send("POST", `/api/auth/${path}`, body);
    assert.equal(result.status, status, JSON.stringify(body));
    assert.equal(result.data.field, field);
    assert.ok(result.data.error);
  }
});

test("the session cookie is protected and ends on logout", async () => {
  const { email } = await newUser();
  const client = browser();
  const login = await client.send("POST", "/api/auth/login", {
    email,
    password,
  });
  for (const flag of ["HttpOnly", "Secure", "SameSite=lax"]) {
    assert.match(login.setCookie, new RegExp(flag, "i"));
  }
  assert.equal((await client.send("GET", "/lists")).status, 200);

  const stolen = browser();
  stolen.cookie = client.cookie;
  await client.send("POST", "/api/auth/logout");
  assert.equal((await stolen.send("GET", "/api/lists")).status, 401);
});

test("signed-out visitors reach no data", async () => {
  const anon = browser();
  const id = crypto.randomUUID();
  for (const path of ["/lists", `/lists/${id}`]) {
    const page = await anon.send("GET", path);
    assert.equal(page.status, 307);
    assert.equal(page.location, "/login");
  }
  for (const [method, path] of [
    ["GET", "/api/lists"],
    ["POST", "/api/lists"],
    ["PATCH", `/api/lists/${id}`],
    ["DELETE", `/api/lists/${id}`],
    ["GET", `/api/lists/${id}/items`],
    ["POST", `/api/lists/${id}/items`],
    ["PATCH", `/api/items/${id}`],
    ["DELETE", `/api/items/${id}`],
  ]) {
    const body = method === "GET" ? undefined : { name: "x", text: "x" };
    assert.equal((await anon.send(method, path, body)).status, 401, path);
  }
});

test("lists and items work, and follow the user to another browser", async () => {
  const { client, email } = await newUser();
  const created = await client.send("POST", "/api/lists", { name: " Food " });
  const list = created.data;
  assert.equal(list.name, "Food");
  const items = `/api/lists/${list.id}/items`;
  const milk = (await client.send("POST", items, { text: "Milk" })).data;
  const eggs = (await client.send("POST", items, { text: "Eggs" })).data;

  await client.send("PATCH", `/api/lists/${list.id}`, { name: "Groceries" });
  await client.send("PATCH", `/api/items/${milk.id}`, { done: true });
  await client.send("PATCH", `/api/items/${milk.id}`, { text: "Oat milk" });

  const other = browser();
  await other.send("POST", "/api/auth/login", { email, password });
  assert.deepEqual((await other.send("GET", "/api/lists")).data, [
    { id: list.id, name: "Groceries", open: 1, total: 2 },
  ]);
  assert.deepEqual((await other.send("GET", items)).data, [
    { id: eggs.id, text: "Eggs", done: false },
    { id: milk.id, text: "Oat milk", done: true },
  ]);

  await other.send("PATCH", `/api/items/${milk.id}`, { done: false });
  assert.equal((await client.send("GET", "/api/lists")).data[0].open, 2);
  await other.send("DELETE", `/api/items/${eggs.id}`);
  assert.equal((await client.send("GET", items)).data.length, 1);
  await other.send("DELETE", `/api/lists/${list.id}`);
  assert.deepEqual((await client.send("GET", "/api/lists")).data, []);
});

test("bad input is rejected", async () => {
  const { client } = await newUser();
  for (const name of ["", "   ", 5, null, "x".repeat(101)]) {
    const result = await client.send("POST", "/api/lists", { name });
    assert.equal(result.status, 400);
  }
  const badId = await client.send("PATCH", "/api/lists/1%20OR%201=1", {
    name: "x",
  });
  assert.equal(badId.status, 404);
});

test("one user cannot read or change another user's data", async () => {
  const { client: ada } = await newUser();
  const { client: eve } = await newUser();
  const list = (await ada.send("POST", "/api/lists", { name: "Private" })).data;
  const items = `/api/lists/${list.id}/items`;
  const item = (await ada.send("POST", items, { text: "Secret" })).data;

  for (const [method, path, body] of [
    ["GET", items],
    ["POST", items, { text: "x" }],
    ["PATCH", `/api/lists/${list.id}`, { name: "x" }],
    ["DELETE", `/api/lists/${list.id}`],
    ["PATCH", `/api/items/${item.id}`, { text: "x", done: true }],
    ["DELETE", `/api/items/${item.id}`],
  ]) {
    const result = await eve.send(method, path, body);
    assert.equal(result.status, 404, `${method} ${path}`);
  }
  const page = await eve.send("GET", `/lists/${list.id}`);
  assert.doesNotMatch(page.data, /Private|Secret/);
  assert.deepEqual((await eve.send("GET", "/api/lists")).data, []);

  assert.equal((await ada.send("GET", "/api/lists")).data[0].name, "Private");
  assert.deepEqual((await ada.send("GET", items)).data, [item]);
});

test("cross-site writes are blocked", async () => {
  const { client } = await newUser();
  const result = await client.send(
    "POST",
    "/api/lists",
    { name: "x" },
    { Origin: "https://evil.example" },
  );
  assert.equal(result.status, 403);
});

test("repeated wrong passwords are throttled", async () => {
  const { client, email } = await newUser();
  const attempt = () =>
    client.send("POST", "/api/auth/login", { email, password: "wrong one" });
  for (let i = 0; i < 10; i++) assert.equal((await attempt()).status, 401);
  assert.equal((await attempt()).status, 429);
});
