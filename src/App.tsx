/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { 
  Upload, 
  FileText, 
  CheckCircle, 
  Download, 
  Camera, 
  Loader2, 
  Trash2, 
  AlertCircle,
  ChevronRight,
  BarChart3
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

import { extractTextFromPDF } from './lib/pdf';
import { gradeStudentWork } from './lib/gemini';
import { GradingResult, RUBRIC, QUESTIONS } from './types';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function App() {
  const [inputText, setInputText] = useState('');
  const [isGrading, setIsGrading] = useState(false);
  const [result, setResult] = useState<GradingResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  
  const [isExporting, setIsExporting] = useState(false);
  
  const reportRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== 'application/pdf') {
      setError('Sila muat naik fail PDF sahaja.');
      return;
    }

    setFileName(file.name);
    setError(null);
    setIsGrading(true);

    try {
      const text = await extractTextFromPDF(file);
      setInputText(text);
      try {
        const gradingResult = await gradeStudentWork(text);
        setResult(gradingResult);
      } catch (geminiErr: any) {
        console.error(geminiErr);
        setError(geminiErr.message || 'Gagal menjana maklum balas AI. Sila pastikan sambungan internet stabil.');
      }
    } catch (pdfErr) {
      console.error(pdfErr);
      setError('Gagal membaca fail PDF. Sila pastikan fail tidak rosak dan merupakan fail PDF yang sah.');
    } finally {
      setIsGrading(false);
    }
  };

  const handleGradeText = async () => {
    if (!inputText.trim()) {
      setError('Sila masukkan jawapan pelajar terlebih dahulu.');
      return;
    }

    setError(null);
    setIsGrading(true);
    setResult(null);

    try {
      const gradingResult = await gradeStudentWork(inputText);
      setResult(gradingResult);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Gagal menjana maklum balas. Sila cuba lagi.');
    } finally {
      setIsGrading(false);
    }
  };

  const handleCapture = async () => {
    if (!reportRef.current) return;
    setIsExporting(true);
    setError(null);
    try {
      // Ensure the UI has settled
      await new Promise(resolve => setTimeout(resolve, 300));
      
      // Reset scroll for capture
      const originalScrollY = window.scrollY;
      window.scrollTo(0, 0);
      
      const canvas = await html2canvas(reportRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false,
        allowTaint: true,
        imageTimeout: 15000,
        onclone: (clonedDoc) => {
          // Force all elements to use solid colors if they have modern color functions that html2canvas doesn't support
          const styleTags = clonedDoc.getElementsByTagName('style');
          for (let i = 0; i < styleTags.length; i++) {
            try {
              let css = styleTags[i].innerHTML;
              // Replace any oklch/oklab/color-mix with safe hex values
              // We use a simple replacement to prevent parser crashes
              css = css.replace(/oklch\([^)]+\)/g, '#111827');
              css = css.replace(/oklab\([^)]+\)/g, '#111827');
              css = css.replace(/color-mix\([^)]+\)/g, '#3b82f6');
              styleTags[i].innerHTML = css;
            } catch (e) {
              console.warn('Could not sanitize style tag', e);
            }
          }

          const elements = clonedDoc.getElementsByTagName('*');
          const modernColorFunctions = ['oklch', 'oklab', 'color-mix', 'lab', 'lch'];
          
          for (let i = 0; i < elements.length; i++) {
            const el = elements[i] as HTMLElement;
            if (el.style) {
              const checkAndFix = (prop: string, fallback: string) => {
                try {
                  const val = el.style.getPropertyValue(prop);
                  if (modernColorFunctions.some(fn => val.includes(fn))) {
                    el.style.setProperty(prop, fallback);
                  }
                } catch (e) {}
              };
              
              checkAndFix('color', '#111827');
              checkAndFix('background-color', '#ffffff');
              checkAndFix('border-color', '#e5e7eb');
              checkAndFix('outline-color', '#3b82f6');
              checkAndFix('text-decoration-color', '#111827');
            }
          }
        }
      });
      
      // Restore scroll
      window.scrollTo(0, originalScrollY);
      
      const link = document.createElement('a');
      link.download = `AutoGrade_Report_${new Date().getTime()}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch (err: any) {
      console.error('Capture Error:', err);
      setError(`Gagal mengambil gambar: ${err.message || 'Ralat teknikal semasa menjana imej.'}`);
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportPDF = async () => {
    if (!reportRef.current) return;
    setIsExporting(true);
    setError(null);

    try {
      // Ensure the UI has settled
      await new Promise(resolve => setTimeout(resolve, 300));
      
      // Reset scroll for capture
      const originalScrollY = window.scrollY;
      window.scrollTo(0, 0);
      
      const canvas = await html2canvas(reportRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false,
        allowTaint: true,
        imageTimeout: 15000,
        onclone: (clonedDoc) => {
          // Sanitize style tags
          const styleTags = clonedDoc.getElementsByTagName('style');
          for (let i = 0; i < styleTags.length; i++) {
            try {
              let css = styleTags[i].innerHTML;
              css = css.replace(/oklch\([^)]+\)/g, '#111827');
              css = css.replace(/oklab\([^)]+\)/g, '#111827');
              css = css.replace(/color-mix\([^)]+\)/g, '#3b82f6');
              styleTags[i].innerHTML = css;
            } catch (e) {}
          }

          const elements = clonedDoc.getElementsByTagName('*');
          const modernColorFunctions = ['oklch', 'oklab', 'color-mix', 'lab', 'lch'];
          
          for (let i = 0; i < elements.length; i++) {
            const el = elements[i] as HTMLElement;
            if (el.style) {
              const checkAndFix = (prop: string, fallback: string) => {
                try {
                  const val = el.style.getPropertyValue(prop);
                  if (modernColorFunctions.some(fn => val.includes(fn))) {
                    el.style.setProperty(prop, fallback);
                  }
                } catch (e) {}
              };
              
              checkAndFix('color', '#111827');
              checkAndFix('background-color', '#ffffff');
              checkAndFix('border-color', '#e5e7eb');
              checkAndFix('outline-color', '#3b82f6');
              checkAndFix('text-decoration-color', '#111827');
            }
          }
        }
      });
      
      // Restore scroll
      window.scrollTo(0, originalScrollY);
      
      const imgData = canvas.toDataURL('image/jpeg', 0.95);
      const pdf = new jsPDF('p', 'mm', 'a4');
      
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      
      const imgProps = pdf.getImageProperties(imgData);
      const imgHeight = (imgProps.height * pdfWidth) / imgProps.width;
      
      let heightLeft = imgHeight;
      let position = 0;
      
      // First page
      pdf.addImage(imgData, 'JPEG', 0, position, pdfWidth, imgHeight);
      heightLeft -= pdfHeight;
      
      // Subsequent pages if content is long
      while (heightLeft > 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'JPEG', 0, position, pdfWidth, imgHeight);
        heightLeft -= pdfHeight;
      }
      
      pdf.save(`AutoGrade_Report_${new Date().getTime()}.pdf`);
    } catch (err: any) {
      console.error('PDF Export Error:', err);
      setError(`Gagal mengeksport PDF: ${err.message || 'Ralat teknikal semasa menjana dokumen.'}`);
    } finally {
      setIsExporting(false);
    }
  };

  const reset = () => {
    setInputText('');
    setResult(null);
    setFileName(null);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#1A1A1A] font-sans selection:bg-blue-100">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-bottom border-gray-200 px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-200">
              <BarChart3 className="text-white w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">AutoGrade</h1>
              <p className="text-xs text-gray-500 font-medium uppercase tracking-wider">AI Feedback Generator</p>
            </div>
          </div>
          {result && (
            <button 
              onClick={reset}
              className="flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-red-600 transition-colors"
            >
              <Trash2 size={16} />
              Mula Semula
            </button>
          )}
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-8">
        <AnimatePresence mode="wait">
          {!result ? (
            <motion.div 
              key="input-section"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              {/* Hero Section */}
              <div className="text-center space-y-4 max-w-2xl mx-auto">
                <h2 className="text-4xl font-extrabold text-gray-900 tracking-tight">
                  Semak Jawapan Pelajar Dengan <span className="text-blue-600">Pantas & Tepat</span>
                </h2>
                <p className="text-lg text-gray-600 leading-relaxed">
                  Tampal jawapan atau muat naik fail PDF untuk mendapatkan maklum balas automatik berdasarkan rubrik pemarkahan.
                </p>
              </div>

              {/* Input Area */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4">
                  <div className="flex items-center gap-2 text-blue-600 font-semibold">
                    <FileText size={20} />
                    <h3>Tampal Jawapan</h3>
                  </div>
                  <textarea
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    placeholder="Tampal jawapan pelajar di sini..."
                    className="w-full h-64 p-4 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all resize-none text-gray-700 leading-relaxed"
                  />
                  <button
                    onClick={handleGradeText}
                    disabled={isGrading || !inputText.trim()}
                    className="w-full py-4 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2 shadow-lg shadow-blue-200"
                  >
                    {isGrading ? <Loader2 className="animate-spin" /> : <CheckCircle size={20} />}
                    {isGrading ? 'Sedang Menyemak...' : 'Mula Menyemak'}
                  </button>
                </div>

                <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm flex flex-col items-center justify-center text-center space-y-6 border-dashed border-2 border-gray-300 hover:border-blue-400 transition-colors group">
                  <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Upload className="text-blue-600 w-10 h-10" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-xl font-bold">Muat Naik PDF</h3>
                    <p className="text-gray-500 text-sm max-w-[200px]">
                      Muat naik fail PDF jawapan pelajar untuk imbasan automatik.
                    </p>
                  </div>
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileUpload}
                    accept=".pdf"
                    className="hidden"
                  />
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isGrading}
                    className="px-8 py-3 bg-gray-900 text-white rounded-xl font-bold hover:bg-black transition-all"
                  >
                    Pilih Fail PDF
                  </button>
                  {fileName && (
                    <p className="text-sm font-medium text-blue-600 bg-blue-50 px-3 py-1 rounded-full">
                      {fileName}
                    </p>
                  )}
                </div>
              </div>

              {error && (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="p-4 bg-red-50 border border-red-100 rounded-xl flex items-center gap-3 text-red-700"
                >
                  <AlertCircle size={20} />
                  <p className="font-medium">{error}</p>
                </motion.div>
              )}
            </motion.div>
          ) : (
            <motion.div 
              key="result-section"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-8"
            >
              {/* Action Buttons */}
              <div className="flex flex-wrap gap-4 justify-end sticky top-24 z-40">
                <button
                  onClick={handleCapture}
                  className="flex items-center gap-2 px-6 py-3 bg-white border border-gray-200 rounded-xl font-bold text-gray-700 hover:bg-gray-50 transition-all shadow-sm"
                >
                  <Camera size={18} />
                  Ambil Gambar (Snapshot)
                </button>
                <button
                  onClick={handleExportPDF}
                  className="flex items-center gap-2 px-6 py-3 bg-gray-900 text-white rounded-xl font-bold hover:bg-black transition-all shadow-lg"
                >
                  <Download size={18} />
                  Eksport PDF
                </button>
              </div>

              {/* Report Content */}
              <div 
                ref={reportRef}
                className="bg-white p-10 rounded-3xl border border-gray-200 shadow-xl space-y-12"
              >
                {/* Report Header */}
                <div className="flex justify-between items-start border-b border-gray-100 pb-8">
                  <div className="space-y-2">
                    <h2 className="text-3xl font-black tracking-tight text-gray-900">LAPORAN PRESTASI PELAJAR</h2>
                    <p className="text-gray-500 font-medium">Dihasilkan secara automatik oleh AutoGrade AI</p>
                  </div>
                  <div className="text-right">
                    <div className="text-5xl font-black text-blue-600">{result.totalScore}<span className="text-2xl text-gray-300">/{result.maxScore}</span></div>
                    <p className="text-sm font-bold text-gray-400 uppercase tracking-widest mt-1">Jumlah Markah</p>
                  </div>
                </div>

                {/* Overall Summary */}
                <div className="bg-blue-50/50 p-6 rounded-2xl border border-blue-100">
                  <h3 className="text-lg font-bold text-blue-900 mb-2 flex items-center gap-2">
                    <CheckCircle size={20} className="text-blue-600" />
                    Ringkasan Keseluruhan
                  </h3>
                  <p className="text-blue-800 leading-relaxed font-medium">
                    {result.overallSummary}
                  </p>
                </div>

                {/* Rubric Summary Table */}
                <div className="space-y-4">
                  <h3 className="text-xl font-bold flex items-center gap-2">
                    <BarChart3 size={22} className="text-blue-600" />
                    Analisis Rubrik
                  </h3>
                  <div className="overflow-hidden rounded-2xl border border-gray-200">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-gray-50 border-b border-gray-200">
                          <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Tahap</th>
                          <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Skor</th>
                          <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Kriteria</th>
                          <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider text-center">Pencapaian</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {RUBRIC.map((level) => {
                          const count = result.feedbacks.filter(f => f.tahap === level.tahap).length;
                          const isAchieved = count > 0;
                          return (
                            <tr 
                              key={level.tahap}
                              className={cn(
                                "transition-colors",
                                isAchieved ? "bg-blue-50/30" : "opacity-60"
                              )}
                            >
                              <td className="px-6 py-4">
                                <span className={cn(
                                  "px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider",
                                  level.tahap === 'Cemerlang' ? "bg-green-100 text-green-700" :
                                  level.tahap === 'Baik' ? "bg-blue-100 text-blue-700" :
                                  level.tahap === 'Memadai' ? "bg-yellow-100 text-yellow-700" :
                                  level.tahap === 'Lemah' ? "bg-orange-100 text-orange-700" :
                                  "bg-gray-100 text-gray-700"
                                )}>
                                  {level.tahap}
                                </span>
                              </td>
                              <td className="px-6 py-4 font-mono font-bold text-gray-600">{level.skor}</td>
                              <td className="px-6 py-4 text-sm text-gray-600 leading-relaxed max-w-md">{level.kriteria}</td>
                              <td className="px-6 py-4 text-center">
                                {isAchieved && (
                                  <div className="inline-flex items-center justify-center w-8 h-8 bg-blue-600 text-white rounded-full font-bold text-sm shadow-md">
                                    {count}
                                  </div>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Detailed Feedback */}
                <div className="space-y-6">
                  <h3 className="text-xl font-bold flex items-center gap-2">
                    <ChevronRight size={22} className="text-blue-600" />
                    Maklum Balas Terperinci
                  </h3>
                  <div className="grid grid-cols-1 gap-6">
                    {result.feedbacks.map((fb, idx) => {
                      const question = QUESTIONS.find(q => q.id === fb.questionId);
                      return (
                        <div key={idx} className="p-6 rounded-2xl border border-gray-100 bg-gray-50/50 space-y-4">
                          <div className="flex justify-between items-start">
                            <div className="space-y-1">
                              <span className="text-xs font-bold text-blue-600 uppercase tracking-widest">Soalan {fb.questionId}</span>
                              <h4 className="font-bold text-gray-900">{question?.soalan}</h4>
                            </div>
                            <div className="flex flex-col items-end gap-1">
                              <span className="text-2xl font-black text-gray-900">{fb.score}<span className="text-sm text-gray-400">/4</span></span>
                              <span className="text-[10px] font-bold uppercase tracking-tighter text-gray-400">{fb.tahap}</span>
                            </div>
                          </div>
                          
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Jawapan Pelajar</p>
                              <p className="text-sm text-gray-700 italic bg-white p-3 rounded-lg border border-gray-100">
                                "{fb.studentAnswer || 'Tiada jawapan dikesan.'}"
                              </p>
                            </div>
                            <div className="space-y-2">
                              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Maklum Balas Guru</p>
                              <p className="text-sm text-blue-800 font-medium bg-blue-50 p-3 rounded-lg border border-blue-100">
                                {fb.feedback}
                              </p>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Footer */}
                <div className="pt-8 border-t border-gray-100 flex justify-between items-center text-[10px] font-bold text-gray-400 uppercase tracking-[0.2em]">
                  <span>AutoGrade Report ID: {new Date().getTime()}</span>
                  <span>© 2024 AutoGrade AI Grading System</span>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Loading Overlay */}
      <AnimatePresence>
        {(isGrading || isExporting) && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-white/90 backdrop-blur-sm flex flex-col items-center justify-center space-y-6"
          >
            <div className="relative">
              <div className="w-20 h-20 border-4 border-blue-100 rounded-full" />
              <div className="w-20 h-20 border-4 border-blue-600 rounded-full border-t-transparent animate-spin absolute top-0 left-0" />
            </div>
            <div className="text-center space-y-2">
              <h3 className="text-2xl font-black text-gray-900">
                {isGrading ? 'Menganalisis Jawapan...' : 'Menjana PDF...'}
              </h3>
              <p className="text-gray-500 font-medium">
                {isGrading 
                  ? 'AI kami sedang menyemak jawapan berdasarkan rubrik.' 
                  : 'Sila tunggu sebentar sementara kami menyediakan dokumen anda.'}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
