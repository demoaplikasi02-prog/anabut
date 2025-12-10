import React, { useMemo, useState } from 'react';
import { AlertTriangle, Search, Download, RefreshCw, SlidersHorizontal, Info, CheckCircle2, XCircle, Radar as RadarIcon, TrendingUp, TrendingDown } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis } from 'recharts';
import { ExamKey, Student } from '../types';
import { gradeAllStudents, calculateItemStats, calculateTopicMastery } from '../utils/grading';

// Declare XLSX globally since we loaded it via script tag
declare const XLSX: any;

interface AnalysisProps {
  examKey: ExamKey | null;
  students: Student[];
}

export const Analysis: React.FC<AnalysisProps> = ({ examKey, students }) => {
  const [searchTerm, setSearchTerm] = useState('');
  
  // Katrol (Grade Boosting) State
  const [katrolActive, setKatrolActive] = useState(false);
  const [katrolMin, setKatrolMin] = useState<number>(75);
  const [katrolMax, setKatrolMax] = useState<number>(100);

  // 1. Grade Students & Calculate Stats
  const processedData = useMemo(() => {
    if (!examKey) return { students: [], itemStats: [], topicStats: [] };

    const rawGraded = gradeAllStudents(students, examKey);
    const itemStats = calculateItemStats(rawGraded, examKey);
    const topicStats = calculateTopicMastery(rawGraded, examKey);

    // Apply Katrol if active
    const finalGraded = rawGraded.map(student => {
      let finalScore = student.score;
      if (katrolActive) {
        // Linear Interpolation: 0 -> Min, 100 -> Max
        const boosted = katrolMin + (student.score / 100) * (katrolMax - katrolMin);
        finalScore = parseFloat(Math.min(boosted, 100).toFixed(1));
      }

      return {
        ...student,
        finalScore,
        rawScore: student.score,
        isPassed: finalScore >= examKey.passingGrade
      };
    });

    // Sort by Final Score Descending
    finalGraded.sort((a, b) => b.finalScore - a.finalScore);

    return { students: finalGraded, itemStats, topicStats };
  }, [examKey, students, katrolActive, katrolMin, katrolMax]);

  // 2. Filter for Search
  const filteredStudents = useMemo(() => {
    return processedData.students.filter(s => 
      s.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
      s.nis.includes(searchTerm)
    );
  }, [processedData.students, searchTerm]);

  // 3. Distribution Data
  const distributionData = useMemo(() => {
    const data = [
      { name: '0-50', count: 0 },
      { name: '51-74', count: 0 },
      { name: '75-85', count: 0 },
      { name: '86-100', count: 0 },
    ];

    processedData.students.forEach(s => {
      const score = s.finalScore;
      if (score <= 50) data[0].count++;
      else if (score <= 74) data[1].count++;
      else if (score <= 85) data[2].count++;
      else data[3].count++;
    });

    return data;
  }, [processedData.students]);

  // Find Strongest and Weakest Topics
  const topicInsights = useMemo(() => {
    if (processedData.topicStats.length === 0) return null;
    const sorted = [...processedData.topicStats].sort((a, b) => b.score - a.score);
    return {
      best: sorted[0],
      worst: sorted[sorted.length - 1]
    };
  }, [processedData.topicStats]);

  // 4. Export to Excel (Multi-sheet)
  const handleExportExcel = () => {
    if (!examKey) return;
    if (typeof XLSX === 'undefined') {
      alert("Library Excel belum dimuat. Mohon refresh halaman.");
      return;
    }

    const wb = XLSX.utils.book_new();

    // --- Sheet 1: Rekap Nilai ---
    const rekapData = processedData.students.map((s, i) => ({
      'No': i + 1,
      'Nama Siswa': s.name,
      'NIS': s.nis,
      'Jml Benar': s.correctCount,
      'Nilai Murni': s.rawScore,
      'Nilai Akhir (Katrol)': s.finalScore,
      'Status': s.isPassed ? 'Tuntas' : 'Belum Tuntas'
    }));
    const wsRekap = XLSX.utils.json_to_sheet(rekapData);
    const wscolsRekap = [{wch: 5}, {wch: 30}, {wch: 15}, {wch: 10}, {wch: 15}, {wch: 20}, {wch: 15}];
    wsRekap['!cols'] = wscolsRekap;
    XLSX.utils.book_append_sheet(wb, wsRekap, "Rekap Nilai");

    // --- Sheet 2: Analisis Soal ---
    const analData = processedData.itemStats.map(stat => ({
      'No': stat.questionIndex + 1,
      'Topik': examKey.topics[stat.questionIndex] || '-',
      'Kunci': stat.correctAnswer,
      'Tingkat Kesukaran': `${stat.difficultyLabel} (${stat.percentage.toFixed(1)}%)`,
      'Daya Pembeda': `${stat.discriminatoryLabel} (${stat.discriminatoryPower})`,
      'Status Soal': stat.status,
      'Pilih A': stat.distribution.A,
      'Pilih B': stat.distribution.B,
      'Pilih C': stat.distribution.C,
      'Pilih D': stat.distribution.D,
      'Pilih E': stat.distribution.E,
    }));
    const wsAnal = XLSX.utils.json_to_sheet(analData);
    // Adjust column widths
    const wscolsAnal = [{wch: 5}, {wch: 20}, {wch: 6}, {wch: 20}, {wch: 20}, {wch: 15}, {wch: 8}, {wch: 8}, {wch: 8}, {wch: 8}, {wch: 8}];
    wsAnal['!cols'] = wscolsAnal;
    XLSX.utils.book_append_sheet(wb, wsAnal, "Analisis Soal");

    // --- Sheet 3: Jawaban Siswa ---
    const answerHeader = ['No', 'Nama Siswa', 'NIS', ...examKey.answers.map((_, i) => `Soal ${i+1}`)];
    const answerRows = processedData.students.map((s, i) => [
      i + 1,
      s.name,
      s.nis,
      ...s.answers
    ]);
    const wsAnswers = XLSX.utils.aoa_to_sheet([answerHeader, ...answerRows]);
    XLSX.utils.book_append_sheet(wb, wsAnswers, "Jawaban Siswa");

    XLSX.writeFile(wb, `Hasil_Analisis_${examKey.examName.replace(/\s+/g, '_')}.xlsx`);
  };

  if (!examKey) {
    return (
      <div className="flex flex-col items-center justify-center h-96 bg-white rounded-xl shadow-sm border border-gray-100 p-8 text-center animate-fade-in">
        <div className="bg-yellow-100 p-4 rounded-full mb-4">
          <AlertTriangle className="w-8 h-8 text-yellow-600" />
        </div>
        <h3 className="text-xl font-bold text-gray-800 mb-2">Data Tidak Tersedia</h3>
        <p className="text-gray-500 max-w-md">
          Belum ada kunci jawaban atau data siswa untuk dianalisis.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in font-sans pb-10">
      
      {/* Header Control Panel */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h2 className="text-xl font-bold text-gray-800">Hasil & Analisis Komprehensif</h2>
          <div className="flex items-center text-sm text-gray-500 mt-1 space-x-2">
             <span>Kelas: Semua</span>
             <span>•</span>
             <span>KKM: {examKey.passingGrade}</span>
             <span>•</span>
             <span>Soal: {examKey.totalQuestions}</span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-4">
           {/* Katrol Control */}
           <div className="flex items-center bg-gray-50 rounded-lg p-1 border border-gray-200 shadow-sm">
              <div className="flex items-center px-3 gap-2 py-2">
                <SlidersHorizontal className="w-4 h-4 text-gray-500" />
                <span className="text-sm font-semibold text-gray-700 hidden sm:inline">Katrol Nilai</span>
              </div>
              <div className="flex items-center gap-2 border-l border-gray-200 pl-3 pr-2 py-1">
                 <input 
                   type="number" 
                   value={katrolMin}
                   onChange={(e) => setKatrolMin(Number(e.target.value))}
                   className="w-14 px-1 py-1.5 text-center text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 outline-none"
                   min="0" max="100"
                 />
                 <span className="text-gray-400 font-medium">-</span>
                 <input 
                   type="number" 
                   value={katrolMax}
                   onChange={(e) => setKatrolMax(Number(e.target.value))}
                   className="w-14 px-1 py-1.5 text-center text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 outline-none"
                   min="0" max="100"
                 />
                 <button 
                   onClick={() => setKatrolActive(!katrolActive)}
                   className={`ml-2 px-3 py-1.5 rounded text-sm font-bold transition-all shadow-sm ${katrolActive ? 'bg-blue-600 text-white hover:bg-blue-700' : 'bg-gray-200 text-gray-500 hover:bg-gray-300'}`}
                 >
                   {katrolActive ? 'ON' : 'OFF'}
                 </button>
              </div>
           </div>

           {/* Export Button */}
           <button 
             onClick={handleExportExcel}
             className="flex items-center px-5 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 shadow-md transition-all text-sm font-bold"
           >
             <Download className="w-4 h-4 mr-2" />
             Export Lengkap
           </button>
        </div>
      </div>

      {/* Info Alert */}
      <div className={`border px-4 py-3 rounded-xl flex items-start text-sm transition-all duration-300 ${katrolActive ? 'bg-blue-50 border-blue-200 text-blue-800' : 'bg-gray-50 border-gray-200 text-gray-500'}`}>
           <RefreshCw className={`w-4 h-4 mt-0.5 mr-2 flex-shrink-0 ${katrolActive ? 'animate-spin-slow' : ''}`} />
           <p>
             {katrolActive ? (
                <>
                  <span className="font-bold">Mode Katrol Aktif:</span> Nilai murni siswa dikonversi secara linear ke rentang {katrolMin}-{katrolMax}.
                </>
             ) : (
                "Mode Standar: Menampilkan nilai murni siswa berdasarkan jumlah jawaban benar."
             )}
           </p>
      </div>

      {/* NEW: Diagnostic Section (Radar Chart) */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <div className="flex flex-col md:flex-row gap-8">
           {/* Chart */}
           <div className="flex-1 flex flex-col items-center">
              <h3 className="text-lg font-bold text-gray-800 mb-2 flex items-center self-start">
                 <RadarIcon className="w-5 h-5 mr-2 text-blue-600" />
                 Peta Diagnostik Penguasaan Materi
              </h3>
              <div className="w-full h-[300px]">
                 <ResponsiveContainer width="100%" height="100%">
                    <RadarChart cx="50%" cy="50%" outerRadius="80%" data={processedData.topicStats}>
                      <PolarGrid />
                      <PolarAngleAxis dataKey="topic" tick={{ fontSize: 12, fontWeight: 'bold' }} />
                      <PolarRadiusAxis angle={30} domain={[0, 100]} />
                      <Radar
                        name="Penguasaan Kelas"
                        dataKey="score"
                        stroke="#2563EB"
                        fill="#3B82F6"
                        fillOpacity={0.5}
                      />
                      <Tooltip />
                    </RadarChart>
                 </ResponsiveContainer>
              </div>
           </div>

           {/* Insights */}
           <div className="w-full md:w-80 space-y-4">
              <h4 className="font-bold text-gray-700 mb-3">Insight Pembelajaran</h4>
              
              <div className="bg-green-50 border border-green-200 rounded-xl p-4">
                 <div className="flex items-center mb-2">
                    <TrendingUp className="w-5 h-5 text-green-600 mr-2" />
                    <span className="text-sm font-bold text-green-800">Materi Terkuat</span>
                 </div>
                 {topicInsights ? (
                   <>
                     <p className="text-lg font-bold text-gray-800">{topicInsights.best.topic}</p>
                     <p className="text-sm text-green-700">Penguasaan Kelas: {topicInsights.best.score}%</p>
                   </>
                 ) : (
                   <p className="text-sm text-gray-500 italic">Belum ada data</p>
                 )}
              </div>

              <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                 <div className="flex items-center mb-2">
                    <TrendingDown className="w-5 h-5 text-red-600 mr-2" />
                    <span className="text-sm font-bold text-red-800">Perlu Remedial (Terlemah)</span>
                 </div>
                 {topicInsights ? (
                   <>
                     <p className="text-lg font-bold text-gray-800">{topicInsights.worst.topic}</p>
                     <p className="text-sm text-red-700">Penguasaan Kelas: {topicInsights.worst.score}%</p>
                     <p className="text-xs text-gray-500 mt-2">Disarankan mengulang materi ini sebelum lanjut ke bab berikutnya.</p>
                   </>
                 ) : (
                   <p className="text-sm text-gray-500 italic">Belum ada data</p>
                 )}
              </div>
           </div>
        </div>
      </div>

      {/* Grid: Item Analysis & Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        
        {/* Item Analysis Card (Wider) */}
        <div className="lg:col-span-3 bg-white rounded-xl shadow-sm border border-gray-100 p-0 flex flex-col h-[500px]">
           <div className="p-5 border-b border-gray-100 flex justify-between items-center bg-gray-50/50 rounded-t-xl">
             <h3 className="text-lg font-bold text-gray-800">Analisis Butir Soal</h3>
             <div className="flex gap-2 text-xs">
                <span className="flex items-center"><span className="w-2 h-2 bg-green-500 rounded-full mr-1"></span>Diterima</span>
                <span className="flex items-center"><span className="w-2 h-2 bg-yellow-400 rounded-full mr-1"></span>Revisi</span>
                <span className="flex items-center"><span className="w-2 h-2 bg-red-500 rounded-full mr-1"></span>Ditolak</span>
             </div>
           </div>
           
           <div className="flex-1 overflow-y-auto custom-scrollbar p-5 space-y-6">
              {processedData.itemStats.map((item) => (
                <div key={item.questionIndex} className="relative">
                   {/* Header Row: Question Num, Key, Badges */}
                   <div className="flex justify-between items-start mb-3">
                      <div className="flex flex-col">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="bg-gray-100 text-gray-700 font-bold px-2 py-1 rounded text-xs">
                            No. {item.questionIndex + 1}
                          </span>
                          <span className="text-sm text-gray-500">
                            Kunci: <strong className="text-gray-900 bg-green-100 px-1.5 rounded">{item.correctAnswer}</strong>
                          </span>
                        </div>
                        {/* Topic Label */}
                        {examKey.topics[item.questionIndex] && (
                           <span className="text-[10px] text-gray-400 font-mono bg-gray-50 px-1 rounded w-fit">
                              Topik: {examKey.topics[item.questionIndex]}
                           </span>
                        )}
                      </div>
                      <div className="flex gap-2">
                         {/* Badge Tingkat Kesukaran */}
                         <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded border ${
                            item.difficultyLabel === 'Sukar' ? 'bg-red-50 text-red-700 border-red-200' :
                            item.difficultyLabel === 'Mudah' ? 'bg-green-50 text-green-700 border-green-200' :
                            'bg-yellow-50 text-yellow-700 border-yellow-200'
                         }`}>
                           {item.difficultyLabel} ({item.percentage.toFixed(0)}%)
                         </span>
                         
                         {/* Badge Status */}
                         <span className={`flex items-center text-[10px] uppercase font-bold px-2 py-0.5 rounded text-white ${
                            item.status === 'Diterima' ? 'bg-green-500' :
                            item.status === 'Revisi' ? 'bg-yellow-400' :
                            'bg-red-500'
                         }`}>
                           {item.status}
                         </span>
                      </div>
                   </div>

                   {/* Distribution Bar Chart (Manual Implementation with Flex) */}
                   <div className="space-y-1">
                      <div className="flex h-6 w-full rounded-md overflow-hidden text-[10px] font-bold text-white leading-6">
                        {['A', 'B', 'C', 'D', 'E'].map(opt => {
                           const count = item.distribution[opt] || 0;
                           const pct = item.totalStudents > 0 ? (count / item.totalStudents) * 100 : 0;
                           if (pct === 0) return null; // Don't render empty bars
                           
                           let bgColor = 'bg-gray-300'; // Default Distractor
                           if (opt === item.correctAnswer) bgColor = 'bg-green-500'; // Key
                           else if (pct > 20) bgColor = 'bg-red-400'; // Strong Distractor (>20%)
                           else bgColor = 'bg-blue-300'; // Weak Distractor

                           return (
                             <div 
                               key={opt} 
                               className={`${bgColor} border-r border-white/20 text-center transition-all`} 
                               style={{ width: `${pct}%` }}
                               title={`${opt}: ${count} siswa`}
                             >
                               {pct > 10 && opt}
                             </div>
                           );
                        })}
                      </div>
                      
                      {/* Legend / Info per option */}
                      <div className="flex justify-between text-[10px] text-gray-400 px-0.5">
                        {['A', 'B', 'C', 'D', 'E'].map(opt => (
                           <div key={opt} className={`flex flex-col items-center ${opt === item.correctAnswer ? 'text-green-600 font-bold' : ''}`}>
                             <span>{opt}</span>
                             <span>{item.distribution[opt] || 0}</span>
                           </div>
                        ))}
                      </div>
                   </div>
                   
                   {/* Divider */}
                   {item.questionIndex < processedData.itemStats.length - 1 && (
                     <div className="h-px bg-gray-100 mt-4"></div>
                   )}
                </div>
              ))}
           </div>
        </div>

        {/* Grade Distribution Chart (Narrower) */}
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-100 p-6 h-[500px] flex flex-col">
           <h3 className="text-lg font-bold text-gray-800 mb-2">Sebaran Nilai Akhir</h3>
           <p className="text-xs text-gray-500 mb-6">Distribusi frekuensi nilai siswa</p>
           
           <div className="flex-1 w-full min-h-0">
             <ResponsiveContainer width="100%" height="100%">
                <BarChart data={distributionData} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                  <XAxis 
                    dataKey="name" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: '#6B7280', fontSize: 11, fontWeight: 600 }}
                    dy={10}
                  />
                  <YAxis hide />
                  <Tooltip 
                     cursor={{ fill: '#eff6ff' }}
                     contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
                  />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]} animationDuration={1000}>
                    {distributionData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={index === 3 ? '#10B981' : index === 2 ? '#3B82F6' : index === 1 ? '#F59E0B' : '#EF4444'} /> 
                    ))}
                  </Bar>
                </BarChart>
             </ResponsiveContainer>
           </div>
           
           {/* Chart Legend */}
           <div className="mt-4 grid grid-cols-2 gap-2">
              {distributionData.map((d, i) => (
                <div key={i} className="bg-gray-50 rounded p-2 flex justify-between items-center">
                   <span className="text-xs text-gray-500 font-medium">{d.name}</span>
                   <span className="text-sm font-bold text-gray-800">{d.count}</span>
                </div>
              ))}
           </div>
        </div>

      </div>

      {/* Student Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden mt-8">
        <div className="p-6 border-b border-gray-100 flex flex-col sm:flex-row justify-between items-center gap-4 bg-white">
          <h3 className="text-lg font-bold text-gray-800">Detail Nilai Siswa</h3>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input 
              type="text" 
              placeholder="Cari Siswa / NIS..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider w-1/4">Identitas Siswa</th>
                <th className="px-6 py-4 text-center text-xs font-bold text-gray-500 uppercase tracking-wider">Benar / Total</th>
                <th className="px-6 py-4 text-center text-xs font-bold text-gray-500 uppercase tracking-wider">Nilai Murni</th>
                <th className={`px-6 py-4 text-center text-xs font-bold uppercase tracking-wider ${katrolActive ? 'bg-blue-50 text-blue-700' : 'text-gray-500'}`}>
                  Nilai Akhir
                </th>
                <th className="px-6 py-4 text-center text-xs font-bold text-gray-500 uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredStudents.length === 0 ? (
                <tr>
                   <td colSpan={5} className="px-6 py-12 text-center text-gray-400">
                     <div className="flex flex-col items-center">
                        <Info className="w-8 h-8 mb-2 text-gray-300" />
                        <p>Tidak ada data siswa ditemukan.</p>
                     </div>
                   </td>
                </tr>
              ) : (
                filteredStudents.map((student, index) => (
                  <tr key={student.id} className="hover:bg-gray-50 transition-colors border-b border-gray-50 last:border-0">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-bold text-gray-800">{student.name}</div>
                      <div className="text-xs text-gray-400 mt-0.5 font-mono">{student.nis || 'No NIS'}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 text-center">
                      <span className="font-bold text-green-600">{student.correctCount}</span>
                      <span className="text-gray-400 mx-1">/</span>
                      <span>{examKey?.totalQuestions}</span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center text-sm font-medium text-gray-500">
                      {student.rawScore}
                    </td>
                    <td className={`px-6 py-4 whitespace-nowrap text-center ${katrolActive ? 'bg-blue-50/30' : ''}`}>
                      <span className={`text-lg font-extrabold ${katrolActive ? 'text-blue-600' : 'text-gray-800'}`}>
                        {student.finalScore}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      {student.isPassed ? (
                        <div className="flex items-center justify-center space-x-1.5 px-3 py-1 rounded-full bg-green-100 w-fit mx-auto">
                          <CheckCircle2 className="w-3.5 h-3.5 text-green-700" />
                          <span className="text-xs font-bold text-green-700">Tuntas</span>
                        </div>
                      ) : (
                        <div className="flex items-center justify-center space-x-1.5 px-3 py-1 rounded-full bg-red-100 w-fit mx-auto">
                           <XCircle className="w-3.5 h-3.5 text-red-700" />
                           <span className="text-xs font-bold text-red-700">Remedial</span>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
