import { schema, download } from "./backup";
import { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  Shield,
  Star,
  House,
  BookOpen,
  ChartNoAxesCombined,
  Settings,
  ChevronRight,
  ArrowRight,
  CalendarDays,
  Clock3,
  PenLine,
  MessagesSquare,
  Dumbbell,
  Flame,
  Check,
  Flag,
  ArrowLeft,
  RotateCcw,
  Timer,
} from "lucide-react";
import { questions as bank } from "./questions";
const names = ["筆記試験", "作文", "面接", "体力試験"],
  icons = [BookOpen, PenLine, MessagesSquare, Dumbbell],
  cats = [...new Set(bank.map((q) => q.category))];
const essays = [
  "地域の人から信頼される警察官とは",
  "通学路の安全を守るためにできること",
  "仲間と協力して困難を乗り越えた経験",
  "SNSのトラブルを減らすために必要なこと",
  "高校生活で身につけた責任感",
  "立場の違う人と話すときに大切なこと",
  "地域の防犯に高校生が参加する意義",
  "失敗から学び、行動を変えた経験",
  "災害時に地域で助け合うために",
  "ルールを守る意義をどう伝えるか",
  "身近な交通事故を防ぐための工夫",
  "困っている人に声をかける勇気",
  "特殊詐欺から身近な人を守るには",
  "警察官に求められる公平さとは",
];
const talks = [
  "警察官を志望したきっかけは何ですか？",
  "あなたの強みを警察の仕事でどう生かしますか？",
  "意見が対立した経験と、その解決方法を教えてください。",
  "この地域で働きたい理由は何ですか？",
  "失敗を指摘されたとき、どう対応しましたか？",
  "最近気になった地域のニュースと、その理由は？",
  "緊張する場面でどう落ち着きを取り戻しますか？",
  "どのような警察官になりたいですか？",
  "苦手なことをどう改善していますか？",
  "人のために自分から行動した経験はありますか？",
  "希望と異なる配属になったらどうしますか？",
  "日々の体調管理で心がけていることは？",
  "高校生活で一番努力したことは何ですか？",
  "規則を破る友人を見かけたらどうしますか？",
];
const exercises = [
  ["ウォーキング", "分", "背筋を伸ばして、会話のできる速さで歩きましょう。"],
  [
    "腕立て伏せ",
    "回",
    "壁に手をつく方法から。体をまっすぐ保ち、ゆっくり曲げ伸ばしします。",
  ],
  [
    "スクワット",
    "回",
    "足を肩幅に開き、膝をつま先と同じ向きにして浅く腰を下ろします。",
  ],
  [
    "ストレッチ",
    "分",
    "呼吸を続けながら、反動をつけずに肩やふくらはぎを伸ばします。",
  ],
  [
    "プランク",
    "秒",
    "肘を肩の下に置き、膝を床につけた姿勢から短時間試しましょう。",
  ],
  ["ランニング", "分", "歩いて体を温め、会話ができる程度のペースで走ります。"],
  ["休養", "日", "疲れが残る日は休みましょう。睡眠と水分を十分にとります。"],
];
const key = "police-note-v1";
type Session = {
  ids: number[];
  answers: number[];
  mode: string;
  end: number;
  finished: boolean;
  show: boolean;
};
type Day = {
  done: number[];
  text: Record<string, string>;
  checks: Record<string, boolean>;
  fit?: number;
  amount?: number;
  training?: Record<number, number>;
  topic?: number[];
  count?: number;
};
type Data = {
  days: Record<string, Day>;
  exam: string;
  deadline: string;
  target: string;
  history: Record<string, number[]>;
  session?: Session;
};
const fresh: Data = {
  days: {},
  exam: "",
  deadline: "",
  target: "",
  history: {},
};
let failed = false;
function read() {
  try {
    return schema.parse(
      JSON.parse(localStorage.getItem(key) || "null") || fresh,
    );
  } catch {
    failed = true;
    return fresh;
  }
}
const date = (offset = 0) => {
  let d = new Date();
  d.setDate(d.getDate() + offset);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
};
const fmt = (d: string) => d.slice(5).replace("-", "/");
const time = (s: number) =>
  Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
