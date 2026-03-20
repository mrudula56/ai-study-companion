export type Subject = "Math" | "Science" | "English";

export type QuizQuestion = {
  id: string;
  topic: string;
  prompt: string;
  choices: string[];
  correctIndex: number;
  explanation: string;
};

export const SUBJECTS: Subject[] = ["Math", "Science", "English"];

export const QUIZ_BANK: Record<Subject, QuizQuestion[]> = {
  Math: [
    {
      id: "math-frac-1",
      topic: "Fractions",
      prompt: "What is 1/2 + 1/2 ?",
      choices: ["1/3", "1/2", "1", "2"],
      correctIndex: 2,
      explanation:
        "Add fractions with the same denominator: (1 + 1)/2 = 2/2 = 1.",
    },
    {
      id: "math-algebra-1",
      topic: "Algebra",
      prompt: "Solve for x: 2x + 3 = 7",
      choices: ["x = 1", "x = 2", "x = 3", "x = 4"],
      correctIndex: 1,
      explanation:
        "Subtract 3: 2x = 4, then divide by 2: x = 2.",
    },
    {
      id: "math-geo-1",
      topic: "Geometry",
      prompt: "A rectangle has length 5 and width 3. What is its area?",
      choices: ["8", "12", "15", "18"],
      correctIndex: 2,
      explanation: "Area of a rectangle = length × width = 5 × 3 = 15.",
    },
    {
      id: "math-arith-1",
      topic: "Order of Operations",
      prompt: "Compute: 3 + 4 × 2",
      choices: ["11", "14", "10", "20"],
      correctIndex: 0,
      explanation:
        "Do multiplication first: 4 × 2 = 8, then 3 + 8 = 11.",
    },
    {
      id: "math-prob-1",
      topic: "Probability",
      prompt: "On a fair 6-sided die, what is the probability of rolling an even number?",
      choices: ["1/6", "1/3", "1/2", "2/3"],
      correctIndex: 2,
      explanation:
        "Even outcomes are 2, 4, 6 (3 outcomes out of 6): 3/6 = 1/2.",
    },
  ],
  Science: [
    {
      id: "sci-bio-1",
      topic: "Biology",
      prompt: "Which of the following is the basic unit of life?",
      choices: ["Atom", "Cell", "Tissue", "Organ"],
      correctIndex: 1,
      explanation: "Cells are the smallest living units in living organisms.",
    },
    {
      id: "sci-phys-1",
      topic: "Physics",
      prompt: "Newton’s second law relates force to which quantities?",
      choices: ["Mass and velocity", "Mass and acceleration", "Distance and time", "Weight and area"],
      correctIndex: 1,
      explanation:
        "Newton’s second law: F = m × a, so force depends on mass and acceleration.",
    },
    {
      id: "sci-chem-1",
      topic: "Chemistry",
      prompt: "A solution with pH less than 7 is:",
      choices: ["Neutral", "Acidic", "Basic", "Salt"],
      correctIndex: 1,
      explanation: "pH < 7 indicates an acidic solution.",
    },
    {
      id: "sci-earth-1",
      topic: "Earth Science",
      prompt: "Which process is part of the water cycle where water vapor becomes liquid droplets?",
      choices: ["Evaporation", "Condensation", "Precipitation", "Collection"],
      correctIndex: 1,
      explanation:
        "Condensation is when water vapor cools and turns into liquid droplets.",
    },
    {
      id: "sci-renew-1",
      topic: "Energy",
      prompt: "Which of these is a renewable energy source?",
      choices: ["Coal", "Oil", "Solar", "Natural gas"],
      correctIndex: 2,
      explanation:
        "Solar energy comes from the sun, which replenishes naturally over time.",
    },
  ],
  English: [
    {
      id: "eng-gram-1",
      topic: "Grammar",
      prompt: "Choose the correct sentence: She ____ to school every day.",
      choices: ["go", "goes", "going", "gone"],
      correctIndex: 1,
      explanation:
        "With 'she' (3rd person singular), use 'goes'.",
    },
    {
      id: "eng-vocab-1",
      topic: "Vocabulary",
      prompt: "Which word is closest in meaning to 'rapid'?",
      choices: ["careful", "slow", "fast", "quiet"],
      correctIndex: 2,
      explanation:
        "'Rapid' means 'fast'.",
    },
    {
      id: "eng-read-1",
      topic: "Reading Comprehension",
      prompt:
        "Read: 'Maya loves reading. Every weekend, she visits the library and borrows three books.' What does Maya do every weekend?",
      choices: ["She watches movies", "She visits the library", "She writes essays", "She studies alone"],
      correctIndex: 1,
      explanation:
        "The text says she visits the library and borrows books every weekend.",
    },
    {
      id: "eng-spell-1",
      topic: "Spelling",
      prompt: "Choose the correctly spelled word: definitly / definitely",
      choices: ["definitly", "definitely", "definitlyy", "definately"],
      correctIndex: 1,
      explanation:
        "The correct spelling is 'definitely'.",
    },
    {
      id: "eng-punct-1",
      topic: "Writing Skills",
      prompt: "Choose the sentence with correct punctuation.",
      choices: [
        "I like apples they are sweet.",
        "I like apples; they are sweet.",
        "I like apples, they are sweet.",
        "I like apples they are sweet,",
      ],
      correctIndex: 1,
      explanation:
        "A semicolon can join two closely related independent clauses.",
    },
  ],
};

