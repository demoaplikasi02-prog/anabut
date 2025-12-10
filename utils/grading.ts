import { ExamKey, Student, GradedStudent } from '../types';

export const gradeStudent = (student: Student, key: ExamKey): GradedStudent => {
  let correctCount = 0;
  const incorrectIndices: number[] = [];

  key.answers.forEach((correctAnswer, index) => {
    // Case insensitive comparison, and handle empty answers
    const studentAnswer = student.answers[index] || '';
    if (studentAnswer.toUpperCase() === correctAnswer.toUpperCase()) {
      correctCount++;
    } else {
      incorrectIndices.push(index);
    }
  });

  const score = key.totalQuestions > 0 
    ? parseFloat(((correctCount / key.totalQuestions) * 100).toFixed(2)) 
    : 0;

  return {
    ...student,
    score,
    correctCount,
    isPassed: score >= key.passingGrade,
    incorrectIndices,
  };
};

export const gradeAllStudents = (students: Student[], key: ExamKey): GradedStudent[] => {
  return students.map(student => gradeStudent(student, key));
};

export const calculateQuestionDifficulty = (gradedStudents: GradedStudent[], totalQuestions: number) => {
  const errorCounts = new Array(totalQuestions).fill(0);

  gradedStudents.forEach(student => {
    student.incorrectIndices.forEach(index => {
      if (index < totalQuestions) {
        errorCounts[index]++;
      }
    });
  });

  // Find index with max errors
  let maxErrors = -1;
  let hardestIndex = -1;

  errorCounts.forEach((count, index) => {
    if (count > maxErrors) {
      maxErrors = count;
      hardestIndex = index;
    }
  });

  return { errorCounts, hardestIndex: maxErrors > 0 ? hardestIndex : null };
};

export interface ItemStat {
  questionIndex: number;
  correctAnswer: string;
  correctCount: number;
  totalStudents: number;
  percentage: number; // Tingkat Kesukaran (P) dalam persen
  difficultyLabel: 'Mudah' | 'Sedang' | 'Sukar';
  discriminatoryPower: number; // Daya Pembeda (D)
  discriminatoryLabel: 'Baik' | 'Cukup' | 'Jelek' | 'Buang';
  status: 'Diterima' | 'Revisi' | 'Ditolak';
  distribution: { [key: string]: number }; // e.g. { A: 10, B: 2, C: 0 ... }
}

