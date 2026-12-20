import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(3500);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.clock.install({ time: new Date("2026-12-19T10:00:00") });
  await page.route("http://localhost:4218/", (route) =>
    route.fulfill({ path: "index.html", contentType: "text/html" }),
  );
  await page.goto("http://localhost:4218/");
  await page.locator(".hero").waitFor();
  for (const width of [1280, 768, 320, 390]) {
    await page.setViewportSize({ width, height: width === 1280 ? 960 : 844 });
    await page.waitForTimeout(200);
    await page.screenshot({
      path: "home" + width + ".png",
      fullPage: width > 740,
    });
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  }
  const button = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const data = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem("police-note-v1")));
  const home = () => page.locator("nav button").first().click();
  const task = (i) => page.locator(".row").nth(i).click();
  const { questions } = await import("./questions.ts");
  assert.equal(questions.length, 100);
  for (const q of questions) {
    assert(q.choices[q.answer]);
    assert.equal(new Set(q.choices).size, 4);
    assert(q.explanation.length > 5);
  }
  await button("学習を始める");
  const ids = (await data()).session.ids;
  assert.equal(new Set(ids.map((i) => questions[i].category)).size, 4);
  for (let i = 0; i < 5; i++) {
    await page
      .locator(".choice")
      .nth((questions[ids[i]].answer + Number(i === 0)) % 4)
      .click();
    if (i === 1) {
      await page.reload();
      await button("学習を続ける");
    }
    await button(i === 4 ? "結果を見る" : "次の問題へ");
  }
  assert.match(await page.locator("h1").innerText(), /4 \/ 5/);
  await button("ホームに戻る");
  await button("学習を続ける");
  await page
    .locator("textarea")
    .fill("地域の信頼を得るには、まず声を聴くことだ。");
  await page.reload();
  await task(1);
  assert.match(await page.locator("textarea").inputValue(), /地域の信頼/);
  await button("練習を完了");
  await task(2);
  await button("60秒で話す");
  await page.locator("[type=checkbox]").first().check();
  await button("練習を完了");
  await task(3);
  await page.locator("input").fill("12");
  await button("記録して完了");
  await task(3);
  await page.locator("select").selectOption("1");
  await page.locator("input").fill("8");
  await button("記録して完了");
  assert.match(await page.locator("h1").innerText(), /達成/);
  await button("記録を見る");
  assert.match(await page.locator("main").innerText(), /12分/);
  assert.match(await page.locator("main").innerText(), /8回/);
  await button("設定");
  await page.locator("input").first().fill("テスト県警");
  await page.locator("[type=date]").last().fill("2028-12-01");
  await button("ホームに戻る");
  assert.match(await page.locator("aside").innerText(), /テスト県警/);
  await button("トレーニング");
  await page.getByText(/間違えた問題/).click();
  assert.deepEqual((await data()).session.ids, [ids[0]]);
  await page.locator(".choice").nth(questions[ids[0]].answer).click();
  await button("結果を見る");
  await button("トレーニング");
  await page.getByText(/模擬試験を開始/).click();
  await page.locator(".choice").first().click();
  await page.clock.fastForward(601000);
  await page.getByText(/時間終了/).waitFor();
  await home();
  await page.clock.fastForward(86400000);
  await page.waitForFunction(
    () => document.querySelector(".summary b")?.textContent === "0",
  );
  assert.match(await page.locator(".summary").innerText(), /^0/);
  assert.match(await page.locator(".stat").innerText(), /^1/);
  await task(1);
  assert.equal(await page.locator("textarea").inputValue(), "");
  await button("設定");
  const waiting = page.waitForEvent("download");
  await button("バックアップを保存");
  const download = await waiting;
  await page.locator("input").first().fill("変更");
  page.once("dialog", (d) => d.accept());
  await page.locator("input[type=file]").setInputFiles(await download.path());
  await page.getByText("記録を復元しました。").waitFor();
  assert.equal(await page.locator("input").first().inputValue(), "テスト県警");
  await page
    .locator("input[type=file]")
    .setInputFiles({
      name: "incorrect.json",
      mimeType: "application/json",
      buffer: Buffer.from("{}"),
    });
  await page.getByText(/このファイルは読み込めません/).waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "PASS - 100 questions, 4 viewports, resume, score, daily tasks, schedule, review, time limit and next day",
  );
} finally {
  await browser.close();
}
