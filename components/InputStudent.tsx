import React, { useState } from 'react';
import { UserPlus, Download, Upload, Trash2, Plus, AlertTriangle, X } from 'lucide-react';
import { ExamKey, Student } from '../types';

interface InputStudentProps {
  examKey: ExamKey | null;
  students: Student[];
  setStudents: React.Dispatch<React.SetStateAction<Student[]>>;
}

export const InputStudent: React.FC<InputStudentProps> = ({ examKey, students, setStudents }) => {
  const [activeTab, setActiveTab] = useState<'manual' | 'import'>('manual');
  
  if (!examKey) {
    return (
      <div className="flex flex-col items-center justify-center h-96 bg-white rounded-xl shadow-sm border border-gray-100 p-8 text-center animate-fade-in">
        <div className="bg-yellow-100 p-4 rounded-full mb-4">
          <AlertTriangle className="w-8 h-8 text-yellow-600" />
        </div>
        <h3 className="text-xl font-bold text-gray-800 mb-2">Akses Dibatasi</h3>
        <p className="text-gray-500 max-w-md">
          Anda perlu membuat Kunci Jawaban terlebih dahulu sebelum dapat menginput data siswa.
        </p>
      </div>
    );
  }

  const handleAddRow = () => {
    const newStudent: Student = {
      id: Date.now().toString(),
      name: '',
      nis: '',
      answers: Array(examKey.totalQuestions).fill(''),
    };
    setStudents([...students, newStudent]);
  };

  const updateStudent = (id: string, field: keyof Student, value: any, index?: number) => {
    setStudents(prev => prev.map(s => {
      if (s.id !== id) return s;
      
      if (field === 'answers' && typeof index === 'number') {
        const newAnswers = [...s.answers];
        newAnswers[index] = value;
        return { ...s, answers: newAnswers };
      }
      return { ...s, [field]: value };
    }));
  };

  const removeStudent = (id: string) => {
    setStudents(prev => prev.filter(s => s.id !== id));
  };

  const handleDownloadTemplate = () => {
    let csv = 'No,Nama Siswa,NIS';
    for (let i = 1; i <= examKey.totalQuestions; i++) {
      csv += `,Q${i}`;
    }
    csv += '\n';
    csv += `1,Contoh Siswa,12345,${Array(examKey.totalQuestions).fill('A').join(',')}`;

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Template_${examKey.examName.replace(/\s+/g, '_')}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = evt.target?.result as string;
      const lines = text.split('\n').filter(line => line.trim() !== '');
      // Skip header (line 0)
      const newStudents: Student[] = [];
      
      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i].split(',');
        if (cols.length < 3) continue; // Basic validation
        
        // Assuming format: No,Name,NIS,A,B,C...
        const name = cols[1];
        const nis = cols[2];
        const answers = cols.slice(3).map(a => a.trim().toUpperCase().replace(/[^A-E]/g, '')).slice(0, examKey.totalQuestions);
        
        // Pad answers if imported row has fewer answers than questions
        while(answers.length < examKey.totalQuestions) answers.push('');

        newStudents.push({
          id: `imp-${Date.now()}-${i}`,
          name,
          nis,
          answers
        });
      }
      setStudents(prev => [...prev, ...newStudents]);
    };
    reader.readAsText(file);
    // Reset input
    e.target.value = '';
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 flex flex-col h-full animate-fade-in">
      {/* Header */}
      <div className="p-6 border-b border-gray-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-gray-800 flex items-center">
            <UserPlus className="w-5 h-5 mr-2 text-blue-600" />
            Input Data Siswa
          </h2>
          <p className="text-sm text-gray-500 mt-1">Ujian: <span className="font-semibold">{examKey.examName}</span> ({examKey.totalQuestions} Soal)</p>
        </div>
        
        <div className="flex gap-2">
           <button 
             onClick={handleDownloadTemplate}
             className="flex items-center px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 text-sm font-medium transition-colors"
           >
             <Download className="w-4 h-4 mr-2" />
             Template CSV
           </button>
           <label className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm font-medium transition-colors cursor-pointer shadow-sm">
             <Upload className="w-4 h-4 mr-2" />
             Import CSV
             <input type="file" accept=".csv" className="hidden" onChange={handleFileUpload} />
           </label>
        </div>
      </div>

      {/* Table Container */}
      <div className="flex-1 overflow-hidden flex flex-col">
        <div className="overflow-x-auto overflow-y-auto flex-1 p-4">
          <table className="min-w-full divide-y divide-gray-200 border border-gray-200 rounded-lg">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-bold text-gray-500 uppercase w-12 sticky left-0 bg-gray-50 z-20 border-r border-gray-200 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]">No</th>
                <th className="px-4 py-3 text-left text-xs font-bold text-gray-500 uppercase min-w-[200px] sticky left-12 bg-gray-50 z-20 border-r border-gray-200 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]">Nama Lengkap</th>
                <th className="px-4 py-3 text-left text-xs font-bold text-gray-500 uppercase min-w-[120px]">NIS/NISN</th>
                {Array.from({ length: examKey.totalQuestions }).map((_, i) => (
                  <th key={i} className="px-2 py-3 text-center text-xs font-bold text-gray-500 uppercase min-w-[50px] border-l border-gray-100">
                    {i + 1}
                  </th>
                ))}
                <th className="px-4 py-3 text-center text-xs font-bold text-gray-500 uppercase w-16">Aksi</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {students.length === 0 ? (
                <tr>
                  <td colSpan={examKey.totalQuestions + 4} className="px-6 py-12 text-center text-gray-400">
                    <div className="flex flex-col items-center">
                      <UserPlus className="w-12 h-12 mb-3 text-gray-200" />
                      <p>Belum ada data siswa.</p>
                      <button onClick={handleAddRow} className="mt-4 text-blue-600 font-medium hover:underline">Tambah Baris Pertama</button>
                    </div>
                  </td>
                </tr>
              ) : (
                students.map((student, idx) => (
                  <tr key={student.id} className="hover:bg-blue-50/30 group transition-colors">
                    <td className="px-4 py-2 text-sm text-gray-500 sticky left-0 bg-white group-hover:bg-blue-50/30 z-10 border-r border-gray-200">
                      {idx + 1}
                    </td>
                    <td className="px-4 py-2 sticky left-12 bg-white group-hover:bg-blue-50/30 z-10 border-r border-gray-200">
                      <input
                        type="text"
                        value={student.name}
                        onChange={(e) => updateStudent(student.id, 'name', e.target.value)}
                        className="w-full border-none bg-transparent focus:ring-0 text-sm font-medium text-gray-900 placeholder-gray-300"
                        placeholder="Nama Siswa"
                      />
                    </td>
                    <td className="px-4 py-2">
                      <input
                        type="text"
                        value={student.nis}
                        onChange={(e) => updateStudent(student.id, 'nis', e.target.value)}
                        className="w-full border-gray-200 rounded-md text-sm py-1 px-2 focus:ring-blue-500 focus:border-blue-500"
                        placeholder="NIS"
                      />
                    </td>
                    {student.answers.map((ans, qIdx) => (
                      <td key={qIdx} className="px-1 py-2 border-l border-gray-100">
                        <select
                          value={ans}
                          onChange={(e) => updateStudent(student.id, 'answers', e.target.value, qIdx)}
                          className={`block w-full text-center text-xs font-bold py-1 rounded border-0 ring-1 ring-inset focus:ring-2 focus:ring-blue-600 sm:text-sm sm:leading-6 ${ans ? 'bg-blue-50 text-blue-700 ring-blue-200' : 'text-gray-400 ring-gray-200'}`}
                        >
                          <option value=""></option>
                          {['A', 'B', 'C', 'D', 'E'].map(opt => (
                            <option key={opt} value={opt}>{opt}</option>
                          ))}
                        </select>
                      </td>
                    ))}
                    <td className="px-4 py-2 text-center">
                      <button 
                        onClick={() => removeStudent(student.id)}
                        className="text-gray-400 hover:text-red-600 transition-colors p-1 rounded-full hover:bg-red-50"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        
        {/* Footer Actions */}
        <div className="p-4 border-t border-gray-100 bg-gray-50">
          <button
            onClick={handleAddRow}
            className="flex items-center justify-center w-full py-2 border-2 border-dashed border-gray-300 rounded-lg text-gray-500 font-medium hover:border-blue-400 hover:text-blue-600 hover:bg-white transition-all"
          >
            <Plus className="w-4 h-4 mr-2" />
            Tambah Baris Kosong
          </button>
        </div>
      </div>
    </div>
  );
};
