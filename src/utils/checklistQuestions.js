// One row per scored item. A question with sub questions is only a heading,
// because its sub questions are scored instead.
export const getQuestionRows = (questions) =>
  (questions ?? []).flatMap((q, qIdx) => {
    const subs = q.sub_questions ?? [];
    const row = { ...q, key: `q${q.id ?? qIdx}`, number: `${qIdx + 1}` };
    if (subs.length === 0) return [row];
    return [
      { ...row, isHeading: true },
      ...subs.map((sub, subIdx) => ({
        ...sub,
        key: `s${sub.id ?? `${qIdx}_${subIdx}`}`,
        number: `${qIdx + 1}.${subIdx + 1}`,
      })),
    ];
  });

export const getScoredQuestions = (questions) =>
  getQuestionRows(questions).filter((row) => !row.isHeading);
