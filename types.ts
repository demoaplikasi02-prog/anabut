export interface ExamKey {
  id: string;
  examName: string;
  subject: string;
  questionType: 'PG' | 'Essay'; // Added: Tipe Soal
  optionCount: number; // Added: Jumlah Opsi (e.g. 3 for A-C, 5 for A-E)
  totalQuestions: number;
  answers: string[]; // e.g., ['A', 'C', 'B', ...]
  topics: string[]; // Added: Topik/KD per soal
  passingGrade: number; // KKM
  createdAt: string;
}

export interface Student {
  id: string;
  name: string;
  nis: string;
  answers: string[]; // e.g., ['A', 'D', 'B', ...]
}

export interface GradedStudent extends Student {
  score: number;
  finalScore?: number; // Added for Katrol support
  rawScore?: number;   // Added for Katrol support
  correctCount: number;
  isPassed: boolean;
  incorrectIndices: number[]; // Indices of wrong answers
}

export interface DashboardStats {
  totalStudents: number;
  averageScore: number;
  passRate: number;
  hardestQuestionIndex: number | null; // Index of the question most students got wrong
}