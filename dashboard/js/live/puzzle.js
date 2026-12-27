// The grown-up lock: three small problems, one per digit, like 3², 4 + 1, √16 = 954.
// Always one square, one sum and one square root, in any order. `rand` returns 0 up to 1.
export function puzzle(rand = Math.random) {
  const pick = (a, b) => a + Math.floor(rand() * (b - a + 1));
  const n = pick(2, 3), root = pick(2, 5), a = pick(1, 5), b = pick(1, 4);
  const parts = [{ text: n + '²', digit: n * n }, { text: a + ' + ' + b, digit: a + b }, { text: '√' + root * root, digit: root }];
  for (let i = 2; i > 0; i--) { const j = pick(0, i); [parts[i], parts[j]] = [parts[j], parts[i]]; }
  return { parts, answer: parts.map((p) => p.digit).join('') };
}