export const calculateItemStats = (gradedStudents: GradedStudent[], key: ExamKey): ItemStat[] => {
  if (gradedStudents.length === 0) return [];
  
  const totalStudents = gradedStudents.length;

  // 1. Sort students by score for Discriminatory Power calculation (Top 27% vs Bottom 27%)
  const sortedStudents = [...gradedStudents].sort((a, b) => b.score - a.score);
  const groupSize = Math.max(1, Math.floor(totalStudents * 0.27));
  const upperGroup = sortedStudents.slice(0, groupSize);
  const lowerGroup = sortedStudents.slice(totalStudents - groupSize, totalStudents);

  return key.answers.map((ans, idx) => {
    const correctAnswer = ans.toUpperCase();
    
    // --- Distribution & Difficulty Logic ---
    let correctCount = 0;
    const distribution: { [key: string]: number } = { A: 0, B: 0, C: 0, D: 0, E: 0 };

    gradedStudents.forEach(s => {
       const studentAns = (s.answers[idx] || '').toUpperCase();
       if (['A', 'B', 'C', 'D', 'E'].includes(studentAns)) {
         distribution[studentAns] = (distribution[studentAns] || 0) + 1;
       }
       if (studentAns === correctAnswer) {
         correctCount++;
       }
    });

    const pValue = correctCount / totalStudents; // 0.0 - 1.0
    const percentage = pValue * 100;
    
    // Klasifikasi Tingkat Kesukaran (P)
    // P > 0.70 = Mudah
    // 0.30 <= P <= 0.70 = Sedang
    // P < 0.30 = Sukar
    let difficultyLabel: 'Mudah' | 'Sedang' | 'Sukar' = 'Sedang';
    if (pValue > 0.70) difficultyLabel = 'Mudah';
    else if (pValue < 0.30) difficultyLabel = 'Sukar';

    // --- Discriminatory Power (D) Logic ---
    // D = PA - PB (Proporsi Benar Atas - Proporsi Benar Bawah)
    const correctUpper = upperGroup.filter(s => (s.answers[idx] || '').toUpperCase() === correctAnswer).length;
    const correctLower = lowerGroup.filter(s => (s.answers[idx] || '').toUpperCase() === correctAnswer).length;
    
    const propUpper = correctUpper / groupSize;
    const propLower = correctLower / groupSize;
    const dValue = propUpper - propLower; // Range -1.0 to 1.0

    // Klasifikasi Daya Pembeda
    // D >= 0.30 = Baik/Diterima
    // 0.20 <= D < 0.30 = Cukup/Revisi
    // D < 0.20 = Jelek/Ditolak
    let discriminatoryLabel: 'Baik' | 'Cukup' | 'Jelek' | 'Buang' = 'Jelek';
    if (dValue >= 0.40) discriminatoryLabel = 'Baik';
    else if (dValue >= 0.30) discriminatoryLabel = 'Baik';
    else if (dValue >= 0.20) discriminatoryLabel = 'Cukup';
    else if (dValue >= 0.00) discriminatoryLabel = 'Jelek';
    else discriminatoryLabel = 'Buang'; // Negatif

    // --- Final Status Conclusion ---
    let status: 'Diterima' | 'Revisi' | 'Ditolak' = 'Diterima';
    
    if (discriminatoryLabel === 'Buang' || discriminatoryLabel === 'Jelek') {
        status = 'Ditolak';
    } else if (discriminatoryLabel === 'Cukup') {
        status = 'Revisi';
    } else {
        // Jika daya pembeda baik, cek tingkat kesukaran
        // Soal yang terlalu sukar (P < 0.1) atau terlalu mudah (P > 0.9) biasanya direvisi
        if (pValue < 0.1 || pValue > 0.9) status = 'Revisi';
    }

    return {
      questionIndex: idx,
      correctAnswer,
      correctCount,
      totalStudents,
      percentage,
      difficultyLabel,
      discriminatoryPower: parseFloat(dValue.toFixed(2)),
      discriminatoryLabel,
      status,
      distribution
    };
  });
};

export interface ReliabilityResult {
  alpha: number;
  interpretation: string;
  itemVariances: number[];
  totalVariance: number;
  nItems: number;
  nStudents: number;
}

export const calculateCronbachAlpha = (gradedStudents: GradedStudent[], key: ExamKey): ReliabilityResult => {
  const nStudents = gradedStudents.length;
  const nItems = key.totalQuestions;

  // Validasi data minimal
  if (nStudents < 2 || nItems < 2) {
    return {
      alpha: 0,
      interpretation: "Data tidak cukup (butuh min. 2 siswa & 2 soal)",
      itemVariances: [],
      totalVariance: 0,
      nItems,
      nStudents
    };
  }

  // 1. Hitung Varians Per Butir Soal (Item Variance)
  // Rumus Varians Item (skor 0/1): p * q
  // p = proporsi menjawab benar, q = proporsi menjawab salah (1-p)
  const itemVariances: number[] = [];
  let sumItemVariance = 0;

  for (let i = 0; i < nItems; i++) {
    const correctAnswer = key.answers[i].toUpperCase();
    let correctCount = 0;
    
    gradedStudents.forEach(s => {
      const ans = (s.answers[i] || '').toUpperCase();
      if (ans === correctAnswer) correctCount++;
    });

    const p = correctCount / nStudents;
    const q = 1 - p;
    const variance = p * q;
    
    itemVariances.push(parseFloat(variance.toFixed(4)));
    sumItemVariance += variance;
  }

  // 2. Hitung Varians Total Skor (Total Score Variance)
  // Menggunakan rumus varians populasi: sigma^2 = sum((x - mean)^2) / N
  const totalScores = gradedStudents.map(s => s.correctCount); // Skor mentah (bukan nilai 0-100)
  const meanTotal = totalScores.reduce((a, b) => a + b, 0) / nStudents;
  
  const sumSquaredDiffs = totalScores.reduce((acc, score) => {
    return acc + Math.pow(score - meanTotal, 2);
  }, 0);
  
  const totalVariance = sumSquaredDiffs / nStudents;

  // 3. Hitung Alpha Cronbach
  // Rumus: (K / (K-1)) * (1 - (SumVarItem / VarTotal))
  let alpha = 0;
  if (totalVariance > 0) {
    alpha = (nItems / (nItems - 1)) * (1 - (sumItemVariance / totalVariance));
  }

  // Interpretasi
  let interpretation = "";
  if (alpha >= 0.9) interpretation = "Istimewa (Sangat Reliabel)";
  else if (alpha >= 0.7) interpretation = "Tinggi (Reliabel)";
  else if (alpha >= 0.5) interpretation = "Cukup (Moderat)";
  else if (alpha >= 0.35) interpretation = "Rendah";
  else interpretation = "Sangat Rendah (Tidak Reliabel)";

  return {
    alpha: parseFloat(alpha.toFixed(3)),
    interpretation,
    itemVariances,
    totalVariance: parseFloat(totalVariance.toFixed(3)),
    nItems,
    nStudents
  };
};

