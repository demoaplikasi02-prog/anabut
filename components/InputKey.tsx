import React, { useState, useEffect } from 'react';
import { KeyRound, Plus, Trash2, Save, RotateCcw, Settings, Layers, Loader2, CheckCircle2, XCircle, X } from 'lucide-react';
import { ExamKey } from '../types';

interface InputKeyProps {
  currentKey: ExamKey | null;
  onSave: (key: ExamKey) => void;
}

export const InputKey: React.FC<InputKeyProps> = ({ currentKey, onSave }) => {
  // Basic Info
  const [examName, setExamName] = useState(currentKey?.examName || '');
  const [subject, setSubject] = useState(currentKey?.subject || '');
  const [passingGrade, setPassingGrade] = useState(currentKey?.passingGrade || 75);
  
  // Configuration
  const [questionType, setQuestionType] = useState<'PG' | 'Essay'>(currentKey?.questionType || 'PG');
  const [optionCount, setOptionCount] = useState<number>(currentKey?.optionCount || 5);
  const [totalQuestionsInput, setTotalQuestionsInput] = useState<number>(currentKey?.totalQuestions || 10);
  
  // Data
  const [answers, setAnswers] = useState<string[]>(currentKey?.answers || Array(10).fill(''));
  const [topics, setTopics] = useState<string[]>(currentKey?.topics || Array(10).fill(''));
  
  // UI States
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Sync state when totalQuestionsInput changes (Bulking)
  useEffect(() => {
    const currentLength = answers.length;
    if (totalQuestionsInput > currentLength) {
      const diff = totalQuestionsInput - currentLength;
      setAnswers([...answers, ...Array(diff).fill('')]);
      setTopics([...topics, ...Array(diff).fill('')]);
    } else if (totalQuestionsInput < currentLength && totalQuestionsInput > 0) {
      if (window.confirm(`Mengurangi jumlah soal menjadi ${totalQuestionsInput} akan menghapus data soal nomor ${totalQuestionsInput + 1} ke atas. Lanjutkan?`)) {
        setAnswers(answers.slice(0, totalQuestionsInput));
        setTopics(topics.slice(0, totalQuestionsInput));
      } else {
        setTotalQuestionsInput(currentLength); // Revert
      }
    }
  }, [totalQuestionsInput]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleAnswerChange = (index: number, value: string) => {
    const newAnswers = [...answers];
    newAnswers[index] = value;
    setAnswers(newAnswers);
  };

  const handleTopicChange = (index: number, value: string) => {
    const newTopics = [...topics];
    newTopics[index] = value;
    setTopics(newTopics);
  };

  const addQuestion = () => {
    setAnswers([...answers, '']);
    setTopics([...topics, '']);
    setTotalQuestionsInput(answers.length + 1);
  };

  const removeQuestion = (index: number) => {
    const newAnswers = answers.filter((_, i) => i !== index);
    const newTopics = topics.filter((_, i) => i !== index);
    setAnswers(newAnswers);
    setTopics(newTopics);
    setTotalQuestionsInput(newAnswers.length);
  };

  const handleReset = () => {
    if (window.confirm("Apakah anda yakin ingin mereset formulir?")) {
      setExamName('');
      setSubject('');
      setPassingGrade(75);
      setQuestionType('PG');
      setOptionCount(5);
      setTotalQuestionsInput(10);
      setAnswers(Array(10).fill(''));
      setTopics(Array(10).fill(''));
      setMessage(null);
    }
  };

  const handleSave = () => {
    // 1. Validation
    if (!examName.trim()) {
      setMessage({ type: 'error', text: 'Nama Ujian wajib diisi.' });
      return;
    }
    if (answers.some(a => a === '')) {
      setMessage({ type: 'error', text: 'Semua kunci jawaban harus diisi (tidak boleh kosong).' });
      return;
    }

    // 2. Start Loading Animation
    setIsSaving(true);

    // 3. Simulate Async Process (for animation effect)
    setTimeout(() => {
      const newKey: ExamKey = {
        id: Date.now().toString(),
        examName,
        subject,
        questionType,
        optionCount,
        totalQuestions: answers.length,
        answers,
        topics,
        passingGrade,
        createdAt: new Date().toLocaleString(),
      };

      onSave(newKey);
      
      // Show Success Toast
      setMessage({ type: 'success', text: 'Kunci jawaban berhasil disimpan!' });
      setIsSaving(false);

      // Hide Toast after 3 seconds
      setTimeout(() => setMessage(null), 3000);
    }, 1000);
  };

  // Generate Options based on optionCount (e.g. 3 -> A, B, C)
  const optionLetters = ['A', 'B', 'C', 'D', 'E'].slice(0, optionCount);

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden animate-fade-in relative">
      <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50">
        <h2 className="text-xl font-bold text-gray-800 flex items-center">
          <KeyRound className="w-5 h-5 mr-2 text-blue-600" />
          Konfigurasi Kunci Jawaban
        </h2>
        {currentKey && (
          <span className="text-xs font-mono bg-blue-100 text-blue-800 px-2 py-1 rounded">
            ID: {currentKey.id.slice(-6)}
          </span>
        )}
      </div>

      <div className="p-6 space-y-8">
        
        {/* 1. Identitas Ujian */}
        <div className="bg-blue-50/50 p-5 rounded-xl border border-blue-100">
           <h3 className="text-sm font-bold text-blue-800 uppercase mb-4 flex items-center">
              <Layers className="w-4 h-4 mr-2" /> Identitas Ujian
           </h3>
           <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="md:col-span-2 space-y-2">
                <label className="text-sm font-medium text-gray-700">Nama Ujian</label>
                <input
                  type="text"
                  value={examName}
                  onChange={(e) => setExamName(e.target.value)}
                  placeholder="Contoh: UAS Matematika Kelas X"
                  className="w-full p-2.5 bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Mata Pelajaran</label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Matematika"
                  className="w-full p-2.5 bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                />
              </div>
           </div>
        </div>

        {/* 2. Konfigurasi Teknis */}
        <div className="bg-gray-50/50 p-5 rounded-xl border border-gray-200">
           <h3 className="text-sm font-bold text-gray-800 uppercase mb-4 flex items-center">
              <Settings className="w-4 h-4 mr-2" /> Konfigurasi Soal
           </h3>
           <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Bentuk Soal</label>
                <select
                  value={questionType}
                  onChange={(e) => setQuestionType(e.target.value as 'PG' | 'Essay')}
                  className="w-full p-2.5 bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                >
                   <option value="PG">Pilihan Ganda (PG)</option>
                   <option value="Essay" disabled>Essay (Segera)</option>
                </select>
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Banyak Opsi (A-E)</label>
                <select
                  value={optionCount}
                  onChange={(e) => setOptionCount(Number(e.target.value))}
                  disabled={questionType === 'Essay'}
                  className="w-full p-2.5 bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                >
                   <option value={3}>3 (A - C)</option>
                   <option value={4}>4 (A - D)</option>
                   <option value={5}>5 (A - E)</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Jumlah Soal</label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={totalQuestionsInput}
                  onChange={(e) => setTotalQuestionsInput(parseInt(e.target.value) || 0)}
                  className="w-full p-2.5 bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                />
              </div>

              <div className="space-y-2">
                 <label className="text-sm font-medium text-gray-700">KKM (Passing Grade)</label>
                 <input
                  type="number"
                  min="0"
                  max="100"
                  value={passingGrade}
                  onChange={(e) => setPassingGrade(Number(e.target.value))}
                  className="w-full p-2.5 bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                />
              </div>
           </div>
        </div>

        {/* 3. Input Kunci & Topik */}
        <div>
          <div className="flex justify-between items-center mb-4">
             <h3 className="text-md font-semibold text-gray-800">
               Input Jawaban & Pemetaan Topik ({answers.length} Soal)
             </h3>
             <button
              onClick={addQuestion}
              className="flex items-center px-3 py-1.5 text-sm bg-green-50 text-green-700 rounded-lg hover:bg-green-100 transition-colors border border-green-200"
             >
               <Plus className="w-4 h-4 mr-1" />
               Manual Tambah
             </button>
          </div>
          
          <div className="bg-gray-50 p-6 rounded-xl border border-dashed border-gray-300 max-h-[500px] overflow-y-auto custom-scrollbar">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {answers.map((ans, idx) => (
                <div key={idx} className="relative group bg-white p-3 rounded-lg border border-gray-200 shadow-sm flex flex-col gap-2 transition-all hover:shadow-md">
                   {/* Row 1: Number & Key */}
                   <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-gray-500 bg-gray-100 px-2 py-1 rounded">No. {idx + 1}</span>
                      <select
                        value={ans}
                        onChange={(e) => handleAnswerChange(idx, e.target.value)}
                        className={`flex-1 p-1 text-center font-bold text-sm rounded border focus:ring-2 focus:ring-blue-500 outline-none cursor-pointer ${ans ? 'bg-blue-50 border-blue-300 text-blue-700' : 'bg-white border-gray-300'}`}
                      >
                        <option value="">Kunci...</option>
                        {optionLetters.map((opt) => (
                          <option key={opt} value={opt}>{opt}</option>
                        ))}
                      </select>
                   </div>
                   
                   {/* Row 2: Topic Input */}
                   <input 
                      type="text"
                      value={topics[idx]}
                      onChange={(e) => handleTopicChange(idx, e.target.value)}
                      placeholder="Topik / KD (Opsional)"
                      className="w-full text-xs p-1.5 border border-gray-200 rounded focus:border-blue-400 focus:ring-1 focus:ring-blue-400 outline-none"
                   />

                   <button
                    onClick={() => removeQuestion(idx)}
                    className="absolute -top-2 -right-2 bg-white text-red-500 border border-gray-200 rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity shadow-sm hover:bg-red-50"
                    title="Hapus soal"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
            
            {answers.length === 0 && (
              <div className="text-center py-10 text-gray-400">
                Belum ada soal. Atur "Jumlah Soal" di atas atau klik "Manual Tambah".
              </div>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex justify-end items-center gap-3 pt-4 border-t border-gray-100">
          <button
            onClick={handleReset}
            disabled={isSaving}
            className="flex items-center px-5 py-2.5 text-gray-600 bg-white border border-gray-300 rounded-xl hover:bg-gray-50 transition-colors disabled:opacity-50"
          >
            <RotateCcw className="w-4 h-4 mr-2" />
            Reset
          </button>
          <button
            onClick={handleSave}
            disabled={isSaving}
            className={`flex items-center px-6 py-2.5 text-white bg-blue-600 rounded-xl shadow-lg shadow-blue-200 transition-all duration-200 ${isSaving ? 'opacity-80 cursor-wait' : 'hover:bg-blue-700 hover:scale-105 active:scale-95'}`}
          >
            {isSaving ? (
               <>
                 <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                 Menyimpan...
               </>
            ) : (
               <>
                 <Save className="w-4 h-4 mr-2" />
                 Simpan Kunci
               </>
            )}
          </button>
        </div>
      </div>

      {/* Fixed Popup Toast Notification */}
      {message && (
        <div className="fixed bottom-6 right-6 z-50 animate-bounce-in">
           <div className={`flex items-start max-w-sm w-full bg-white shadow-2xl rounded-xl pointer-events-auto ring-1 ring-black ring-opacity-5 overflow-hidden border-l-4 ${message.type === 'success' ? 'border-green-500' : 'border-red-500'}`}>
              <div className="p-4">
                <div className="flex items-start">
                  <div className="flex-shrink-0">
                    {message.type === 'success' ? (
                      <CheckCircle2 className="h-6 w-6 text-green-400" aria-hidden="true" />
                    ) : (
                      <XCircle className="h-6 w-6 text-red-400" aria-hidden="true" />
                    )}
                  </div>
                  <div className="ml-3 w-0 flex-1 pt-0.5">
                    <p className="text-sm font-medium text-gray-900">
                      {message.type === 'success' ? 'Berhasil!' : 'Terjadi Kesalahan!'}
                    </p>
                    <p className="mt-1 text-sm text-gray-500">{message.text}</p>
                  </div>
                  <div className="ml-4 flex-shrink-0 flex">
                    <button
                      className="bg-white rounded-md inline-flex text-gray-400 hover:text-gray-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                      onClick={() => setMessage(null)}
                    >
                      <span className="sr-only">Close</span>
                      <X className="h-5 w-5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};