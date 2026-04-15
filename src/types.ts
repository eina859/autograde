export interface RubricLevel {
  tahap: string;
  skor: number;
  kriteria: string;
}

export interface Question {
  id: number;
  soalan: string;
  skema: string;
}

export interface FeedbackItem {
  questionId: number;
  score: number;
  tahap: string;
  feedback: string;
  studentAnswer: string;
}

export interface GradingResult {
  totalScore: number;
  maxScore: number;
  feedbacks: FeedbackItem[];
  overallSummary: string;
}

export const RUBRIC: RubricLevel[] = [
  {
    tahap: "Cemerlang",
    skor: 4,
    kriteria: "Jawapan sangat tepat, lengkap, menunjukkan pemahaman mendalam terhadap petikan. Huraian jelas serta disokong dengan contoh atau penjelasan yang relevan."
  },
  {
    tahap: "Baik",
    skor: 3,
    kriteria: "Jawapan tepat tetapi huraian kurang mendalam. Idea utama dinyatakan dengan jelas namun contoh atau penerangan terhad."
  },
  {
    tahap: "Memadai",
    skor: 2,
    kriteria: "Jawapan separa tepat. Pemahaman terhadap petikan adalah sederhana dan huraian kurang jelas."
  },
  {
    tahap: "Lemah",
    skor: 1,
    kriteria: "Jawapan tidak tepat atau sangat terhad. Menunjukkan kefahaman yang sangat minimum terhadap petikan."
  },
  {
    tahap: "Tiada Jawapan",
    skor: 0,
    kriteria: "Tiada jawapan atau jawapan tidak berkaitan langsung dengan soalan."
  }
];

export const QUESTIONS: Question[] = [
  {
    id: 1,
    soalan: "Apakah maksud alam sekitar seperti yang dinyatakan dalam petikan?",
    skema: "Alam sekitar merujuk kepada semua komponen semula jadi seperti hutan, sungai, udara dan ekosistem yang menyokong kehidupan di bumi."
  },
  {
    id: 2,
    soalan: "Nyatakan dua punca utama kemerosotan alam sekitar berdasarkan petikan.",
    skema: "Antara punca kemerosotan alam sekitar ialah aktiviti perindustrian dan pembalakan yang tidak terkawal."
  },
  {
    id: 3,
    soalan: "Jelaskan dua kesan kemerosotan alam sekitar kepada manusia atau ekosistem.",
    skema: "Kesan kemerosotan alam sekitar termasuk pencemaran yang menjejaskan kesihatan manusia serta kemusnahan habitat hidupan liar."
  },
  {
    id: 4,
    soalan: "Cadangkan dua langkah yang boleh diambil oleh masyarakat untuk memelihara alam sekitar.",
    skema: "Masyarakat boleh mengamalkan kitar semula dan mengurangkan penggunaan plastik bagi memelihara alam sekitar."
  },
  {
    id: 5,
    soalan: "Pada pendapat anda, mengapakah pemeliharaan alam sekitar penting untuk generasi akan datang?",
    skema: "Pemeliharaan alam sekitar penting supaya generasi akan datang dapat menikmati sumber semula jadi yang bersih dan seimbang."
  }
];