export interface TopicStat {
  topic: string;
  score: number; // Percentage 0-100
  totalQuestions: number;
}

export const calculateTopicMastery = (gradedStudents: GradedStudent[], key: ExamKey): TopicStat[] => {
  // 1. Group questions by topic
  const topicMap: { [topic: string]: { correct: number; total: number } } = {};
  
  key.topics.forEach((topic, idx) => {
    const topicName = topic.trim() || 'Umum';
    if (!topicMap[topicName]) {
      topicMap[topicName] = { correct: 0, total: 0 };
    }
    
    // For each topic, count how many total attempts (students * questions in that topic)
    topicMap[topicName].total += gradedStudents.length;

    // Count correct answers for this question index across all students
    const correctAnswer = key.answers[idx].toUpperCase();
    gradedStudents.forEach(s => {
      if ((s.answers[idx] || '').toUpperCase() === correctAnswer) {
        topicMap[topicName].correct++;
      }
    });
  });

  // 2. Convert to Array format for Recharts
  const stats: TopicStat[] = Object.keys(topicMap).map(topic => {
    const { correct, total } = topicMap[topic];
    return {
      topic,
      score: total > 0 ? Math.round((correct / total) * 100) : 0,
      totalQuestions: Math.round(total / gradedStudents.length) // approximation of Qs per topic
    };
  });

  return stats;
};

export const calculateValidity = (gradedStudents: GradedStudent[], key: ExamKey) => {
  if (gradedStudents.length < 2) return [];

  const n = gradedStudents.length;
  // Total Skor per siswa
  const totalScores = gradedStudents.map(s => s.correctCount);
  
  // Sigma Total Skor (Y)
  const sumY = totalScores.reduce((a, b) => a + b, 0);
  const sumY2 = totalScores.reduce((a, b) => a + b * b, 0);

  return key.answers.map((ans, itemIdx) => {
    // Skor Item per siswa (X)
    const itemScores = gradedStudents.map(s => 
      (s.answers[itemIdx] || '').toUpperCase() === ans.toUpperCase() ? 1 : 0
    );

    const sumX = itemScores.reduce((a, b) => a + b, 0); // Jumlah Benar (Sama dengan correctCount)
    // Karena skor 0/1, maka SumX^2 sama dengan SumX
    
    // Sum XY
    const sumXY = itemScores.reduce((acc, x, i) => acc + (x * totalScores[i]), 0);

    // Rumus Korelasi Pearson (rxy)
    const numerator = (n * sumXY) - (sumX * sumY);
    const denominatorX = Math.sqrt((n * sumX) - (sumX * sumX)); // Ingat SumX2 = SumX untuk data dikotomis
    const denominatorY = Math.sqrt((n * sumY2) - (sumY * sumY));
    
    const denominator = denominatorX * denominatorY;

    let r = 0;
    if (denominator !== 0) {
      r = numerator / denominator;
    }

    // Interpretasi & Keputusan (Critical r table value approx 0.3 for n=30, simplified here)
    // Biasanya r_tabel 5% untuk N=30 adalah 0.361. Kita pakai threshold 0.3
    const isValid = r >= 0.3;
    
    return {
      questionIndex: itemIdx,
      rHitung: parseFloat(r.toFixed(3)),
      interpretation: r > 0.7 ? 'Sangat Tinggi' : r > 0.4 ? 'Cukup' : r > 0.2 ? 'Rendah' : 'Sangat Rendah',
      isValid
    };
  });
};
