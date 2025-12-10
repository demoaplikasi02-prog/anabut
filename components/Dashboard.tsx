import React, { useMemo } from 'react';
import { Users, BarChart4, CheckCircle, XCircle, FileText, Plus, AlertCircle } from 'lucide-react';
import { ExamKey, Student } from '../types';
import { gradeAllStudents, calculateQuestionDifficulty } from '../utils/grading';
import { StatCard } from './ui/StatCard';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

interface DashboardProps {
  examKey: ExamKey | null;
  students: Student[];
  onNavigate: (menu: string) => void;
  onLoadDemo: () => void;
  isLoadingDemo: boolean;
}

export const Dashboard: React.FC<DashboardProps> = ({ examKey, students, onNavigate, onLoadDemo, isLoadingDemo }) => {
  // Calculate statistics on the fly
  const stats = useMemo(() => {
    if (!examKey || students.length === 0) {
      return {
        totalSiswa: 0,
        rataRata: 0,
        passRate: 0,
        hardestQuestion: '-',
        distribution: []
      };
    }

    const gradedStudents = gradeAllStudents(students, examKey);
    const totalSiswa = gradedStudents.length;
    const totalScore = gradedStudents.reduce((acc, curr) => acc + curr.score, 0);
    const passCount = gradedStudents.filter(s => s.isPassed).length;
    
    const difficulty = calculateQuestionDifficulty(gradedStudents, examKey.totalQuestions);
    const hardestQuestion = difficulty.hardestIndex !== null 
      ? `No. ${difficulty.hardestIndex + 1}` 
      : '-';

    // Grade Distribution for Chart
    const distribution = [
      { name: '0-50', count: gradedStudents.filter(s => s.score < 50).length },
      { name: '50-70', count: gradedStudents.filter(s => s.score >= 50 && s.score < 70).length },
      { name: '70-85', count: gradedStudents.filter(s => s.score >= 70 && s.score < 85).length },
      { name: '85-100', count: gradedStudents.filter(s => s.score >= 85).length },
    ];

    return {
      totalSiswa,
      rataRata: parseFloat((totalScore / totalSiswa).toFixed(1)),
      passRate: parseFloat(((passCount / totalSiswa) * 100).toFixed(0)),
      hardestQuestion,
      distribution
    };
  }, [examKey, students]);

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Top Banner */}
      {!examKey ? (
        <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 rounded-r-lg shadow-sm flex items-start">
          <AlertCircle className="w-5 h-5 text-yellow-600 mt-0.5 mr-3 flex-shrink-0" />
          <div>
            <h3 className="text-sm font-medium text-yellow-800">Kunci Jawaban Belum Diatur</h3>
            <p className="text-sm text-yellow-700 mt-1">
              Silakan menuju menu <button onClick={() => onNavigate('Input Kunci')} className="underline font-bold hover:text-yellow-900">Input Kunci</button> untuk memulai ujian baru.
            </p>
          </div>
        </div>
      ) : (
        <div className="bg-gradient-to-r from-blue-600 to-blue-800 rounded-2xl p-6 text-white shadow-lg">
          <h2 className="text-2xl font-bold mb-2">Ujian Aktif: {examKey.examName}</h2>
          <div className="flex items-center space-x-6 text-blue-100 text-sm">
             <span>Subject: {examKey.subject || 'Umum'}</span>
             <span>Total Soal: {examKey.totalQuestions}</span>
             <span>KKM: {examKey.passingGrade}</span>
          </div>
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title="Total Siswa" 
          value={stats.totalSiswa} 
          icon={Users} 
          color="text-blue-600"
        />
        <StatCard 
          title="Rata-Rata Kelas" 
          value={stats.rataRata} 
          icon={BarChart4} 
          color="text-green-600" 
        />
        <StatCard 
          title="Ketuntasan" 
          value={stats.passRate} 
          icon={CheckCircle} 
          color="text-orange-600" 
          suffix="%"
        />
        <StatCard 
          title="Soal Tersulit" 
          value={stats.hardestQuestion} 
          icon={XCircle} 
          color="text-purple-600" 
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chart Section */}
        <div className="lg:col-span-2 bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <h3 className="text-lg font-bold text-gray-800 mb-6">Distribusi Nilai Siswa</h3>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.distribution}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#6B7280', fontSize: 12 }}
                  dy={10}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#6B7280', fontSize: 12 }}
                />
                <Tooltip 
                  cursor={{ fill: '#F3F4F6' }}
                  contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
                />
                <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                  {stats.distribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={['#EF4444', '#F59E0B', '#3B82F6', '#10B981'][index]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="space-y-4">
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 h-full">
            <h3 className="text-lg font-bold text-gray-800 mb-4">Aksi Cepat</h3>
            <div className="grid grid-cols-1 gap-3">
               <button 
                onClick={onLoadDemo}
                disabled={isLoadingDemo}
                className="w-full flex items-center justify-center p-4 border border-dashed border-gray-300 rounded-xl text-gray-600 hover:bg-gray-50 hover:border-blue-400 hover:text-blue-600 transition-all disabled:opacity-50"
              >
                {isLoadingDemo ? (
                  <span className="animate-spin mr-2">⏳</span>
                ) : (
                  <FileText className="w-5 h-5 mr-3" />
                )}
                Load Data Demo
              </button>
              
              <button 
                onClick={() => onNavigate('Input Siswa')}
                className="w-full flex items-center justify-center p-4 bg-blue-600 text-white rounded-xl shadow-md hover:bg-blue-700 transition-all"
              >
                <Plus className="w-5 h-5 mr-3" />
                Input Data Siswa
              </button>
            </div>

            <div className="mt-6 p-4 bg-blue-50 rounded-lg">
              <h4 className="font-semibold text-blue-900 text-sm mb-2">Status Sistem</h4>
              <ul className="text-xs text-blue-800 space-y-1">
                <li className="flex justify-between">
                  <span>API Status</span>
                  <span className="font-bold">Online</span>
                </li>
                <li className="flex justify-between">
                  <span>Database</span>
                  <span className="font-bold">Connected</span>
                </li>
                <li className="flex justify-between">
                  <span>Version</span>
                  <span>v1.0.2</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
