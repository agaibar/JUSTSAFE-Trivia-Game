// The pre-game screen (2026-11-20): a short welcome between the set-up and the first
// question of a local game (Single Player and One device, Trivia and Quiz; never the
// rooms, which have their own lobby). The set-up is for choosing; what the players are
// about to do, and the rule they need before starting, is said here.
import type { SetupGameMode } from "@/components/game/GameModePicker";

export const PRE_GAME_TEXT = {
  start: "Start game",
  backToSetup: "Back to set-up",
  turnOrder: "Turn order",
  players: "Players",
  yourGame: "Your game",
  listenWhat: "the instructions",
} as const;

// The picture beside each point (drawn by the screen).
export type PreGamePointIcon =
  "die" | "answer" | "kit" | "learn" | "turns" | "results";

export type PreGameContent = {
  eyebrow: string;
  title: string;
  intro: string;
  points: { icon: PreGamePointIcon; text: string }[];
};

type PreGameInput = {
  mode: SetupGameMode;
  // The players (one in Single Player).
  players: { name: string }[];
  // Trivia: the correct answers needed in each category.
  partsPerPiece: number;
  // The Quiz: questions for each player, and the categories played.
  questionsPerPlayer: number;
  categories: string[];
  totalCategories: number;
};

const questions = (n: number) => `${n} ${n === 1 ? "question" : "questions"}`;

const categoriesText = (names: string[], total: number) =>
  names.length === total
    ? `all ${total} categories`
    : names.length === 1
      ? names[0]
      : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;

export function preGameContent(input: PreGameInput): PreGameContent {
  const together = input.players.length > 1;
  // Who plays first is the top of the turn order (the screen's list, 2026-11-24).

  if (input.mode === "trivia") {
    return together
      ? {
          eyebrow: "One device · Trivia",
          title: "Ready to play together?",
          intro:
            "Share this device and take turns. The screen always shows whose turn it is.",
          points: [
            {
              icon: "die",
              text: "On your turn, roll the die and answer a question from that category.",
            },
            {
              icon: "turns",
              text: "A correct answer lets you roll again. A wrong answer passes the turn.",
            },
            {
              icon: "kit",
              text: "The first player to complete their Resilience Kit wins.",
            },
          ],
        }
      : {
          eyebrow: "Single Player · Trivia",
          title: "Ready to build your Resilience Kit?",
          intro:
            "Every correct answer brings your Kit a little closer to complete.",
          points: [
            {
              icon: "die",
              text: "Roll the die to choose the category of your question.",
            },
            {
              icon: "answer",
              text: `Answer correctly to earn parts of your Kit: ${input.partsPerPiece} in each category.`,
            },
            {
              icon: "kit",
              text: "The game ends when your Resilience Kit is complete.",
            },
          ],
        };
  }

  const from = categoriesText(input.categories, input.totalCategories);
  return together
    ? {
        eyebrow: "One device · Quiz",
        title: "Ready to play together?",
        intro:
          "Share this device and take turns. The screen always shows whose turn it is.",
        points: [
          {
            icon: "turns",
            text: `Each player answers their own ${questions(input.questionsPerPlayer)}, from ${from}.`,
          },
          {
            icon: "learn",
            text: "After each answer, see the right answer and what to remember.",
          },
          { icon: "results", text: "At the end, see each player's results." },
        ],
      }
    : {
        eyebrow: "Single Player · Quiz",
        title: "Ready for your Quiz?",
        intro: "Learn as you play: every answer comes with an explanation.",
        points: [
          {
            icon: "answer",
            text: `Answer ${questions(input.questionsPerPlayer)} from ${from}.`,
          },
          {
            icon: "learn",
            text: "After each answer, see the right answer and what to remember.",
          },
          {
            icon: "results",
            text: "At the end, see how you did in each category.",
          },
        ],
      };
}

// Read aloud with Listen (never automatically). `players` in the order they play.
export function preGameSpeech(
  content: PreGameContent,
  players: { name: string }[],
): string[] {
  return [
    content.title,
    content.intro,
    ...content.points.map((p) => p.text),
    ...(players.length > 1
      ? [
          `${PRE_GAME_TEXT.players}: ${players.map((p) => p.name).join(", ")}.`,
        ]
      : []),
  ];
}