function App() {
  const [message, notify] = useState("");
  const [data, set] = useState<Data>(read),
    [page, view] = useState(0),
    [error, warn] = useState(failed),
    [now, tick] = useState(Date.now()),
    [timer, start] = useState(0),
    [past, select] = useState("");
  const today = date(),
    d = new Date(),
    idx = Object.keys(data.days).filter(
      (k) => k < today && data.days[k].done.length,
    ).length;
  const day: Day = data.days[today] || { done: [], text: {}, checks: {} },
    done = day.done,
    s = data.session;
  const days = Object.keys(data.days).sort().reverse();
  const history = data.history,
    all = range(bank.length),
    wrong = all.filter((i) => history[i]?.at(-1) === 0);
  const practiced = (k: string) => !!data.days[k]?.done.length;
  let streak = 0;
  while (
    streak < days.length &&
    practiced(date(-(streak + Number(!practiced(today)))))
  )
    streak++;
  useEffect(() => {
    try {
      if (failed && data === fresh) return;
      localStorage.setItem(key, JSON.stringify(data));
      warn(false);
    } catch {
      warn(true);
    }
  }, [data]);
  useEffect(() => {
    let t = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  function go(n: number) {
    notify("");
    view(n);
    start(0);
    window.scrollTo(0, 0);
  }
  function patch(change: Partial<Day>, extra: Partial<Data> = {}) {
    set({
      ...data,
      ...extra,
      days: { ...data.days, [today]: { ...day, ...change } },
    });
  }
  function finish(i: number, change: Partial<Day> = {}) {
    patch({ ...change, done: [...new Set([...done, i])] });
    go(0);
  }
  const topics = [essays, talks],
    pick = (j: number) => day.topic?.[j] ?? idx % topics[j].length,
    fit = day.fit ?? idx % exercises.length;
  const next = names.findIndex((_, i) => !done.includes(i));
  const left = (dt: string) =>
    Math.round((Date.parse(dt) - Date.parse(today)) / 86400000);
  const until = (dt: string) =>
    !dt
      ? "未設定"
      : left(dt) < 0
        ? "終了"
        : left(dt) === 0
          ? "本日"
          : "あと " + left(dt) + " 日";
  const active = s && !s.finished,
    seconds = s?.end
      ? Math.max(0, Math.min(600, Math.ceil((s.end - now) / 1000)))
      : 0;
  function begin(mode: string) {
    if (active) {
      go(8);
      return;
    }
    let ids = all.filter((i) =>
      mode === "復習"
        ? wrong.includes(i)
        : cats.includes(mode)
          ? bank[i].category === mode
          : true,
    );
    if (mode === "模擬試験") {
      for (let i = ids.length - 1; i > 0; i--) {
        let j = Math.floor(Math.random() * (i + 1));
        [ids[i], ids[j]] = [ids[j], ids[i]];
      }
    } else {
      const rates = cats.map((c) => {
        const scores = all
          .filter((i) => bank[i].category === c)
          .flatMap((i) => history[i] || []);
        return scores.length
          ? scores.filter(Boolean).length / scores.length
          : 0;
      });
      const weight = (i: number) => {
        let a = history[i] || [];
        return (
          (wrong.includes(i) ? -1000 : 0) +
          a.length * 10 +
          rates[cats.indexOf(bank[i].category)] * 3 +
          bank.slice(0, i).filter((q) => q.category === bank[i].category)
            .length +
          cats.indexOf(bank[i].category) * 0.1
        );
      };
      ids.sort((a, b) => weight(a) - weight(b));
    }
    set({
      ...data,
      session: {
        mode,
        ids: ids.slice(0, mode === "模擬試験" ? 10 : 5),
        answers: [],
        end: mode === "模擬試験" ? Date.now() + 600000 : 0,
        finished: false,
        show: false,
      },
    });
    go(8);
  }
  function commit(t: Session) {
    let h = { ...history };
    t.ids.forEach((id, i) => {
      if (i < t.answers.length)
        h[id] = [...(h[id] || []), Number(bank[id].answer === t.answers[i])];
    });
    patch(
      {
        count: (day.count || 0) + t.answers.length,
        done:
          t.answers.length === t.ids.length ? [...new Set([...done, 0])] : done,
      },
      { history: h, session: { ...t, finished: true, show: false } },
    );
  }
  useEffect(() => {
    if (s && active && s.end && seconds === 0) commit(s);
  }, [seconds, active]);
  function open(i: number) {
    if (i === 0) begin(Object.keys(history).length ? "今日の筆記" : "実力診断");
    else go(i + 3);
  }
  const tasks = [
    active
      ? s.mode + "の続き"
      : Object.keys(history).length
        ? "弱点に合わせた5問"
        : "実力診断・4分野から5問",
    essays[pick(0)],
    talks[pick(1)],
    day.training
      ? Object.keys(day.training)
          .map((k) => exercises[+k][0])
          .join("・")
      : exercises[fit][0],
  ];
  const nav = ["ホーム", "トレーニング", "学習記録"];
  function rows() {
    return names.map((n, i) => {
      let Icon = icons[i];
      return (
        <button key={n} className={"row c" + i} onClick={() => open(i)}>
          <span className="tile">
            <Icon />
          </span>
          <span className="grow">
            <b>{n}</b>
            <small>{tasks[i]}</small>
          </span>
          <span className="duration">
            {done.includes(i) ? (
              <strong>
                <Check />
                完了
              </strong>
            ) : (
              <>
                <Clock3 />
                {[5, 4, 2, 4][i]}分
              </>
            )}
          </span>
          <ChevronRight />
        </button>
      );
    });
  }
  function quiz(t: Session) {
    let { ids, answers, show, finished, mode } = t,
      i = answers.length - Number(show),
      q = bank[ids[i]],
      score = ids.filter((id, j) => bank[id].answer === answers[j]).length;
    if (finished)
      return (
        <>
          <h2>{mode}の結果</h2>
          <h1>
            {score} / {ids.length} 問正解
          </h1>
          {answers.length < ids.length && (
            <p>
              時間終了。未回答は{ids.length - answers.length}
              問です。今日の筆記は全問に回答すると完了します。
            </p>
          )}
          <button className="primary" onClick={() => go(0)}>
            ホームに戻る
          </button>
          {ids.map((id, j) => {
            let a = bank[id];
            return (
              <article key={id}>
                <b>
                  {j + 1}. {a.category}　
                  {answers[j] === a.answer
                    ? "正解"
                    : answers[j] == null
                      ? "未回答"
                      : "不正解"}
                </b>
                <p>{a.title}</p>
                <small>あなたの回答　{a.choices[answers[j]] || "未回答"}</small>
                <p>正解　{a.choices[a.answer]}</p>
                {a.explanation}
              </article>
            );
          })}
        </>
      );
    return (
      <>
        <div className="between">
          <b>
            {mode}　{i + 1} / {ids.length}
          </b>
          {!!t.end && (
            <b>
              <Timer /> {time(seconds)}
            </b>
          )}
        </div>
        <progress value={i + 1} max={ids.length} />
        <p>{q.category}</p>
        <h2>{q.title}</h2>
        {q.choices.map((a, j) => (
          <button
            key={j}
            className={
              "choice " +
              (show
                ? j === q.answer
                  ? "yes"
                  : j === answers[i]
                    ? "no"
                    : ""
                : "")
            }
            disabled={show}
            onClick={() => {
              if (t.end && Date.now() >= t.end) return commit(t);
              let u = { ...t, answers: [...answers, j], show: !t.end };
              if (t.end && i + 1 === ids.length) commit(u);
              else set({ ...data, session: u });
              window.scrollTo(0, 0);
            }}
          >
            {"①②③④"[j]}　{a}
          </button>
        ))}
        {show && (
          <article aria-live="polite">
            <b>
              {answers[i] === q.answer
                ? "正解！"
                : "不正解　正解は" + q.choices[q.answer]}
            </b>
            <p>{q.explanation}</p>
            <button
              className="primary"
              onClick={() => {
                if (i + 1 === ids.length) commit(t);
                else set({ ...data, session: { ...t, show: false } });
                window.scrollTo(0, 0);
              }}
            >
              {i + 1 === ids.length ? "結果を見る" : "次の問題へ"}
              <ArrowRight />
            </button>
          </article>
        )}
      </>
    );
  }
  function writer(j: number) {
    const id = j + "-" + pick(j),
      value = day.text[id] || "",
      length = Array.from(value.replace(/\s/g, "")).length;
    return (
      <>
        <h2>{j ? "面接練習" : "作文練習"}</h2>
        <label>
          {j ? "質問" : "テーマ"}を選ぶ
          <select
            value={pick(j)}
            onChange={(e) => {
              let topic = [pick(0), pick(1)];
              topic[j] = +e.target.value;
              patch({ topic });
              start(0);
            }}
          >
            {topics[j].map((a, i) => (
              <option key={a} value={i}>
                {i + 1}問目
              </option>
            ))}
          </select>
        </label>
        <h2>{topics[j][pick(j)]}</h2>
        <p>
          {j
            ? "まず結論を伝え、実際の経験と仕事にどう生かすかを自分の言葉で話してみよう。"
            : "今日は書き出しの100字から。自分の考え、具体的な経験、警察官としての行動の順にまとめてみよう。"}
        </p>
        {j === 1 && (
          <button
            className="choice"
            onClick={() => start(timer ? 0 : Date.now() + 60000)}
          >
            <Timer />{" "}
            {timer
              ? timer <= now
                ? "終了・リセット"
                : time(Math.min(60, Math.ceil((timer - now) / 1000))) + "　停止"
              : "60秒で話す"}
          </button>
        )}
        <textarea
          rows={j ? 5 : 9}
          placeholder={
            j ? "回答の要点や話してみた感想をメモ" : "ここに作文を入力"
          }
          value={value}
          onChange={(e) =>
            patch({ text: { ...day.text, [id]: e.target.value } })
          }
        />
        <small>
          {length}字（空白を除く）・
          {error ? "保存できません" : "このブラウザに自動保存"}
        </small>
        <h3>振り返り</h3>
        {(j
          ? [
              "質問にまっすぐ答えた",
              "自分の経験を具体的に話した",
              "聞き取りやすい速さで話した",
            ]
          : [
              "最初に自分の意見を書いた",
              "経験とそこからの学びを書いた",
              "誤字や文末を確認した",
            ]
        ).map((a, k) => (
          <label key={a}>
            <input
              type="checkbox"
              checked={!!day.checks[id + k]}
              onChange={(e) =>
                patch({ checks: { ...day.checks, [id + k]: e.target.checked } })
              }
            />
            {a}
          </label>
        ))}
        <button
          className="primary"
          disabled={
            !length && (!j || !range(3).some((k) => day.checks[id + k]))
          }
          onClick={() => finish(j + 1)}
        >
          練習を完了
          <Check />
        </button>
      </>
    );
  }
  function fitness() {
    let [n, u, tip] = exercises[fit],
      amount = fit === 6 ? 1 : day.amount;
    let log = days
        .filter((k) => data.days[k].training?.[fit])
        .slice(0, 7)
        .reverse(),
      max = Math.max(...log.map((k) => data.days[k].training![fit]));
    return (
      <>
        <h2>体力試験対策</h2>
        <label>
          種目
          <select
            value={fit}
            onChange={(e) =>
              patch({
                fit: +e.target.value,
                amount: day.training?.[+e.target.value],
              })
            }
          >
            {exercises.map(([a], i) => (
              <option key={a} value={i}>
                {a}
              </option>
            ))}
          </select>
        </label>
        <p>{tip}</p>
        <small>
          練習時間は目安です。準備運動を行い、痛みや体調不良があれば中止してください。休養も記録できます。
        </small>
        {fit !== 6 && (
          <label>
            今日の合計（{u}）
            <input
              type="number"
              inputMode="numeric"
              min="1"
              value={amount ?? ""}
              onChange={(e) =>
                patch({
                  amount: e.target.value ? Number(e.target.value) : undefined,
                })
              }
            />
          </label>
        )}
        <button
          className="primary"
          disabled={!amount || !Number.isSafeInteger(amount) || amount < 1}
          onClick={() =>
            finish(3, {
              fit,
              amount,
              training: { ...day.training, [fit]: amount! },
            })
          }
        >
          記録して完了
          <Check />
        </button>
        <h3>{n}の記録</h3>
        {log.length ? (
          log.map((k) => (
            <p key={k}>
              {fmt(k)}{" "}
              <progress max={max} value={data.days[k].training![fit]} />{" "}
              {data.days[k].training![fit]}
              {u}
            </p>
          ))
        ) : (
          <small>記録すると、直近7回の変化が表示されます。</small>
        )}
      </>
    );
  }
  function record() {
    let k = past || days[0],
      entry = data.days[k];
    return (
      <>
        <h2>学習記録</h2>
        <p>
          学習した日数　{days.filter(practiced).length}日　／　連続 {streak}日
        </p>
        <h3>筆記の分野別正答率</h3>
        {cats.map((c) => {
          let a = all
              .filter((i) => bank[i].category === c)
              .flatMap((i) => history[i] || []),
            correct = a.filter(Boolean).length;
          return (
            <article key={c}>
              <div className="between">
                <b>{c}</b>
                {a.length
                  ? Math.round((correct / a.length) * 100) +
                    "%（" +
                    correct +
                    "/" +
                    a.length +
                    "問）"
                  : "未挑戦"}
              </div>
              <progress max={a.length || 1} value={correct} />
            </article>
          );
        })}
        {entry && (
          <>
            <h3>日別の記録</h3>
            <select
              aria-label="日付"
              value={k}
              onChange={(e) => select(e.target.value)}
            >
              {days.map((dt) => (
                <option key={dt}>{dt}</option>
              ))}
            </select>
            <p>完了　{entry.done.map((i) => names[i]).join("・") || "なし"}</p>
            <p>筆記　{entry.count || 0}問</p>
            {Object.entries(entry.training || {}).map(([i, v]) => (
              <p key={i}>
                {exercises[+i][0]}　{v}
                {exercises[+i][1]}
              </p>
            ))}
            {Object.entries(entry.text).map(([id, v]) => {
              let [a, b] = id.split("-").map(Number);
              return (
                v && (
                  <article key={id}>
                    <b>{topics[a][b]}</b>
                    <p style={{ whiteSpace: "pre-wrap" }}>{v}</p>
                  </article>
                )
              );
            })}
          </>
        )}
      </>
    );
  }
  const week = range(7).map((i) => date(i - ((d.getDay() + 6) % 7)));
  return (
    <>
      <header>
        <div className="wrap">
          <button className="brand" onClick={() => go(0)}>
            <span>
              <Shield />
              <Star />
            </span>
            警察官試験ノート
          </button>
          <nav>
            {nav.map((a, i) => {
              let Icon = [House, BookOpen, ChartNoAxesCombined][i];
              return (
                <button
                  key={a}
                  className={page === i ? "selected" : ""}
                  onClick={() => go(i)}
                >
                  <Icon />
                  {a}
                </button>
              );
            })}
          </nav>
          <button aria-label="設定" onClick={() => go(3)}>
            <Settings />
          </button>
        </div>
      </header>
      <main className="wrap">
        {error && (
          <p role="alert">
            保存できません。ブラウザのストレージ設定と空き容量を確認してください。
          </p>
        )}
        {page === 0 ? (
          <>
            <section className="hero">
              <b>
                <CalendarDays />
                {d.getMonth() + 1}月{d.getDate()}日（
                {"日月火水木金土"[d.getDay()]}）
              </b>
              <h1>
                {next < 0 ? "今日の目標を達成！" : "今日も一歩、警察官へ。"}
              </h1>
              <p>
                {next < 0 ? (
                  "おつかれさま。明日も続けよう。"
                ) : (
                  <>
                    1日15分。
                    <br className="break" />
                    今日の4つの課題に挑戦。
                  </>
                )}
              </p>
              <button
                className="primary"
                onClick={() => (next < 0 ? go(2) : open(next))}
              >
                {next < 0
                  ? "記録を見る"
                  : done.length || active
                    ? "学習を続ける"
                    : "学習を始める"}
                <ArrowRight />
              </button>
            </section>
            <div className="grid">
              <div>
                <div className="between heading">
                  <h2>今日のメニュー</h2>
                  <div className="summary">
                    <b>{done.length}</b> / 4 完了{" "}
                    <progress value={done.length} max="4" />
                  </div>
                </div>
                {rows()}
              </div>
              <aside>
                <section>
                  <div className="between">
                    <h3>
                      <Flame color="#f79330" fill="#ffdfac" />
                      連続学習
                    </h3>
                    <b className="stat">
                      {streak} <small>日</small>
                    </b>
                  </div>
                  <div className="week">
                    {week.map((dt, i) => (
                      <div key={dt} className={dt === today ? "today" : ""}>
                        {"月火水木金土日"[i]}
                        <span className={practiced(dt) ? "hit" : ""}>
                          {practiced(dt) ? <Check /> : +dt.slice(-2)}
                        </span>
                      </div>
                    ))}
                  </div>
                  <button className="link" onClick={() => go(2)}>
                    学習記録を見る
                    <ChevronRight />
                  </button>
                </section>
                <section>
                  <h3>
                    <Flag />
                    受験スケジュール
                  </h3>
                  <p>{data.target || "受験先未設定"}</p>
                  {(["deadline", "exam"] as const).map((a, i) => (
                    <div key={a} className="between line">
                      <span>
                        {i ? "試験日" : "出願締切"} {data[a] && fmt(data[a])}
                      </span>
                      <b>{until(data[a])}</b>
                    </div>
                  ))}
                  <button className="link" onClick={() => go(3)}>
                    日程を設定する
                    <ChevronRight />
                  </button>
                </section>
              </aside>
            </div>
          </>
        ) : (
          <>
            <div className="narrow">
              <button className="back" onClick={() => go(0)}>
                <ArrowLeft />
                ホーム
              </button>
              <section>
                {page === 1 && (
                  <>
                    <h2>トレーニング</h2>
                    {rows()}
                    <h3>筆記の集中練習</h3>
                    {active ? (
                      <button className="choice" onClick={() => go(8)}>
                        {s.mode}を再開
                        <ChevronRight />
                      </button>
                    ) : (
                      <>
                        <button
                          className="choice"
                          disabled={!wrong.length}
                          onClick={() => begin("復習")}
                        >
                          <RotateCcw />
                          間違えた問題を復習（残り{wrong.length}問）
                        </button>
                        <button
                          className="choice"
                          onClick={() => begin("模擬試験")}
                        >
                          <Timer />
                          模擬試験を開始（10問・10分）
                        </button>
                        {cats.map((c) => (
                          <button
                            key={c}
                            className="choice"
                            onClick={() => begin(c)}
                          >
                            <BookOpen />
                            {c}　5問
                          </button>
                        ))}
                      </>
                    )}
                    <small>
                      オリジナル練習問題 全{bank.length}
                      問。模擬試験では画面を離れても時間が進み、終了後に解説が出ます。
                    </small>
                    {s?.finished && (
                      <button className="link" onClick={() => go(8)}>
                        前回の結果を見る
                        <ChevronRight />
                      </button>
                    )}
                  </>
                )}
                {page === 2 && record()}
                {page === 3 && (
                  <>
                    <h2>受験設定</h2>
                    <p>
                      志望先の公式募集要項で、高卒程度の受験資格・試験区分・日程・体力試験の種目を確認しましょう。
                    </p>
                    {(["target", "deadline", "exam"] as const).map((k, i) => (
                      <label key={k}>
                        {["受験先", "出願締切", "試験日"][i]}
                        <input
                          type={i ? "date" : "text"}
                          placeholder="例　○○県警察"
                          value={data[k]}
                          onChange={(e) =>
                            set({ ...data, [k]: e.target.value })
                          }
                        />
                      </label>
                    ))}
                    {data.deadline &&
                      data.exam &&
                      data.deadline > data.exam && (
                        <p role="alert">
                          出願締切が試験日より後になっています。日付を確認してください。
                        </p>
                      )}
                    <h3>学習記録の引き継ぎ</h3>
                    <small>
                      入力内容はこのブラウザだけに保存します。閲覧データを消去すると記録も消えます。バックアップには作文や面接メモも含まれます。自分の端末で保管してください。
                    </small>
                    <button
                      className="choice"
                      onClick={() => download(data, today)}
                    >
                      バックアップを保存
                    </button>
                    <label>
                      バックアップから復元
                      <input
                        type="file"
                        accept=".json,application/json"
                        onChange={async (e) => {
                          let f = e.target.files?.[0];
                          e.target.value = "";
                          if (!f) return;
                          try {
                            const backup = schema.parse(
                              JSON.parse(await f.text()),
                            );
                            if (
                              !confirm(
                                "今の学習記録と受験設定をファイルの内容で置き換えますか？",
                              )
                            )
                              return;
                            set(backup);
                            select("");
                            notify("記録を復元しました。");
                          } catch {
                            notify(
                              "このファイルは読み込めません。記録は変更していません。",
                            );
                          }
                        }}
                      />
                    </label>
                    <small role="status">{message}</small>
                    <button className="primary" onClick={() => go(0)}>
                      ホームに戻る
                    </button>
                  </>
                )}
                {(page === 4 || page === 5) && writer(page - 4)}
                {page === 6 && fitness()}
                {page === 8 && s && quiz(s)}
              </section>
            </div>
          </>
        )}
        <footer>高卒程度の警察官採用試験向け・自主学習用</footer>
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
