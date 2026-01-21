
import React, { useState, useEffect, useRef } from 'react';
import { analyzeReport } from './services/geminiService';
import { ReportEntry, Priority, Category } from './types';
import HistoryItem from './components/HistoryItem';

const App: React.FC = () => {
  const WEB_APP_URL = "https://script.google.com/macros/s/AKfycbzWO7e1YQvHvmNq4ToCt_kL8HMA4mUdvmJ1TEVF3abOzoKlutqjxYkKldSE44lc4OLBVw/exec";

  const [inputText, setInputText] = useState('');
  const [fullName, setFullName] = useState('');
  const [department, setDepartment] = useState('');
  const [idNumber, setIdNumber] = useState('');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState('');
  const [history, setHistory] = useState<ReportEntry[]>([]);
  const [error, setError] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [isAdmin, setIsAdmin] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const [loginForm, setLoginForm] = useState({ user: '', pass: '' });
  const [isDarkMode, setIsDarkMode] = useState(() => localStorage.getItem('theme') === 'dark');

  useEffect(() => {
    localStorage.setItem('google_webapp_url', WEB_APP_URL);
    const savedHistory = localStorage.getItem('maintenance_history');
    const savedProfile = localStorage.getItem('user_profile');
    if (savedHistory) setHistory(JSON.parse(savedHistory));
    if (savedProfile) {
      const { name, dept, id } = JSON.parse(savedProfile);
      setFullName(name || ''); setDepartment(dept || ''); setIdNumber(id || '');
    }
  }, []);

  useEffect(() => { localStorage.setItem('maintenance_history', JSON.stringify(history)); }, [history]);
  useEffect(() => { localStorage.setItem('user_profile', JSON.stringify({ name: fullName, dept: department, id: idNumber })); }, [fullName, department, idNumber]);
  useEffect(() => {
    localStorage.setItem('theme', isDarkMode ? 'dark' : 'light');
    document.documentElement.classList.toggle('dark', isDarkMode);
  }, [isDarkMode]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setSelectedImage(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (loginForm.user === 'admin' && loginForm.pass === '1234') {
      setIsAdmin(true); setShowLogin(false); setLoginForm({ user: '', pass: '' });
    } else { alert("รหัสผ่านไม่ถูกต้อง"); }
  };

  const submitToSheet = async (entry: ReportEntry) => {
    try {
      const response = await fetch(WEB_APP_URL, {
        method: 'POST',
        mode: 'no-cors', // standard for Google Apps Script without explicit CORS headers
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(entry),
      });
      return true;
    } catch (err) {
      console.error("Sheet submission failed:", err);
      return false;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!fullName.trim()) { setError("กรุณากรอกชื่อ-นามสกุล"); return; }
    if (!department) { setError("กรุณาเลือกแผนก/สายอาชีพ"); return; }
    if (!idNumber.trim()) { setError("กรุณากรอกเลขประจำตัว"); return; }
    if (!inputText.trim()) { setError("กรุณาระบุรายละเอียดปัญหา"); return; }

    setIsLoading(true);
    setLoadingStep('กำลังวิเคราะห์ปัญหาด้วย AI...');

    try {
      const analysis = await analyzeReport(inputText, selectedImage || undefined);
      
      const newEntry: ReportEntry = {
        ...analysis,
        id: Date.now().toString(),
        originalText: inputText,
        fullName, department, idNumber,
        imageUrl: selectedImage || undefined,
        timestamp: new Date().toLocaleString('th-TH'),
      };
      
      setLoadingStep('กำลังบันทึกลง Google Sheet...');
      const success = await submitToSheet(newEntry);
      
      setHistory(prev => [newEntry, ...prev]);
      
      setInputText('');
      setSelectedImage(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      
      if (!success) {
        alert("วิเคราะห์สำเร็จแต่การส่งข้อมูลลง Sheet อาจมีปัญหา (CORS) โปรดตรวจสอบในระบบประวัติ");
      } else {
        alert("แจ้งซ่อมสำเร็จ! ข้อมูลถูกบันทึกลงระบบแล้ว");
      }
    } catch (err: any) {
      console.error(err);
      setError(`เกิดข้อผิดพลาด: ${err.message || 'ไม่สามารถวิเคราะห์ข้อมูลได้ โปรดตรวจสอบการเชื่อมต่ออินเทอร์เน็ต'}`);
    } finally {
      setIsLoading(false);
      setLoadingStep('');
    }
  };

  return (
    <div className={`min-h-screen transition-colors duration-300 ${isDarkMode ? 'bg-black text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
      <header className={`shadow-lg sticky top-0 z-40 transition-colors ${isDarkMode ? 'bg-zinc-900 border-b border-zinc-800' : 'bg-slate-900 text-white'}`}>
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`${isDarkMode ? 'bg-zinc-800' : 'bg-white/10'} p-2 rounded-lg`}>
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>
            </div>
            <div>
              <h1 className="text-lg font-bold leading-none">School Facilities AI</h1>
              <p className={`text-[10px] mt-1 ${isDarkMode ? 'text-zinc-500' : 'text-slate-400'}`}>ระบบจัดการงานอาคารสถานที่อัจฉริยะ</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setIsDarkMode(!isDarkMode)} className={`p-2 rounded-full transition-colors ${isDarkMode ? 'bg-zinc-800 text-yellow-400' : 'hover:bg-white/10 text-white'}`} aria-label="Toggle Theme">
              {isDarkMode ? '☀️' : '🌙'}
            </button>
            <button onClick={() => isAdmin ? setIsAdmin(false) : setShowLogin(true)} className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-2 ${isAdmin ? 'bg-green-600 text-white' : 'bg-white/10 hover:bg-white/20 text-white'}`}>
               {isAdmin ? '🔓 ADMIN' : '🔒 ADMIN LOGIN'}
            </button>
          </div>
        </div>
      </header>

      {showLogin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className={`${isDarkMode ? 'bg-zinc-900 border border-zinc-800' : 'bg-white'} p-8 rounded-2xl shadow-2xl max-w-sm w-full animate-in fade-in zoom-in-95`}>
            <h2 className="text-xl font-bold mb-6 text-center">สำหรับผู้ดูแลระบบ</h2>
            <form onSubmit={handleLogin} className="space-y-4">
              <input type="text" placeholder="ชื่อผู้ใช้" className={`w-full p-3 rounded-xl border ${isDarkMode ? 'bg-zinc-800 border-zinc-700' : 'bg-slate-50'}`} value={loginForm.user} onChange={e => setLoginForm({...loginForm, user: e.target.value})} />
              <input type="password" placeholder="รหัสผ่าน" className={`w-full p-3 rounded-xl border ${isDarkMode ? 'bg-zinc-900 border-zinc-700' : 'bg-slate-50'}`} value={loginForm.pass} onChange={e => setLoginForm({...loginForm, pass: e.target.value})} />
              <div className="flex gap-2">
                <button type="button" onClick={() => setShowLogin(false)} className="flex-1 py-3 text-sm font-bold opacity-50">ยกเลิก</button>
                <button type="submit" className={`flex-1 py-3 rounded-xl font-bold ${isDarkMode ? 'bg-white text-black' : 'bg-slate-900 text-white'}`}>เข้าสู่ระบบ</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <main className="max-w-4xl mx-auto px-4 mt-6 pb-20 space-y-6">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 p-4 rounded-xl flex items-start gap-3 animate-in slide-in-from-top duration-300">
            <span className="text-xl">⚠️</span>
            <div className="flex-1">
              <p className="font-bold text-sm">ไม่สามารถส่งข้อมูลได้</p>
              <p className="text-xs opacity-80">{error}</p>
            </div>
            <button onClick={() => setError(null)} className="text-lg">&times;</button>
          </div>
        )}

        <section className={`rounded-2xl shadow-sm border p-6 relative overflow-hidden transition-all ${isDarkMode ? 'bg-zinc-900 border-zinc-800' : 'bg-white border-slate-200'} ${isLoading ? 'opacity-50 pointer-events-none' : ''}`}>
          <div className={`absolute top-0 left-0 w-1.5 h-full ${isDarkMode ? 'bg-white/20' : 'bg-slate-900'}`}></div>
          <h2 className="text-lg font-bold mb-6 flex items-center gap-2">📝 แจ้งซ่อมบำรุง</h2>
          
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold opacity-50 ml-1 uppercase tracking-wider">ชื่อ-นามสกุล</label>
                <input 
                  type="text" 
                  placeholder="เช่น นายสมชาย ใจดี" 
                  className={`w-full p-3 border rounded-xl outline-none ${isDarkMode ? 'bg-zinc-800 border-zinc-700' : 'bg-slate-50 border-slate-200 focus:border-slate-900'}`} 
                  value={fullName} 
                  onChange={(e) => setFullName(e.target.value)} 
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold opacity-50 ml-1 uppercase tracking-wider">แผนก/สายอาชีพ</label>
                <select 
                  className={`w-full p-3 border rounded-xl outline-none appearance-none cursor-pointer ${isDarkMode ? 'bg-zinc-800 border-zinc-700' : 'bg-slate-50 border-slate-200 focus:border-slate-900'}`} 
                  value={department} 
                  onChange={(e) => setDepartment(e.target.value)}
                >
                  <option value="">เลือกแผนก</option>
                  <optgroup label="เทคโนโลยี/คอมพิวเตอร์">
                    <option value="เทคนิคคอมพิวเตอร์">เทคนิคคอมพิวเตอร์</option>
                    <option value="คอมพิวเตอร์ธุรกิจ">คอมพิวเตอร์ธุรกิจ</option>
                    <option value="เทคโนโลยีสารสนเทศ (IT)">เทคโนโลยีสารสนเทศ (IT)</option>
                  </optgroup>
                  <optgroup label="ช่างอุตสาหกรรม">
                    <option value="ช่างยนต์">ช่างยนต์</option>
                    <option value="ช่างไฟฟ้ากำลัง">ช่างไฟฟ้ากำลัง</option>
                    <option value="ช่างอิเล็กทรอนิกส์">ช่างอิเล็กทรอนิกส์</option>
                    <option value="ช่างกลโรงงาน">ช่างกลโรงงาน</option>
                    <option value="ช่างเชื่อมโลหะ">ช่างเชื่อมโลหะ</option>
                    <option value="ช่างก่อสร้าง/สถาปัตย์">ช่างก่อสร้าง/สถาปัตย์</option>
                  </optgroup>
                  <optgroup label="พาณิชยการ/คหกรรม">
                    <option value="การบัญชี">การบัญชี</option>
                    <option value="การตลาด/จัดการ">การตลาด/จัดการ</option>
                    <option value="คหกรรม/อาหาร">คหกรรม/อาหาร</option>
                    <option value="การโรงแรม/ท่องเที่ยว">การโรงแรม/ท่องเที่ยว</option>
                  </optgroup>
                  <optgroup label="ทั่วไป">
                    <option value="สำนักงานกลาง">สำนักงานกลาง</option>
                    <option value="ฝ่ายวิชาการ">ฝ่ายวิชาการ</option>
                    <option value="ฝ่ายกิจการนักเรียน">ฝ่ายกิจการนักเรียน</option>
                    <option value="อื่นๆ">อื่นๆ</option>
                  </optgroup>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold opacity-50 ml-1 uppercase tracking-wider">เลขประจำตัว</label>
                <input 
                  type="text" 
                  placeholder="เช่น 64001" 
                  className={`w-full p-3 border rounded-xl outline-none ${isDarkMode ? 'bg-zinc-800 border-zinc-700' : 'bg-slate-50 border-slate-200 focus:border-slate-900'}`} 
                  value={idNumber} 
                  onChange={(e) => setIdNumber(e.target.value)} 
                />
              </div>
            </div>

            <div className="space-y-4">
              <label className="text-[10px] font-bold opacity-50 ml-1 uppercase tracking-wider">ระบุสถานที่และรายละเอียดปัญหา</label>
              <textarea className={`w-full h-32 p-4 border rounded-xl outline-none resize-none text-lg ${isDarkMode ? 'bg-zinc-800 border-zinc-700' : 'bg-slate-50 border-slate-200 focus:border-slate-900'}`} placeholder="บอก AI ว่าอะไรเสีย ที่ไหน..." value={inputText} onChange={(e) => setInputText(e.target.value)} disabled={isLoading} />
              
              <div className="flex flex-col md:flex-row items-start gap-4">
                <div className="flex-1 w-full">
                  <label className="block text-xs font-bold opacity-50 mb-2 uppercase tracking-widest flex items-center gap-2">
                    📸 แนบรูปภาพปัญหา
                    <span className="text-[9px] font-normal lowercase">(ถ่ายจากกล้องได้เลย)</span>
                  </label>
                  <input type="file" accept="image/*" capture="environment" ref={fileInputRef} onChange={handleImageChange} className="block w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-slate-100 file:text-slate-700 hover:file:bg-slate-200" />
                </div>
                {selectedImage && (
                  <div className="relative shrink-0 animate-in zoom-in">
                    <img src={selectedImage} alt="Preview" className="w-24 h-24 object-cover rounded-xl border border-slate-200 shadow-sm" />
                    <button type="button" onClick={() => { setSelectedImage(null); if (fileInputRef.current) fileInputRef.current.value = ''; }} className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs shadow-md">✕</button>
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-3 pt-2">
              <button 
                type="submit" 
                disabled={isLoading} 
                className={`w-full py-5 rounded-2xl font-bold shadow-xl transition-all flex items-center justify-center gap-3 active:scale-95 disabled:opacity-50 ${isDarkMode ? 'bg-white text-black hover:bg-zinc-200' : 'bg-slate-900 text-white hover:bg-slate-800'}`}
              >
                {isLoading ? (
                  <>
                    <div className="w-5 h-5 border-2 border-current/30 border-t-current rounded-full animate-spin"></div>
                    <span>{loadingStep}</span>
                  </>
                ) : (
                  <>
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" /></svg>
                    <span>วิเคราะห์และแจ้งซ่อมทันที</span>
                  </>
                )}
              </button>
              <p className="text-[10px] text-center opacity-40">ระบบจะทำการวิเคราะห์ความเร่งด่วนและประเภทงานอัตโนมัติก่อนบันทึก</p>
            </div>
          </form>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold px-2 flex items-center justify-between">
            <span>📋 รายการแจ้งซ่อมของคุณ</span>
            <span className="text-[10px] uppercase tracking-widest opacity-40">History</span>
          </h2>
          {history.length === 0 ? (
            <div className={`rounded-2xl border-2 border-dashed p-12 text-center opacity-30 ${isDarkMode ? 'border-zinc-800' : 'border-slate-200'}`}>
               <p className="text-4xl mb-2">📂</p>
               <p>ยังไม่มีประวัติการแจ้งซ่อมในเครื่องนี้</p>
            </div>
          ) : (
            <div className="grid gap-6 pb-10">
              {history.map(entry => (
                <HistoryItem key={entry.id} entry={entry} isAdmin={isAdmin} isDarkMode={isDarkMode} onDelete={(id) => setHistory(h => h.filter(x => x.id !== id))} onEdit={(upd) => setHistory(h => h.map(x => x.id === upd.id ? upd : x))} onSendToSheet={() => submitToSheet(entry)} />
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
};

export default App;
