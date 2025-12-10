import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { Dashboard } from './components/Dashboard';
import { InputKey } from './components/InputKey';
import { InputStudent } from './components/InputStudent';
import { Analysis } from './components/Analysis';
import { Reliability } from './components/Reliability';
import { ExamKey, Student } from './types';

const App = () => {
  const [activeMenu, setActiveMenu] = useState('Dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  
  // Shared State
  const [examKey, setExamKey] = useState<ExamKey | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [isLoadingDemo, setIsLoadingDemo] = useState(false);

  // Demo Data Loader
  const handleLoadDemo = () => {
    setIsLoadingDemo(true);
    setTimeout(() => {
      // 1. Set Demo Exam Key
      const demoKey: ExamKey = {
        id: 'demo-key-001',
        examName: 'Try Out Biologi',
        subject: 'Biologi',
        questionType: 'PG',
        optionCount: 5,
        totalQuestions: 10,
        answers: ['A', 'B', 'C', 'D', 'E', 'A', 'C', 'B', 'D', 'A'],
        topics: ['Sel', 'Jaringan', 'Sistem Gerak', 'Sistem Peredaran Darah', 'Sistem Pencernaan', 'Sistem Pernapasan', 'Sistem Ekskresi', 'Sistem Koordinasi', 'Sistem Reproduksi', 'Ekosistem'],
        passingGrade: 70,
        createdAt: new Date().toLocaleString()
      };
      setExamKey(demoKey);

      // 2. Set Demo Students
      const demoStudents: Student[] = [
        { id: '1', name: 'Andi Saputra', nis: '1001', answers: ['A', 'B', 'C', 'D', 'E', 'A', 'C', 'B', 'D', 'A'] }, // 100
        { id: '2', name: 'Budi Santoso', nis: '1002', answers: ['A', 'A', 'C', 'D', 'E', 'A', 'C', 'B', 'D', 'B'] }, // 80
        { id: '3', name: 'Citra Lestari', nis: '1003', answers: ['B', 'B', 'A', 'D', 'E', 'B', 'C', 'B', 'D', 'A'] }, // 70
        { id: '4', name: 'Dewi Ayu', nis: '1004', answers: ['A', 'C', 'D', 'A', 'B', 'A', 'D', 'C', 'B', 'A'] }, // 30
        { id: '5', name: 'Eko Prasetyo', nis: '1005', answers: ['A', 'B', 'C', 'D', 'E', 'A', 'C', 'B', 'A', 'A'] }, // 90
        { id: '6', name: 'Fani Rahma', nis: '1006', answers: ['A', 'B', 'C', 'D', 'B', 'A', 'C', 'B', 'D', 'A'] }, // 90
        { id: '7', name: 'Gilang Ramadhan', nis: '1007', answers: ['E', 'E', 'E', 'E', 'E', 'E', 'E', 'E', 'E', 'E'] }, // 10
      ];
      setStudents(demoStudents);
      
      setIsLoadingDemo(false);
      setActiveMenu('Dashboard');
    }, 1000);
  };

  const handleSidebarToggle = () => setIsSidebarOpen(!isSidebarOpen);

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden font-sans text-gray-900">
      <Sidebar 
        isOpen={isSidebarOpen} 
        toggleSidebar={handleSidebarToggle}
        activeMenu={activeMenu}
        onMenuClick={setActiveMenu}
      />

      <main className="flex-1 overflow-y-auto relative w-full">
        {/* Header Content */}
        <header className="sticky top-0 z-10 bg-white/80 backdrop-blur-md border-b border-gray-200 px-8 py-4 flex justify-between items-center">
           <h1 className="text-xl font-bold text-gray-800 tracking-tight">
             {activeMenu === 'Dashboard' && 'Dashboard Overview'}
             {activeMenu === 'Input Kunci' && 'Manage Answer Key'}
             {activeMenu === 'Input Siswa' && 'Student Data Entry'}
             {activeMenu === 'Hasil & Analisis' && 'Results & Analytics'}
             {activeMenu === 'Uji Reliabilitas' && 'Test Reliability'}
           </h1>
           <div className="flex items-center space-x-3">
              <div className="text-right hidden sm:block">
                 <p className="text-sm font-semibold text-gray-700">Administrator</p>
                 <p className="text-xs text-gray-500">Sekolah Menengah Atas</p>
              </div>
              <div className="h-10 w-10 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-bold border border-blue-200">
                 A
              </div>
           </div>
        </header>

        {/* Dynamic Content */}
        <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto pb-20">
          {activeMenu === 'Dashboard' && (
            <Dashboard 
              examKey={examKey} 
              students={students} 
              onNavigate={setActiveMenu}
              onLoadDemo={handleLoadDemo}
              isLoadingDemo={isLoadingDemo}
            />
          )}
          {activeMenu === 'Input Kunci' && (
            <InputKey 
              currentKey={examKey} 
              onSave={setExamKey} 
            />
          )}
          {activeMenu === 'Input Siswa' && (
            <InputStudent 
              examKey={examKey} 
              students={students} 
              setStudents={setStudents} 
            />
          )}
          {activeMenu === 'Hasil & Analisis' && (
            <Analysis 
              examKey={examKey} 
              students={students} 
            />
          )}
          {activeMenu === 'Uji Reliabilitas' && (
            <Reliability 
              examKey={examKey} 
              students={students} 
            />
          )}
        </div>
      </main>
    </div>
  );
};

export default App;