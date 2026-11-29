const fs = require("fs");
const path = require("path");
const vm = require("vm");

const htmlPath = path.join(__dirname, "..", "ui", "index.html");
const src = fs.readFileSync(htmlPath, "utf8");

function assert(name, cond) {
  if (!cond) {
    console.error("FAIL " + name);
    process.exitCode = 1;
  } else {
    console.log("ok " + name);
  }
}

const start = src.indexOf("function isAnswerSubmitted");
const end = src.indexOf("function parseDwrEvaluateDetail");
if (start < 0 || end < 0) {
  console.error("FAIL isAnswerSubmitted not found");
  process.exit(1);
}
const ctx = {};
vm.createContext(ctx);
vm.runInContext(
  src.slice(src.lastIndexOf("function positiveId", start), end) +
    "\nthis.isAnswerSubmitted=isAnswerSubmitted;",
  ctx
);

assert(
  "unsubmitted peer homework stays incomplete",
  ctx.isAnswerSubmitted({ userScore: null, usedTryCount: 0 }, {}) === false
);
assert(
  "submitted peer homework with hidden score is complete",
  ctx.isAnswerSubmitted({ userScore: null, usedTryCount: 1 }, {}) === true
);
assert(
  "quiz with two tries and locked score is complete",
  ctx.isAnswerSubmitted({ userScore: null, usedTryCount: 2, tryTime: 2 }, {}) === true
);

const eligibleAt = src.indexOf("if (detail && detail.eligible)");
const ineligibleAt = src.indexOf("else if (detail && !detail.eligible)");
const eligibleBlock = src.slice(eligibleAt, ineligibleAt);
assert(
  "evaluate detail does not mark the homework submitted",
  !/item\.completed\s*=\s*true/.test(eligibleBlock)
);

const fetchGuard = src.slice(
  src.indexOf("const inEval = nowMs >= item.evaluateStartMs"),
  src.indexOf("const prev = prevByTid[item.tid]")
);
assert(
  "submit-phase homework does not use evaluate detail as completion",
  fetchGuard.indexOf("beforeEval && !item.completed") === -1
);

if (process.exitCode) process.exit(process.exitCode);
