import React, { useMemo } from 'react';
import { AlertTriangle, ShieldCheck, HelpCircle, Activity, Info } from 'lucide-react';
import { ExamKey, Student } from '../types';
import { gradeAllStudents, calculateCronbachAlpha } from '../utils/grading';
import { StatCard } from './ui/StatCard';

interface ReliabilityProps {
  examKey: ExamKey | null;
  students: Student[];
}

export const Reliability: React.FC<ReliabilityProps> = ({ examKey, students }) => {
  const result = useMemo(() => {
    if (!examKey || students.length < 2) return null;
    const graded = gradeAllStudents(students, examKey);
    return calculateCronbachAlpha(graded, examKey);
  }, [examKey, students]);

  if (!examKey || students.length < 2) {
    return (
      <div className="flex flex-col items-center justify-center h-96 bg-white rounded-xl shadow-sm border border-gray-100 p-8 text-center animate-fade-in">
        <div className="bg-yellow-100 p-4 rounded-full mb-4">
          <AlertTriangle className="w-8 h-8 text-yellow-600" />
        </div>
        <h3 className="text-xl font-bold text-gray-800 mb-2">Data Tidak Cukup</h3>
        <p className="text-gray-500 max-w-md">
          Uji Reliabilitas membutuhkan Kunci Jawaban dan minimal 2 Data Siswa.
        </p>
      </div>
    );
  }

  // Calculate percentage for gauge (0-1 mapped to 0-100%)
  const gaugePercent = Math.max(0, Math.min(1, result?.alpha || 0)) * 100;
  
  let colorClass = "text-red-600";
  let bgClass = "bg-red-100";
  let borderColor = "border-red-200";

  if (result && result.alpha >= 0.7) {
    colorClass = "text-green-600";
    bgClass = "bg-green-100";
    borderColor = "border-green-200";
  } else if (result && result.alpha >= 0.5) {
    colorClass = "text-yellow-600";
    bgClass = "bg-yellow-100";
    borderColor = "border-yellow-200";
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex-1">
             <h2 className="text-2xl font-bold text-gray-800 flex items-center">
               <ShieldCheck className="w-6 h-6 mr-3 text-blue-600" />
               Uji Reliabilitas Tes
             </h2>
             <p className="text-gray-500 mt-1">Menggunakan metode <span className="font-semibold text-gray-700">Cronbach's Alpha</span> untuk mengukur konsistensi internal instrumen soal.</p>
          </div>
          <div className="flex items-center space-x-4 bg-gray-50 px-4 py-2 rounded-lg border border-gray-200">
             <div className="text-right">
                <p className="text-xs text-gray-500 uppercase font-bold">Responden</p>
                <p className="font-bold text-gray-800">{result?.nStudents} Siswa</p>
             </div>
             <div className="h-8 w-px bg-gray-300"></div>
             <div className="text-right">
                <p className="text-xs text-gray-500 uppercase font-bold">Item Soal</p>
                <p className="font-bold text-gray-800">{result?.nItems} Butir</p>
             </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Main Result Card */}
        <div className={`rounded-xl shadow-sm border p-8 flex flex-col items-center justify-center text-center ${bgClass} ${borderColor}`}>
            <h3 className="text-lg font-medium text-gray-600 mb-4">Koefisien Alpha</h3>
            <div className="relative mb-4">
              <svg className="w-40 h-40 transform -rotate-90">
                <circle
                  cx="80"
                  cy="80"
                  r="70"
                  stroke="currentColor"
                  strokeWidth="12"
                  fill="transparent"
                  className="text-white opacity-50"
                />
                <circle
                  cx="80"
                  cy="80"
                  r="70"
                  stroke="currentColor"
                  strokeWidth="12"
                  fill="transparent"
                  strokeDasharray={440}
                  strokeDashoffset={440 - (440 * gaugePercent) / 100}
                  className={`${colorClass} transition-all duration-1000 ease-out`}
                />
              </svg>
              <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
                <span className={`text-4xl font-extrabold ${colorClass}`}>{result?.alpha}</span>
              </div>
            </div>
            <div className={`px-4 py-2 rounded-full font-bold text-sm bg-white/50 border border-white/20 ${colorClass}`}>
               {result?.interpretation}
            </div>
        </div>

        {/* Interpretation Guide */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
           <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center">
             <HelpCircle className="w-5 h-5 mr-2 text-blue-500" />
             Panduan Interpretasi
           </h3>
           <div className="space-y-3">
              {[
                { range: '> 0.90', label: 'Istimewa', desc: 'Konsistensi sangat tinggi', color: 'bg-green-100 text-green-800' },
                { range: '0.70 - 0.90', label: 'Tinggi', desc: 'Tes reliabel (Standar yang diharapkan)', color: 'bg-green-50 text-green-700' },
                { range: '0.50 - 0.70', label: 'Cukup', desc: 'Moderat, mungkin perlu perbaikan', color: 'bg-yellow-50 text-yellow-700' },
                { range: '< 0.50', label: 'Rendah', desc: 'Tes tidak konsisten, perlu revisi besar', color: 'bg-red-50 text-red-700' },
              ].map((item, idx) => (
                <div key={idx} className={`flex items-center justify-between p-3 rounded-lg ${item.color} ${result?.interpretation.includes(item.label) ? 'ring-2 ring-blue-500 ring-offset-2' : ''}`}>
                   <div className="flex items-center space-x-3">
                     <span className="font-mono font-bold text-sm w-20">{item.range}</span>
                     <span className="font-bold">{item.label}</span>
                   </div>
                   <span className="text-xs opacity-80 hidden sm:block">{item.desc}</span>
                </div>
              ))}
           </div>
           
           <div className="mt-6 p-4 bg-blue-50 rounded-lg text-xs text-blue-800 flex items-start">
              <Info className="w-4 h-4 mr-2 flex-shrink-0 mt-0.5" />
              <p>
                <strong>Tips:</strong> Jika nilai Alpha rendah, periksa tabel varians di bawah. Soal dengan varians sangat kecil (misal: semua siswa menjawab benar) tidak berkontribusi pada reliabilitas dan mungkin perlu diganti.
              </p>
           </div>
        </div>
      </div>

      {/* Detail Varians Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
         <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center">
             <Activity className="w-5 h-5 mr-2 text-blue-500" />
             Analisis Varians Butir Soal
         </h3>
         <div className="overflow-x-auto">
           <table className="min-w-full divide-y divide-gray-200">
             <thead className="bg-gray-50">
               <tr>
                 <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase">No. Soal</th>
                 <th className="px-6 py-3 text-center text-xs font-bold text-gray-500 uppercase">Varians Item (σ²)</th>
                 <th className="px-6 py-3 text-left text-xs font-medium text-gray-500">Kontribusi</th>
               </tr>
             </thead>
             <tbody className="divide-y divide-gray-200">
                {result?.itemVariances.map((variance, idx) => (
                  <tr key={idx} className="hover:bg-gray-50">
                    <td className="px-6 py-3 text-sm font-medium text-gray-900">Soal {idx + 1}</td>
                    <td className="px-6 py-3 text-sm text-gray-600 text-center font-mono">{variance.toFixed(4)}</td>
                    <td className="px-6 py-3">
                       <div className="w-full bg-gray-200 rounded-full h-1.5 max-w-xs">
                          <div 
                            className="bg-blue-500 h-1.5 rounded-full" 
                            style={{ width: `${Math.min(100, (variance / 0.25) * 100)}%` }} // Max variance binary is 0.25
                          ></div>
                       </div>
                    </td>
                  </tr>
                ))}
             </tbody>
             <tfoot className="bg-gray-50 font-bold">
               <tr>
                 <td className="px-6 py-3 text-sm text-gray-800">Total Varians Item (∑σ²i)</td>
                 <td className="px-6 py-3 text-center text-gray-800 font-mono">
                   {result?.itemVariances.reduce((a, b) => a + b, 0).toFixed(4)}
                 </td>
                 <td></td>
               </tr>
               <tr>
                 <td className="px-6 py-3 text-sm text-gray-800">Varians Total Skor (σ²t)</td>
                 <td className="px-6 py-3 text-center text-gray-800 font-mono">
                   {result?.totalVariance.toFixed(4)}
                 </td>
                 <td></td>
               </tr>
             </tfoot>
           </table>
         </div>
      </div>
    </div>
  );
};