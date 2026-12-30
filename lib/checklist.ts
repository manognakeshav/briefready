
import { effective, questions, type Item } from "./brief";

export const checks = [
  {
    name: "Pages",
    pattern: /\b(page scope|pages?|page list|sitemap|website structure|site structure)\b/i,
    question: "Which pages should the site include?",
    priority: 1
  },
  {
    name: "Visitor actions",
    pattern: /\b(ordering|order|orders|functionality|visitor actions?|booking|features?|enquiries|reservations?)\b/i,
    question: "Should visitors only view the site, or also place orders or send requests?",
    priority: 1
  },
  {
    name: "Launch date",
    pattern: /\b(timeline|deadline|launch|delivery date|due date|schedule)\b/i,
    question: "What date should the website go live?",
    priority: 1
  },
  {
    name: "Content owner",
    pattern: /\b(content|copywriting|assets|photos|imagery)\b/i,
    question: "Who will provide the text, prices and images?",
    priority: 2
  },
  {
    name: "Acceptance",
    pattern: /\b(acceptance|approval|sign.off|definition of done)\b/i,
    question: "What will you check before approving the website?",
    priority: 3
  }
];

export const vagueWords = (s: string) =>
  Array.from(
    new Set(
      s.toLowerCase().match(
        /\b(quickly|simple|modern|asap|soon|urgent|fast|nice|affordable)\b/g
      ) || []
    )
  );

// Corrected category function
export function category(topic: string) {
  const matched = checks.findIndex(
    check => check.pattern.test(topic)
  );

  return matched;
}

export function assess(items: Item[], messages: string[]) {
  const website = messages.some(s =>
    /\b(website|web site|web page|site|homepage|landing page|bakery|online shop|webstore)\b/i.test(s)
  );

  if (!website) return [];

  return checks.map((check, k) => {
    const rows = items.filter(
      i => category(i.topic) === k
    );

    const answered =
      rows.length > 0 &&
      rows.every(
        i =>
          !i.reopened &&
          ["confirmed", "excluded"].includes(
            effective(i, messages)
          )
      );

    return {
      ...check,
      answered,
      reviewed: answered && rows.every(i => i.reviewed),
      rows
    };
  });
}

export function prompts(items: Item[], messages: string[]) {
  const picked = questions(items, messages).map(i => ({
    question: i.question,
    priority: i.priority
  }));

  for (const c of assess(items, messages)) {
    if (
      !c.answered &&
      !c.rows.some(
        i =>
          i.question.trim() &&
          (
            i.reopened ||
            ["missing", "unclear"].includes(
              effective(i, messages)
            )
          )
      )
    ) {
      picked.push({
        question: c.question,
        priority: c.priority
      });
    }
  }

  return [
    ...new Set(
      picked
        .sort((a, b) => a.priority - b.priority)
        .map(q => q.question.trim())
        .filter(Boolean)
    )
  ];
}
