const fs = require('fs');
const path = require('path');

const bugs = [
  "console.log('bug 1'); var x = 1; x = 1;",
  "function unusedVar() { var a = 10; }",
  "debugger;",
  "eval('console.log(1)');",
  "var x = null; if (x == undefined) {}",
  "function foo() { return; console.log('unreachable'); }",
  "var array = [1, 2, 3]; for (var i in array) { console.log(array[i]); }",
  "var x; if (x === undefined) {} else {}",
  "var duplicate = 1; var duplicate = 2;",
  "function test() { var a = [1,2]; a.length = 5; }",
  "var s = 'string'; s.toLocaleUpperCase();",
  "function add(a, b) { return a + b; var c = 3; }",
  "var x = 0; while(true) { x++; if (x > 10) break; }",
  "function check(val) { if (val == true) {} }",
  "var obj = { a: 1, a: 2 };",
  "function empty() {}",
  "var num = parseInt('10', 10);",
  "try { throw new Error('test'); } catch (e) { throw e; }",
  "var x = [1,2,3]; x.forEach(function(v) { return v; });",
  "var str = 'hello'; if (str == '') {}"
];

const demoDir = path.join(__dirname, 'demo-app');
if (!fs.existsSync(demoDir)) fs.mkdirSync(demoDir, { recursive: true });

bugs.forEach((code, idx) => {
  fs.writeFileSync(path.join(demoDir, `issue-${idx + 1}.js`), code + '\n');
});

console.log('Generated 20 real fixable issues in demo-app/.');
